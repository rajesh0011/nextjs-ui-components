import type { MetadataRoute } from "next";
import { getLiveModules } from "@/lib/modules";
import { SITE_CONFIG } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = SITE_CONFIG.url.replace(/\/$/, "");
  const liveModules = getLiveModules();

  return [
    {
      url: baseUrl,
      lastModified: "2026-12-03",
      changeFrequency: "weekly",
      priority: 1,
    },
    ...liveModules.map((mod) => ({
      url: `${baseUrl}${mod.href}`,
      lastModified: mod.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
  ];
}
