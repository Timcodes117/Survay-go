import { create } from "zustand";
import { useApp } from "@/contexts/app";
import { createField, createPage } from "@/lib/form/factories";
import { api, errorMessage } from "@/lib/services";
import {
  type FormPlan,
  type PlanField,
  type PlanMessage,
  type PlanSample,
  planQuestionCount,
  sampleFollowUp,
} from "@/lib/services/planner";
import type { FormField, FormPage } from "@/lib/types";

export type PlannerPhase = "planning" | "ready" | "building" | "done";
export type PlannerMode = "voice" | "type";

export interface BuildLogEntry {
  id: string;
  text: string;
  done: boolean;
}

interface PlannerState {
  open: boolean;
  mode: PlannerMode;
  phase: PlannerPhase;
  messages: PlanMessage[];
  plan: FormPlan | null;
  thinking: boolean;
  error: string | null;
  paused: boolean;
  built: number;
  total: number;
  log: BuildLogEntry[];
}

interface PlannerActions {
  openWindow: (mode?: PlannerMode) => void;
  closeWindow: () => void;
  setMode: (mode: PlannerMode) => void;
  send: (text: string) => Promise<void>;
  pickSample: (messageId: string, sample: PlanSample) => void;
  finishPlanning: () => void;
  keepTalking: () => void;
  /** `replace` clears the current pages first (undo brings them back). */
  startBuild: (options?: { replace?: boolean }) => void;
  togglePause: () => void;
  stopBuild: () => void;
  reset: () => void;
}

const newId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const STEP_MS = 420;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const INITIAL: PlannerState = {
  open: false,
  mode: "voice",
  phase: "planning",
  messages: [],
  plan: null,
  thinking: false,
  error: null,
  paused: false,
  built: 0,
  total: 0,
  log: [],
};

let buildRun = 0;

function toField(spec: PlanField, order: number): FormField {
  const base = createField(spec.type, order);
  const field = {
    ...base,
    alias: spec.title,
    title: spec.title,
    required: spec.required ?? false,
  } as FormField & { options?: string[] };
  if (spec.options?.length && "options" in base) {
    field.options = [...spec.options];
  }
  return field;
}

/** An untouched new form: one page with no elements. */
const isBlank = (pages: FormPage[]) =>
  pages.length === 0 || (pages.length === 1 && pages[0].elements.length === 0);

export const usePlanner = create<PlannerState & PlannerActions>()(
  (set, get) => ({
    ...INITIAL,

    openWindow: (mode) =>
      set((s) => ({
        open: true,
        mode: mode ?? s.mode,
        phase: s.phase === "done" ? "planning" : s.phase,
      })),

    closeWindow: () => set({ open: false }),

    setMode: (mode) => set({ mode }),

    send: async (text) => {
      const trimmed = text.trim();
      if (!trimmed || get().thinking) return;
      const userMessage: PlanMessage = {
        id: newId(),
        role: "user",
        text: trimmed,
      };
      const messages = [...get().messages, userMessage];
      set({ messages, thinking: true, error: null, phase: "planning" });
      try {
        const turn = await api.planner.turn({ messages, plan: get().plan });
        set((s) => ({
          messages: [
            ...s.messages,
            {
              id: newId(),
              role: "assistant",
              text: turn.text,
              samples: turn.samples,
            },
          ],
          plan: turn.plan ?? s.plan,
        }));
      } catch (error) {
        set({ error: errorMessage(error) });
      } finally {
        set({ thinking: false });
      }
    },

    pickSample: (messageId, sample) =>
      set((s) => ({
        plan: JSON.parse(JSON.stringify(sample.plan)) as FormPlan,
        messages: [
          ...s.messages.map((m) =>
            m.id === messageId ? { ...m, pickedSampleId: sample.id } : m,
          ),
          { id: newId(), role: "user", text: `Let's go with ${sample.name}.` },
          { id: newId(), role: "assistant", text: sampleFollowUp(sample) },
        ],
      })),

    finishPlanning: () => {
      if (get().plan) set({ phase: "ready" });
    },

    keepTalking: () => set({ phase: "planning" }),

    startBuild: ({ replace = false } = {}) => {
      const plan = get().plan;
      if (!plan) return;
      const run = ++buildRun;
      const total = planQuestionCount(plan);
      set({
        open: false,
        phase: "building",
        paused: false,
        built: 0,
        total,
        log: [],
      });
      const app = useApp.getState();
      app.setSelectedElementId(null);
      app.setRightPanelTab("ai");

      const log = (text: string) => {
        const id = newId();
        set((s) => ({
          log: [
            ...s.log.map((entry) => ({ ...entry, done: true })),
            { id, text, done: false },
          ],
        }));
      };
      const alive = async () => {
        while (get().paused && run === buildRun) await sleep(200);
        return run === buildRun && get().phase === "building";
      };

      void (async () => {
        if (replace) {
          useApp.getState().setFormPages(() => [createPage(1)]);
        }
        const startPages = useApp.getState().formPages;
        let reuseFirst = isBlank(startPages);
        let order = reuseFirst ? 0 : startPages.length;

        for (const pagePlan of plan.pages) {
          if (!(await alive())) return;
          order += 1;
          let pageId: string;
          if (reuseFirst && startPages[0]) {
            pageId = startPages[0].id;
            reuseFirst = false;
          } else {
            const page = createPage(order);
            pageId = page.id;
            useApp.getState().setFormPages((pages) => [...pages, page]);
          }
          useApp.getState().setFormPages((pages) =>
            pages.map((p) =>
              p.id === pageId
                ? {
                    ...p,
                    alias: pagePlan.title,
                    ...(pagePlan.description
                      ? { description: pagePlan.description }
                      : {}),
                  }
                : p,
            ),
          );
          useApp.getState().focusFormPageInEditor(pageId);
          log(`Page ${order} · ${pagePlan.title}`);
          await sleep(STEP_MS);

          for (const spec of pagePlan.fields) {
            if (!(await alive())) return;
            useApp.getState().setFormPages((pages) =>
              pages.map((p) =>
                p.id === pageId
                  ? {
                      ...p,
                      elements: [
                        ...p.elements,
                        toField(spec, p.elements.length + 1),
                      ],
                    }
                  : p,
              ),
            );
            set((s) => ({ built: s.built + 1 }));
            log(spec.title);
            await sleep(STEP_MS);
          }
        }
        if (run !== buildRun) return;
        set((s) => ({
          phase: "done",
          log: s.log.map((entry) => ({ ...entry, done: true })),
        }));
      })();
    },

    togglePause: () => set((s) => ({ paused: !s.paused })),

    /** Stops building and keeps what is already on the canvas. */
    stopBuild: () => {
      buildRun += 1;
      set((s) => ({
        phase: "done",
        paused: false,
        log: s.log.map((entry) => ({ ...entry, done: true })),
      }));
    },

    reset: () => {
      buildRun += 1;
      set({ ...INITIAL });
    },
  }),
);
