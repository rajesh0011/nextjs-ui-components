"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Command as CommandIcon,
  History,
  Keyboard,
  Sparkles,
} from "lucide-react";
import { CommandPalettePanel } from "./CommandPalettePanel";
import { OPEN_PALETTE_EVENT } from "./GlobalCommandPalette";
import { buildWorkspaceCommands } from "./fuzzySearch";
import type { CommandItem } from "./types";

interface ExecutionLogEntry {
  id: string;
  title: string;
  category: string;
  executedAt: string;
}

export function CommandPaletteShowcase() {
  const router = useRouter();
  const commands = useMemo(() => buildWorkspaceCommands(), []);
  const [recentIds, setRecentIds] = useState<string[]>([
    "nav-data-grid",
    "nav-kanban-board",
  ]);
  const [executionLog, setExecutionLog] = useState<ExecutionLogEntry[]>([]);
  const [navigateOnSelect, setNavigateOnSelect] = useState(false);

  const handleExecute = (command: CommandItem) => {
    setRecentIds((prev) =>
      [command.id, ...prev.filter((id) => id !== command.id)].slice(0, 5)
    );
    setExecutionLog((prev) => [
      {
        id: `${command.id}-${Date.now()}`,
        title: command.title,
        category: command.category,
        executedAt: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 7),
    ]);

    if (navigateOnSelect && command.actionType === "navigate" && command.href) {
      router.push(command.href);
    }
  };

  const openGlobalModal = () => {
    window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
  };

  return (
    <div className="space-y-6">
      {/* Top Action Banner */}
      <section className="flex flex-col gap-4 rounded-2xl border border-purple-500/25 bg-gradient-to-r from-purple-600/10 via-indigo-600/10 to-sky-600/10 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
            <Sparkles className="h-4.5 w-4.5 text-purple-500" aria-hidden="true" />
            Live Global Shortcut Enabled Everywhere
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Press{" "}
            <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              Ctrl+K
            </kbd>{" "}
            (or{" "}
            <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-foreground">
              ⌘K
            </kbd>{" "}
            on macOS) from any page in this app to open the modal launcher, or
            test the embedded fuzzy engine with live match scores below.
          </p>
        </div>

        <button
          type="button"
          onClick={openGlobalModal}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-accent-foreground shadow-sm hover:opacity-95 cursor-pointer"
        >
          <CommandIcon className="h-4 w-4" aria-hidden="true" />
          Launch Global ⌘K Modal
        </button>
      </section>

      {/* Main Split: Embedded Playground + Activity & Shortcuts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-label="Interactive command palette playground"
          className="space-y-3 lg:col-span-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-foreground">
              Embedded Playground (Fuzzy Score Inspector Enabled)
            </h3>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={navigateOnSelect}
                onChange={(e) => setNavigateOnSelect(e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600"
              />
              Navigate on Enter/Click (off = log only)
            </label>
          </div>

          <CommandPalettePanel
            commands={commands}
            recentIds={recentIds}
            onExecute={handleExecute}
            showScores
            inputId="playground-command-palette"
          />
        </section>

        <aside className="space-y-4 lg:col-span-4">
          {/* Execution Log */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <History className="h-4 w-4 text-indigo-500" aria-hidden="true" />
              Command Execution Log
            </h3>

            {executionLog.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Select or press <kbd className="rounded border border-border bg-surface-muted px-1 font-mono text-[10px]">Enter</kbd> on any command in the playground to inspect execution events.
              </p>
            ) : (
              <ul
                data-testid="command-execution-log"
                className="mt-3 space-y-2"
              >
                {executionLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-xl border border-border bg-background px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground truncate">
                        {entry.title}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                        {entry.executedAt}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {entry.category}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Keyboard Navigation Reference */}
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <Keyboard className="h-4 w-4 text-purple-500" aria-hidden="true" />
              Keyboard Controls
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              {[
                ["Ctrl+K / ⌘K", "Toggle global command modal"],
                ["↑ / ↓", "Move active selection smoothly"],
                ["Home / End", "Jump to first or last command"],
                ["Enter", "Execute highlighted command"],
                ["Esc", "Close active command dialog"],
              ].map(([keys, desc]) => (
                <div
                  key={keys}
                  className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5 last:border-0 last:pb-0"
                >
                  <dt className="font-mono text-[11px] font-semibold text-foreground">
                    {keys}
                  </dt>
                  <dd className="text-right text-muted-foreground">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
