import type {
  CurlRequestConfig,
  JsonDiffEntry,
  JsonDiffSummary,
  JsonParseResult,
  JsonStats,
  JsonValue,
} from "./types";

export const SAMPLE_JSON_BASE = `{
  "service": "ui-modules-lab",
  "version": "2.0.0",
  "environment": "production",
  "features": {
    "themeSwitcher": true,
    "commandPalette": true,
    "virtualizedGrid": true
  },
  "modules": [
    { "slug": "todo", "status": "live", "tests": 21 },
    { "slug": "emi-calculator", "status": "live", "tests": 18 },
    { "slug": "data-grid", "status": "live", "tests": 7 }
  ],
  "limits": {
    "maxRows": 5000,
    "cacheTtlSeconds": 900
  }
}`;

export const SAMPLE_JSON_COMPARE = `{
  "service": "ui-modules-lab",
  "version": "2.1.0",
  "environment": "production",
  "features": {
    "themeSwitcher": true,
    "commandPalette": true,
    "virtualizedGrid": true,
    "jsonDiffStudio": true
  },
  "modules": [
    { "slug": "todo", "status": "live", "tests": 21 },
    { "slug": "emi-calculator", "status": "live", "tests": 18 },
    { "slug": "data-grid", "status": "live", "tests": 12 }
  ],
  "limits": {
    "maxRows": 10000
  }
}`;

export function computeJsonStats(value: JsonValue, rawText?: string): JsonStats {
  let totalKeys = 0;
  let maxDepth = 0;
  let objectCount = 0;
  let arrayCount = 0;
  let primitiveCount = 0;

  const walk = (node: JsonValue, depth: number) => {
    if (depth > maxDepth) maxDepth = depth;

    if (node === null || typeof node !== "object") {
      primitiveCount += 1;
      return;
    }

    if (Array.isArray(node)) {
      arrayCount += 1;
      for (const item of node) {
        walk(item, depth + 1);
      }
      return;
    }

    objectCount += 1;
    const keys = Object.keys(node);
    totalKeys += keys.length;
    for (const key of keys) {
      walk(node[key], depth + 1);
    }
  };

  walk(value, 1);

  const serialized = rawText ?? JSON.stringify(value);
  const byteSize = new TextEncoder().encode(serialized).length;

  return {
    totalKeys,
    maxDepth,
    objectCount,
    arrayCount,
    primitiveCount,
    byteSize,
  };
}

export function sortJsonKeysDeep(value: JsonValue): JsonValue {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((item) => sortJsonKeysDeep(item));
  }
  const sorted: Record<string, JsonValue> = {};
  for (const key of Object.keys(value).sort((a, b) => a.localeCompare(b))) {
    sorted[key] = sortJsonKeysDeep(value[key]);
  }
  return sorted;
}

export function safeParseJson(raw: string): JsonParseResult {
  if (!raw.trim()) {
    return { ok: false, error: "JSON input is empty." };
  }

  try {
    const value = JSON.parse(raw) as JsonValue;
    const formatted = JSON.stringify(value, null, 2);
    const minified = JSON.stringify(value);
    const stats = computeJsonStats(value, raw);
    return { ok: true, value, formatted, minified, stats };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax.",
    };
  }
}

function isPlainObject(value: JsonValue): value is Record<string, JsonValue> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function computeJsonDiff(
  left: JsonValue,
  right: JsonValue
): JsonDiffSummary {
  const entries: JsonDiffEntry[] = [];

  const diffNode = (a: JsonValue | undefined, b: JsonValue | undefined, path: string) => {
    if (a === undefined && b !== undefined) {
      entries.push({ path, kind: "added", after: b });
      return;
    }
    if (a !== undefined && b === undefined) {
      entries.push({ path, kind: "removed", before: a });
      return;
    }
    if (a === undefined || b === undefined) return;

    if (Array.isArray(a) && Array.isArray(b)) {
      const maxLen = Math.max(a.length, b.length);
      for (let i = 0; i < maxLen; i++) {
        diffNode(a[i], b[i], `${path}[${i}]`);
      }
      return;
    }

    if (isPlainObject(a) && isPlainObject(b)) {
      const allKeys = Array.from(
        new Set([...Object.keys(a), ...Object.keys(b)])
      ).sort((x, y) => x.localeCompare(y));
      for (const key of allKeys) {
        const nextPath = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key)
          ? `${path}.${key}`
          : `${path}["${key}"]`;
        diffNode(a[key], b[key], nextPath);
      }
      return;
    }

    if (a === b) {
      entries.push({ path, kind: "unchanged", before: a, after: b });
    } else {
      entries.push({ path, kind: "changed", before: a, after: b });
    }
  };

  diffNode(left, right, "$");

  let added = 0;
  let removed = 0;
  let changed = 0;
  let unchanged = 0;

  for (const entry of entries) {
    if (entry.kind === "added") added++;
    else if (entry.kind === "removed") removed++;
    else if (entry.kind === "changed") changed++;
    else unchanged++;
  }

  return { entries, added, removed, changed, unchanged };
}

export function generateCurlCommand(config: CurlRequestConfig): string {
  const parts: string[] = [`curl -X ${config.method}`];
  const safeUrl = config.url.trim() || "https://example.com/api";
  parts.push(`"${safeUrl}"`);

  for (const [key, val] of Object.entries(config.headers)) {
    const cleanKey = key.trim();
    const cleanVal = val.trim();
    if (cleanKey && cleanVal) {
      parts.push(`-H "${cleanKey}: ${cleanVal}"`);
    }
  }

  if (
    config.body &&
    config.body.trim().length > 0 &&
    config.method !== "GET" &&
    config.method !== "DELETE"
  ) {
    const escaped = config.body.trim().replace(/'/g, "'\\''");
    parts.push(`-d '${escaped}'`);
  }

  return parts.join(" \\\n  ");
}
