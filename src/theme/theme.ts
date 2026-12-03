import { getDefaultStorage, type StorageLike } from "../data";

/** The theme the supervisor picked; `system` follows the OS setting. */
export type ThemePreference = "system" | "light" | "dark";
/** The theme actually shown. */
export type Theme = "light" | "dark";

export const THEME_PREFERENCES: readonly ThemePreference[] = [
  "system",
  "light",
  "dark",
];

/**
 * Stored as a bare string under its own key so the inline boot script in
 * `index.html` can apply it before first paint. Keep the two in step.
 */
export const THEME_STORAGE_KEY = "cleaning-dashboard-theme";

export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";

export const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)";

function isThemePreference(value: unknown): value is ThemePreference {
  return (
    typeof value === "string" &&
    (THEME_PREFERENCES as readonly string[]).includes(value)
  );
}

export function loadThemePreference(
  storage: StorageLike | null = getDefaultStorage(),
): ThemePreference {
  try {
    const stored = storage?.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : DEFAULT_THEME_PREFERENCE;
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function saveThemePreference(
  preference: ThemePreference,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  try {
    storage?.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Gracefully ignore storage quota or availability errors
  }
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): Theme {
  if (preference === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return preference;
}

/** `matchMedia` for the OS dark preference, or `null` where unsupported (jsdom). */
export function getDarkMediaQuery(): MediaQueryList | null {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(DARK_MEDIA_QUERY)
    : null;
}
