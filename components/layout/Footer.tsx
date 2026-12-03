import Link from "next/link";
import { getLiveModules } from "@/lib/modules";
import { SITE_CONFIG } from "@/lib/site";

export function Footer() {
  const liveModules = getLiveModules();

  return (
    <footer className="mt-auto border-t border-border bg-surface/70">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <p className="font-semibold text-foreground">{SITE_CONFIG.name}</p>
          <p className="mt-1 text-xs">
            Modular Next.js 16 + React 19 UI components with SEO &amp; Vitest unit testing.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 text-xs font-medium">
          <Link href="/" className="transition-colors hover:text-foreground">
            Modules Hub
          </Link>
          {liveModules.map((mod) => (
            <Link
              key={mod.slug}
              href={mod.href}
              className="transition-colors hover:text-foreground"
            >
              {mod.name}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
