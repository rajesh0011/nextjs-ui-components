import { describe, expect, it } from "vitest";
import {
  createDefaultFormSchema,
  createInitialFormValues,
  evaluateCondition,
  exportToJsonSchema,
  getVisibleFields,
  reorderFields,
  validateStep,
} from "../formEngine";

describe("Form Builder engine (formEngine)", () => {
  it("evaluates conditional visibility rules accurately across operators", () => {
    const values = {
      accountType: "Business",
      needsInvoice: true,
      notes: "enterprise setup",
    };

    expect(
      evaluateCondition(
        { fieldId: "accountType", operator: "equals", value: "Business" },
        values
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { fieldId: "accountType", operator: "notEquals", value: "Personal" },
        values
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { fieldId: "needsInvoice", operator: "isChecked" },
        values
      )
    ).toBe(true);
    expect(
      evaluateCondition(
        { fieldId: "notes", operator: "contains", value: "ENTERPRISE" },
        values
      )
    ).toBe(true);
  });

  it("hides conditional fields when unmet and skips validating hidden fields", () => {
    const schema = createDefaultFormSchema();
    const values = createInitialFormValues(schema);
    // Default accountType is Personal -> companyName and teamSize are hidden
    const visiblePersonal = getVisibleFields(schema.steps[0].fields, values);
    expect(visiblePersonal.map((f) => f.id)).toEqual([
      "fullName",
      "email",
      "accountType",
    ]);

    const errorsPersonal = validateStep(schema.steps[0], {
      ...values,
      fullName: "Priya",
      email: "priya@acme.io",
      accountType: "Personal",
    });
    expect(Object.keys(errorsPersonal)).toHaveLength(0);

    // Switching to Business makes companyName & teamSize required
    const errorsBusiness = validateStep(schema.steps[0], {
      ...values,
      fullName: "Priya",
      email: "invalid-email",
      accountType: "Business",
    });
    expect(errorsBusiness.email).toMatch(/valid email/i);
    expect(errorsBusiness.companyName).toBeDefined();
    expect(errorsBusiness.teamSize).toBeDefined();
  });

  it("reorders fields immutably and generates a Draft-07 JSON Schema", () => {
    const schema = createDefaultFormSchema();
    const original = schema.steps[0].fields;
    const reordered = reorderFields(original, 0, 2);

    expect(reordered[2].id).toBe(original[0].id);
    expect(original[0].id).toBe("fullName"); // original untouched

    const jsonSchema = exportToJsonSchema(schema);
    expect(jsonSchema.$schema).toContain("draft-07");
    expect(jsonSchema.type).toBe("object");
    expect(jsonSchema.required).toContain("fullName");
  });
});
