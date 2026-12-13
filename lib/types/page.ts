import type { FormField } from "./fields";

export interface FormPage {
  id: string;
  alias: string;
  /** Optional intro shown under the page name on the public form. */
  description?: string;
  order: number;
  elements: FormField[];
}
