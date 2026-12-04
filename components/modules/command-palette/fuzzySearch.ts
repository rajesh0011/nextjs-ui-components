import { getLiveModules } from "@/lib/modules";
import type { CommandItem, FuzzyMatchResult, RankedCommand } from "./types";

export const RECENT_COMMANDS_STORAGE_KEY = "ui-modules-lab:recent-commands:v1";

/**
 * Pure fuzzy subsequence matcher with weighted scoring:
 * - Rewards exact prefix matches
 * - Rewards consecutive matched characters (streaks)
 * - Rewards word-boundary starts (after space, hyphen, slash, or uppercase camelCase)
 * - Lightly penalizes distance gaps between matches
 */
export function fuzzyMatch(query: string, target: string): FuzzyMatchResult {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) {
    return { matched: true, score: 1, indices: [] };
  }

  const lowerTarget = target.toLowerCase();
  const indices: number[] = [];
  let qIdx = 0;
  let score = 0;
  let streak = 0;
  let prevMatchIdx = -1;

  for (let tIdx = 0; tIdx < lowerTarget.length && qIdx < cleanQuery.length; tIdx++) {
    if (lowerTarget[tIdx] === cleanQuery[qIdx]) {
      indices.push(tIdx);

      // Base match score
      score += 10;

      // Prefix bonus
      if (tIdx === qIdx) {
        score += 14;
      }

      // Word boundary bonus
      const prevChar = tIdx > 0 ? target[tIdx - 1] : "";
      const isBoundary =
        tIdx === 0 ||
        prevChar === " " ||
        prevChar === "-" ||
        prevChar === "/" ||
        (target[tIdx] >= "A" && target[tIdx] <= "Z");
      if (isBoundary) {
        score += 12;
      }

      // Consecutive streak bonus vs gap penalty
      if (prevMatchIdx === tIdx - 1) {
        streak += 1;
        score += streak * 8;
      } else {
        streak = 0;
        if (prevMatchIdx !== -1) {
          score -= Math.min(8, tIdx - prevMatchIdx - 1);
        }
      }

      prevMatchIdx = tIdx;
      qIdx += 1;
    }
  }

  if (qIdx !== cleanQuery.length) {
    return { matched: false, score: 0, indices: [] };
  }

  // Exact match bonus
  if (lowerTarget === cleanQuery) {
    score += 50;
  }

  return {
    matched: true,
    score: Math.max(1, score),
    indices,
  };
}

export function buildWorkspaceCommands(): CommandItem[] {
  const liveModules = getLiveModules();

  const moduleCommands: CommandItem[] = liveModules.map((mod, idx) => ({
    id: `nav-${mod.slug}`,
    title: `Open ${mod.name}`,
    subtitle: mod.shortDescription,
    category: "Navigation",
    keywords: [mod.slug, mod.category, mod.complexity, ...mod.keywords],
    shortcut: ["G", String(idx + 1)],
    href: mod.href,
    actionType: "navigate",
  }));

  return [
    {
      id: "nav-home",
      title: "Go to Modules Hub",
      subtitle: "Return to the main overview and directory of all UI modules",
      category: "Navigation",
      keywords: ["home", "directory", "hub", "index", "modules"],
      shortcut: ["G", "H"],
      href: "/",
      actionType: "navigate",
    },
    ...moduleCommands,
    {
      id: "action-theme-dark",
      title: "Switch to Dark Theme",
      subtitle: "Apply dark color palette across every module",
      category: "Workspace Actions",
      keywords: ["theme", "dark", "night", "mode", "appearance"],
      shortcut: ["T", "D"],
      themeTarget: "dark",
      actionType: "set-theme",
    },
    {
      id: "action-theme-light",
      title: "Switch to Light Theme",
      subtitle: "Apply crisp light color palette across every module",
      category: "Workspace Actions",
      keywords: ["theme", "light", "day", "mode", "appearance"],
      shortcut: ["T", "L"],
      themeTarget: "light",
      actionType: "set-theme",
    },
    {
      id: "action-theme-system",
      title: "Use System Theme",
      subtitle: "Match your operating system light or dark preference",
      category: "Workspace Actions",
      keywords: ["theme", "system", "auto", "os", "appearance"],
      themeTarget: "system",
      actionType: "set-theme",
    },
    {
      id: "action-copy-url",
      title: "Copy Current Page URL",
      subtitle: "Copy the active route link to your clipboard",
      category: "Workspace Actions",
      keywords: ["share", "link", "clipboard", "copy"],
      shortcut: ["C", "U"],
      actionType: "copy-url",
    },
    {
      id: "action-scroll-top",
      title: "Scroll to Top",
      subtitle: "Smoothly jump back to the top of the current workspace",
      category: "Workspace Actions",
      keywords: ["top", "scroll", "up"],
      shortcut: ["T"],
      actionType: "scroll-top",
    },
    {
      id: "dev-sitemap",
      title: "Inspect SEO Sitemap XML",
      subtitle: "Open the statically generated /sitemap.xml route",
      category: "Developer Tools",
      keywords: ["seo", "sitemap", "xml", "crawlers"],
      href: "/sitemap.xml",
      actionType: "open-sitemap",
    },
    {
      id: "dev-currency-api",
      title: "Inspect Live Currency API JSON",
      subtitle: "View /api/currency-data live world exchange rate payload",
      category: "Developer Tools",
      keywords: ["api", "currency", "exchange", "json", "emi"],
      href: "/api/currency-data",
      actionType: "open-sitemap",
    },
  ];
}

export function rankCommands(
  commands: readonly CommandItem[],
  query: string,
  recentIds: readonly string[] = []
): RankedCommand[] {
  const cleanQuery = query.trim();
  const recentRankMap = new Map<string, number>();
  recentIds.forEach((id, idx) => recentRankMap.set(id, recentIds.length - idx));

  const results: RankedCommand[] = [];

  for (const item of commands) {
    const isRecent = recentRankMap.has(item.id);
    const recentBonus = (recentRankMap.get(item.id) ?? 0) * 5;

    if (!cleanQuery) {
      results.push({
        item,
        score: 10 + recentBonus,
        titleIndices: [],
        isRecent,
      });
      continue;
    }

    const titleMatch = fuzzyMatch(cleanQuery, item.title);
    const subtitleMatch = fuzzyMatch(cleanQuery, item.subtitle);
    const keywordScores = item.keywords.map((kw) => fuzzyMatch(cleanQuery, kw));
    const bestKeywordScore = keywordScores.reduce(
      (max, res) => (res.matched && res.score > max ? res.score : max),
      0
    );

    if (!titleMatch.matched && !subtitleMatch.matched && bestKeywordScore === 0) {
      continue;
    }

    const combinedScore =
      (titleMatch.matched ? titleMatch.score * 2 : 0) +
      (subtitleMatch.matched ? Math.round(subtitleMatch.score * 0.6) : 0) +
      Math.round(bestKeywordScore * 0.9) +
      recentBonus;

    results.push({
      item,
      score: combinedScore,
      titleIndices: titleMatch.matched ? titleMatch.indices : [],
      isRecent,
    });
  }

  return results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.title.localeCompare(b.item.title);
  });
}

export function parseRecentIds(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string").slice(0, 5);
  } catch {
    return [];
  }
}
