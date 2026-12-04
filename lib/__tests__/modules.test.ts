import { describe, expect, it } from "vitest";
import {
  UI_MODULES,
  buildModuleMetadata,
  getAllModules,
  getLiveModules,
  getModuleBySlug,
  getModuleCategories,
  getUpcomingModules,
} from "../modules";

describe("Module registry (lib/modules)", () => {
  it("registers unique slugs and valid module routes", () => {
    const modules = getAllModules();
    const slugs = modules.map((m) => m.slug);

    expect(modules.length).toBeGreaterThanOrEqual(5);
    expect(new Set(slugs).size).toBe(slugs.length);

    for (const mod of modules) {
      expect(mod.href).toBe(`/modules/${mod.slug}`);
      expect(mod.name.trim().length).toBeGreaterThan(0);
      expect(mod.description.trim().length).toBeGreaterThan(0);
      expect(mod.features.length).toBeGreaterThan(0);
    }
  });

  it("partitions live and upcoming modules accurately with all 5 core modules live", () => {
    const live = getLiveModules();
    const upcoming = getUpcomingModules();
    const liveSlugs = live.map((m) => m.slug);

    expect(liveSlugs).toEqual(
      expect.arrayContaining([
        "todo",
        "emi-calculator",
        "data-grid",
        "kanban-board",
        "command-palette",
      ])
    );
    expect(live.length + upcoming.length).toBe(UI_MODULES.length);
  });

  it("retrieves modules by slug and returns undefined for unknown slugs", () => {
    expect(getModuleBySlug("todo")?.name).toBe("Todo Application");
    expect(getModuleBySlug("emi-calculator")?.name).toBe("EMI Calculator");
    expect(getModuleBySlug("data-grid")?.name).toBe("Interactive Data Grid");
    expect(getModuleBySlug("kanban-board")?.name).toBe("Kanban Workspace");
    expect(getModuleBySlug("command-palette")?.name).toBe("Command Palette");
    expect(getModuleBySlug("non-existent-module")).toBeUndefined();
  });

  it("returns deduplicated module categories", () => {
    const categories = getModuleCategories();
    expect(categories).toEqual(
      expect.arrayContaining([
        "Productivity",
        "Finance",
        "Data Visualization",
        "Workflow",
        "Utilities",
      ])
    );
    expect(new Set(categories).size).toBe(categories.length);
  });

  it("builds complete SEO metadata for registered modules", () => {
    const meta = buildModuleMetadata("data-grid");

    expect(meta.title).toBe("Interactive Data Grid");
    expect(meta.description).toContain("Data Grid");
    expect(meta.alternates?.canonical).toBe("/modules/data-grid");
    expect(meta.openGraph?.title).toContain("Interactive Data Grid");
    expect(meta.twitter?.title).toContain("Interactive Data Grid");
  });

  it("returns fallback metadata for unknown slugs", () => {
    const meta = buildModuleMetadata("missing");
    expect(meta.title).toBe("Module Not Found");
  });
});
