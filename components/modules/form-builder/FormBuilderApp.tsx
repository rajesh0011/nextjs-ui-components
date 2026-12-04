"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Eye,
  GitBranch,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import {
  FORM_DRAFT_STORAGE_KEY,
  createDefaultFormSchema,
  createInitialFormValues,
  exportToJsonSchema,
  getVisibleFields,
  reorderFields,
  validateStep,
} from "./formEngine";
import {
  FIELD_TYPES,
  type FormErrors,
  type FormFieldConfig,
  type FormFieldType,
  type FormSchema,
  type FormValues,
} from "./types";

export function FormBuilderApp() {
  const [schema, setSchema] = useState<FormSchema>(() =>
    createDefaultFormSchema()
  );
  const [values, setValues] = useState<FormValues>(() =>
    createInitialFormValues(createDefaultFormSchema())
  );
  const [activeTab, setActiveTab] = useState<"wizard" | "builder" | "schema">(
    "wizard"
  );
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedValues, setSubmittedValues] = useState<FormValues | null>(
    null
  );
  const [copiedSchema, setCopiedSchema] = useState(false);

  // Builder state
  const [builderStepIdx, setBuilderStepIdx] = useState(0);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [newFieldType, setNewFieldType] = useState<FormFieldType>("text");
  const [newFieldRequired, setNewFieldRequired] = useState(false);
  const [newFieldOptions, setNewFieldOptions] = useState("Option A, Option B");

  // Auto-save form draft to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        FORM_DRAFT_STORAGE_KEY,
        JSON.stringify(values)
      );
    } catch {
      // Ignore storage failures
    }
  }, [values]);

  const currentStep = schema.steps[currentStepIdx] ?? schema.steps[0];
  const visibleFields = useMemo(
    () => getVisibleFields(currentStep.fields, values),
    [currentStep.fields, values]
  );

  const jsonSchemaString = useMemo(
    () => JSON.stringify(exportToJsonSchema(schema), null, 2),
    [schema]
  );

  const handleFieldChange = (fieldId: string, nextValue: string | boolean) => {
    setValues((prev) => ({ ...prev, [fieldId]: nextValue }));
    setErrors((prev) => {
      if (!prev[fieldId]) return prev;
      const copy = { ...prev };
      delete copy[fieldId];
      return copy;
    });
  };

  const handleNextStep = () => {
    const stepErrors = validateStep(currentStep, values);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }
    setErrors({});
    setCurrentStepIdx((idx) => Math.min(schema.steps.length - 1, idx + 1));
  };

  const handlePrevStep = () => {
    setErrors({});
    setCurrentStepIdx((idx) => Math.max(0, idx - 1));
  };

  const handleWizardSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const stepErrors = validateStep(currentStep, values);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      return;
    }

    // Collect only visible field values across all steps
    const finalPayload: FormValues = {};
    for (const step of schema.steps) {
      for (const field of getVisibleFields(step.fields, values)) {
        finalPayload[field.id] = values[field.id] ?? "";
      }
    }
    setErrors({});
    setSubmittedValues(finalPayload);
  };

  const handleResetWizard = () => {
    setValues(createInitialFormValues(schema));
    setCurrentStepIdx(0);
    setErrors({});
    setSubmittedValues(null);
  };

  const handleAddField = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const label = newFieldLabel.trim();
    if (!label) return;

    const id =
      label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_|_$/g, "") + `_${Date.now().toString().slice(-3)}`;

    const newField: FormFieldConfig = {
      id,
      label,
      type: newFieldType,
      required: newFieldRequired,
      placeholder: `Enter ${label.toLowerCase()}...`,
      options:
        newFieldType === "select"
          ? newFieldOptions
              .split(",")
              .map((o) => o.trim())
              .filter(Boolean)
          : undefined,
    };

    setSchema((prev) => ({
      ...prev,
      steps: prev.steps.map((step, idx) =>
        idx === builderStepIdx
          ? { ...step, fields: [...step.fields, newField] }
          : step
      ),
    }));

    setValues((prev) => ({
      ...prev,
      [id]:
        newFieldType === "checkbox"
          ? false
          : newField.options?.[0] ?? "",
    }));

    setNewFieldLabel("");
    setNewFieldRequired(false);
  };

  const handleRemoveField = (stepIdx: number, fieldId: string) => {
    setSchema((prev) => ({
      ...prev,
      steps: prev.steps.map((step, idx) =>
        idx === stepIdx
          ? { ...step, fields: step.fields.filter((f) => f.id !== fieldId) }
          : step
      ),
    }));
  };

  const handleMoveField = (stepIdx: number, from: number, to: number) => {
    setSchema((prev) => ({
      ...prev,
      steps: prev.steps.map((step, idx) =>
        idx === stepIdx
          ? { ...step, fields: reorderFields(step.fields, from, to) }
          : step
      ),
    }));
  };

  const handleToggleRequired = (stepIdx: number, fieldId: string) => {
    setSchema((prev) => ({
      ...prev,
      steps: prev.steps.map((step, idx) =>
        idx === stepIdx
          ? {
              ...step,
              fields: step.fields.map((f) =>
                f.id === fieldId ? { ...f, required: !f.required } : f
              ),
            }
          : step
      ),
    }));
  };

  const handleCopySchema = () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(jsonSchemaString);
    }
    setCopiedSchema(true);
    window.setTimeout(() => setCopiedSchema(false), 2000);
  };

  const builderStep = schema.steps[builderStepIdx] ?? schema.steps[0];

  return (
    <div className="space-y-6">
      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm">
        <div
          role="tablist"
          aria-label="Form Builder workspace modes"
          className="inline-flex flex-wrap gap-1 rounded-xl bg-surface-muted p-1"
        >
          {(
            [
              { id: "wizard", label: "Interactive Wizard", icon: Eye },
              {
                id: "builder",
                label: "Schema Builder",
                icon: SlidersHorizontal,
              },
              { id: "schema", label: "JSON Schema", icon: Code2 },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            const fresh = createDefaultFormSchema();
            setSchema(fresh);
            setValues(createInitialFormValues(fresh));
            setCurrentStepIdx(0);
            setErrors({});
            setSubmittedValues(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Template
        </button>
      </div>

      {/* TAB 1: Interactive Multi-Step Wizard */}
      {activeTab === "wizard" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Stepper Sidebar */}
          <aside className="rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-4">
            <h2 className="text-sm font-bold text-foreground">
              {schema.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {schema.description}
            </p>

            <ol className="mt-5 space-y-3" aria-label="Form steps">
              {schema.steps.map((step, idx) => {
                const isCurrent = idx === currentStepIdx && !submittedValues;
                const isDone = idx < currentStepIdx || Boolean(submittedValues);
                return (
                  <li
                    key={step.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                      isCurrent
                        ? "border-accent bg-accent/8"
                        : "border-border bg-background"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                        isDone
                          ? "bg-emerald-500 text-white"
                          : isCurrent
                            ? "bg-accent text-accent-foreground"
                            : "bg-surface-muted text-muted-foreground"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        idx + 1
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {step.fields.length} configured field(s)
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </aside>

          {/* Active Step Form or Submission Receipt */}
          <section
            aria-label="Active wizard step"
            className="rounded-2xl border border-border bg-surface p-6 shadow-sm lg:col-span-8"
          >
            {submittedValues ? (
              <div
                data-testid="wizard-submission-receipt"
                className="space-y-5"
              >
                <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <CheckCircle2
                    className="h-6 w-6 shrink-0 text-emerald-500"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="text-base font-bold text-foreground">
                      Onboarding Form Submitted
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      All active conditional fields passed validation across{" "}
                      {schema.steps.length} steps.
                    </p>
                  </div>
                </div>

                <pre className="overflow-x-auto rounded-xl border border-border bg-background p-4 font-mono text-xs text-foreground">
                  {JSON.stringify(submittedValues, null, 2)}
                </pre>

                <button
                  type="button"
                  onClick={handleResetWizard}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-95 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Fill Form Again
                </button>
              </div>
            ) : (
              <form onSubmit={handleWizardSubmit} noValidate className="space-y-5">
                <div className="border-b border-border/70 pb-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                    Step {currentStepIdx + 1} of {schema.steps.length}
                  </span>
                  <h3 className="mt-1 text-xl font-bold text-foreground">
                    {currentStep.title}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {currentStep.description}
                  </p>
                </div>

                <div className="space-y-4">
                  {visibleFields.map((field) => {
                    const error = errors[field.id];
                    const inputId = `wizard-field-${field.id}`;
                    const value = values[field.id];

                    return (
                      <div key={field.id} className="space-y-1.5">
                        {field.type === "checkbox" ? (
                          <label
                            htmlFor={inputId}
                            className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3.5 cursor-pointer"
                          >
                            <input
                              id={inputId}
                              type="checkbox"
                              checked={value === true}
                              onChange={(e) =>
                                handleFieldChange(field.id, e.target.checked)
                              }
                              className="mt-0.5 h-4 w-4 accent-indigo-600"
                            />
                            <div>
                              <span className="text-sm font-semibold text-foreground">
                                {field.label}
                                {field.required && (
                                  <span className="ml-1 text-rose-500">*</span>
                                )}
                              </span>
                              {field.helperText && (
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                  {field.helperText}
                                </p>
                              )}
                            </div>
                          </label>
                        ) : (
                          <>
                            <div className="flex items-center justify-between gap-2">
                              <label
                                htmlFor={inputId}
                                className="text-xs font-semibold text-foreground"
                              >
                                {field.label}
                                {field.required && (
                                  <span className="ml-1 text-rose-500">*</span>
                                )}
                              </label>
                              {field.condition && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                                  <GitBranch className="h-2.5 w-2.5" aria-hidden="true" />
                                  Conditional
                                </span>
                              )}
                            </div>

                            {field.type === "select" ? (
                              <select
                                id={inputId}
                                value={String(value ?? "")}
                                onChange={(e) =>
                                  handleFieldChange(field.id, e.target.value)
                                }
                                aria-invalid={error ? "true" : "false"}
                                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                              >
                                {(field.options ?? []).map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : field.type === "textarea" ? (
                              <textarea
                                id={inputId}
                                rows={3}
                                value={String(value ?? "")}
                                onChange={(e) =>
                                  handleFieldChange(field.id, e.target.value)
                                }
                                placeholder={field.placeholder}
                                aria-invalid={error ? "true" : "false"}
                                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                              />
                            ) : (
                              <input
                                id={inputId}
                                type={field.type}
                                value={String(value ?? "")}
                                onChange={(e) =>
                                  handleFieldChange(field.id, e.target.value)
                                }
                                placeholder={field.placeholder}
                                aria-invalid={error ? "true" : "false"}
                                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                              />
                            )}

                            {field.helperText && !error && (
                              <p className="text-[11px] text-muted-foreground">
                                {field.helperText}
                              </p>
                            )}
                          </>
                        )}

                        {error && (
                          <p
                            role="alert"
                            className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400"
                          >
                            <AlertCircle
                              className="h-3.5 w-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            {error}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Wizard Navigation */}
                <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4">
                  <button
                    type="button"
                    disabled={currentStepIdx === 0}
                    onClick={handlePrevStep}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold text-foreground disabled:opacity-40 hover:bg-surface-muted cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Previous
                  </button>

                  {currentStepIdx < schema.steps.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-5 py-2 text-xs font-semibold text-accent-foreground shadow-xs hover:opacity-95 cursor-pointer"
                    >
                      Continue
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Submit Onboarding
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Visual Schema Builder */}
      {activeTab === "builder" && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Add Field Form */}
          <form
            onSubmit={handleAddField}
            className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-4"
          >
            <h2 className="text-sm font-bold text-foreground">
              Add Field to Step
            </h2>

            <div>
              <label
                htmlFor="builder-step-select"
                className="block text-xs font-semibold text-foreground"
              >
                Target Step
              </label>
              <select
                id="builder-step-select"
                value={builderStepIdx}
                onChange={(e) => setBuilderStepIdx(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
              >
                {schema.steps.map((s, idx) => (
                  <option key={s.id} value={idx}>
                    Step {idx + 1}: {s.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="builder-field-label"
                className="block text-xs font-semibold text-foreground"
              >
                Field Label
              </label>
              <input
                id="builder-field-label"
                type="text"
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                placeholder="e.g. GitHub Handle"
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
              />
            </div>

            <div>
              <label
                htmlFor="builder-field-type"
                className="block text-xs font-semibold text-foreground"
              >
                Field Type
              </label>
              <select
                id="builder-field-type"
                value={newFieldType}
                onChange={(e) =>
                  setNewFieldType(e.target.value as FormFieldType)
                }
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
              >
                {FIELD_TYPES.map((ft) => (
                  <option key={ft.value} value={ft.value}>
                    {ft.label}
                  </option>
                ))}
              </select>
            </div>

            {newFieldType === "select" && (
              <div>
                <label
                  htmlFor="builder-field-options"
                  className="block text-xs font-semibold text-foreground"
                >
                  Dropdown Options (comma separated)
                </label>
                <input
                  id="builder-field-options"
                  type="text"
                  value={newFieldOptions}
                  onChange={(e) => setNewFieldOptions(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-accent"
                />
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={newFieldRequired}
                onChange={(e) => setNewFieldRequired(e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600"
              />
              Mark as required field
            </label>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Field
            </button>
          </form>

          {/* Field List with Reordering & Controls */}
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-5 shadow-sm lg:col-span-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Step {builderStepIdx + 1}: {builderStep.title}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Reorder fields, toggle required validation, or remove fields
                  and switch back to the Wizard tab to test live.
                </p>
              </div>
              <span className="rounded-full bg-surface-muted px-2.5 py-0.5 font-mono text-xs font-semibold text-muted-foreground">
                {builderStep.fields.length} field(s)
              </span>
            </div>

            <ul className="space-y-2.5" aria-label="Configured step fields">
              {builderStep.fields.map((field, idx) => (
                <li
                  key={field.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {field.label}
                      </span>
                      <span className="rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-muted-foreground">
                        {field.type}
                      </span>
                      {field.condition && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-300">
                          <GitBranch className="h-2.5 w-2.5" aria-hidden="true" />
                          when {field.condition.fieldId} {field.condition.operator}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                      id: {field.id}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleRequired(builderStepIdx, field.id)}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                        field.required
                          ? "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                          : "border-border bg-surface text-muted-foreground"
                      }`}
                    >
                      {field.required ? "Required" : "Optional"}
                    </button>

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        handleMoveField(builderStepIdx, idx, idx - 1)
                      }
                      aria-label={`Move ${field.label} up`}
                      className="rounded-lg border border-border bg-surface p-1.5 text-muted-foreground disabled:opacity-30 hover:text-foreground cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={idx === builderStep.fields.length - 1}
                      onClick={() =>
                        handleMoveField(builderStepIdx, idx, idx + 1)
                      }
                      aria-label={`Move ${field.label} down`}
                      className="rounded-lg border border-border bg-surface p-1.5 text-muted-foreground disabled:opacity-30 hover:text-foreground cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleRemoveField(builderStepIdx, field.id)
                      }
                      aria-label={`Remove ${field.label}`}
                      className="rounded-lg border border-border bg-surface p-1.5 text-muted-foreground hover:border-rose-500/40 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB 3: Live JSON Schema Viewer */}
      {activeTab === "schema" && (
        <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Generated Draft-07 JSON Schema
              </h2>
              <p className="text-xs text-muted-foreground">
                Live schema output reflecting every step, validation rule, and
                conditional visibility extension.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopySchema}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted cursor-pointer"
            >
              {copiedSchema ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Schema
                </>
              )}
            </button>
          </div>

          <pre
            data-testid="json-schema-output"
            className="mt-4 max-h-[480px] overflow-auto rounded-xl border border-border bg-background p-4 font-mono text-xs leading-relaxed text-foreground"
          >
            {jsonSchemaString}
          </pre>
        </section>
      )}
    </div>
  );
}
