import { describe, expect, it } from "vitest";
import {
  buildWorkspaceCommands,
  fuzzyMatch,
  parseRecentIds,
  rankCommands,
} from "../fuzzySearch";

describe("Command Palette fuzzy search engine (fuzzySearch)", () => {
  it("matches exact prefixes, subsequences, and rejects missing characters", () => {
    const exact = fuzzyMatch("kanban", "Kanban Workspace");
    const subseq = fuzzyMatch("kw", "Kanban Workspace");
    const miss = fuzzyMatch("xyz", "Kanban Workspace");

    expect(exact.matched).toBe(true);
    expect(exact.indices).toEqual([0, 1, 2, 3, 4, 5]);

    expect(subseq.matched).toBe(true);
    expect(subseq.indices).toEqual([0, 7]);

    expect(exact.score).toBeGreaterThan(subseq.score);
    expect(miss.matched).toBe(false);
  });

  it("ranks commands by fuzzy relevance and boosts recent items on empty query", () => {
    const commands = buildWorkspaceCommands();

    const emiResults = rankCommands(commands, "emi");
    expect(emiResults[0].item.id).toBe("nav-emi-calculator");

    const recentBoosted = rankCommands(commands, "", ["action-copy-url"]);
    expect(recentBoosted[0].item.id).toBe("action-copy-url");
    expect(recentBoosted[0].isRecent).toBe(true);
  });

  it("parses recent IDs defensively from storage strings", () => {
    expect(parseRecentIds(JSON.stringify(["a", "b", 123]))).toEqual(["a", "b"]);
    expect(parseRecentIds("not-json")).toEqual([]);
    expect(parseRecentIds(null)).toEqual([]);
  });
});
