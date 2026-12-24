import type { FormPage } from "@/lib/types";
import type { ElementComment } from "@/lib/types/element-comment";

/**
 * Data contracts shared by the UI and the service layer. The future
 * Cloudflare API (Workers + D1) should return these shapes so the UI does
 * not change when the local implementations are swapped out.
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
  /** When the signed-in person last opened it. Null if never. */
  openedAt: number | null;
}

/** The numbers across the top of the dashboard. */
export interface WorkspaceStats {
  liveForms: number;
  responsesThisWeek: number;
  /** 0 to 1. Null until someone has started a form. */
  completionRate: number | null;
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
}

/** Uploaded files are stored as metadata until R2 uploads exist. */
export interface FileAnswer {
  kind: "file";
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

/** A device the account is signed in on. */
export interface AuthSession {
  id: string;
  /** "This computer", "Phone". */
  device: string;
  /** "Chrome on Mac". */
  client: string;
  lastActiveAt: number;
  current: boolean;
}

/** Account-wide choices. Theme and reduced motion stay on the device. */
export interface UserPreferences {
  defaultFormStyle: FormStyle;
  /** How often to email a summary of new responses. */
  responseSummary: "daily" | "weekly" | "off";
  emailComments: boolean;
  emailDeliveryProblems: boolean;
}

export type NotificationKind = "responses" | "comment" | "webhook" | "invite";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  /** Bold lead-in: "14 new responses", "Grace". */
  lead: string;
  /** Rest of the sentence: "on Event sign-up". */
  text: string;
  /** Page to open, inside the app. */
  href: string;
  createdAt: number;
  read: boolean;
}

export interface SearchResults {
  forms: Array<{
    id: string;
    title: string;
    status: FormStatus;
    responseCount: number;
  }>;
  questions: Array<{
    id: string;
    formId: string;
    formTitle: string;
    title: string;
    type: string;
  }>;
  assets: Array<{ id: string; name: string; size: number }>;
  people: Array<{ id: string; name: string; email: string }>;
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
 * data URL so they can be previewed and used in forms; everything else is
 * metadata until R2 uploads exist (then `url` is the R2 public URL).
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
  /** Pixel size of images, when known. */
  width?: number;
  height?: number;
  createdAt: number;
}

/** A form that shows an asset. */
export interface AssetUse {
  formId: string;
  title: string;
  status: FormStatus;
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

/** Shown to someone who opens an invite link. */
export interface WorkspaceInvite {
  inviterName: string;
  name: string;
  email: string;
  role: Exclude<PersonRole, "contact">;
}
