import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { StorageLike } from "../data";
import { createFormatter, type ClockFormat, type Locale } from "../lib/format";
import { LocaleContext, type LocaleContextValue } from "./context";
import { en, type Messages } from "./en";
import { fi } from "./fi";
import {
  loadPreferences,
  resolveClockFormat,
  savePreferences,
  type DisplayPreferences,
} from "./preferences";

const DICTIONARIES: Record<Locale, Messages> = { en, fi };

interface LocaleProviderProps {
  /** Storage for display preferences; `undefined` uses `localStorage`. */
  storage?: StorageLike | null;
  children: ReactNode;
}

/**
 * Holds the display locale and clock format, persists them separately from
 * domain state, and mirrors the locale onto `<html lang>` and the page title.
 */
export function LocaleProvider({ storage, children }: LocaleProviderProps) {
  const [preferences, setPreferences] = useState<DisplayPreferences>(() =>
    loadPreferences(storage),
  );

  const update = (next: DisplayPreferences) => {
    setPreferences(next);
    savePreferences(next, storage);
  };

  const { locale } = preferences;
  const clockFormat = resolveClockFormat(preferences);
  const messages = DICTIONARIES[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = messages.app.documentTitle;
  }, [locale, messages]);

  const format = useMemo(
    () => createFormatter(locale, clockFormat),
    [locale, clockFormat],
  );

  const value: LocaleContextValue = {
    locale,
    clockFormat,
    messages,
    format,
    setLocale: (next: Locale) => update({ ...preferences, locale: next }),
    setClockFormat: (next: ClockFormat) =>
      update({ ...preferences, clockFormat: next }),
  };

  return <LocaleContext value={value}>{children}</LocaleContext>;
}
