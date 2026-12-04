import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { DataGridApp } from "@/components/modules/data-grid/DataGridApp";
import { buildModuleMetadata, getModuleBySlug } from "@/lib/modules";

export const metadata: Metadata = buildModuleMetadata("data-grid");

export default function DataGridModulePage() {
  const mod = getModuleBySlug("data-grid");

  if (!mod) {
    notFound();
  }

  return (
    <ModuleShell module={mod}>
      <DataGridApp />
    </ModuleShell>
  );
}
