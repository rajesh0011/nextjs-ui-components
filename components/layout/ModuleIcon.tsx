import {
  Braces,
  Calculator,
  CheckSquare,
  ClipboardPen,
  Command,
  Kanban,
  Table2,
} from "lucide-react";
import type { ModuleIconName } from "@/lib/modules";

interface ModuleIconProps {
  name: ModuleIconName;
  className?: string;
}

export function ModuleIcon({ name, className = "h-5 w-5" }: ModuleIconProps) {
  switch (name) {
    case "check-square":
      return <CheckSquare className={className} aria-hidden="true" />;
    case "calculator":
      return <Calculator className={className} aria-hidden="true" />;
    case "kanban":
      return <Kanban className={className} aria-hidden="true" />;
    case "table":
      return <Table2 className={className} aria-hidden="true" />;
    case "command":
      return <Command className={className} aria-hidden="true" />;
    case "clipboard-pen":
      return <ClipboardPen className={className} aria-hidden="true" />;
    case "braces":
      return <Braces className={className} aria-hidden="true" />;
  }
}
