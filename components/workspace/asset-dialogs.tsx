"use client";

import { Loader2 } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusChip } from "@/components/ui/chip";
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
import { plural } from "@/lib/format";
import { type Asset, type AssetUse, api, errorMessage } from "@/lib/services";

export function AddLinkDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (asset: Asset) => void;
}) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setUrl("");
    setName("");
    setError(null);
  }, [open]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      onAdded(await api.assets.addFromUrl({ url, name }));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="contents">
          <DialogHeader>
            <DialogTitle>Add from a link</DialogTitle>
            <DialogDescription>
              Paste the address of an image, video or document that’s already
              online.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="File address" error={error}>
              <Input
                autoFocus
                type="url"
                placeholder="https://"
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setError(null);
                }}
              />
            </Field>
            <Field label="Name" optional>
              <Input
                placeholder="Banner"
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !url.trim() || !!error}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              Add link
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RenameAssetDialog({
  asset,
  onClose,
  onRenamed,
}: {
  asset: Asset | null;
  onClose: () => void;
  onRenamed: (asset: Asset) => void;
}) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!asset) return;
    setName(asset.name);
    setError(null);
  }, [asset]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!asset) return;
    setSaving(true);
    setError(null);
    try {
      onRenamed(await api.assets.rename(asset.id, name));
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!asset} onOpenChange={(next) => !next && onClose()}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-[440px]">
        <form onSubmit={submit} className="contents">
          <DialogHeader>
            <DialogTitle>Rename file</DialogTitle>
          </DialogHeader>
          <Field label="Name" error={error}>
            <Input
              autoFocus
              maxLength={120}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              Save name
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Lists the forms that use the file before it goes. */
export function DeleteAssetDialog({
  asset,
  onClose,
  onDeleted,
}: {
  asset: Asset | null;
  onClose: () => void;
  onDeleted: (asset: Asset) => void;
}) {
  const [target, setTarget] = useState<{
    asset: Asset;
    uses: AssetUse[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!asset) return;
    let cancelled = false;
    setError(null);
    const show = (uses: AssetUse[]) => {
      if (!cancelled) setTarget({ asset, uses });
    };
    api.assets.usage(asset.id).then(show, () => show([]));
    return () => {
      cancelled = true;
    };
  }, [asset]);

  const remove = async () => {
    if (!asset) return;
    setBusy(true);
    setError(null);
    try {
      await api.assets.remove(asset.id);
      onDeleted(asset);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const uses = target?.uses ?? [];
  return (
    <Dialog
      open={!!asset && target?.asset === asset}
      onOpenChange={(next) => !next && onClose()}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="break-words">
            Delete {target?.asset.name}?
          </DialogTitle>
          <DialogDescription>
            {uses.length
              ? `It’s used in ${plural(uses.length, "form")}. Those spots will show an empty image until you pick another.`
              : "No form uses it. You can’t undo this."}
          </DialogDescription>
        </DialogHeader>
        {uses.length ? (
          <ul className="max-h-60 overflow-y-auto rounded-[14px] bg-muted px-3.5 py-1.5 text-sm">
            {uses.map((use) => (
              <li
                key={use.formId}
                className="flex min-h-[42px] items-center justify-between gap-3"
              >
                <span className="truncate">{use.title}</span>
                <StatusChip status={use.status} />
              </li>
            ))}
          </ul>
        ) : null}
        <FieldError className="mt-0">{error}</FieldError>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={() => void remove()}
          >
            {busy ? <Loader2 className="animate-spin" /> : null}
            {uses.length ? "Delete anyway" : "Delete file"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
