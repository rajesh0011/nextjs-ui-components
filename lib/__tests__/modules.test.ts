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

    expect(modules.length).toBeGreaterThan(0);
    expect(new Set(slugs).size).toBe(slugs.length);

    for (const mod of modules) {
      expect(mod.href).toBe(`/modules/${mod.slug}`);
      expect(mod.name.trim().length).toBeGreaterThan(0);
      expect(mod.description.trim().length).toBeGreaterThan(0);
      expect(mod.features.length).toBeGreaterThan(0);
    }
  });

  it("partitions live and upcoming modules accurately", () => {
    const live = getLiveModules();
    const upcoming = getUpcomingModules();

    expect(live.some((m) => m.slug === "todo")).toBe(true);
    expect(live.some((m) => m.slug === "emi-calculator")).toBe(true);
    expect(live.length + upcoming.length).toBe(UI_MODULES.length);
  });

  it("retrieves modules by slug and returns undefined for unknown slugs", () => {
    const todo = getModuleBySlug("todo");
    expect(todo?.name).toBe("Todo Application");
    const emi = getModuleBySlug("emi-calculator");
    expect(emi?.name).toBe("EMI Calculator");
    expect(getModuleBySlug("non-existent-module")).toBeUndefined();
  });

  it("returns deduplicated module categories", () => {
    const categories = getModuleCategories();
    expect(categories).toContain("Productivity");
    expect(new Set(categories).size).toBe(categories.length);
  });

  it("builds complete SEO metadata for registered modules", () => {
    const meta = buildModuleMetadata("todo");

    expect(meta.title).toBe("Todo Application");
    expect(meta.description).toContain("Todo Application");
    expect(meta.alternates?.canonical).toBe("/modules/todo");
    expect(meta.openGraph?.title).toContain("Todo Application");
    expect(meta.twitter?.title).toContain("Todo Application");
  });

  it("returns fallback metadata for unknown slugs", () => {
    const meta = buildModuleMetadata("missing");
    expect(meta.title).toBe("Module Not Found");
  });
});
