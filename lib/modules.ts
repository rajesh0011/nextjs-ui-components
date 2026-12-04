import type { Metadata } from "next";
import { SITE_CONFIG } from "./site";

export type ModuleStatus = "live" | "coming-soon";
export type ModuleComplexity = "Starter" | "Intermediate" | "Advanced";
export type ModuleCategory =
  | "Productivity"
  | "Finance"
  | "Data Visualization"
  | "Workflow"
  | "Developer Tools"
  | "Utilities";

export type ModuleIconName =
  | "check-square"
  | "calculator"
  | "kanban"
  | "table"
  | "command"
  | "clipboard-pen"
  | "braces";

export interface UIModule {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  category: ModuleCategory;
  status: ModuleStatus;
  complexity: ModuleComplexity;
  href: string;
  icon: ModuleIconName;
  updatedAt: string;
  features: string[];
  keywords: string[];
  accent: {
    badge: string;
    ring: string;
    gradient: string;
  };
}

export const UI_MODULES: readonly UIModule[] = [
  {
    slug: "todo",
    name: "Todo Application",
    shortDescription:
      "Full-featured task manager with priorities, categories, due dates, search, filters, and local persistence.",
    description:
      "An interactive, accessible Todo Application module built with a pure TypeScript reducer architecture, priority tagging, smart search, multi-filter controls, completion analytics, and hydration-safe localStorage persistence.",
    category: "Productivity",
    status: "live",
    complexity: "Starter",
    href: "/modules/todo",
    icon: "check-square",
    updatedAt: "2026-12-03",
    features: [
      "Create, inline-edit, toggle, and delete tasks",
      "Priority levels, categories, and due date tracking",
      "Real-time search, status/priority filters, and sorting",
      "Bulk toggle & clear completed actions",
      "Hydration-safe localStorage persistence",
      "Full unit test coverage with Vitest & Testing Library",
    ],
    keywords: [
      "Next.js todo app",
      "React task manager",
      "TypeScript todo list",
      "Accessible todo UI",
      "Interactive productivity module",
    ],
    accent: {
      badge: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/20",
      ring: "group-hover:border-indigo-500/40",
      gradient: "from-indigo-500/15 via-sky-500/10 to-transparent",
    },
  },
  {
    slug: "emi-calculator",
    name: "EMI Calculator",
    shortDescription:
      "Multi-country loan EMI calculator with live exchange rates for 200+ countries, percentile analytics, prepayment savings, and amortization schedules.",
    description:
      "A comprehensive global EMI Calculator supporting all world countries and currencies via live free exchange-rate APIs, featuring principal-vs-interest visual breakdowns, repayment percentile milestones, interest rate benchmark percentiles, DTI affordability analysis, prepayment simulations, and exportable amortization schedules.",
    category: "Finance",
    status: "live",
    complexity: "Intermediate",
    href: "/modules/emi-calculator",
    icon: "calculator",
    updatedAt: "2026-12-03",
    features: [
      "All world countries & live currency exchange rates via free APIs",
      "Principal vs. interest donut chart, percentages & repayment percentiles",
      "Interest rate percentile benchmark & DTI income affordability gauge",
      "Extra monthly prepayment savings & tenure reduction simulator",
      "Yearly & monthly amortization schedule with CSV export",
      "Full Vitest & Testing Library unit test coverage",
    ],
    keywords: [
      "EMI calculator",
      "Global loan calculator",
      "Multi-currency EMI calculator",
      "Amortization schedule",
      "Loan percentile analyzer",
      "Home loan EMI calculator",
    ],
    accent: {
      badge: "bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/20",
      ring: "group-hover:border-teal-500/40",
      gradient: "from-teal-500/15 via-emerald-500/10 to-transparent",
    },
  },
  {
    slug: "data-grid",
    name: "Interactive Data Grid",
    shortDescription:
      "Enterprise data table supporting 5,000+ virtualized rows, multi-column sorting, faceted filters, inline editing, bulk actions, and CSV/JSON export.",
    description:
      "A high-performance Enterprise Data Grid built for large datasets with virtualized scrolling and pagination modes, multi-column sorting, faceted department and status filters, column visibility toggles, inline cell editing, row selection with bulk actions, and instant CSV/JSON export.",
    category: "Data Visualization",
    status: "live",
    complexity: "Advanced",
    href: "/modules/data-grid",
    icon: "table",
    updatedAt: "2026-12-05",
    features: [
      "Virtualized 5,000+ row rendering & classic pagination mode",
      "Multi-column sorting (Shift+Click) & faceted filtering",
      "Inline cell editing, column visibility toggles & bulk actions",
      "One-click CSV and JSON dataset export",
    ],
    keywords: [
      "React data grid",
      "Virtualized table Next.js",
      "Enterprise data table",
      "Multi-column sort React",
      "Data visualization module",
    ],
    accent: {
      badge: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
      ring: "group-hover:border-amber-500/40",
      gradient: "from-amber-500/15 via-orange-500/10 to-transparent",
    },
  },
  {
    slug: "kanban-board",
    name: "Kanban Workspace",
    shortDescription:
      "Multi-column workflow board with drag-and-drop & keyboard card movement, Undo/Redo history, WIP limits, filters, and card detail editor.",
    description:
      "An interactive Jira- and Linear-inspired Kanban Workspace featuring accessible drag-and-drop and keyboard column transitions, a full Undo/Redo history stack (Ctrl+Z / Ctrl+Y), customizable column WIP limit alerts, priority/tag filtering, a card detail editor, and localStorage persistence.",
    category: "Workflow",
    status: "live",
    complexity: "Intermediate",
    href: "/modules/kanban-board",
    icon: "kanban",
    updatedAt: "2026-12-05",
    features: [
      "Drag-and-drop & keyboard-accessible card movement",
      "Full Undo/Redo history stack with Ctrl+Z / Ctrl+Y shortcuts",
      "Configurable column WIP limits & visual overload alerts",
      "Card detail editor, priority/tag filters & local persistence",
    ],
    keywords: [
      "Kanban board React",
      "Next.js workflow board",
      "Drag and drop Kanban",
      "Undo redo React reducer",
      "Project management UI",
    ],
    accent: {
      badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
      ring: "group-hover:border-emerald-500/40",
      gradient: "from-emerald-500/15 via-teal-500/10 to-transparent",
    },
  },
  {
    slug: "command-palette",
    name: "Command Palette",
    shortDescription:
      "Keyboard-first Ctrl+K fuzzy search launcher with match highlighting, score inspector, recent commands, and global app navigation.",
    description:
      "A keyboard-first Command Palette (Ctrl+K / ⌘K) powered by a custom fuzzy-matching & scoring algorithm with highlighted matched characters, ARIA combobox/listbox keyboard navigation, grouped actions, recent command history, and a live fuzzy score inspector.",
    category: "Utilities",
    status: "live",
    complexity: "Intermediate",
    href: "/modules/command-palette",
    icon: "command",
    updatedAt: "2026-12-05",
    features: [
      "Custom fuzzy-search scoring engine with match highlighting",
      "Full ARIA combobox keyboard navigation (↑, ↓, Enter, Esc)",
      "Global Ctrl+K / ⌘K launcher wired into the entire app",
      "Live fuzzy score inspector & recent commands log",
    ],
    keywords: [
      "Command palette React",
      "Ctrl+K launcher Next.js",
      "Fuzzy search TypeScript",
      "Keyboard shortcuts UI",
      "ARIA combobox",
    ],
    accent: {
      badge: "bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20",
      ring: "group-hover:border-purple-500/40",
      gradient: "from-purple-500/15 via-fuchsia-500/10 to-transparent",
    },
  },
  {
    slug: "form-builder",
    name: "Form Builder & Wizard",
    shortDescription:
      "Multi-step dynamic form studio with conditional show/hide rules, per-step validation, field reordering, draft persistence, and live JSON Schema export.",
    description:
      "A visual Multi-Step Dynamic Form Builder & Onboarding Wizard supporting conditional field branching, step-by-step validation, field reordering, auto-saved draft recovery, and live Draft-07 JSON Schema generation.",
    category: "Workflow",
    status: "live",
    complexity: "Advanced",
    href: "/modules/form-builder",
    icon: "clipboard-pen",
    updatedAt: "2026-12-05",
    features: [
      "Interactive multi-step wizard with per-step validation",
      "Conditional show/hide logic rules between form fields",
      "Visual schema builder to add, edit, and reorder fields",
      "Auto-saved drafts & live Draft-07 JSON Schema export",
    ],
    keywords: [
      "Dynamic form builder React",
      "Multi-step wizard Next.js",
      "Conditional form logic",
      "JSON Schema generator",
      "Accessible form validation",
    ],
    accent: {
      badge: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
      ring: "group-hover:border-rose-500/40",
      gradient: "from-rose-500/15 via-pink-500/10 to-transparent",
    },
  },
  {
    slug: "json-inspector",
    name: "API & JSON Studio",
    shortDescription:
      "Developer workbench with JSON formatter, collapsible tree viewer, deep structural JSON diff, live API tester, and cURL generator.",
    description:
      "A developer-grade API & JSON Inspector combining a syntax-aware JSON formatter, interactive collapsible JSON tree with JSONPath copy, deep side-by-side structural JSON diff viewer, live HTTP API tester, and automatic cURL command generator.",
    category: "Developer Tools",
    status: "live",
    complexity: "Advanced",
    href: "/modules/json-inspector",
    icon: "braces",
    updatedAt: "2026-12-05",
    features: [
      "JSON formatter, minifier, key sorter & exact syntax error locator",
      "Interactive collapsible JSON tree with one-click JSONPath copy",
      "Deep structural JSON diff (added, removed, changed paths)",
      "Live API tester with latency metrics & cURL command generator",
    ],
    keywords: [
      "JSON formatter React",
      "JSON diff viewer Next.js",
      "Collapsible JSON tree",
      "API tester cURL generator",
      "Developer tools UI",
    ],
    accent: {
      badge: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
      ring: "group-hover:border-sky-500/40",
      gradient: "from-sky-500/15 via-cyan-500/10 to-transparent",
    },
  },
];

