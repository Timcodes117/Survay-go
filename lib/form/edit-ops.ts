import type { FormField, FormPage } from "@/lib/types";

/** Pure edits on the page list. Each returns a new list. */

const numbered = <T extends { order: number }>(items: T[]) =>
  items.map((item, index) => ({ ...item, order: index + 1 }));

export function findField(pages: FormPage[], id: string | null) {
  if (!id) return null;
  for (const [pageIndex, page] of pages.entries()) {
    const index = page.elements.findIndex((element) => element.id === id);
    if (index >= 0) {
      return { page, pageIndex, index, field: page.elements[index] };
    }
  }
  return null;
}

export const insertField = (
  pages: FormPage[],
  pageId: string,
  index: number,
  field: FormField,
) =>
  pages.map((page) =>
    page.id === pageId
      ? {
          ...page,
          elements: numbered([
            ...page.elements.slice(0, index),
            field,
            ...page.elements.slice(index),
          ]),
        }
      : page,
  );

export const removeField = (pages: FormPage[], id: string) =>
  pages.map((page) =>
    page.elements.some((element) => element.id === id)
      ? {
          ...page,
          elements: numbered(page.elements.filter((el) => el.id !== id)),
        }
      : page,
  );

/** `index` counts the target page's fields without the one being moved. */
export function moveField(
  pages: FormPage[],
  id: string,
  pageId: string,
  index: number,
) {
  const found = findField(pages, id);
  if (!found) return pages;
  return insertField(removeField(pages, id), pageId, index, found.field);
}

export function movePage(pages: FormPage[], id: string, index: number) {
  const page = pages.find((p) => p.id === id);
  if (!page) return pages;
  const rest = pages.filter((p) => p.id !== id);
  return numbered([...rest.slice(0, index), page, ...rest.slice(index)]);
}

export const removePage = (pages: FormPage[], id: string) =>
  numbered(pages.filter((page) => page.id !== id));

export const patchPage = (
  pages: FormPage[],
  id: string,
  patch: Partial<Pick<FormPage, "alias" | "description">>,
) => pages.map((page) => (page.id === id ? { ...page, ...patch } : page));
