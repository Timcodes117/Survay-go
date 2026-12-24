import { localAuthService } from "./auth";
import { delay, readJson, removeKey, writeJson } from "./storage";
import { type FormSettings, ServiceError } from "./types";

export interface SettingsService {
  get(formId: string): Promise<FormSettings>;
  /** Changes a few settings without touching the rest. */
  update(formId: string, patch: Partial<FormSettings>): Promise<FormSettings>;
  save(formId: string, settings: FormSettings): Promise<FormSettings>;
  /** Sends a signed test event to the webhook endpoint. */
  testWebhook(
    settings: FormSettings,
  ): Promise<{ ok: boolean; message: string }>;
}

export const DEFAULT_SETTINGS: FormSettings = {
  webhookUrl: "",
  webhookSecret: "",
  webhookHeaders: '{\n  "x-source": "survay-go"\n}',
  visibility: "only-me",
  successRedirectUrl: "",
  thankYouMessage: "Thanks! Your response has been recorded.",
  responseRetentionDays: 90,
  acceptingResponses: true,
  notificationEmail: "",
  formStyle: "sections",
};

const key = (formId: string) => `settings:${formId}`;

export const readSettings = (formId: string): FormSettings => ({
  ...DEFAULT_SETTINGS,
  ...readJson<Partial<FormSettings>>(key(formId), {}),
});

export const writeSettings = (formId: string, patch: Partial<FormSettings>) =>
  writeJson(key(formId), { ...readSettings(formId), ...patch });

export const removeSettingsFor = (formId: string) => removeKey(key(formId));

const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns field-keyed error messages; empty when valid. */
export function validateSettings(
  settings: FormSettings,
): Partial<Record<keyof FormSettings, string>> {
  const errors: Partial<Record<keyof FormSettings, string>> = {};
  if (settings.webhookUrl.trim() && !isHttpUrl(settings.webhookUrl.trim())) {
    errors.webhookUrl = "Enter a full URL starting with https://";
  }
  if (settings.webhookUrl.trim() && !settings.webhookSecret.trim()) {
    errors.webhookSecret = "A signing secret is required for webhooks.";
  }
  if (settings.webhookHeaders.trim()) {
    try {
      const parsed = JSON.parse(settings.webhookHeaders);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        errors.webhookHeaders = "Headers must be a JSON object.";
      } else if (
        Object.values(parsed).some((value) => typeof value !== "string")
      ) {
        errors.webhookHeaders = "Header values must be strings.";
      }
    } catch {
      errors.webhookHeaders = "This isn't valid JSON.";
    }
  }
  if (
    settings.successRedirectUrl.trim() &&
    !isHttpUrl(settings.successRedirectUrl.trim())
  ) {
    errors.successRedirectUrl = "Enter a full URL starting with https://";
  }
  if (
    !Number.isInteger(settings.responseRetentionDays) ||
    settings.responseRetentionDays < 1 ||
    settings.responseRetentionDays > 3650
  ) {
    errors.responseRetentionDays = "Use a whole number from 1 to 3650.";
  }
  if (
    settings.notificationEmail.trim() &&
    !EMAIL_RE.test(settings.notificationEmail.trim())
  ) {
    errors.notificationEmail = "Enter a valid email address.";
  }
  return errors;
}

export const localSettingsService: SettingsService = {
  async get(formId) {
    await delay();
    return readSettings(formId);
  },

  async update(formId, patch) {
    return this.save(formId, { ...readSettings(formId), ...patch });
  },

  async save(formId, settings) {
    await delay(250);
    if (!(await localAuthService.getCurrentUser())) {
      throw new ServiceError("Please log in again.", "unauthenticated");
    }
    const errors = validateSettings(settings);
    const first = Object.values(errors)[0];
    if (first) throw new ServiceError(first, "invalid");
    const next: FormSettings = {
      ...settings,
      webhookUrl: settings.webhookUrl.trim(),
      successRedirectUrl: settings.successRedirectUrl.trim(),
      notificationEmail: settings.notificationEmail.trim(),
    };
    writeJson(key(formId), next);
    return next;
  },

  async testWebhook(settings) {
    await delay(900);
    // The browser can't sign or POST cross-origin safely; the Worker will.
    if (!isHttpUrl(settings.webhookUrl.trim())) {
      return { ok: false, message: "The endpoint URL isn't valid." };
    }
    if (!settings.webhookSecret.trim()) {
      return { ok: false, message: "Add a signing secret first." };
    }
    return {
      ok: true,
      message:
        "Settings look valid. Test deliveries will be sent once the backend is connected.",
    };
  },
};
