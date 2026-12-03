import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { EmiCalculator } from "@/components/modules/emi/EmiCalculator";
import { buildModuleMetadata, getModuleBySlug } from "@/lib/modules";

export const metadata: Metadata = buildModuleMetadata("emi-calculator");

export default function EmiCalculatorModulePage() {
  const emiModule = getModuleBySlug("emi-calculator");

  if (!emiModule) {
    notFound();
  }

  return (
    <ModuleShell module={emiModule}>
      <EmiCalculator />
    </ModuleShell>
  );
}
