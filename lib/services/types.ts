import type { FormPage } from "@/lib/types";
import type { ElementComment } from "@/lib/types/element-comment";

/**
 * Data contracts shared by the UI, the service layer and the server
 * (`server/`), which returns these same shapes.
 */

export type FormStatus = "draft" | "published";

export interface FormRecord {
  id: string;
  ownerId: string;
  title: string;
  status: FormStatus;
  /** Working copy edited in the builder. */
  pages: FormPage[];
  /** Snapshot respondents see. Set on publish. */
  publishedPages: FormPage[] | null;
  /** Field comments (collaboration metadata, not part of the schema). */
  comments: Record<string, ElementComment[]>;
  createdAt: number;
  updatedAt: number;
  publishedAt: number | null;
}

/** Lightweight row for dashboard lists. */
export interface FormSummary {
  id: string;
  title: string;
  status: FormStatus;
  createdAt: number;
  updatedAt: number;
  publishedAt: number | null;
  pageCount: number;
  fieldCount: number;
  responseCount: number;
  hasUnpublishedChanges: boolean;
}

export type FormUpdate = Partial<
  Pick<FormRecord, "title" | "pages" | "comments">
>;

/** How respondents move through a form. */
export type FormStyle = "sections" | "one-at-a-time";

export type FormVisibility = "only-me" | "everyone" | "contacts";

export interface FormSettings {
  webhookUrl: string;
  webhookSecret: string;
  /** Raw JSON text, validated on save. */
  webhookHeaders: string;
  visibility: FormVisibility;
  successRedirectUrl: string;
  thankYouMessage: string;
  responseRetentionDays: number;
  acceptingResponses: boolean;
  notificationEmail: string;
  formStyle: FormStyle;
}

/** What the public form page receives (never the owner's secrets). */
export interface PublicForm {
  id: string;
  title: string;
  pages: FormPage[];
  acceptingResponses: boolean;
  thankYouMessage: string;
  successRedirectUrl: string;
  formStyle: FormStyle;
  /** True when the owner opened the draft with `?preview=1`. */
  isPreview: boolean;
  /** Which published version this is. Sent back with the answers. */
  version?: number;
}

/** A file someone sent as an answer. */
export interface FileAnswer {
  kind: "file";
  /** Set once the file is on the server. Missing in browser-only mode. */
  id?: string;
  name: string;
  size: number;
  type: string;
}

export type AnswerValue = string | number | string[] | FileAnswer | null;

export interface FormResponse {
  id: string;
  formId: string;
  submittedAt: number;
  answers: Record<string, AnswerValue>;
  /** Seconds from first view to submit, when known. */
  durationSec?: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  provider: "password" | "google";
  createdAt: number;
}

export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  text: string;
  status: "done" | "streaming" | "error";
  createdAt: number;
}

/** Structured edits the assistant can ask the editor to apply. */
export type ChatAction = {
  type: "addField";
  fieldType: import("@/lib/form/factories").AddableFieldType;
};

export type ChatStreamEvent =
  | { type: "text"; delta: string }
  | { type: "action"; action: ChatAction }
  | { type: "done"; creditsRemaining: number };

export class ServiceError extends Error {
  constructor(
    message: string,
    public code:
      | "not_found"
      | "forbidden"
      | "invalid"
      | "unauthenticated"
      | "conflict"
      | "unavailable",
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

export type AssetKind = "image" | "video" | "document" | "other";

/**
 * A reusable file in the workspace library. Locally, small images keep a
 * data URL so they can be previewed and used in forms, and everything else is
 * metadata. With the server, every file is stored and `url` is its address.
 */
export interface Asset {
  id: string;
  ownerId: string;
  name: string;
  kind: AssetKind;
  mimeType: string;
  size: number;
  /** Usable URL (data URL locally, R2 URL later). Null when not stored. */
  url: string | null;
  createdAt: number;
}

export type PersonRole = "owner" | "editor" | "viewer" | "contact";

export type PersonStatus = "active" | "invited";

/** A collaborator or contact in the workspace. */
export interface Person {
  id: string;
  name: string;
  email: string;
  role: PersonRole;
  status: PersonStatus;
  /** True for the signed-in user (the workspace owner). */
  isYou: boolean;
  addedAt: number;
}
