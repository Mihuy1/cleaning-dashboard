import { parseTimeToMinutes, type Shift } from "../../data";

export const DEFAULT_AXIS_START_HOUR = 7;
export const DEFAULT_AXIS_END_HOUR = 19;

export interface TimelineAxis {
  startHour: number;
  endHour: number;
  startMinutes: number;
  totalMinutes: number;
  hours: number[];
}

/**
 * Hourly axis defaulting to 07:00–19:00, expanded to whole hours so every
 * non-cancelled Shift fits.
 */
export function computeTimelineAxis(shifts: readonly Shift[]): TimelineAxis {
  let minHour = DEFAULT_AXIS_START_HOUR;
  let maxHour = DEFAULT_AXIS_END_HOUR;

  for (const shift of shifts) {
    if (shift.status === "cancelled") {
      continue;
    }
    minHour = Math.min(minHour, Math.floor(parseTimeToMinutes(shift.startTime) / 60));
    maxHour = Math.max(maxHour, Math.ceil(parseTimeToMinutes(shift.endTime) / 60));
  }

  const startHour = Math.max(0, minHour);
  const endHour = Math.min(24, Math.max(startHour + 1, maxHour));
  const hours: number[] = [];
  for (let hour = startHour; hour <= endHour; hour += 1) {
    hours.push(hour);
  }

  return {
    startHour,
    endHour,
    startMinutes: startHour * 60,
    totalMinutes: (endHour - startHour) * 60,
    hours,
  };
}

/** Horizontal offset of a point in time (minutes since midnight) as a percentage of the axis. */
export function axisPercent(axis: TimelineAxis, minutes: number): number {
  return ((minutes - axis.startMinutes) / axis.totalMinutes) * 100;
}
