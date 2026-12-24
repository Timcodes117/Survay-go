import { isLayoutFieldType } from "@/lib/form/element-groups";
import { createField, createPage } from "@/lib/form/factories";
import type { FormPage } from "@/lib/types";

/** Questions in a form, not counting headings and other layout blocks. */
export const countFields = (pages: FormPage[]) =>
  pages.reduce(
    (total, page) =>
      total + page.elements.filter((el) => !isLayoutFieldType(el.type)).length,
    0,
  );

/** What a new blank form starts with. */
export function blankPages(title: string): FormPage[] {
  const page = createPage(1);
  const intro = createField("headingDescriptionGroup", 1);
  const question = createField("text", 2);
  return [
    {
      ...page,
      elements: [
        intro.type === "headingDescriptionGroup"
          ? {
              ...intro,
              heading: title,
              text: "Tell respondents what this form is for.",
            }
          : intro,
        question,
      ],
    },
  ];
}
