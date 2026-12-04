import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { JsonInspectorApp } from "@/components/modules/json-inspector/JsonInspectorApp";
import { buildModuleMetadata, getModuleBySlug } from "@/lib/modules";

export const metadata: Metadata = buildModuleMetadata("json-inspector");

export default function JsonInspectorModulePage() {
  const mod = getModuleBySlug("json-inspector");

  if (!mod) {
    notFound();
  }

  return (
    <ModuleShell module={mod}>
      <JsonInspectorApp />
    </ModuleShell>
  );
}
