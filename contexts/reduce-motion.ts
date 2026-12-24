import { create } from "zustand";

const KEY = "survay-go:reduce-motion";

interface ReduceMotionState {
  /** True when the person turned animations off in their preferences. */
  on: boolean;
  load: () => void;
  set: (on: boolean) => void;
}

const apply = (on: boolean) => {
  document.documentElement.dataset.reduceMotion = String(on);
};

/** Device setting, like the theme. System-wide reduced motion also applies. */
export const useReduceMotion = create<ReduceMotionState>((set) => ({
  on: false,
  load: () => {
    const on = window.localStorage.getItem(KEY) === "true";
    apply(on);
    set({ on });
  },
  set: (on) => {
    window.localStorage.setItem(KEY, String(on));
    apply(on);
    set({ on });
  },
}));
