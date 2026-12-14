"use client";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Save,
  Trash2,
  Webhook,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorState } from "@/components/dashboard/forms-list";
import { FormStylePicker } from "@/components/inspector/form-overview-panel";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFormWorkspace } from "@/contexts/form-workspace";
import {
  api,
  errorMessage,
  type FormSettings,
  type FormVisibility,
} from "@/lib/services";
import { validateSettings } from "@/lib/services/settings";

type SettingsErrors = Partial<Record<keyof FormSettings, string>>;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

function SettingsSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

export default function SettingsPage() {
  const { formId, meta } = useFormWorkspace();
  const router = useRouter();
  const [saved, setSaved] = useState<FormSettings | null>(null);
  const [draft, setDraft] = useState<FormSettings | null>(null);
  const [retentionText, setRetentionText] = useState("90");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isVerifyingWebhook, setIsVerifyingWebhook] = useState(false);
  const [webhookResult, setWebhookResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = () => {
    setLoadError(null);
    api.settings.get(formId).then(
      (settings) => {
        setSaved(settings);
        setDraft(settings);
        setRetentionText(String(settings.responseRetentionDays));
      },
      (error) => setLoadError(errorMessage(error)),
    );
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: load once per form
  useEffect(load, [formId]);

  if (loadError) {
    return (
      <div className="w-full max-w-[760px] mx-auto p-6">
        <ErrorState message={loadError} onRetry={load} />
      </div>
    );
  }
  if (!draft || !saved) {
    return (
      <div className="w-full max-w-[760px] mx-auto p-6">
        <SettingsSkeleton />
      </div>
    );
  }

  const candidate: FormSettings = {
    ...draft,
    responseRetentionDays: Number(retentionText),
  };
  const isDirty = JSON.stringify(candidate) !== JSON.stringify(saved);

  const update = <K extends keyof FormSettings>(
    key: K,
    value: FormSettings[K],
  ) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setSaveStatus(null);
  };

  const webhookUrl = draft.webhookUrl;
  const webhookSecret = draft.webhookSecret;
  const isWebhookConnected = Boolean(saved.webhookUrl.trim());

  const handleVerifyWebhook = async () => {
    if (!webhookUrl || !webhookSecret) return;
    setIsVerifyingWebhook(true);
    setWebhookResult(null);
    try {
      setWebhookResult(await api.settings.testWebhook(candidate));
    } catch (error) {
      setWebhookResult({ ok: false, message: errorMessage(error) });
    } finally {
      setIsVerifyingWebhook(false);
    }
  };

  const handleSave = async () => {
    const nextErrors = validateSettings(candidate);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setSaveStatus({ ok: false, message: "Fix the highlighted fields." });
      return;
    }
    setSaving(true);
    setSaveStatus(null);
    try {
      const next = await api.settings.save(formId, candidate);
      setSaved(next);
      setDraft(next);
      setSaveStatus({ ok: true, message: "Settings saved" });
    } catch (error) {
      setSaveStatus({ ok: false, message: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.forms.remove(formId);
      router.replace("/dashboard");
    } catch (error) {
      setSaveStatus({ ok: false, message: errorMessage(error) });
      setDeleting(false);
    }
  };

  return (
    <div className="w-full max-w-[900px] mx-auto p-4 sm:p-6 min-h-full flex flex-1">
      <ScrollArea
        className="h-full w-full pr-2"
        // Radix sizes its content as a table, which lets wide children push
        // the page past a phone screen. Block layout keeps it to the width.
        viewportClassName="[&>div]:!block"
      >
        <div className="w-full max-w-[760px] mx-auto space-y-5 pb-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-2xl font-semibold tracking-tight">Settings</h2>
            <p className="text-sm text-muted-foreground">
              Configure webhook delivery and form submission behavior.
            </p>
          </div>

          <section className="space-y-3 py-2">
            <div className="space-y-1">
              <h3 className="text-base font-medium">Form style</h3>
              <p className="text-sm text-muted-foreground">
                How respondents move through the form. Your questions stay the
                same.
              </p>
            </div>
            <FormStylePicker
              value={draft.formStyle}
              onChange={(value) => update("formStyle", value)}
            />
          </section>

          <Collapsible className="my-2 ">
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-auto w-full justify-between gap-3 whitespace-normal px-0 hover:bg-transparent"
              >
                <div className="min-w-0 space-y-1 text-left">
                  <div className="flex items-center gap-2">
                    <Webhook size={16} />
                    <h3 className="text-base font-medium">Outgoing Webhooks</h3>
                    <span
                      className={
                        isWebhookConnected
                          ? "inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700 dark:bg-rose-900/40 dark:text-rose-300"
                      }
                    >
                      {isWebhookConnected ? "Connected" : "Not connected"}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Send each new form response to your own API endpoint using
                    an HTTP POST request.
                  </p>
                </div>
                <ChevronDown
                  size={16}
                  className="shrink-0 text-muted-foreground"
                />
              </Button>
            </CollapsibleTrigger>

            <CollapsibleContent className="space-y-5 px-6 pt-10">
              {/* <Alert className="py-2">
                {webhookUrl ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                <AlertTitle>{webhookUrl ? "Endpoint configured" : "Add your endpoint URL"}</AlertTitle>
                <AlertDescription>
                  {webhookUrl
                    ? "Responses will be delivered as JSON payloads to your API."
                    : "Configure a webhook URL to enable automated response forwarding."}
                </AlertDescription>
              </Alert> */}

              <div className="space-y-2">
                <Label htmlFor="webhook-url">Webhook Endpoint URL</Label>
                <Input
                  id="webhook-url"
                  type="url"
                  placeholder="https://api.yourdomain.com/webhooks/form-responses"
                  value={webhookUrl}
                  onChange={(event) => update("webhookUrl", event.target.value)}
                  aria-invalid={errors.webhookUrl ? true : undefined}
                />
                <FieldError message={errors.webhookUrl} />
                <p className="text-xs text-muted-foreground">
                  We will send `application/json` payloads for each successful
                  submission.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="webhook-secret">Signing Secret</Label>
                <Input
                  id="webhook-secret"
                  type="password"
                  placeholder="Required for signed webhook delivery"
                  value={webhookSecret}
                  onChange={(event) =>
                    update("webhookSecret", event.target.value)
                  }
                  aria-invalid={errors.webhookSecret ? true : undefined}
                />
                <FieldError message={errors.webhookSecret} />
                <p className="text-xs text-muted-foreground">
                  Important: your endpoint should verify this signature for
                  every webhook request.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="custom-headers">
                  Custom Headers (optional JSON)
                </Label>
                <Textarea
                  id="custom-headers"
                  rows={4}
                  value={draft.webhookHeaders}
                  onChange={(event) =>
                    update("webhookHeaders", event.target.value)
                  }
                  aria-invalid={errors.webhookHeaders ? true : undefined}
                  className="font-mono text-xs"
                />
                <FieldError message={errors.webhookHeaders} />
              </div>

              <div className="flex items-center justify-end gap-3">
                {webhookResult ? (
                  <output
                    className={`flex items-center gap-1 text-xs ${webhookResult.ok ? "text-emerald-600" : "text-destructive"}`}
                  >
                    {webhookResult.ok ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <AlertCircle className="size-3.5" />
                    )}
                    {webhookResult.message}
                  </output>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={handleVerifyWebhook}
                  disabled={!webhookUrl || !webhookSecret || isVerifyingWebhook}
                >
                  {isVerifyingWebhook ? "Verifying..." : "Verify webhook"}
                </Button>
              </div>
            </CollapsibleContent>
          </Collapsible>

          <hr className="my-4" />

          <div className="p-6 space-y-4">
            <h3 className="text-base font-medium">Submission Defaults</h3>
            <p className="text-sm text-muted-foreground">
              Basic behavior applied after a user submits your form.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <Label htmlFor="visibility">Visibility</Label>
                <Select
                  value={draft.visibility}
                  onValueChange={(value) =>
                    update("visibility", value as FormVisibility)
                  }
                >
                  <SelectTrigger id="visibility">
                    <SelectValue placeholder="Select visibility" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="only-me">Only me</SelectItem>
                    <SelectItem value="everyone">Everyone</SelectItem>
                    <SelectItem value="contacts">Contacts</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {draft.visibility === "only-me"
                    ? "Only you can open the form while signed in."
                    : draft.visibility === "everyone"
                      ? "Anyone with the link can respond."
                      : "Only people in your contacts can respond. "}
                  {draft.visibility === "contacts" ? (
                    <Link
                      href="/dashboard/people"
                      className="underline underline-offset-2"
                    >
                      Manage contacts
                    </Link>
                  ) : null}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="redirect-url">Success Redirect URL</Label>
                <Input
                  id="redirect-url"
                  type="url"
                  placeholder="https://yourdomain.com/thank-you"
                  value={draft.successRedirectUrl}
                  onChange={(event) =>
                    update("successRedirectUrl", event.target.value)
                  }
                  aria-invalid={errors.successRedirectUrl ? true : undefined}
                />
                <FieldError message={errors.successRedirectUrl} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="retention-days">
                  Response Retention (days)
                </Label>
                <Input
                  id="retention-days"
                  type="number"
                  min={1}
                  max={3650}
                  value={retentionText}
                  onChange={(event) => {
                    setRetentionText(event.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      responseRetentionDays: undefined,
                    }));
                  }}
                  aria-invalid={errors.responseRetentionDays ? true : undefined}
                />
                <FieldError message={errors.responseRetentionDays} />
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
                <div>
                  <Label htmlFor="accepting-responses">
                    Accepting responses
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Turn off to close the form without unpublishing it.
                  </p>
                </div>
                <Switch
                  id="accepting-responses"
                  checked={draft.acceptingResponses}
                  onCheckedChange={(checked) =>
                    update("acceptingResponses", checked)
                  }
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="thank-you-message">Thank-you message</Label>
                <Textarea
                  id="thank-you-message"
                  rows={3}
                  value={draft.thankYouMessage}
                  maxLength={500}
                  onChange={(event) =>
                    update("thankYouMessage", event.target.value)
                  }
                />
              </div>
            </div>
          </div>

          <div className="sticky bottom-0 flex items-center justify-end gap-3 bg-background/90 py-3 backdrop-blur">
            {saveStatus ? (
              <output
                className={`text-sm ${saveStatus.ok ? "text-muted-foreground" : "text-destructive"}`}
              >
                {saveStatus.message}
              </output>
            ) : isDirty ? (
              <p className="text-sm text-muted-foreground">Unsaved changes</p>
            ) : null}
            {isDirty ? (
              <Button
                variant="ghost"
                className="rounded-full"
                onClick={() => {
                  setDraft(saved);
                  setRetentionText(String(saved.responseRetentionDays));
                  setErrors({});
                  setSaveStatus(null);
                }}
                disabled={saving}
              >
                Discard
              </Button>
            ) : null}
            <Button
              className="rounded-full !text-white"
              onClick={handleSave}
              disabled={saving || !isDirty}
            >
              {saving ? (
                <Loader2 className="animate-spin" size={15} />
              ) : saveStatus?.ok && !isDirty ? (
                <Check size={15} />
              ) : (
                <Save size={15} />
              )}
              Save settings
            </Button>
          </div>

          <hr className="my-4" />

          <div className="space-y-3 rounded-xl border border-destructive/30 p-6">
            <h3 className="text-base font-medium">Delete this form</h3>
            <p className="text-sm text-muted-foreground">
              Permanently delete “{meta?.title}”, its responses and settings.
            </p>
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="destructive"
                  className="rounded-full"
                  onClick={handleDelete}
                  disabled={deleting}
                >
                  {deleting ? (
                    <Loader2 className="animate-spin" size={15} />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  Yes, delete it
                </Button>
                <Button
                  variant="ghost"
                  className="rounded-full"
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                className="rounded-full text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={15} /> Delete form
              </Button>
            )}
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
