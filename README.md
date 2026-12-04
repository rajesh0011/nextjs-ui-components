# UI Modules Lab — Next.js 16 Interactive Component Suite

A production-grade, SEO-optimized, multi-page Next.js 16 & React 19 UI component suite built with TypeScript, Tailwind CSS v4, Vitest, and React Testing Library. Each module lives on its own statically prerendered route with dedicated SEO metadata, JSON-LD structured data, dynamic Open Graph images, dark/light/system theming, and comprehensive unit tests.

## Live Modules

| Module | Route | Category | Key Engineering Highlights |
| --- | --- | --- | --- |
| **Todo Application** | `/modules/todo` | Productivity | Pure `useReducer` architecture, priorities, categories, due dates & overdue detection, live filters/sorting, `localStorage` persistence |
| **Global EMI Calculator** | `/modules/emi-calculator` | Finance | Free live exchange-rate & 200+ country APIs (`/api/currency-data`), auto-conversion, SVG donut breakdown, P25–P100 payoff percentiles, rate benchmark percentile, DTI gauge, CSV amortization export |
| **Interactive Data Grid** | `/modules/data-grid` | Data Visualization | 50 / 500 / 5,000+ row scaler, virtualized scrolling + pagination modes, Shift+Click multi-column sorting, faceted filters, column toggles, inline editing, bulk actions, CSV/JSON export |
| **Kanban Workspace** | `/modules/kanban-board` | Workflow | Drag-and-drop + keyboard-accessible column transitions, Undo/Redo history stack (`Ctrl+Z` / `Ctrl+Y`), WIP limit alerts, task modal, `localStorage` persistence |
| **Command Palette (`⌘K`)** | `/modules/command-palette` | Utilities | Custom weighted fuzzy-search scorer with match highlighting, ARIA combobox keyboard nav, live score inspector, globally wired into the Navbar via `Ctrl+K` / `⌘K` |
| **Form Builder & Wizard** | `/modules/form-builder` | Workflow | Multi-step onboarding wizard, conditional show/hide rules, per-step validation, visual field builder with reordering, Draft-07 JSON Schema generator |
| **API & JSON Studio** | `/modules/json-inspector` | Developer Tools | JSON formatter/minifier/key sorter, collapsible tree with JSONPath copy, deep structural JSON diff viewer, live HTTP API tester & cURL generator |

## Architecture & Quality Highlights

- **Registry-Driven Routing (`lib/modules.ts`)**: Single source of truth automatically powering the Hub directory, Navbar, Footer, global `⌘K` Command Palette, SEO metadata, and `/sitemap.xml`.
- **SEO & Social Sharing**: Per-route `Metadata`, canonical URLs, `SoftwareApplication` / `BreadcrumbList` / `CollectionPage` JSON-LD, `/robots.txt`, `/sitemap.xml`, and generated `opengraph-image.tsx` PNG banners for every route.
- **Hydration-Safe Theme System**: Anti-flash Light / Dark / System theming controllable from both the Navbar toggle and `Ctrl+K` Command Palette.
- **Automated Testing & CI**: Vitest (`vmThreads`) + React Testing Library unit tests for every pure engine, component, and App Router page, verified via `.github/workflows/ci.yml`.

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run unit tests
npm test

# Run ESLint
npm run lint

# Create production build
npm run build
```

## Deploying

Set `NEXT_PUBLIC_SITE_URL` (e.g., `https://your-domain.vercel.app`) in your deployment environment so canonical links, Open Graph URLs, `robots.txt`, and `sitemap.xml` point to your live domain.
