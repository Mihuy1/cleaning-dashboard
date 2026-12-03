import { createContext } from "react";
import { DEFAULT_THEME_PREFERENCE, type Theme, type ThemePreference } from "./theme";

export interface ThemeContextValue {
  preference: ThemePreference;
  /** The theme in effect after resolving `system`. */
  theme: Theme;
  setPreference: (preference: ThemePreference) => void;
}

/** Light fallback used when no `ThemeProvider` is mounted. */
export const ThemeContext = createContext<ThemeContextValue>({
  preference: DEFAULT_THEME_PREFERENCE,
  theme: "light",
  setPreference: () => {},
});
