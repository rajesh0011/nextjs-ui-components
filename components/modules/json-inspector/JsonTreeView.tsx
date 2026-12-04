"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Copy } from "lucide-react";
import type { JsonValue } from "./types";

interface JsonTreeNodeProps {
  name?: string;
  value: JsonValue;
  path: string;
  depth?: number;
  onCopyPath: (path: string) => void;
}

export function JsonTreeView({
  value,
  onCopyPath,
}: {
  value: JsonValue;
  onCopyPath: (path: string) => void;
}) {
  return (
    <div className="font-mono text-xs leading-relaxed">
      <JsonTreeNode value={value} path="$" depth={0} onCopyPath={onCopyPath} />
    </div>
  );
}

function JsonTreeNode({
  name,
  value,
  path,
  depth = 0,
  onCopyPath,
}: JsonTreeNodeProps) {
  const [expanded, setExpanded] = useState(depth < 2);

  const isObj = value !== null && typeof value === "object";
  const isArr = Array.isArray(value);

  if (!isObj) {
    let valueClass = "text-sky-600 dark:text-sky-300";
    let rendered = String(value);

    if (typeof value === "string") {
      valueClass = "text-emerald-600 dark:text-emerald-300";
      rendered = `"${value}"`;
    } else if (typeof value === "boolean") {
      valueClass = "text-purple-600 dark:text-purple-300";
    } else if (value === null) {
      valueClass = "text-rose-500 italic";
      rendered = "null";
    }

    return (
      <div className="group flex items-center gap-1.5 rounded-md px-1.5 py-0.5 hover:bg-surface-muted/70">
        {name !== undefined && (
          <span className="font-semibold text-foreground">{name}:</span>
        )}
        <span className={`break-all ${valueClass}`}>{rendered}</span>
        <button
          type="button"
          onClick={() => onCopyPath(path)}
          aria-label={`Copy JSONPath ${path}`}
          title={`Copy path: ${path}`}
          className="ml-auto opacity-0 transition-opacity group-hover:opacity-100 rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <Copy className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    );
  }

  const entries: Array<[string, JsonValue]> = isArr
    ? value.map((item, idx) => [String(idx), item])
    : Object.entries(value);

  const summaryLabel = isArr
    ? `Array(${entries.length})`
    : `Object{${entries.length}}`;

  return (
    <div>
      <div className="group flex items-center gap-1 rounded-md px-1 py-0.5 hover:bg-surface-muted/70">
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          className="inline-flex items-center gap-1 text-left text-foreground cursor-pointer"
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          )}
          {name !== undefined && (
            <span className="font-semibold text-foreground">{name}:</span>
          )}
          <span className="text-muted-foreground">{summaryLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => onCopyPath(path)}
          aria-label={`Copy JSONPath ${path}`}
          title={`Copy path: ${path}`}
          className="ml-auto opacity-0 transition-opacity group-hover:opacity-100 rounded p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <Copy className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>

      {expanded && (
        <div className="ml-4 border-l border-border/70 pl-2.5">
          {entries.map(([key, child]) => {
            const childPath = isArr
              ? `${path}[${key}]`
              : /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key)
                ? `${path}.${key}`
                : `${path}["${key}"]`;
            return (
              <JsonTreeNode
                key={key}
                name={isArr ? `[${key}]` : key}
                value={child}
                path={childPath}
                depth={depth + 1}
                onCopyPath={onCopyPath}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
