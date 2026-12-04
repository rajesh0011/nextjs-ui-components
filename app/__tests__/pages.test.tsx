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

  it("renders the Home hub page with heading, stats, and module launch links", () => {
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

    expect(homeMetadata.alternates?.canonical).toBe("/");
  });

  it("renders the dedicated Todo module page with SEO metadata", () => {
    render(<TodoModulePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /todo application/i })
    ).toBeInTheDocument();
    expect(todoMetadata.title).toBe("Todo Application");
    expect(todoMetadata.alternates?.canonical).toBe("/modules/todo");
  });

  it("renders the dedicated EMI Calculator module page with SEO metadata", async () => {
    render(<EmiCalculatorModulePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /emi calculator/i })
    ).toBeInTheDocument();
    expect(await screen.findByText(/fallback •/i)).toBeInTheDocument();
    expect(emiMetadata.title).toBe("EMI Calculator");
    expect(emiMetadata.alternates?.canonical).toBe("/modules/emi-calculator");
  });

  it("renders the dedicated Data Grid, Kanban, and Command Palette module pages with SEO metadata", () => {
    const { unmount: unmountGrid } = render(<DataGridModulePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /interactive data grid/i })
    ).toBeInTheDocument();
    expect(dataGridMetadata.alternates?.canonical).toBe("/modules/data-grid");
    unmountGrid();

    const { unmount: unmountKanban } = render(<KanbanBoardModulePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /kanban workspace/i })
    ).toBeInTheDocument();
    expect(kanbanMetadata.alternates?.canonical).toBe("/modules/kanban-board");
    unmountKanban();

    render(<CommandPaletteModulePage />);
    expect(
      screen.getByRole("heading", { level: 1, name: /command palette/i })
    ).toBeInTheDocument();
    expect(paletteMetadata.alternates?.canonical).toBe(
      "/modules/command-palette"
    );
  });

  it("generates valid robots.txt and sitemap.xml entries for all 5 live routes", () => {
    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);

    const urls = sitemap().map((e) => e.url);

    expect(urls.some((u) => u.endsWith("/modules/todo"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/modules/emi-calculator"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/modules/data-grid"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/modules/kanban-board"))).toBe(true);
    expect(urls.some((u) => u.endsWith("/modules/command-palette"))).toBe(true);
  });
});
