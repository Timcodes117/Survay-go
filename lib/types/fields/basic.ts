import type { BaseField } from "./base";

export interface TextInputField extends BaseField {
  type: "text";
  minLength?: number;
  maxLength?: number;
}

export interface TextAreaField extends BaseField {
  type: "textarea";
  minLength?: number;
  maxLength?: number;
}

export interface NumberInputField extends BaseField {
  type: "number";
  min?: number;
  max?: number;
  step?: number;
}

export interface EmailInputField extends BaseField {
  type: "email";
}

export interface PasswordInputField extends BaseField {
  type: "password";
}

export interface PhoneInputField extends BaseField {
  type: "phone";
}
