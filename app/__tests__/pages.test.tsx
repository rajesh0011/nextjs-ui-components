import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import HomePage, { metadata as homeMetadata } from "../page";
import TodoModulePage, {
  metadata as todoMetadata,
} from "../modules/todo/page";
import EmiCalculatorModulePage, {
  metadata as emiMetadata,
} from "../modules/emi-calculator/page";
import DataGridModulePage, {
  metadata as dataGridMetadata,
} from "../modules/data-grid/page";
import KanbanBoardModulePage, {
  metadata as kanbanMetadata,
} from "../modules/kanban-board/page";
import CommandPaletteModulePage, {
  metadata as paletteMetadata,
} from "../modules/command-palette/page";
import FormBuilderModulePage, {
  metadata as formMetadata,
} from "../modules/form-builder/page";
import JsonInspectorModulePage, {
  metadata as jsonMetadata,
} from "../modules/json-inspector/page";
import robots from "../robots";
import sitemap from "../sitemap";
import { getFallbackCurrencyData } from "@/lib/currency";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
  }),
}));

describe("App Router pages and SEO conventions", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => getFallbackCurrencyData(),
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the Home hub page with links to all 7 live modules", () => {
    render(<HomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /dedicated pages for every interactive ui module/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /open emi calculator/i })
    ).toHaveAttribute("href", "/modules/emi-calculator");
    expect(
      screen.getByRole("link", { name: /open interactive data grid/i })
    ).toHaveAttribute("href", "/modules/data-grid");
    expect(
      screen.getByRole("link", { name: /open kanban workspace/i })
    ).toHaveAttribute("href", "/modules/kanban-board");
    expect(
      screen.getByRole("link", { name: /open command palette/i })
    ).toHaveAttribute("href", "/modules/command-palette");
    expect(
      screen.getByRole("link", { name: /open form builder & wizard/i })
    ).toHaveAttribute("href", "/modules/form-builder");
    expect(
      screen.getByRole("link", { name: /open api & json studio/i })
    ).toHaveAttribute("href", "/modules/json-inspector");

    expect(homeMetadata.alternates?.canonical).toBe("/");
  });

  it("renders the dedicated Todo & EMI module pages with SEO metadata", async () => {
    const { unmount } = render(<TodoModulePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /todo application/i })
    ).toBeInTheDocument();
    expect(todoMetadata.alternates?.canonical).toBe("/modules/todo");
    unmount();

    render(<EmiCalculatorModulePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /emi calculator/i })
    ).toBeInTheDocument();
    expect(await screen.findByText(/fallback •/i)).toBeInTheDocument();
    expect(emiMetadata.alternates?.canonical).toBe("/modules/emi-calculator");
  });

  it("renders Data Grid, Kanban, Command Palette, Form Builder, and API & JSON Studio pages", () => {
    const cases = [
      {
        Component: DataGridModulePage,
        heading: /interactive data grid/i,
        canonical: "/modules/data-grid",
        meta: dataGridMetadata,
      },
      {
        Component: KanbanBoardModulePage,
        heading: /kanban workspace/i,
        canonical: "/modules/kanban-board",
        meta: kanbanMetadata,
      },
      {
        Component: CommandPaletteModulePage,
        heading: /command palette/i,
        canonical: "/modules/command-palette",
        meta: paletteMetadata,
      },
      {
        Component: FormBuilderModulePage,
        heading: /form builder & wizard/i,
        canonical: "/modules/form-builder",
        meta: formMetadata,
      },
      {
        Component: JsonInspectorModulePage,
        heading: /api & json studio/i,
        canonical: "/modules/json-inspector",
        meta: jsonMetadata,
      },
    ];

    for (const { Component, heading, canonical, meta } of cases) {
      const { unmount } = render(<Component />);
      expect(
        screen.getByRole("heading", { level: 1, name: heading })
      ).toBeInTheDocument();
      expect(meta.alternates?.canonical).toBe(canonical);
      unmount();
    }
  });

  it("generates valid robots.txt and sitemap.xml entries for all 7 live routes", () => {
    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);

    const urls = sitemap().map((e) => e.url);

    for (const slug of [
      "todo",
      "emi-calculator",
      "data-grid",
      "kanban-board",
      "command-palette",
      "form-builder",
      "json-inspector",
    ]) {
      expect(urls.some((u) => u.endsWith(`/modules/${slug}`))).toBe(true);
    }
  });
});
