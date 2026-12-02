import { createContext } from "react";
import {
  createFormatter,
  type ClockFormat,
  type Formatter,
  type Locale,
} from "../lib/format";
import { en, type Messages } from "./en";
import { DEFAULT_CLOCK_FORMAT, DEFAULT_LOCALE } from "./preferences";

export interface LocaleContextValue {
  locale: Locale;
  /** The effective clock format (manual override or locale default). */
  clockFormat: ClockFormat;
  messages: Messages;
  format: Formatter;
  setLocale: (locale: Locale) => void;
  setClockFormat: (clockFormat: ClockFormat) => void;
}

/** English / 24h fallback used when no `LocaleProvider` is mounted. */
export const LocaleContext = createContext<LocaleContextValue>({
  locale: DEFAULT_LOCALE,
  clockFormat: DEFAULT_CLOCK_FORMAT[DEFAULT_LOCALE],
  messages: en,
  format: createFormatter(DEFAULT_LOCALE, DEFAULT_CLOCK_FORMAT[DEFAULT_LOCALE]),
  setLocale: () => {},
  setClockFormat: () => {},
});
