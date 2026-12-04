"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import {
  ArrowRight,
  Clock,
  Command as CommandIcon,
  CornerDownLeft,
  Search,
  Sparkles,
  Terminal,
} from "lucide-react";
import { rankCommands } from "./fuzzySearch";
import type { CommandItem, RankedCommand } from "./types";

interface CommandPalettePanelProps {
  commands: readonly CommandItem[];
  recentIds: readonly string[];
  onExecute: (command: CommandItem) => void;
  onClose?: () => void;
  showScores?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  inputId?: string;
}

function HighlightedTitle({
  text,
  indices,
}: {
  text: string;
  indices: readonly number[];
}) {
  if (indices.length === 0) return <>{text}</>;
  const matchSet = new Set(indices);

  return (
    <>
      {Array.from(text).map((char, idx) =>
        matchSet.has(idx) ? (
          <mark
            key={idx}
            className="rounded-xs bg-indigo-500/20 px-0.25 font-bold text-indigo-700 dark:text-indigo-200"
          >
            {char}
          </mark>
        ) : (
          <span key={idx}>{char}</span>
        )
      )}
    </>
  );
}

export function CommandPalettePanel({
  commands,
  recentIds,
  onExecute,
  onClose,
  showScores = false,
  autoFocus = false,
  placeholder = "Type a command or search modules (e.g. emi, kanban, grid)...",
  inputId = "command-palette-input",
}: CommandPalettePanelProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const ranked = useMemo(
    () => rankCommands(commands, query, recentIds),
    [commands, query, recentIds]
  );

  const safeActiveIndex =
    ranked.length === 0 ? -1 : Math.min(activeIndex, ranked.length - 1);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (ranked.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % ranked.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (ranked.length === 0) return;
      setActiveIndex((prev) => (prev - 1 + ranked.length) % ranked.length);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(0, ranked.length - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (safeActiveIndex >= 0 && ranked[safeActiveIndex]) {
        onExecute(ranked[safeActiveIndex].item);
      }
    } else if (event.key === "Escape" && onClose) {
      event.preventDefault();
      onClose();
    }
  };

  const activeOptionId =
    safeActiveIndex >= 0 && ranked[safeActiveIndex]
      ? `${inputId}-option-${ranked[safeActiveIndex].item.id}`
      : undefined;

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
      {/* Search Combobox Header */}
      <div className="flex items-center gap-3 border-b border-border px-4 py-3.5">
        <Search
          className="h-4.5 w-4.5 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={`${inputId}-listbox`}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          aria-label="Search commands"
          autoFocus={autoFocus}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
            }}
            className="rounded-md px-2 py-0.5 text-xs font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground cursor-pointer"
          >
            Clear
          </button>
        )}
        {onClose && (
          <kbd className="hidden rounded-md border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground sm:inline-block">
            ESC
          </kbd>
        )}
      </div>

      {/* Results Listbox */}
      <div
        id={`${inputId}-listbox`}
        role="listbox"
        aria-label="Command search results"
        className="max-h-80 overflow-y-auto p-2"
      >
        {ranked.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <p className="text-sm font-semibold text-foreground">
              No commands matched &ldquo;{query}&rdquo;
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try searching for &ldquo;todo&rdquo;, &ldquo;emi&rdquo;,
              &ldquo;kanban&rdquo;, &ldquo;grid&rdquo;, or &ldquo;url&rdquo;.
            </p>
          </div>
        ) : (
          ranked.map((entry: RankedCommand, idx: number) => {
            const isActive = idx === safeActiveIndex;
            return (
              <div
                key={entry.item.id}
                id={`${inputId}-option-${entry.item.id}`}
                role="option"
                aria-selected={isActive}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => onExecute(entry.item)}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
                  isActive
                    ? "bg-accent/12 text-foreground"
                    : "text-foreground hover:bg-surface-muted/60"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                      isActive
                        ? "border-accent/40 bg-accent text-accent-foreground"
                        : "border-border bg-background text-muted-foreground"
                    }`}
                  >
                    {entry.item.category === "Navigation" ? (
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    ) : entry.item.category === "Developer Tools" ? (
                      <Terminal className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold">
                        <HighlightedTitle
                          text={entry.item.title}
                          indices={entry.titleIndices}
                        />
                      </span>
                      {entry.isRecent && !query.trim() && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          <Clock className="h-2.5 w-2.5" aria-hidden="true" />
                          Recent
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {entry.item.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {showScores && query.trim().length > 0 && (
                    <span
                      data-testid={`score-${entry.item.id}`}
                      className="rounded-full border border-purple-500/25 bg-purple-500/10 px-2 py-0.5 font-mono text-[10px] font-bold text-purple-700 dark:text-purple-300"
                    >
                      score {entry.score}
                    </span>
                  )}

                  <span className="hidden rounded-md bg-surface-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:inline-block">
                    {entry.item.category}
                  </span>

                  {entry.item.shortcut && (
                    <span className="hidden items-center gap-0.5 sm:inline-flex">
                      {entry.item.shortcut.map((key) => (
                        <kbd
                          key={key}
                          className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground"
                        >
                          {key}
                        </kbd>
                      ))}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Keyboard Hints */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-muted/50 px-4 py-2 text-[11px] text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <kbd className="rounded border border-border bg-background px-1 py-0.25 font-mono text-[10px]">
              ↑↓
            </kbd>
            Navigate
          </span>
          <span className="inline-flex items-center gap-1">
            <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
            Execute
          </span>
        </div>
        <span className="inline-flex items-center gap-1 font-medium">
          <CommandIcon className="h-3 w-3" aria-hidden="true" />
          {ranked.length} command(s)
        </span>
      </div>
    </div>
  );
}
