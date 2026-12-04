"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "ui-modules-lab:theme:v1";
export const SET_THEME_EVENT = "ui-modules-lab:set-theme";

interface ThemeContextValue {
  theme: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setTheme: (next: ThemePreference) => void;
  cycleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getSystemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyThemeToDocument(preference: ThemePreference): ResolvedTheme {
  const resolved: ResolvedTheme =
    preference === "system" ? getSystemTheme() : preference;
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.setAttribute("data-theme-pref", preference);
  }
  return resolved;
}

export function isValidThemePreference(
  value: unknown
): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>("light");

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    const resolved = applyThemeToDocument(next);
    setResolvedTheme(resolved);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const cycleTheme = useCallback(() => {
    const order: ThemePreference[] = ["light", "dark", "system"];
    const nextIdx = (order.indexOf(theme) + 1) % order.length;
    setTheme(order[nextIdx]);
  }, [theme, setTheme]);

  // Listen for OS theme changes & custom global theme events (from Ctrl+K palette)
  useEffect(() => {
    const mql =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;

    const handleSystemChange = () => {
      try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        const pref: ThemePreference = isValidThemePreference(stored)
          ? stored
          : "system";
        if (pref === "system") {
          setResolvedTheme(applyThemeToDocument("system"));
        }
      } catch {
        setResolvedTheme(applyThemeToDocument("system"));
      }
    };

    const handleCustomTheme = (event: Event) => {
      const detail = (event as CustomEvent<ThemePreference>).detail;
      if (isValidThemePreference(detail)) {
        setTheme(detail);
      }
    };

    // Hydrate from localStorage via microtask to stay lint-clean
    const initTimer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
        if (isValidThemePreference(stored)) {
          setThemeState(stored);
          setResolvedTheme(applyThemeToDocument(stored));
          return;
        }
      } catch {
        // Fallback to system
      }
      setResolvedTheme(applyThemeToDocument("system"));
    }, 0);

    mql?.addEventListener("change", handleSystemChange);
    window.addEventListener(SET_THEME_EVENT, handleCustomTheme);

    return () => {
      window.clearTimeout(initTimer);
      mql?.removeEventListener("change", handleSystemChange);
      window.removeEventListener(SET_THEME_EVENT, handleCustomTheme);
    };
  }, [setTheme]);

  return (
    <ThemeContext.Provider
      value={{ theme, resolvedTheme, setTheme, cycleTheme }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "system",
      resolvedTheme: "light",
      setTheme: () => {},
      cycleTheme: () => {},
    };
  }
  return ctx;
}
