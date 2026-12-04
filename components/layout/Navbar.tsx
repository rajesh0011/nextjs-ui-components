"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers } from "lucide-react";
import { GlobalCommandPalette } from "@/components/modules/command-palette/GlobalCommandPalette";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { getLiveModules } from "@/lib/modules";
import { SITE_CONFIG } from "@/lib/site";

const SHORT_LABELS: Record<string, string> = {
  todo: "Todo",
  "emi-calculator": "EMI",
  "data-grid": "Data Grid",
  "kanban-board": "Kanban",
  "command-palette": "⌘K",
  "form-builder": "Forms",
  "json-inspector": "JSON Lab",
};

export function Navbar() {
  const pathname = usePathname();
  const liveModules = getLiveModules();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-sm shadow-indigo-500/25">
            <Layers className="h-4.5 w-4.5" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-semibold tracking-tight leading-none">
              {SITE_CONFIG.name}
            </span>
            <span className="mt-0.5 text-[11px] font-medium text-muted-foreground leading-none">
              Next.js Component Suite
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 xl:flex"
        >
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              pathname === "/"
                ? "bg-accent/10 text-accent"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            Hub
          </Link>

          {liveModules.map((mod) => {
            const isActive = pathname === mod.href;
            return (
              <Link
                key={mod.slug}
                href={mod.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-accent/10 text-accent"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                {SHORT_LABELS[mod.slug] ?? mod.name}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <GlobalCommandPalette />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
