export type FieldWidth = "full" | "half";

/** One line of a "Show only if" rule. */
export interface ShowCondition {
  fieldId: string;
  op: "is" | "isNot" | "answered";
  value?: string;
}

export interface BaseField {
  id: string;
  type: string;
  alias: string;
  order: number;
  title: string;
  description: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  defaultValue?: string | number | boolean | null;
  helpText?: string;
  visible?: boolean;
  /** Half-width questions sit side by side on screens with room. */
  width?: FieldWidth;
  /** Ask this question only when every condition holds. */
  showIf?: ShowCondition[];
}
