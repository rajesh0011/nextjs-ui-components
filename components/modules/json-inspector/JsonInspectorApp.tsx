"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDownAZ,
  Braces,
  Check,
  Copy,
  GitCompareArrows,
  Minimize2,
  Play,
  Sparkles,
  Terminal,
} from "lucide-react";
import { JsonTreeView } from "./JsonTreeView";
import {
  SAMPLE_JSON_BASE,
  SAMPLE_JSON_COMPARE,
  computeJsonDiff,
  generateCurlCommand,
  safeParseJson,
  sortJsonKeysDeep,
} from "./jsonEngine";
import type { HttpMethod, JsonDiffKind } from "./types";

const DIFF_BADGE: Record<JsonDiffKind, string> = {
  added:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  removed:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  changed:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  unchanged:
    "border-border bg-surface-muted text-muted-foreground",
};

const API_PRESETS = [
  {
    label: "Local Live Currency API",
    method: "GET" as HttpMethod,
    url: "/api/currency-data",
  },
  {
    label: "JSONPlaceholder Todo",
    method: "GET" as HttpMethod,
    url: "https://jsonplaceholder.typicode.com/todos/1",
  },
];

export function JsonInspectorApp() {
  const [activeTab, setActiveTab] = useState<"formatter" | "diff" | "api">(
    "formatter"
  );

  // Tab 1: Formatter & Tree
  const [rawJson, setRawJson] = useState(SAMPLE_JSON_BASE);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  // Tab 2: Diff Studio
  const [leftJson, setLeftJson] = useState(SAMPLE_JSON_BASE);
  const [rightJson, setRightJson] = useState(SAMPLE_JSON_COMPARE);
  const [diffFilter, setDiffFilter] = useState<"changes" | "all" | JsonDiffKind>(
    "changes"
  );

  // Tab 3: API Tester & cURL
  const [httpMethod, setHttpMethod] = useState<HttpMethod>("GET");
  const [apiUrl, setApiUrl] = useState("/api/currency-data");
  const [requestBody, setRequestBody] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [apiResponse, setApiResponse] = useState<{
    status: number;
    durationMs: number;
    sizeBytes: number;
    raw: string;
  } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const parsedFormatter = useMemo(() => safeParseJson(rawJson), [rawJson]);
  const parsedLeft = useMemo(() => safeParseJson(leftJson), [leftJson]);
  const parsedRight = useMemo(() => safeParseJson(rightJson), [rightJson]);

  const diffResult = useMemo(() => {
    if (!parsedLeft.ok || !parsedRight.ok) return null;
    return computeJsonDiff(parsedLeft.value, parsedRight.value);
  }, [parsedLeft, parsedRight]);

  const filteredDiffEntries = useMemo(() => {
    if (!diffResult) return [];
    if (diffFilter === "all") return diffResult.entries;
    if (diffFilter === "changes") {
      return diffResult.entries.filter((e) => e.kind !== "unchanged");
    }
    return diffResult.entries.filter((e) => e.kind === diffFilter);
  }, [diffResult, diffFilter]);

  const curlSnippet = useMemo(
    () =>
      generateCurlCommand({
        method: httpMethod,
        url: apiUrl,
        headers: { Accept: "application/json" },
        body: requestBody,
      }),
    [httpMethod, apiUrl, requestBody]
  );

  const parsedApiResponse = useMemo(
    () => (apiResponse ? safeParseJson(apiResponse.raw) : null),
    [apiResponse]
  );

  const notifyCopy = (text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedNotice(label);
    window.setTimeout(() => setCopiedNotice(null), 2000);
  };

  const handleFormat = () => {
    if (parsedFormatter.ok) {
      setRawJson(parsedFormatter.formatted);
    }
  };

  const handleMinify = () => {
    if (parsedFormatter.ok) {
      setRawJson(parsedFormatter.minified);
    }
  };

  const handleSortKeys = () => {
    if (parsedFormatter.ok) {
      setRawJson(JSON.stringify(sortJsonKeysDeep(parsedFormatter.value), null, 2));
    }
  };

  const handleSendApiRequest = async () => {
    setIsSending(true);
    setApiError(null);
    const start = performance.now();

    try {
      const response = await fetch(apiUrl, {
        method: httpMethod,
        headers: { Accept: "application/json" },
        body:
          httpMethod !== "GET" &&
          httpMethod !== "DELETE" &&
          requestBody.trim().length > 0
            ? requestBody
            : undefined,
      });
      const text = await response.text();
      const durationMs = Math.max(1, Math.round(performance.now() - start));
      const sizeBytes = new TextEncoder().encode(text).length;

      setApiResponse({
        status: response.status,
        durationMs,
        sizeBytes,
        raw: text,
      });
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : "Failed to complete request."
      );
      setApiResponse(null);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3 shadow-sm">
        <div
          role="tablist"
          aria-label="API and JSON Studio modes"
          className="inline-flex flex-wrap gap-1 rounded-xl bg-surface-muted p-1"
        >
          {(
            [
              { id: "formatter", label: "Formatter & Tree", icon: Braces },
              { id: "diff", label: "JSON Diff", icon: GitCompareArrows },
              { id: "api", label: "API Tester & cURL", icon: Terminal },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-surface text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>

        {copiedNotice && (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            {copiedNotice}
          </span>
        )}
      </div>

      {/* TAB 1: JSON Formatter & Interactive Collapsible Tree */}
      {activeTab === "formatter" && (
        <div className="space-y-4">
          {/* Action & Stats Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleFormat}
                disabled={!parsedFormatter.ok}
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground disabled:opacity-40 hover:opacity-95 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Format
              </button>
              <button
                type="button"
                onClick={handleMinify}
                disabled={!parsedFormatter.ok}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground disabled:opacity-40 hover:bg-surface-muted cursor-pointer"
              >
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                Minify
              </button>
              <button
                type="button"
                onClick={handleSortKeys}
                disabled={!parsedFormatter.ok}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground disabled:opacity-40 hover:bg-surface-muted cursor-pointer"
              >
                <ArrowDownAZ className="h-3.5 w-3.5" aria-hidden="true" />
                Sort Keys
              </button>
              <button
                type="button"
                onClick={() => notifyCopy(rawJson, "Copied JSON to clipboard")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-surface-muted cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </button>
            </div>

            {parsedFormatter.ok ? (
              <div
                data-testid="json-stats-bar"
                className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground"
              >
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5">
                  Keys: {parsedFormatter.stats.totalKeys}
                </span>
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5">
                  Depth: {parsedFormatter.stats.maxDepth}
                </span>
                <span className="rounded-full bg-surface-muted px-2.5 py-0.5">
                  {parsedFormatter.stats.byteSize} B
                </span>
              </div>
            ) : (
              <span
                role="alert"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400"
              >
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {parsedFormatter.error}
              </span>
            )}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Raw JSON Editor */}
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <label
                htmlFor="json-raw-editor"
                className="block text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Raw JSON Input
              </label>
              <textarea
                id="json-raw-editor"
                rows={18}
                spellCheck={false}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                className="mt-2.5 w-full rounded-xl border border-border bg-background p-3.5 font-mono text-xs leading-relaxed text-foreground outline-none focus:border-accent"
              />
            </div>

            {/* Interactive Collapsible Tree */}
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Interactive Tree Explorer
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Hover any node to copy JSONPath
                </span>
              </div>

              <div className="mt-2.5 max-h-[420px] overflow-auto rounded-xl border border-border bg-background p-3">
                {parsedFormatter.ok ? (
                  <JsonTreeView
                    value={parsedFormatter.value}
                    onCopyPath={(path) => notifyCopy(path, `Copied ${path}`)}
                  />
                ) : (
                  <p className="py-10 text-center text-xs text-rose-600 dark:text-rose-400">
                    Fix JSON syntax errors on the left to inspect the tree.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Side-by-Side Deep JSON Diff */}
      {activeTab === "diff" && (
        <div className="space-y-5">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <label
                htmlFor="json-diff-left"
                className="block text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Base JSON (Left)
              </label>
              <textarea
                id="json-diff-left"
                rows={12}
                spellCheck={false}
                value={leftJson}
                onChange={(e) => setLeftJson(e.target.value)}
                className="mt-2 w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground outline-none focus:border-accent"
              />
              {!parsedLeft.ok && (
                <p role="alert" className="mt-1.5 text-xs text-rose-600">
                  {parsedLeft.error}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <label
                htmlFor="json-diff-right"
                className="block text-xs font-bold uppercase tracking-wider text-muted-foreground"
              >
                Target JSON (Right)
              </label>
              <textarea
                id="json-diff-right"
                rows={12}
                spellCheck={false}
                value={rightJson}
                onChange={(e) => setRightJson(e.target.value)}
                className="mt-2 w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground outline-none focus:border-accent"
              />
              {!parsedRight.ok && (
                <p role="alert" className="mt-1.5 text-xs text-rose-600">
                  {parsedRight.error}
                </p>
              )}
            </div>
          </div>

          {diffResult && (
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  data-testid="json-diff-summary"
                  className="flex flex-wrap items-center gap-2 text-xs font-semibold"
                >
                  <span className={`rounded-full border px-2.5 py-0.5 ${DIFF_BADGE.added}`}>
                    +{diffResult.added} Added
                  </span>
                  <span className={`rounded-full border px-2.5 py-0.5 ${DIFF_BADGE.removed}`}>
                    -{diffResult.removed} Removed
                  </span>
                  <span className={`rounded-full border px-2.5 py-0.5 ${DIFF_BADGE.changed}`}>
                    ~{diffResult.changed} Changed
                  </span>
                  <span className={`rounded-full border px-2.5 py-0.5 ${DIFF_BADGE.unchanged}`}>
                    ={diffResult.unchanged} Unchanged
                  </span>
                </div>

                <div className="flex items-center gap-1 text-xs">
                  {(["changes", "all", "added", "removed", "changed"] as const).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        aria-pressed={diffFilter === f}
                        onClick={() => setDiffFilter(f)}
                        className={`rounded-lg px-2.5 py-1 font-semibold capitalize cursor-pointer ${
                          diffFilter === f
                            ? "bg-accent text-accent-foreground"
                            : "bg-surface-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {f}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="mt-4 overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[600px] border-collapse text-left font-mono text-xs">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted/70 text-[11px] text-muted-foreground">
                      <th className="px-3.5 py-2.5">JSONPath</th>
                      <th className="px-3.5 py-2.5">Type</th>
                      <th className="px-3.5 py-2.5">Before</th>
                      <th className="px-3.5 py-2.5">After</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredDiffEntries.map((entry) => (
                      <tr key={entry.path} className="hover:bg-surface-muted/40">
                        <td className="px-3.5 py-2.5 font-semibold text-foreground">
                          {entry.path}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                              DIFF_BADGE[entry.kind]
                            }`}
                          >
                            {entry.kind}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-rose-600 dark:text-rose-300">
                          {entry.before !== undefined
                            ? JSON.stringify(entry.before)
                            : "—"}
                        </td>
                        <td className="px-3.5 py-2.5 text-emerald-600 dark:text-emerald-300">
                          {entry.after !== undefined
                            ? JSON.stringify(entry.after)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Quick API Tester & cURL Generator */}
      {activeTab === "api" && (
        <div className="space-y-5">
          <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-muted-foreground">
                Quick Endpoints:
              </span>
              {API_PRESETS.map((preset) => (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => {
                    setHttpMethod(preset.method);
                    setApiUrl(preset.url);
                  }}
                  className="rounded-lg border border-border bg-background px-2.5 py-1 font-medium text-foreground hover:border-accent/40 hover:bg-surface-muted cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <select
                aria-label="HTTP method"
                value={httpMethod}
                onChange={(e) => setHttpMethod(e.target.value as HttpMethod)}
                className="rounded-xl border border-border bg-background px-3 py-2.5 font-mono text-xs font-bold text-foreground outline-none focus:border-accent"
              >
                {(["GET", "POST", "PUT", "PATCH", "DELETE"] as const).map(
                  (m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  )
                )}
              </select>

              <input
                type="text"
                aria-label="Request URL"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="https://api.example.com/v1/resource or /api/currency-data"
                className="flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 font-mono text-xs text-foreground outline-none focus:border-accent"
              />

              <button
                type="button"
                disabled={isSending}
                onClick={() => void handleSendApiRequest()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-accent px-5 py-2.5 text-xs font-semibold text-accent-foreground hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {isSending ? "Sending..." : "Send Request"}
              </button>
            </div>

            {httpMethod !== "GET" && httpMethod !== "DELETE" && (
              <div>
                <label
                  htmlFor="api-request-body"
                  className="block text-xs font-semibold text-foreground"
                >
                  JSON Request Body
                </label>
                <textarea
                  id="api-request-body"
                  rows={4}
                  value={requestBody}
                  onChange={(e) => setRequestBody(e.target.value)}
                  placeholder='{"hello": "world"}'
                  className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono text-xs text-foreground outline-none focus:border-accent"
                />
              </div>
            )}

            {/* Generated cURL Command */}
            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Generated cURL
                </span>
                <button
                  type="button"
                  onClick={() => notifyCopy(curlSnippet, "Copied cURL command")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer"
                >
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  Copy cURL
                </button>
              </div>
              <pre
                data-testid="curl-snippet"
                className="mt-2 overflow-x-auto font-mono text-xs text-foreground"
              >
                {curlSnippet}
              </pre>
            </div>
          </div>

          {/* API Response Output */}
          {apiError && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs font-semibold text-rose-700 dark:text-rose-300"
            >
              Request failed: {apiError}
            </div>
          )}

          {apiResponse && (
            <div
              data-testid="api-response-panel"
              className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3 text-xs">
                <div className="flex items-center gap-2 font-mono">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 font-bold ${
                      apiResponse.status >= 200 && apiResponse.status < 300
                        ? DIFF_BADGE.added
                        : DIFF_BADGE.removed
                    }`}
                  >
                    HTTP {apiResponse.status}
                  </span>
                  <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-muted-foreground">
                    {apiResponse.durationMs} ms
                  </span>
                  <span className="rounded-full bg-surface-muted px-2.5 py-0.5 text-muted-foreground">
                    {apiResponse.sizeBytes} B
                  </span>
                </div>
              </div>

              <div className="mt-3 max-h-[380px] overflow-auto rounded-xl border border-border bg-background p-3">
                {parsedApiResponse?.ok ? (
                  <JsonTreeView
                    value={parsedApiResponse.value}
                    onCopyPath={(path) => notifyCopy(path, `Copied ${path}`)}
                  />
                ) : (
                  <pre className="font-mono text-xs text-foreground">
                    {apiResponse.raw}
                  </pre>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
