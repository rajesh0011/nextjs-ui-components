import type {
  ConditionRule,
  FormErrors,
  FormFieldConfig,
  FormSchema,
  FormStepConfig,
  FormValues,
} from "./types";

export const FORM_DRAFT_STORAGE_KEY = "ui-modules-lab:form-builder-draft:v1";

export function createDefaultFormSchema(): FormSchema {
  return {
    title: "SaaS Workspace Onboarding",
    description:
      "Multi-step onboarding flow demonstrating conditional branching, step validation, and JSON Schema export.",
    steps: [
      {
        id: "step-account",
        title: "Account & Profile",
        description: "Basic identity details and account type selection.",
        fields: [
          {
            id: "fullName",
            label: "Full Name",
            type: "text",
            placeholder: "e.g. Priya Sharma",
            required: true,
            minLength: 2,
          },
          {
            id: "email",
            label: "Work Email",
            type: "email",
            placeholder: "priya@company.com",
            required: true,
          },
          {
            id: "accountType",
            label: "Account Type",
            type: "select",
            required: true,
            options: ["Personal", "Business", "Enterprise"],
            helperText:
              "Choosing Business or Enterprise reveals organization fields below.",
          },
          {
            id: "companyName",
            label: "Company Name",
            type: "text",
            placeholder: "Acme Technologies Pvt. Ltd.",
            required: true,
            condition: {
              fieldId: "accountType",
              operator: "notEquals",
              value: "Personal",
            },
          },
          {
            id: "teamSize",
            label: "Team Size",
            type: "number",
            placeholder: "25",
            min: 2,
            max: 100000,
            required: true,
            condition: {
              fieldId: "accountType",
              operator: "notEquals",
              value: "Personal",
            },
          },
        ],
      },
      {
        id: "step-compliance",
        title: "Billing & Preferences",
        description: "Configure tax invoicing and workspace launch date.",
        fields: [
          {
            id: "needsInvoice",
            label: "Require GST / VAT tax invoice",
            type: "checkbox",
            helperText: "Check this to add a Tax ID field dynamically.",
          },
          {
            id: "taxId",
            label: "GST / VAT Tax ID",
            type: "text",
            placeholder: "e.g. 29ABCDE1234F1Z5",
            required: true,
            minLength: 6,
            condition: {
              fieldId: "needsInvoice",
              operator: "isChecked",
            },
          },
          {
            id: "launchDate",
            label: "Target Go-Live Date",
            type: "date",
            required: false,
          },
          {
            id: "useCase",
            label: "Primary Use Case",
            type: "textarea",
            placeholder: "Tell us what workflows you plan to build...",
            required: false,
          },
        ],
      },
      {
        id: "step-confirm",
        title: "Agreement & Launch",
        description: "Review your responses and accept terms to finish.",
        fields: [
          {
            id: "acceptTerms",
            label: "I confirm the entered details are accurate and accept the terms",
            type: "checkbox",
            required: true,
          },
        ],
      },
    ],
  };
}

export function createInitialFormValues(schema: FormSchema): FormValues {
  const values: FormValues = {};
  for (const step of schema.steps) {
    for (const field of step.fields) {
      if (field.type === "checkbox") {
        values[field.id] = false;
      } else if (field.type === "select" && field.options?.length) {
        values[field.id] = field.options[0];
      } else {
        values[field.id] = "";
      }
    }
  }
  return values;
}

export function evaluateCondition(
  rule: ConditionRule | undefined,
  values: FormValues
): boolean {
  if (!rule) return true;
  const raw = values[rule.fieldId];

  switch (rule.operator) {
    case "isChecked":
      return raw === true;
    case "equals":
      return String(raw ?? "") === String(rule.value ?? "");
    case "notEquals": {
      const current = String(raw ?? "");
      return current.length > 0 && current !== String(rule.value ?? "");
    }
    case "contains":
      return String(raw ?? "")
        .toLowerCase()
        .includes(String(rule.value ?? "").toLowerCase());
    default:
      return true;
  }
}

export function getVisibleFields(
  fields: readonly FormFieldConfig[],
  values: FormValues
): FormFieldConfig[] {
  return fields.filter((field) => evaluateCondition(field.condition, values));
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateStep(
  step: FormStepConfig,
  values: FormValues
): FormErrors {
  const errors: FormErrors = {};
  const visible = getVisibleFields(step.fields, values);

  for (const field of visible) {
    const raw = values[field.id];

    if (field.type === "checkbox") {
      if (field.required && raw !== true) {
        errors[field.id] = "This confirmation is required.";
      }
      continue;
    }

    const strVal = String(raw ?? "").trim();

    if (field.required && strVal.length === 0) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }

    if (strVal.length === 0) continue;

    if (field.type === "email" && !EMAIL_PATTERN.test(strVal)) {
      errors[field.id] = "Enter a valid email address.";
      continue;
    }

    if (field.minLength && strVal.length < field.minLength) {
      errors[field.id] = `Must be at least ${field.minLength} characters.`;
      continue;
    }

    if (field.type === "number") {
      const num = Number(strVal);
      if (!Number.isFinite(num)) {
        errors[field.id] = "Enter a valid number.";
        continue;
      }
      if (field.min !== undefined && num < field.min) {
        errors[field.id] = `Must be at least ${field.min}.`;
        continue;
      }
      if (field.max !== undefined && num > field.max) {
        errors[field.id] = `Must be at most ${field.max}.`;
        continue;
      }
    }
  }

  return errors;
}

export function reorderFields(
  fields: readonly FormFieldConfig[],
  fromIndex: number,
  toIndex: number
): FormFieldConfig[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= fields.length ||
    toIndex >= fields.length ||
    fromIndex === toIndex
  ) {
    return [...fields];
  }
  const copy = [...fields];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function exportToJsonSchema(schema: FormSchema): Record<string, unknown> {
  const properties: Record<string, Record<string, unknown>> = {};
  const required: string[] = [];

  for (const step of schema.steps) {
    for (const field of step.fields) {
      const prop: Record<string, unknown> = {
        title: field.label,
        "x-step": step.id,
      };

      if (field.type === "checkbox") {
        prop.type = "boolean";
      } else if (field.type === "number") {
        prop.type = "number";
        if (field.min !== undefined) prop.minimum = field.min;
        if (field.max !== undefined) prop.maximum = field.max;
      } else {
        prop.type = "string";
        if (field.type === "email") prop.format = "email";
        if (field.type === "date") prop.format = "date";
        if (field.minLength) prop.minLength = field.minLength;
        if (field.type === "select" && field.options?.length) {
          prop.enum = field.options;
        }
      }

      if (field.condition) {
        prop["x-visibleWhen"] = field.condition;
      }

      properties[field.id] = prop;

      if (field.required && !field.condition) {
        required.push(field.id);
      }
    }
  }

  return {
    $schema: "http://json-schema.org/draft-07/schema#",
    title: schema.title,
    description: schema.description,
    type: "object",
    properties,
    required,
  };
}
