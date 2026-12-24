import {
  DEFAULT_SETTINGS,
  isHttpUrl,
  validateSettings,
} from "@/lib/form/settings-rules";
import { localAuthService } from "./auth";
import { delay, readJson, removeKey, writeJson } from "./storage";
import { type FormSettings, ServiceError } from "./types";

export { DEFAULT_SETTINGS, validateSettings };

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

const key = (formId: string) => `settings:${formId}`;

export const readSettings = (formId: string): FormSettings => ({
  ...DEFAULT_SETTINGS,
  ...readJson<Partial<FormSettings>>(key(formId), {}),
});

export const removeSettingsFor = (formId: string) => removeKey(key(formId));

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
