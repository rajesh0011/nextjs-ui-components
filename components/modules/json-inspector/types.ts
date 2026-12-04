export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export interface JsonObject {
  [key: string]: JsonValue;
}
export type JsonArray = JsonValue[];

export interface JsonStats {
  totalKeys: number;
  maxDepth: number;
  objectCount: number;
  arrayCount: number;
  primitiveCount: number;
  byteSize: number;
}

export type JsonParseResult =
  | {
      ok: true;
      value: JsonValue;
      formatted: string;
      minified: string;
      stats: JsonStats;
    }
  | {
      ok: false;
      error: string;
    };

export type JsonDiffKind = "added" | "removed" | "changed" | "unchanged";

export interface JsonDiffEntry {
  path: string;
  kind: JsonDiffKind;
  before?: JsonValue;
  after?: JsonValue;
}

export interface JsonDiffSummary {
  entries: JsonDiffEntry[];
  added: number;
  removed: number;
  changed: number;
  unchanged: number;
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface CurlRequestConfig {
  method: HttpMethod;
  url: string;
  headers: Record<string, string>;
  body?: string;
}
