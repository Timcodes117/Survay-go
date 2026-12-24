import type { BaseField } from "./base";

interface ListField extends BaseField {
  options: string[];
  /** People can write their own answer. */
  allowOther?: boolean;
  /** Each person sees the options in a different order. */
  shuffle?: boolean;
}

export interface RadioField extends ListField {
  type: "radio";
}

export interface CheckboxField extends ListField {
  type: "checkbox";
}

export interface SelectField extends ListField {
  type: "select";
}

/** Stars, from 1 up to `max`. */
export interface RatingField extends BaseField {
  type: "rating";
  max?: number;
}

/** Numbered steps from `min` to `max`, such as 0 to 10. */
export interface ScaleField extends BaseField {
  type: "scale";
  min?: number;
  max?: number;
  minLabel?: string;
  maxLabel?: string;
}
