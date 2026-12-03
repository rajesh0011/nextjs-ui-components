import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Boxes, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { ModuleCatalog } from "@/components/home/ModuleCatalog";
import {
  getAllModules,
  getLiveModules,
  getModuleCategories,
  getUpcomingModules,
} from "@/lib/modules";
import { SITE_CONFIG } from "@/lib/site";

export const metadata: Metadata = {
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  const allModules = getAllModules();
  const liveModules = getLiveModules();
  const upcomingModules = getUpcomingModules();
  const categories = getModuleCategories();
  const baseUrl = SITE_CONFIG.url.replace(/\/$/, "");

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: SITE_CONFIG.name,
    description: SITE_CONFIG.description,
    url: baseUrl,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: liveModules.map((mod, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: mod.name,
        url: `${baseUrl}${mod.href}`,
        description: mod.shortDescription,
      })),
    },
  };

  return (
    <div className="flex-1">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/80 bg-surface/60">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Modular Next.js Architecture
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Dedicated Pages for Every{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-sky-500 to-emerald-500 bg-clip-text text-transparent">
                Interactive UI Module
              </span>
            </h1>

            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Explore self-contained, SEO-optimized, and unit-tested React 19 UI
              modules. Each module lives on its own route with dedicated metadata,
              clean state architecture, and accessible interactions—built to scale
              from starter tools to complex workspaces.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {liveModules[0] && (
                <Link
                  href={liveModules[0].href}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground shadow-sm shadow-indigo-500/25 transition-all hover:opacity-95"
                >
                  Launch {liveModules[0].name}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <a
                href="#module-directory"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-surface-muted"
              >
                Browse Module Directory
              </a>
            </div>
          </div>

          {/* Quick Stats */}
          <dl className="mt-12 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-border bg-surface/90 p-5 shadow-sm">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                Live Modules
              </dt>
              <dd className="mt-2 text-3xl font-bold text-foreground">
                {liveModules.length}
              </dd>
              <p className="mt-1 text-xs text-muted-foreground">
                Ready to use with dedicated SEO routes
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface/90 p-5 shadow-sm">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Boxes className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                Planned Roadmap
              </dt>
              <dd className="mt-2 text-3xl font-bold text-foreground">
                {upcomingModules.length}
              </dd>
              <p className="mt-1 text-xs text-muted-foreground">
                Complex workflows ready to plug into the registry
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface/90 p-5 shadow-sm">
              <dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-sky-500" aria-hidden="true" />
                Quality Standard
              </dt>
              <dd className="mt-2 text-3xl font-bold text-foreground">100%</dd>
              <p className="mt-1 text-xs text-muted-foreground">
                Vitest + Testing Library unit tests per module
              </p>
            </div>
          </dl>
        </div>
      </section>

      {/* Interactive Module Directory */}
      <section
        id="module-directory"
        aria-labelledby="directory-heading"
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8"
      >
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="directory-heading"
              className="text-2xl font-bold tracking-tight text-foreground"
            >
              Module Directory
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Filter by category or search to launch any interactive UI module.
            </p>
          </div>
          <p className="text-xs font-medium text-muted-foreground">
            Showing {allModules.length} registered modules
          </p>
        </div>

        <ModuleCatalog modules={allModules} categories={categories} />
      </section>
    </div>
  );
}
