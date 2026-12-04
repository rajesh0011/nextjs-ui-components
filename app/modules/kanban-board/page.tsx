import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { KanbanBoard } from "@/components/modules/kanban/KanbanBoard";
import { buildModuleMetadata, getModuleBySlug } from "@/lib/modules";

export const metadata: Metadata = buildModuleMetadata("kanban-board");

export default function KanbanBoardModulePage() {
  const mod = getModuleBySlug("kanban-board");

  if (!mod) {
    notFound();
  }

  return (
    <ModuleShell module={mod}>
      <KanbanBoard />
    </ModuleShell>
  );
}
