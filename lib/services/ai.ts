import type { AddableFieldType } from "@/lib/form/factories";
import type { FormPage } from "@/lib/types";
import { localAuthService } from "./auth";
import { answerableFields } from "./responses";
import { delay, readJson, writeJson } from "./storage";
import {
  type ChatAction,
  type ChatMessage,
  type ChatStreamEvent,
  ServiceError,
} from "./types";

export interface ChatRequest {
  formId: string;
  messages: ChatMessage[];
  /** Current form state so the model can reason about it. */
  context: { pages: FormPage[]; currentPageNumber: number };
}

/**
 * Assistant contract. The real client will POST to a Worker route that
 * calls Gemini and streams back newline-delimited `ChatStreamEvent` JSON.
 */
export interface AiService {
  stream(
    request: ChatRequest,
    signal?: AbortSignal,
  ): AsyncIterable<ChatStreamEvent>;
  getCredits(): Promise<number>;
  loadHistory(formId: string): Promise<ChatMessage[]>;
  saveHistory(formId: string, messages: ChatMessage[]): Promise<void>;
}

export const MODEL_LABEL = "Gemini (mock)";
const STARTING_CREDITS = 10;

const creditsKey = async () => {
  const user = await localAuthService.getCurrentUser();
  return `ai:credits:${user?.id ?? "anon"}`;
};

const FIELD_KEYWORDS: Array<[RegExp, AddableFieldType, string]> = [
  [/e-?mail/, "email", "email"],
  [/phone|mobile/, "phone", "phone number"],
  [/number|age|quantity|rating/, "number", "number"],
  [/date|birthday/, "date", "date"],
  [/time/, "time", "time"],
  [/dropdown|select/, "select", "dropdown"],
  [/checkbox/, "checkbox", "checkbox"],
  [/multiple choice|radio|choice/, "radio", "multiple choice"],
  [/image upload|photo/, "image", "image upload"],
  [/file|upload|attachment/, "file", "file upload"],
  [/url|website|link/, "url", "website URL"],
  [/address/, "address", "address"],
  [
    /long answer|paragraph|textarea|comment|feedback/,
    "textarea",
    "long answer",
  ],
  [/heading|title/, "heading", "heading"],
  [/divider|separator/, "divider", "divider"],
  [/markdown/, "markdown", "Markdown block"],
  [/page break/, "pageBreak", "page break"],
  [/short answer|text|name/, "text", "short answer"],
];

function planReply(request: ChatRequest): {
  text: string;
  action?: ChatAction;
} {
  const last = [...request.messages].reverse().find((m) => m.role === "user");
  const prompt = last?.text.toLowerCase() ?? "";
  const { pages, currentPageNumber } = request.context;

  if (/\b(add|insert|create|include)\b/.test(prompt)) {
    const match = FIELD_KEYWORDS.find(([re]) => re.test(prompt));
    if (match) {
      const [, fieldType, label] = match;
      return {
        action: { type: "addField", fieldType },
        text: `Done. I added a **${label}** field to page ${currentPageNumber}. Select it on the canvas to change its title, placeholder or required setting.`,
      };
    }
  }

  if (/summar|describe|overview|what.*(form|have)/.test(prompt)) {
    const fields = answerableFields(pages);
    const list = fields
      .slice(0, 8)
      .map(
        (f) =>
          `- ${f.title || f.alias} (${f.type}${f.required ? ", required" : ""})`,
      )
      .join("\n");
    return {
      text: `This form has ${pages.length} page${pages.length === 1 ? "" : "s"} and ${fields.length} question${fields.length === 1 ? "" : "s"}.\n\n${list}${fields.length > 8 ? "\n- …" : ""}`,
    };
  }

  return {
    text: "I'm running as a local mock until the Gemini backend is connected. Try asking me to **add an email field**, **add a dropdown**, or **summarize this form**.",
  };
}

export const localAiService: AiService = {
  async *stream(request, signal) {
    const key = await creditsKey();
    const credits = readJson<number>(key, STARTING_CREDITS);
    if (credits <= 0) {
      throw new ServiceError("You're out of AI credits.", "forbidden");
    }
    await delay(350);
    const { text, action } = planReply(request);
    // Apply the edit first so the streamed text describes what happened.
    if (action) yield { type: "action", action };
    // Stream word by word like the real endpoint would.
    for (const token of text.split(/(\s+)/)) {
      if (signal?.aborted) return;
      await delay(18);
      yield { type: "text", delta: token };
    }
    const remaining = credits - 1;
    writeJson(key, remaining);
    yield { type: "done", creditsRemaining: remaining };
  },

  async getCredits() {
    return readJson<number>(await creditsKey(), STARTING_CREDITS);
  },

  async loadHistory(formId) {
    return readJson<ChatMessage[]>(`chat:${formId}`, []);
  },

  async saveHistory(formId, messages) {
    writeJson(`chat:${formId}`, messages.slice(-100));
  },
};
