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
  /** Where the running build is, for the compact phone progress card. */
  buildStep: { page: number; pageTitle: string; field: string | null } | null;
  /** Pages the last build created (or filled), so a rebuild can replace them. */
  lastBuildPageIds: string[];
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
  startBuild: (options?: { replace?: "none" | "all" | "lastBuild" }) => void;
  togglePause: () => void;
  stopBuild: () => void;
  /** Leaves the build panel for a fresh conversation, remembering the last build. */
  backToAssistant: () => void;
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
  buildStep: null,
  lastBuildPageIds: [],
};

let buildRun = 0;
/** Folds the running build into one undo step; set while a build runs. */
let buildFinish: (() => void) | null = null;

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
      set((s) => {
        // Never reopen over a build that is still running.
        if (s.phase === "building") return s;
        return {
          open: true,
          mode: mode ?? s.mode,
          phase: s.phase === "done" ? "planning" : s.phase,
        };
      }),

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
        // The conversation was reset (new form, left the editor) meanwhile.
        if (get().messages[0]?.id !== messages[0]?.id) return;
        set((s) => {
          let list = s.messages;
          if (turn.pickedSampleId) {
            const offered = [...list]
              .reverse()
              .find((m) => m.role === "assistant" && m.samples?.length);
            if (offered) {
              list = list.map((m) =>
                m.id === offered.id
                  ? { ...m, pickedSampleId: turn.pickedSampleId }
                  : m,
              );
            }
          }
          const plan = turn.plan ?? s.plan;
          return {
            messages: [
              ...list,
              {
                id: newId(),
                role: "assistant",
                text: turn.text,
                samples: turn.samples,
              },
            ],
            plan,
            phase: turn.ready && plan ? "ready" : s.phase,
          };
        });
      } catch (error) {
        set({ error: errorMessage(error) });
      } finally {
        if (get().messages[0]?.id === messages[0]?.id) set({ thinking: false });
      }
    },

    pickSample: (messageId, sample) =>
      set((s) => {
        if (s.thinking) return s;
        return {
          plan: JSON.parse(JSON.stringify(sample.plan)) as FormPlan,
          messages: [
            ...s.messages.map((m) =>
              m.id === messageId ? { ...m, pickedSampleId: sample.id } : m,
            ),
            {
              id: newId(),
              role: "user",
              text: `Let's go with ${sample.name}.`,
            },
            { id: newId(), role: "assistant", text: sampleFollowUp(sample) },
          ],
        };
      }),

    finishPlanning: () => {
      if (get().plan) set({ phase: "ready" });
    },

    keepTalking: () => set({ phase: "planning" }),

    startBuild: ({ replace = "none" } = {}) => {
      const plan = get().plan;
      if (!plan || get().phase === "building") return;
      const run = ++buildRun;
      const total = planQuestionCount(plan);
      set({
        open: false,
        phase: "building",
        paused: false,
        built: 0,
        total,
        log: [],
        buildStep: null,
      });
      const app = useApp.getState();
      app.setSelectedElementId(null);
      app.setRightPanelTab("ai");
      // On phones the side panel would cover the canvas being built.
      app.setMobilePanelOpen(false);
      // The whole build becomes one undo step (see `finish`).
      const historyBefore = app.pastFormPages;
      const pagesBefore = app.formPages;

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
      const reveal = (elementId: string) =>
        requestAnimationFrame(() => {
          document
            .querySelector(`[data-element-id="${CSS.escape(elementId)}"]`)
            ?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        });
      const builtPageIds: string[] = [];
      const finish = () => {
        useApp.setState((state) =>
          state.formPages === pagesBefore
            ? state
            : {
                pastFormPages: [...historyBefore, pagesBefore].slice(-100),
                futureFormPages: [],
                canUndo: true,
                canRedo: false,
              },
        );
        set({ lastBuildPageIds: builtPageIds });
      };
      buildFinish = finish;

      void (async () => {
        if (replace === "all") {
          useApp.getState().setFormPages(() => [createPage(1)]);
        } else if (replace === "lastBuild") {
          const drop = new Set(get().lastBuildPageIds);
          useApp.getState().setFormPages((pages) => {
            const kept = pages.filter((p) => !drop.has(p.id));
            return kept.length > 0 ? kept : [createPage(1)];
          });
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
          builtPageIds.push(pageId);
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
          set({
            buildStep: {
              page: plan.pages.indexOf(pagePlan) + 1,
              pageTitle: pagePlan.title,
              field: null,
            },
          });
          await sleep(STEP_MS);

          for (const spec of pagePlan.fields) {
            if (!(await alive())) return;
            // Show "Adding …" first, then drop the field in.
            log(spec.title);
            set((st) =>
              st.buildStep
                ? { buildStep: { ...st.buildStep, field: spec.title } }
                : st,
            );
            await sleep(STEP_MS);
            if (!(await alive())) return;
            const field = toField(
              spec,
              (useApp.getState().formPages.find((p) => p.id === pageId)
                ?.elements.length ?? 0) + 1,
            );
            useApp
              .getState()
              .setFormPages((pages) =>
                pages.map((p) =>
                  p.id === pageId
                    ? { ...p, elements: [...p.elements, field] }
                    : p,
                ),
              );
            reveal(field.id);
            set((s) => ({
              built: s.built + 1,
              log: s.log.map((entry) => ({ ...entry, done: true })),
            }));
          }
        }
        if (run !== buildRun) return;
        finish();
        buildFinish = null;
        set((s) => ({
          phase: "done",
          log: s.log.map((entry) => ({ ...entry, done: true })),
        }));
      })();
    },

    togglePause: () => set((s) => ({ paused: !s.paused })),

    /** Stops building and keeps what is already on the canvas. */
    stopBuild: () => {
      if (get().phase !== "building") return;
      buildRun += 1;
      buildFinish?.();
      buildFinish = null;
      set((s) => ({
        phase: "done",
        paused: false,
        log: s.log.map((entry) => ({ ...entry, done: true })),
      }));
    },

    backToAssistant: () => {
      buildRun += 1;
      buildFinish = null;
      set((s) => ({
        ...INITIAL,
        mode: s.mode,
        lastBuildPageIds: s.lastBuildPageIds,
      }));
    },

    reset: () => {
      buildRun += 1;
      buildFinish = null;
      set({ ...INITIAL });
    },
  }),
);
