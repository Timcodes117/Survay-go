import { create } from "zustand";
import {
  api,
  type ChatAction,
  type ChatMessage,
  errorMessage,
} from "@/lib/services";
import type { ChatRequest } from "@/lib/services/ai";

interface ChatState {
  formId: string | null;
  messages: ChatMessage[];
  hydrated: boolean;
  streaming: boolean;
  error: string | null;
  credits: number | null;
}

interface ChatActions {
  /** Load the conversation stored for a form (one thread per form). */
  hydrate: (formId: string) => Promise<void>;
  send: (
    text: string,
    context: ChatRequest["context"],
    onAction: (action: ChatAction) => void,
  ) => Promise<void>;
  stop: () => void;
  clear: () => Promise<void>;
  refreshCredits: () => Promise<void>;
}

let controller: AbortController | null = null;

const newId = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export const useChat = create<ChatState & ChatActions>()((set, get) => ({
  formId: null,
  messages: [],
  hydrated: false,
  streaming: false,
  error: null,
  credits: null,

  hydrate: async (formId) => {
    controller?.abort();
    set({
      formId,
      messages: [],
      hydrated: false,
      streaming: false,
      error: null,
    });
    const [messages, credits] = await Promise.all([
      api.ai.loadHistory(formId),
      api.ai.getCredits(),
    ]);
    if (get().formId !== formId) return;
    // A reload mid-stream leaves a half message; mark it finished.
    set({
      messages: messages.map((m) =>
        m.status === "streaming" ? { ...m, status: "done" } : m,
      ),
      credits,
      hydrated: true,
    });
  },

  send: async (text, context, onAction) => {
    const { formId, streaming, messages } = get();
    if (!formId || streaming || !text.trim()) return;

    const userMessage: ChatMessage = {
      id: newId(),
      role: "user",
      text: text.trim(),
      status: "done",
      createdAt: Date.now(),
    };
    const reply: ChatMessage = {
      id: newId(),
      role: "assistant",
      text: "",
      status: "streaming",
      createdAt: Date.now(),
    };
    const history = [...messages, userMessage];
    set({ messages: [...history, reply], streaming: true, error: null });

    const patchReply = (patch: Partial<ChatMessage>) =>
      set((state) => ({
        messages: state.messages.map((m) =>
          m.id === reply.id ? { ...m, ...patch } : m,
        ),
      }));

    controller = new AbortController();
    const { signal } = controller;
    try {
      for await (const event of api.ai.stream(
        { formId, messages: history, context },
        signal,
      )) {
        if (get().formId !== formId) return;
        if (event.type === "text") {
          set((state) => ({
            messages: state.messages.map((m) =>
              m.id === reply.id ? { ...m, text: m.text + event.delta } : m,
            ),
          }));
        } else if (event.type === "action") {
          onAction(event.action);
        } else if (event.type === "done") {
          set({ credits: event.creditsRemaining });
        }
      }
      const current = get().messages.find((m) => m.id === reply.id);
      patchReply({
        status: "done",
        text: current?.text || (signal.aborted ? "Stopped." : ""),
      });
    } catch (error) {
      patchReply({ status: "error", text: errorMessage(error) });
      set({ error: errorMessage(error) });
    } finally {
      controller = null;
      if (get().formId === formId) {
        set({ streaming: false });
        void api.ai.saveHistory(formId, get().messages);
      }
    }
  },

  stop: () => controller?.abort(),

  clear: async () => {
    const { formId } = get();
    controller?.abort();
    set({ messages: [], error: null });
    if (formId) await api.ai.saveHistory(formId, []);
  },

  refreshCredits: async () => set({ credits: await api.ai.getCredits() }),
}));
