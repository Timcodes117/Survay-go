import type { FormSettings } from "@/lib/services/types";

/** Defaults and checks shared by the settings screen and the server. */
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

export const isHttpUrl = (value: string) => {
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
