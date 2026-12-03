"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Clock, Search } from "lucide-react";
import type { ModuleCategory, UIModule } from "@/lib/modules";
import { ModuleIcon } from "@/components/layout/ModuleIcon";

interface ModuleCatalogProps {
  modules: readonly UIModule[];
  categories: readonly ModuleCategory[];
}

export function ModuleCatalog({ modules, categories }: ModuleCatalogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const filteredModules = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return modules.filter((mod) => {
      const matchesCategory =
        selectedCategory === "All" || mod.category === selectedCategory;

      if (!matchesCategory) return false;
      if (!query) return true;

      return (
        mod.name.toLowerCase().includes(query) ||
        mod.shortDescription.toLowerCase().includes(query) ||
        mod.category.toLowerCase().includes(query) ||
        mod.features.some((f) => f.toLowerCase().includes(query))
      );
    });
  }, [modules, searchQuery, selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Search & Category Controls */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search UI modules..."
            aria-label="Search UI modules"
            className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div
          role="group"
          aria-label="Filter modules by category"
          className="flex flex-wrap items-center gap-1.5"
        >
          {["All", ...categories].map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-accent text-accent-foreground shadow-sm"
                    : "bg-surface-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      {/* Module Grid */}
      {filteredModules.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <p className="text-base font-semibold text-foreground">
            No modules match &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your search or switching category filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setSelectedCategory("All");
            }}
            className="mt-4 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-90 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredModules.map((mod) => {
            const isLive = mod.status === "live";

            return (
              <article
                key={mod.slug}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-sm transition-all duration-200 ${
                  isLive
                    ? `${mod.accent.ring} hover:-translate-y-0.5 hover:shadow-md`
                    : "opacity-85"
                }`}
              >
                <div
                  className={`pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b ${mod.accent.gradient}`}
                />

                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${mod.accent.badge}`}
                    >
                      <ModuleIcon name={mod.icon} className="h-5 w-5" />
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {mod.complexity}
                      </span>
                      {isLive ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Live
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Coming Soon
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {mod.category}
                    </p>
                    <h3 className="mt-1 text-xl font-bold tracking-tight text-foreground">
                      {mod.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {mod.shortDescription}
                    </p>
                  </div>

                  <ul className="mt-4 space-y-1.5 border-t border-border/70 pt-4">
                    {mod.features.slice(0, 3).map((feature) => (
                      <li
                        key={feature}
                        className="flex items-center gap-2 text-xs text-muted-foreground"
                      >
                        <Check
                          className="h-3.5 w-3.5 shrink-0 text-emerald-500"
                          aria-hidden="true"
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="relative mt-6 pt-2">
                  {isLive ? (
                    <Link
                      href={mod.href}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-sm transition-all hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      Open {mod.name}
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <div
                      aria-disabled="true"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted px-4 py-2.5 text-sm font-medium text-muted-foreground"
                    >
                      Planned Module
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
