import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuleShell } from "@/components/layout/ModuleShell";
import { TodoApp } from "@/components/modules/todo/TodoApp";
import { buildModuleMetadata, getModuleBySlug } from "@/lib/modules";

export const metadata: Metadata = buildModuleMetadata("todo");

export default function TodoModulePage() {
  const todoModule = getModuleBySlug("todo");

  if (!todoModule) {
    notFound();
  }

  return (
    <ModuleShell module={todoModule}>
      <TodoApp />
    </ModuleShell>
  );
}
