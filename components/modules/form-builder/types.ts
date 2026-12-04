export type FormFieldType =
  | "text"
  | "email"
  | "number"
  | "select"
  | "checkbox"
  | "textarea"
  | "date";

export type ConditionOperator = "equals" | "notEquals" | "isChecked" | "contains";

export interface ConditionRule {
  fieldId: string;
  operator: ConditionOperator;
  value?: string;
}

export interface FormFieldConfig {
  id: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  helperText?: string;
  required?: boolean;
  options?: string[]; // for select
  minLength?: number;
  min?: number;
  max?: number;
  condition?: ConditionRule;
}

export interface FormStepConfig {
  id: string;
  title: string;
  description: string;
  fields: FormFieldConfig[];
}

export interface FormSchema {
  title: string;
  description: string;
  steps: FormStepConfig[];
}

export type FormValues = Record<string, string | boolean>;
export type FormErrors = Record<string, string>;

export const FIELD_TYPES: readonly { value: FormFieldType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "email", label: "Email" },
  { value: "number", label: "Number" },
  { value: "select", label: "Dropdown" },
  { value: "checkbox", label: "Checkbox" },
  { value: "textarea", label: "Long Text" },
  { value: "date", label: "Date" },
];
