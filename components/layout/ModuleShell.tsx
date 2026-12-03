import Link from "next/link";
import { ArrowLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import type { UIModule } from "@/lib/modules";
import { SITE_CONFIG } from "@/lib/site";
import { ModuleIcon } from "./ModuleIcon";

interface ModuleShellProps {
  module: UIModule;
  children: ReactNode;
}

export function ModuleShell({ module: mod, children }: ModuleShellProps) {
  const baseUrl = SITE_CONFIG.url.replace(/\/$/, "");

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Modules Hub",
        item: baseUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: mod.name,
        item: `${baseUrl}${mod.href}`,
      },
    ],
  };

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: mod.name,
    applicationCategory: mod.category,
    operatingSystem: "Web",
    description: mod.description,
    url: `${baseUrl}${mod.href}`,
  };

  return (
    <div className="relative flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
      />

      <div className="border-b border-border/80 bg-surface/60">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Modules Hub
            </Link>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
            <span className="text-foreground" aria-current="page">
              {mod.name}
            </span>
          </nav>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${mod.accent.badge}`}
                >
                  <ModuleIcon name={mod.icon} className="h-3.5 w-3.5" />
                  {mod.category}
                </span>
                <span className="inline-flex items-center rounded-full border border-border bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                  {mod.complexity}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Unit Tested
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {mod.name}
              </h1>
              <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
                {mod.description}
              </p>
            </div>
          </div>
        </div>
      </div>

      <section
        aria-label={`${mod.name} workspace`}
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
      >
        {children}
      </section>
    </div>
  );
}
