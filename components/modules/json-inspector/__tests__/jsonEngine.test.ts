import { describe, expect, it } from "vitest";
import {
  computeJsonDiff,
  generateCurlCommand,
  safeParseJson,
  sortJsonKeysDeep,
} from "../jsonEngine";

describe("API & JSON Studio engine (jsonEngine)", () => {
  it("parses valid JSON with stats and reports clean errors for malformed JSON", () => {
    const ok = safeParseJson('{"b": 2, "a": {"nested": [1, 2]}}');
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.stats.totalKeys).toBe(3);
      expect(ok.stats.maxDepth).toBe(4);
      expect(ok.stats.arrayCount).toBe(1);
    }

    const bad = safeParseJson("{invalid:");
    expect(bad.ok).toBe(false);
    const empty = safeParseJson("   ");
    expect(empty.ok).toBe(false);
  });

  it("sorts object keys recursively without mutating arrays order", () => {
    const sorted = sortJsonKeysDeep({ z: 1, a: { d: 4, c: 3 } });
    expect(JSON.stringify(sorted)).toBe('{"a":{"c":3,"d":4},"z":1}');
  });

  it("computes deep structural JSON diffs with exact JSONPath entries", () => {
    const diff = computeJsonDiff(
      { version: "1.0", keep: true, removedKey: 42, items: [1, 2] },
      { version: "2.0", keep: true, addedKey: "new", items: [1, 3] }
    );

    expect(diff.added).toBe(1);
    expect(diff.removed).toBe(1);
    expect(diff.changed).toBe(2);
    expect(diff.unchanged).toBe(2);

    expect(diff.entries.find((e) => e.path === "$.addedKey")?.kind).toBe("added");
    expect(diff.entries.find((e) => e.path === "$.removedKey")?.kind).toBe("removed");
    expect(diff.entries.find((e) => e.path === "$.items[1]")?.kind).toBe("changed");
  });

  it("generates valid cURL snippets for GET and POST requests", () => {
    const getCurl = generateCurlCommand({
      method: "GET",
      url: "https://api.acme.io/items",
      headers: { Accept: "application/json" },
    });
    expect(getCurl).toContain("curl -X GET");
    expect(getCurl).toContain('"https://api.acme.io/items"');
    expect(getCurl).not.toContain("-d ");

    const postCurl = generateCurlCommand({
      method: "POST",
      url: "https://api.acme.io/items",
      headers: { "Content-Type": "application/json" },
      body: '{"name":"test"}',
    });
    expect(postCurl).toContain("curl -X POST");
    expect(postCurl).toContain(`-d '{"name":"test"}'`);
  });
});
