import { useEffect, useState, type ReactNode } from "react";
import type { StorageLike } from "../data";
import { ThemeContext, type ThemeContextValue } from "./context";
import {
  getDarkMediaQuery,
  loadThemePreference,
  resolveTheme,
  saveThemePreference,
  type ThemePreference,
} from "./theme";

interface ThemeProviderProps {
  /** Storage for the theme preference; `undefined` uses `localStorage`. */
  storage?: StorageLike | null;
  children: ReactNode;
}

/**
 * Holds the light / dark / system theme preference, persists it, follows OS
 * changes while on `system`, and mirrors the result onto `<html data-theme>`,
 * which switches the color tokens in `index.css`.
 */
export function ThemeProvider({ storage, children }: ThemeProviderProps) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    loadThemePreference(storage),
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState(
    () => getDarkMediaQuery()?.matches ?? false,
  );

  useEffect(() => {
    const query = getDarkMediaQuery();
    if (!query) {
      return;
    }
    const onChange = (event: MediaQueryListEvent) =>
      setSystemPrefersDark(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const theme = resolveTheme(preference, systemPrefersDark);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const value: ThemeContextValue = {
    preference,
    theme,
    setPreference: (next) => {
      setPreferenceState(next);
      saveThemePreference(next, storage);
    },
  };

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
