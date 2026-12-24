import type { LucideIcon } from "lucide-react";
import { create } from "zustand";

export interface Toast {
  id: number;
  message: string;
  icon?: LucideIcon;
  action?: { label: string; onClick: () => void };
}

interface ToastState {
  toast: Toast | null;
  show: (toast: Omit<Toast, "id">) => void;
  dismiss: (id?: number) => void;
}

const PLAIN_MS = 5_000;
/** Long enough to notice and press Undo. */
const ACTION_MS = 10_000;

let nextId = 1;
let timer: ReturnType<typeof setTimeout> | undefined;

/** One quick message at a time; a new one replaces the last. */
export const useToast = create<ToastState>((set, get) => ({
  toast: null,
  show: (input) => {
    const toast = { ...input, id: nextId++ };
    clearTimeout(timer);
    set({ toast });
    timer = setTimeout(
      () => get().dismiss(toast.id),
      input.action ? ACTION_MS : PLAIN_MS,
    );
  },
  dismiss: (id) =>
    set((state) =>
      id === undefined || state.toast?.id === id ? { toast: null } : state,
    ),
}));

export const showToast = (
  message: string,
  options: Omit<Toast, "id" | "message"> = {},
) => useToast.getState().show({ message, ...options });
