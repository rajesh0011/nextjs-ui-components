import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { CommandPaletteShowcase } from "@/components/modules/command-palette/CommandPaletteShowcase";
import { buildModuleMetadata, getModuleBySlug } from "@/lib/modules";

export const metadata: Metadata = buildModuleMetadata("command-palette");

export default function CommandPaletteModulePage() {
  const mod = getModuleBySlug("command-palette");

  if (!mod) {
    notFound();
  }

  return (
    <ModuleShell module={mod}>
      <CommandPaletteShowcase />
    </ModuleShell>
  );
}
