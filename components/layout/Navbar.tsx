"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, Sparkles } from "lucide-react";
import { getLiveModules } from "@/lib/modules";
import { SITE_CONFIG } from "@/lib/site";

export function Navbar() {
  const pathname = usePathname();
  const liveModules = getLiveModules();

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-90"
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

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              pathname === "/"
                ? "bg-accent/10 text-accent"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            All Modules
          </Link>

          {liveModules.map((mod) => {
            const isActive = pathname === mod.href;
            return (
              <Link
                key={mod.slug}
                href={mod.href}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-accent/10 text-accent"
                    : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                {mod.name.replace(" Application", "")}
              </Link>
            );
          })}

          <span className="hidden items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-300 md:inline-flex">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {liveModules.length} Live
          </span>
        </nav>
      </div>
    </header>
  );
}
