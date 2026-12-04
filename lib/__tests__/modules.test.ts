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
  it("registers unique slugs and valid module routes for all 7 modules", () => {
    const modules = getAllModules();
    const slugs = modules.map((m) => m.slug);

    expect(modules.length).toBeGreaterThanOrEqual(7);
    expect(new Set(slugs).size).toBe(slugs.length);

    for (const mod of modules) {
      expect(mod.href).toBe(`/modules/${mod.slug}`);
      expect(mod.name.trim().length).toBeGreaterThan(0);
      expect(mod.description.trim().length).toBeGreaterThan(0);
      expect(mod.features.length).toBeGreaterThan(0);
    }
  });

  it("partitions live and upcoming modules accurately with all 7 core modules live", () => {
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
        "form-builder",
        "json-inspector",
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
    expect(getModuleBySlug("form-builder")?.name).toBe("Form Builder & Wizard");
    expect(getModuleBySlug("json-inspector")?.name).toBe("API & JSON Studio");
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
        "Developer Tools",
        "Utilities",
      ])
    );
    expect(new Set(categories).size).toBe(categories.length);
  });

  it("builds complete SEO metadata for registered modules", () => {
    const meta = buildModuleMetadata("form-builder");

    expect(meta.title).toBe("Form Builder & Wizard");
    expect(meta.description).toContain("Form Builder");
    expect(meta.alternates?.canonical).toBe("/modules/form-builder");
    expect(meta.openGraph?.title).toContain("Form Builder & Wizard");
    expect(meta.twitter?.title).toContain("Form Builder & Wizard");
  });

  it("returns fallback metadata for unknown slugs", () => {
    const meta = buildModuleMetadata("missing");
    expect(meta.title).toBe("Module Not Found");
  });
});
