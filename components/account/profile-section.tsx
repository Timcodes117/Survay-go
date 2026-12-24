"use client";

import { Download, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useId, useRef, useState } from "react";
import { SettingsCard } from "@/components/account/parts";
import { PersonAvatar } from "@/components/person-avatar";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/auth";
import { showToast } from "@/contexts/toast";
import { squarePhoto } from "@/lib/avatar";
import { downloadFile } from "@/lib/form/responses-export";
import { plural } from "@/lib/format";
import { api, errorMessage } from "@/lib/services";

export function ProfileSection() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  if (!user) return null;

  const dirty = name !== user.name;

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setNameError(null);
    try {
      const next = await updateProfile({ name });
      setName(next.name);
      showToast("Profile saved");
    } catch (error) {
      setNameError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const setPhoto = async (work: () => Promise<string | null>) => {
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      await updateProfile({ avatarUrl: await work() });
    } catch (error) {
      setPhotoError(errorMessage(error));
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <>
      <form
        onSubmit={save}
        noValidate
        className="flex flex-col max-sm:flex-1 sm:contents"
      >
        <SettingsCard
          title={<span className="max-sm:hidden">Profile</span>}
          className="flex flex-col max-sm:flex-1 max-sm:border-0 max-sm:p-1"
        >
          <div className="flex items-center gap-3.5 sm:mt-[18px]">
            <PersonAvatar
              name={user.name}
              src={user.avatarUrl}
              you
              className="size-16 text-[22px]"
            />
            <Button
              variant="outline"
              className="max-sm:h-11"
              disabled={photoBusy}
              onClick={() => fileRef.current?.click()}
              type="button"
            >
              {photoBusy ? <Loader2 className="animate-spin" /> : null}
              {photoBusy
                ? "Uploading photo"
                : user.avatarUrl
                  ? "Change photo"
                  : "Upload photo"}
            </Button>
            {user.avatarUrl && !photoBusy ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => void setPhoto(async () => null)}
              >
                Remove
              </Button>
            ) : null}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void setPhoto(() => squarePhoto(file));
              }}
            />
          </div>
          <FieldError>{photoError}</FieldError>
          <div className="mt-5 grid items-start gap-4 sm:grid-cols-2">
            <Field
              label="Name"
              error={name.trim() ? nameError : "Your name can’t be empty."}
            >
              <Input
                value={name}
                maxLength={80}
                autoComplete="name"
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <Field label="Email">
              <Input
                type="email"
                value={user.email}
                readOnly
                className="text-muted-foreground"
              />
            </Field>
          </div>
          <div className="mt-[18px] flex items-center justify-end gap-3 max-sm:mt-auto max-sm:gap-2 max-sm:pt-8 max-sm:[&>button]:h-[50px]">
            {dirty ? (
              <>
                <span className="text-[13px] text-muted-foreground max-sm:hidden">
                  Unsaved changes
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  className="max-sm:flex-1 max-sm:bg-muted"
                  onClick={() => setName(user.name)}
                >
                  Discard
                </Button>
              </>
            ) : null}
            <Button
              type="submit"
              className="max-sm:flex-2"
              disabled={!dirty || !name.trim() || saving}
            >
              {saving ? <Loader2 className="animate-spin" /> : null}
              Save changes
            </Button>
          </div>
        </SettingsCard>
      </form>
      <SettingsCard
        title="Delete account"
        description="Closes your workspace and deletes every form and response."
      >
        <div className="mt-2 flex justify-end">
          <Button
            variant="outline"
            className="text-destructive"
            onClick={() => setDeleting(true)}
          >
            Delete account
          </Button>
        </div>
      </SettingsCard>
      <DeleteAccountDialog open={deleting} onClose={() => setDeleting(false)} />
    </>
  );
}

const CONFIRM = "delete my account";

const countEverything = async () => {
  const forms = await api.forms.list();
  return {
    forms: forms.length,
    responses: forms.reduce((sum, form) => sum + form.responseCount, 0),
  };
};

/** Every form with its answers, as one JSON file. */
async function exportEverything() {
  const forms = await api.forms.list();
  const data = await Promise.all(
    forms.map(async ({ id }) => {
      const [form, responses] = await Promise.all([
        api.forms.get(id),
        api.responses.list(id),
      ]);
      return { ...form, responses };
    }),
  );
  downloadFile(
    "survay-go-export.json",
    JSON.stringify(data, null, 2),
    "application/json",
  );
}

function DeleteAccountDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputId = useId();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState<{
    forms: number;
    responses: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setTyped("");
    setError(null);
    countEverything().then(setCounts, () => setCounts(null));
  }, [open]);

  const run = async (what: "export" | "delete", work: () => Promise<void>) => {
    setBusy(what);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const matches = typed.trim().toLowerCase() === CONFIRM;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-[480px]">
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            if (!matches) return;
            void run("delete", async () => {
              await api.auth.deleteAccount();
              router.replace("/auth/deleted");
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              {counts
                ? `${plural(counts.forms, "form")} and ${plural(counts.responses, "response")}`
                : "Your forms and responses"}{" "}
              will be gone for good, and live links stop working today.
            </DialogDescription>
          </DialogHeader>
          <Banner
            icon={Download}
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!!busy}
                onClick={() => void run("export", exportEverything)}
              >
                {busy === "export" ? (
                  <Loader2 className="animate-spin" />
                ) : null}
                Export everything
              </Button>
            }
          >
            Take your data with you
          </Banner>
          <div>
            <label htmlFor={inputId} className="text-sm">
              Type <b className="font-semibold">{CONFIRM}</b> to confirm
            </label>
            <Input
              id={inputId}
              className="mt-2"
              autoComplete="off"
              autoCapitalize="none"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
            <FieldError>{error}</FieldError>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Keep my account
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!matches || !!busy}
            >
              {busy === "delete" ? <Loader2 className="animate-spin" /> : null}
              Delete account
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
