import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import HomePage, { metadata as homeMetadata } from "../page";
import TodoModulePage, {
  metadata as todoMetadata,
} from "../modules/todo/page";
import EmiCalculatorModulePage, {
  metadata as emiMetadata,
} from "../modules/emi-calculator/page";
import robots from "../robots";
import sitemap from "../sitemap";
import { getFallbackCurrencyData } from "@/lib/currency";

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
      screen.getByRole("link", { name: /launch todo application/i })
    ).toHaveAttribute("href", "/modules/todo");

    expect(
      screen.getByRole("link", { name: /open emi calculator/i })
    ).toHaveAttribute("href", "/modules/emi-calculator");

    expect(homeMetadata.alternates?.canonical).toBe("/");
  });

  it("renders the dedicated Todo module page with SEO metadata and workspace", () => {
    render(<TodoModulePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: /todo application/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: /breadcrumb/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/task title/i)).toBeInTheDocument();

    expect(todoMetadata.title).toBe("Todo Application");
    expect(todoMetadata.alternates?.canonical).toBe("/modules/todo");
  });

  it("renders the dedicated EMI Calculator module page with SEO metadata and workspace", async () => {
    render(<EmiCalculatorModulePage />);

    expect(
      screen.getByRole("heading", { level: 1, name: /emi calculator/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: /breadcrumb/i })
    ).toBeInTheDocument();
    expect(screen.getByTestId("monthly-emi-value")).toBeInTheDocument();
    expect(
      await screen.findByText(/fallback •/i)
    ).toBeInTheDocument();

    expect(emiMetadata.title).toBe("EMI Calculator");
    expect(emiMetadata.alternates?.canonical).toBe("/modules/emi-calculator");
  });

  it("generates valid robots.txt and sitemap.xml entries for live routes only", () => {
    const robotsConfig = robots();
    expect(robotsConfig.sitemap).toMatch(/\/sitemap\.xml$/);

    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls.some((url) => url.endsWith("/modules/todo"))).toBe(true);
    expect(urls.some((url) => url.endsWith("/modules/emi-calculator"))).toBe(
      true
    );
    expect(urls.some((url) => url.includes("/modules/kanban-board"))).toBe(
      false
    );
  });
});
