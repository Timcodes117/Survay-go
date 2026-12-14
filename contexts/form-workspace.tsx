"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useApp } from "@/contexts/app";
import { api, errorMessage, type FormRecord } from "@/lib/services";

export type SaveState = "idle" | "pending" | "saving" | "saved" | "error";

export interface FormMeta {
  id: string;
  title: string;
  status: FormRecord["status"];
  publishedAt: number | null;
  updatedAt: number;
  hasUnpublishedChanges: boolean;
}

interface FormWorkspaceValue {
  formId: string;
  loadState: "loading" | "ready" | "error";
  loadError: string | null;
  meta: FormMeta | null;
  saveState: SaveState;
  saveError: string | null;
  rename: (title: string) => Promise<void>;
  publish: () => Promise<void>;
  unpublish: () => Promise<void>;
  saveNow: () => Promise<void>;
  reload: () => void;
}

const FormWorkspaceContext = createContext<FormWorkspaceValue | null>(null);

const AUTOSAVE_DELAY_MS = 800;

/** Window event fired after a form's title changes. */
export const FORMS_CHANGED_EVENT = "survay:forms-changed";

const toMeta = (form: FormRecord): FormMeta => ({
  id: form.id,
  title: form.title,
  status: form.status,
  publishedAt: form.publishedAt,
  updatedAt: form.updatedAt,
  hasUnpublishedChanges:
    form.status === "published" &&
    JSON.stringify(form.publishedPages) !== JSON.stringify(form.pages),
});

/**
 * Loads one form into the editor store, autosaves edits back through the
 * service layer, and exposes title/publish actions to every form tab.
 */
export function FormWorkspaceProvider({
  formId,
  children,
}: {
  formId: string;
  children: ReactNode;
}) {
  const loadFormPages = useApp((s) => s.loadFormPages);
  const [loadState, setLoadState] =
    useState<FormWorkspaceValue["loadState"]>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [meta, setMeta] = useState<FormMeta | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const loadedRef = useRef(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadedRef.current = false;
    setLoadState("loading");
    setLoadError(null);
    void reloadKey;
    api.forms
      .get(formId)
      .then((form) => {
        if (cancelled) return;
        loadFormPages(form.pages, { comments: form.comments });
        setMeta(toMeta(form));
        setSaveState("idle");
        setLoadState("ready");
        loadedRef.current = true;
      })
      .catch((error) => {
        if (cancelled) return;
        setLoadError(errorMessage(error));
        setLoadState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [formId, loadFormPages, reloadKey]);

  const saveNow = useCallback(async () => {
    if (!loadedRef.current) return;
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    const { formPages, elementCommentsByElementId } = useApp.getState();
    setSaveState("saving");
    try {
      const form = await api.forms.update(formId, {
        pages: formPages,
        comments: elementCommentsByElementId,
      });
      setMeta(toMeta(form));
      setSaveState("saved");
      setSaveError(null);
    } catch (error) {
      setSaveState("error");
      setSaveError(errorMessage(error));
    }
  }, [formId]);

  // Debounced autosave whenever the form or its comments change.
  useEffect(() => {
    const unsubscribe = useApp.subscribe((state, prev) => {
      if (!loadedRef.current) return;
      if (
        state.formPages === prev.formPages &&
        state.elementCommentsByElementId === prev.elementCommentsByElementId
      ) {
        return;
      }
      setSaveState("pending");
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        void saveNow();
      }, AUTOSAVE_DELAY_MS);
    });
    return () => {
      unsubscribe();
      // Flush a pending save when leaving the form.
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
        void saveNow();
      }
    };
  }, [saveNow]);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (saveState !== "pending" && saveState !== "saving") return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  const rename = useCallback(
    async (title: string) => {
      const form = await api.forms.update(formId, { title });
      setMeta(toMeta(form));
      // Lets lists elsewhere on screen (the sidebar's recent forms) refresh.
      window.dispatchEvent(new Event(FORMS_CHANGED_EVENT));
    },
    [formId],
  );

  const publish = useCallback(async () => {
    await saveNow();
    const form = await api.forms.publish(formId);
    setMeta(toMeta(form));
  }, [formId, saveNow]);

  const unpublish = useCallback(async () => {
    const form = await api.forms.unpublish(formId);
    setMeta(toMeta(form));
  }, [formId]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const value = useMemo(
    () => ({
      formId,
      loadState,
      loadError,
      meta,
      saveState,
      saveError,
      rename,
      publish,
      unpublish,
      saveNow,
      reload,
    }),
    [
      formId,
      loadState,
      loadError,
      meta,
      saveState,
      saveError,
      rename,
      publish,
      unpublish,
      saveNow,
      reload,
    ],
  );

  return (
    <FormWorkspaceContext.Provider value={value}>
      {children}
    </FormWorkspaceContext.Provider>
  );
}

export function useFormWorkspace() {
  const context = useContext(FormWorkspaceContext);
  if (!context) {
    throw new Error("useFormWorkspace must be used inside a form route");
  }
  return context;
}
