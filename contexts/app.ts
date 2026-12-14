import type { SetStateAction } from "react";
import { create } from "zustand";
import { SAMPLE_FORM_PAGES } from "@/lib/form/sample-form";
import {
  type FormField,
  type FormPage,
  type ValidationIssue,
  validateAndNormalizeForm,
} from "@/lib/types";
import {
  createElementComment,
  type ElementComment,
} from "@/lib/types/element-comment";

export type CursorMode = "pan" | "select";
export type RightPanelTab = "properties" | "ai";

interface AppState {
  zoom: number;
  formPages: FormPage[];
  pastFormPages: FormPage[][];
  futureFormPages: FormPage[][];
  currentPageId: string | null;
  /** When set, editor scrolls this page into view then clears via `consumeCanvasScrollTarget`. */
  canvasScrollTargetPageId: string | null;
  /** Incremented on explicit page focus so the sidebar can sync without reacting to scroll-driven `currentPageId` updates. */
  pageFocusGeneration: number;
  cursorMode: CursorMode;
  selectedElementId: string | null;
  rightPanelTab: RightPanelTab;
  /** Below the lg breakpoint the right panel is a slide-over; this opens it. */
  mobilePanelOpen: boolean;
  validationErrors: ValidationIssue[];
  validationWarnings: ValidationIssue[];
  canUndo: boolean;
  canRedo: boolean;
  /** When true, clicking an element sets comment target instead of opening the inspector. */
  commentPlacementActive: boolean;
  /** Element the user picked while comment mode is on (shows comment anchor). */
  commentTargetElementId: string | null;
  /** Which element's comment dropdown is open (if any). */
  commentPopoverElementId: string | null;
  /** Collaboration metadata: comments keyed by element id (not part of form schema / undo). */
  elementCommentsByElementId: Record<string, ElementComment[]>;
}

interface AppActions {
  setZoom: (zoom: number) => void;
  /** Apply an edit to the form. Pushes an undo step only when the form actually changes. */
  setFormPages: (updater: SetStateAction<FormPage[]>) => void;
  /**
   * Replace the whole form (e.g. after loading from the API) and reset undo
   * history, selection and comment state.
   */
  loadFormPages: (
    pages: unknown,
    options?: { comments?: Record<string, ElementComment[]> },
  ) => void;
  setCurrentPageId: (pageId: string | null) => void;
  /** Select page, clear element selection, scroll canvas + sidebar (no frame highlight on the page sheet). */
  focusFormPageInEditor: (pageId: string) => void;
  consumeCanvasScrollTarget: () => void;
  setCursorMode: (mode: CursorMode) => void;
  setSelectedElementId: (elementId: string | null) => void;
  setRightPanelTab: (tab: RightPanelTab) => void;
  setMobilePanelOpen: (open: boolean) => void;
  updateElementById: (
    pageId: string,
    elementId: string,
    updater: (element: FormField) => FormField,
  ) => void;
  undo: () => void;
  redo: () => void;
  clearValidationIssues: () => void;
  setCommentPlacementActive: (active: boolean) => void;
  setCommentTargetElementId: (elementId: string | null) => void;
  setCommentPopoverElementId: (elementId: string | null) => void;
  addElementComment: (elementId: string, text: string) => void;
  removeElementComment: (elementId: string, commentId: string) => void;
}

type AppStore = AppState & AppActions;

const HISTORY_LIMIT = 50;

const pagesEqual = (a: FormPage[], b: FormPage[]) =>
  a === b || JSON.stringify(a) === JSON.stringify(b);

const pushHistory = (past: FormPage[][], current: FormPage[]) => {
  const next = [...past, current];
  return next.length > HISTORY_LIMIT ? next.slice(-HISTORY_LIMIT) : next;
};

/**
 * Validate a candidate form and turn it into a store update.
 * Invalid forms are rejected (only the issues are surfaced); unchanged forms
 * do not create an undo step.
 */
const commitFormPages = (
  state: AppState,
  candidate: FormPage[],
): Partial<AppState> => {
  const result = validateAndNormalizeForm(candidate);
  const issues = {
    validationErrors: result.errors,
    validationWarnings: result.warnings,
  };

  if (!result.ok) return issues;
  if (pagesEqual(result.value, state.formPages)) return issues;

  const pastFormPages = pushHistory(state.pastFormPages, state.formPages);
  return {
    ...issues,
    ...pruneComments(state, result.value),
    formPages: result.value,
    pastFormPages,
    futureFormPages: [],
    canUndo: true,
    canRedo: false,
  };
};

/** Drop comments whose field no longer exists (e.g. after a delete). */
const pruneComments = (
  state: AppState,
  pages: FormPage[],
): Partial<AppState> => {
  const keys = Object.keys(state.elementCommentsByElementId);
  if (keys.length === 0) return {};
  const ids = new Set(
    pages.flatMap((page) => page.elements.map((el) => el.id)),
  );
  if (keys.every((key) => ids.has(key))) return {};
  return {
    elementCommentsByElementId: Object.fromEntries(
      Object.entries(state.elementCommentsByElementId).filter(([key]) =>
        ids.has(key),
      ),
    ),
  };
};

const initial = validateAndNormalizeForm(SAMPLE_FORM_PAGES);

