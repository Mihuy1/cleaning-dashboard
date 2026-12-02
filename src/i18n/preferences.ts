import { getDefaultStorage, type StorageLike } from "../data";
import {
  CLOCK_FORMATS,
  LOCALES,
  type ClockFormat,
  type Locale,
} from "../lib/format";

/** Display preferences live under their own key, separate from domain state. */
export const PREFERENCES_STORAGE_KEY = "cleaning-dashboard-preferences";

export const DEFAULT_LOCALE: Locale = "en";

/**
 * Clock format used until the supervisor picks one manually. Both locales
 * default to 24h: the service runs in Helsinki/Espoo, and the spec's English
 * examples are 24h-first.
 */
export const DEFAULT_CLOCK_FORMAT: Record<Locale, ClockFormat> = {
  en: "24h",
  fi: "24h",
};

export interface DisplayPreferences {
  locale: Locale;
  /** Manual override; `null` follows the locale default. */
  clockFormat: ClockFormat | null;
}

export const DEFAULT_PREFERENCES: DisplayPreferences = {
  locale: DEFAULT_LOCALE,
  clockFormat: null,
};

export function resolveClockFormat(preferences: DisplayPreferences): ClockFormat {
  return preferences.clockFormat ?? DEFAULT_CLOCK_FORMAT[preferences.locale];
}

function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

function isClockFormat(value: unknown): value is ClockFormat {
  return (
    typeof value === "string" && (CLOCK_FORMATS as readonly string[]).includes(value)
  );
}

/** Reads preferences; any missing or invalid field falls back to its default. */
export function loadPreferences(
  storage: StorageLike | null = getDefaultStorage(),
): DisplayPreferences {
  if (!storage) {
    return DEFAULT_PREFERENCES;
  }
  try {
    const raw = storage.getItem(PREFERENCES_STORAGE_KEY);
    if (raw === null) {
      return DEFAULT_PREFERENCES;
    }
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return DEFAULT_PREFERENCES;
    }
    const { locale, clockFormat } = parsed as Record<string, unknown>;
    return {
      locale: isLocale(locale) ? locale : DEFAULT_LOCALE,
      clockFormat: isClockFormat(clockFormat) ? clockFormat : null,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(
  preferences: DisplayPreferences,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Gracefully ignore storage quota or availability errors
  }
}
