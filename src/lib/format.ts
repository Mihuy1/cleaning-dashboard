/**
 * Pure display formatting helpers. Domain data always stays in 24-hour
 * "HH:MM" strings; these helpers only shape what the UI shows. The EN/FI and
 * 12h/24h ticket extends this module with locale-aware variants.
 */

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return `${normalized}h`;
}

export function formatTime(time: string): string {
  return time;
}

export function formatTimeRange(startTime: string, endTime: string): string {
  return `${formatTime(startTime)}–${formatTime(endTime)}`;
}

export function formatHourLabel(hour: number): string {
  return formatTime(`${String(hour).padStart(2, "0")}:00`);
}