export const useApp = create<AppStore>()((set) => ({
  zoom: 1,
  formPages: initial.value,
  pastFormPages: [],
  futureFormPages: [],
  currentPageId: initial.value[0]?.id ?? null,
  canvasScrollTargetPageId: null,
  pageFocusGeneration: 0,
  cursorMode: "select",
  selectedElementId: null,
  rightPanelTab: "ai",
  mobilePanelOpen: false,
  validationErrors: initial.errors,
  validationWarnings: initial.warnings,
  canUndo: false,
  canRedo: false,
  commentPlacementActive: false,
  commentTargetElementId: null,
  commentPopoverElementId: null,
  elementCommentsByElementId: {},

  setZoom: (zoom) => set({ zoom }),
  setFormPages: (updater) =>
    set((state) => {
      const candidate =
        typeof updater === "function" ? updater(state.formPages) : updater;
      if (candidate === state.formPages) return state;
      return commitFormPages(state, candidate);
    }),
  loadFormPages: (pages, options = {}) =>
    set(() => {
      const result = validateAndNormalizeForm(pages);
      return {
        elementCommentsByElementId: options.comments ?? {},
        commentPlacementActive: false,
        commentTargetElementId: null,
        commentPopoverElementId: null,
        rightPanelTab: "ai",
        mobilePanelOpen: false,
        formPages: result.value,
        pastFormPages: [],
        futureFormPages: [],
        canUndo: false,
        canRedo: false,
        currentPageId: result.value[0]?.id ?? null,
        selectedElementId: null,
        validationErrors: result.errors,
        validationWarnings: result.warnings,
      };
    }),
  setCurrentPageId: (pageId) => set({ currentPageId: pageId }),
  focusFormPageInEditor: (pageId) =>
    set((state) => ({
      currentPageId: pageId,
      selectedElementId: null,
      canvasScrollTargetPageId: pageId,
      pageFocusGeneration: state.pageFocusGeneration + 1,
    })),
  consumeCanvasScrollTarget: () => set({ canvasScrollTargetPageId: null }),
  setCursorMode: (mode) => set({ cursorMode: mode }),
  setSelectedElementId: (elementId) => set({ selectedElementId: elementId }),
  setRightPanelTab: (tab) => set({ rightPanelTab: tab }),
  setMobilePanelOpen: (open) => set({ mobilePanelOpen: open }),
  updateElementById: (pageId, elementId, updater) =>
    set((state) => {
      const targetPage = state.formPages.find((page) => page.id === pageId);
      const targetElement = targetPage?.elements.find(
        (element) => element.id === elementId,
      );
      if (!targetElement) return state;

      const nextElement = updater(targetElement);
      if (nextElement === targetElement) return state;

      const candidate = state.formPages.map((page) =>
        page.id === pageId
          ? {
              ...page,
              elements: page.elements.map((element) =>
                element.id === elementId ? nextElement : element,
              ),
            }
          : page,
      );

      return {
        ...commitFormPages(state, candidate),
        rightPanelTab: "properties",
        selectedElementId: elementId,
      };
    }),
  undo: () =>
    set((state) => {
      const previous = state.pastFormPages.at(-1);
      if (!previous) return state;

      const pastFormPages = state.pastFormPages.slice(0, -1);
      const futureFormPages = [state.formPages, ...state.futureFormPages];
      const result = validateAndNormalizeForm(previous);

      return {
        formPages: previous,
        pastFormPages,
        futureFormPages,
        validationErrors: result.errors,
        validationWarnings: result.warnings,
        canUndo: pastFormPages.length > 0,
        canRedo: true,
      };
    }),
  redo: () =>
    set((state) => {
      const [next, ...futureFormPages] = state.futureFormPages;
      if (!next) return state;

      const pastFormPages = pushHistory(state.pastFormPages, state.formPages);
      const result = validateAndNormalizeForm(next);

      return {
        formPages: next,
        pastFormPages,
        futureFormPages,
        validationErrors: result.errors,
        validationWarnings: result.warnings,
        canUndo: true,
        canRedo: futureFormPages.length > 0,
      };
    }),
  clearValidationIssues: () =>
    set({ validationErrors: [], validationWarnings: [] }),
  setCommentPlacementActive: (active) =>
    set(
      active
        ? { commentPlacementActive: true }
        : {
            commentPlacementActive: false,
            commentTargetElementId: null,
            commentPopoverElementId: null,
          },
    ),
  setCommentTargetElementId: (elementId) =>
    set({ commentTargetElementId: elementId }),
  setCommentPopoverElementId: (elementId) =>
    set({ commentPopoverElementId: elementId }),
  addElementComment: (elementId, text) =>
    set((state) => {
      const comment = createElementComment(text);
      if (!comment.text) return state;
      const prev = state.elementCommentsByElementId[elementId] ?? [];
      return {
        elementCommentsByElementId: {
          ...state.elementCommentsByElementId,
          [elementId]: [...prev, comment],
        },
      };
    }),
  removeElementComment: (elementId, commentId) =>
    set((state) => {
      const prev = state.elementCommentsByElementId[elementId] ?? [];
      const next = prev.filter((comment) => comment.id !== commentId);
      if (next.length === prev.length) return state;
      const nextMap = { ...state.elementCommentsByElementId };
      if (next.length === 0) {
        delete nextMap[elementId];
      } else {
        nextMap[elementId] = next;
      }
      return { elementCommentsByElementId: nextMap };
    }),
}));
