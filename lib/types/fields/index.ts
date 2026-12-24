export * from "./advanced";
export * from "./base";
export * from "./basic";
export * from "./choice";
export * from "./file-media";
export * from "./layout-display";

import type {
  AddressField,
  DatePickerField,
  TimePickerField,
  UrlField,
} from "./advanced";
import type {
  EmailInputField,
  NumberInputField,
  PasswordInputField,
  PhoneInputField,
  TextAreaField,
  TextInputField,
} from "./basic";
import type {
  CheckboxField,
  RadioField,
  RatingField,
  ScaleField,
  SelectField,
} from "./choice";
import type {
  FileUploadField,
  ImageUploadField,
  SignaturePadField,
} from "./file-media";
import type {
  DescriptionField,
  DividerField,
  HeadingDescriptionGroupField,
  HeadingField,
  MarkdownField,
  MediaField,
  PageBreakField,
} from "./layout-display";

export type BasicInputField =
  | TextInputField
  | TextAreaField
  | NumberInputField
  | EmailInputField
  | PasswordInputField
  | PhoneInputField;

export type ChoiceField = RadioField | CheckboxField | SelectField;

export type ScoreField = RatingField | ScaleField;

export type FileAndMediaField =
  | FileUploadField
  | ImageUploadField
  | SignaturePadField;

export type LayoutDisplayField =
  | HeadingField
  | DescriptionField
  | MarkdownField
  | HeadingDescriptionGroupField
  | DividerField
  | MediaField
  | PageBreakField;

export type AdvancedField =
  | DatePickerField
  | TimePickerField
  | AddressField
  | UrlField;

export type FormField =
  | BasicInputField
  | ChoiceField
  | ScoreField
  | FileAndMediaField
  | LayoutDisplayField
  | AdvancedField;