export function getAllModules(): readonly UIModule[] {
  return UI_MODULES;
}

export function getLiveModules(): UIModule[] {
  return UI_MODULES.filter((mod) => mod.status === "live");
}

export function getUpcomingModules(): UIModule[] {
  return UI_MODULES.filter((mod) => mod.status === "coming-soon");
}

export function getModuleBySlug(slug: string): UIModule | undefined {
  return UI_MODULES.find((mod) => mod.slug === slug);
}

export function getModuleCategories(): ModuleCategory[] {
  return Array.from(new Set(UI_MODULES.map((mod) => mod.category)));
}

export function buildModuleMetadata(slug: string): Metadata {
  const mod = getModuleBySlug(slug);
  if (!mod) {
    return {
      title: "Module Not Found",
      description: SITE_CONFIG.description,
    };
  }

  return {
    title: mod.name,
    description: mod.description,
    keywords: [...mod.keywords, ...SITE_CONFIG.keywords],
    alternates: {
      canonical: mod.href,
    },
    openGraph: {
      title: `${mod.name} | ${SITE_CONFIG.name}`,
      description: mod.description,
      url: mod.href,
      siteName: SITE_CONFIG.name,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${mod.name} | ${SITE_CONFIG.name}`,
      description: mod.shortDescription,
    },
  };
}
