"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { SET_THEME_EVENT } from "@/components/theme/ThemeProvider";
import { CommandPalettePanel } from "./CommandPalettePanel";
import {
  RECENT_COMMANDS_STORAGE_KEY,
  buildWorkspaceCommands,
  parseRecentIds,
} from "./fuzzySearch";
import type { CommandItem } from "./types";

export const OPEN_PALETTE_EVENT = "ui-modules-lab:open-command-palette";

export function GlobalCommandPalette() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const commands = useMemo(() => buildWorkspaceCommands(), []);

  const syncRecentFromStorage = useCallback(() => {
    try {
      const saved = parseRecentIds(
        window.localStorage.getItem(RECENT_COMMANDS_STORAGE_KEY)
      );
      setRecentIds(saved);
    } catch {
      // Ignore storage access failures
    }
  }, []);

  const openPalette = useCallback(() => {
    syncRecentFromStorage();
    setIsOpen(true);
  }, [syncRecentFromStorage]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => {
          const next = !prev;
          if (next) syncRecentFromStorage();
          return next;
        });
      }
    };
    const onCustomOpen = () => openPalette();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_PALETTE_EVENT, onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_PALETTE_EVENT, onCustomOpen);
    };
  }, [openPalette, syncRecentFromStorage]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const recordRecent = useCallback((id: string) => {
    setRecentIds((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, 5);
      try {
        window.localStorage.setItem(
          RECENT_COMMANDS_STORAGE_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleExecute = useCallback(
    (command: CommandItem) => {
      recordRecent(command.id);
      setIsOpen(false);

      if (command.actionType === "navigate" && command.href) {
        router.push(command.href);
        setToast(`Navigated to ${command.title.replace(/^Open |^Go to /, "")}`);
      } else if (command.actionType === "open-sitemap" && command.href) {
        window.open(command.href, "_blank", "noopener,noreferrer");
        setToast(`Opened ${command.href}`);
      } else if (command.actionType === "copy-url") {
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(window.location.href);
        }
        setToast("Copied current page URL to clipboard");
      } else if (command.actionType === "set-theme" && command.themeTarget) {
        window.dispatchEvent(
          new CustomEvent(SET_THEME_EVENT, { detail: command.themeTarget })
        );
        setToast(`Switched theme to ${command.themeTarget}`);
      } else if (command.actionType === "scroll-top") {
        window.scrollTo({ top: 0, behavior: "smooth" });
        setToast("Scrolled to top");
      }
    },
    [recordRecent, router]
  );

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        aria-label="Open command palette"
        className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground cursor-pointer"
      >
        <Search className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden md:inline">Quick Jump</span>
        <kbd className="rounded border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
          ⌘K
        </kbd>
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global Command Palette"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-20 backdrop-blur-xs sm:pt-28"
        >
          <div className="w-full max-w-2xl">
            <CommandPalettePanel
              commands={commands}
              recentIds={recentIds}
              onExecute={handleExecute}
              onClose={() => setIsOpen(false)}
              autoFocus
              inputId="global-command-palette"
            />
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-indigo-500/30 bg-surface px-4 py-2.5 text-xs font-semibold text-foreground shadow-lg"
        >
          {toast}
        </div>
      )}
    </>
  );
}
