import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { FormBuilderApp } from "@/components/modules/form-builder/FormBuilderApp";
import { buildModuleMetadata, getModuleBySlug } from "@/lib/modules";

export const metadata: Metadata = buildModuleMetadata("form-builder");

export default function FormBuilderModulePage() {
  const mod = getModuleBySlug("form-builder");

  if (!mod) {
    notFound();
  }

  return (
    <ModuleShell module={mod}>
      <FormBuilderApp />
    </ModuleShell>
  );
}
