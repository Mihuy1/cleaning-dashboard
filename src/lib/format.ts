/**
 * Pure display formatting helpers. Domain data always stays in 24-hour
 * "HH:MM" strings; these helpers only shape what the UI shows, based on the
 * active display locale (number formatting) and clock format (12h / 24h).
 */

export type Locale = "en" | "fi";
export type ClockFormat = "12h" | "24h";

export const LOCALES: readonly Locale[] = ["en", "fi"];
export const CLOCK_FORMATS: readonly ClockFormat[] = ["24h", "12h"];

const TIME_PATTERN = /^(\d{1,2}):(\d{2})$/;

/**
 * Hour amounts: English uses a decimal point and a tight unit (`7.5h`);
 * Finnish uses a decimal comma and a spaced unit (`7,5 h`). Rounded to at
 * most two decimals.
 */
export function formatHours(hours: number, locale: Locale = "en"): string {
  const rounded = Math.round(hours * 100) / 100;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return locale === "fi"
    ? `${String(normalized).replace(".", ",")} h`
    : `${normalized}h`;
}

function to12Hour(hours: number): { hour: number; period: "AM" | "PM" } {
  const normalized = hours % 24;
  return {
    hour: normalized % 12 === 0 ? 12 : normalized % 12,
    period: normalized < 12 ? "AM" : "PM",
  };
}

/**
 * Formats a 24-hour `"HH:MM"` string for display: `08:00` (24h) or
 * `8:00 AM` (12h). Unparseable input is returned unchanged.
 */
export function formatTime(time: string, clock: ClockFormat = "24h"): string {
  const match = TIME_PATTERN.exec(time);
  if (!match) {
    return time;
  }
  const hours = Number(match[1]);
  const minutes = match[2];
  if (clock === "24h") {
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  }
  const { hour, period } = to12Hour(hours);
  return `${hour}:${minutes} ${period}`;
}

/** `08:00–09:30` (24h) or `8:00 AM–9:30 AM` (12h). */
export function formatTimeRange(
  startTime: string,
  endTime: string,
  clock: ClockFormat = "24h",
): string {
  return `${formatTime(startTime, clock)}–${formatTime(endTime, clock)}`;
}

/** Whole-hour axis label: `07:00` (24h) or `7 AM` (12h). Hour 24 is midnight. */
export function formatHourLabel(hour: number, clock: ClockFormat = "24h"): string {
  if (clock === "24h") {
    return `${String(hour).padStart(2, "0")}:00`;
  }
  const { hour: displayHour, period } = to12Hour(hour);
  return `${displayHour} ${period}`;
}

/** Formatters bound to the active locale and clock format. */
export interface Formatter {
  hours: (hours: number) => string;
  time: (time: string) => string;
  timeRange: (startTime: string, endTime: string) => string;
  hourLabel: (hour: number) => string;
}

export function createFormatter(locale: Locale, clock: ClockFormat): Formatter {
  return {
    hours: (hours) => formatHours(hours, locale),
    time: (time) => formatTime(time, clock),
    timeRange: (startTime, endTime) => formatTimeRange(startTime, endTime, clock),
    hourLabel: (hour) => formatHourLabel(hour, clock),
  };
}
