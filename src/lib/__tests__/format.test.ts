import { describe, expect, it } from "vitest";
import {
  createFormatter,
  formatHourLabel,
  formatHours,
  formatTime,
  formatTimeRange,
} from "../format";

describe("formatTime", () => {
  it.each([
    ["00:00", "00:00", "12:00 AM"],
    ["08:00", "08:00", "8:00 AM"],
    ["12:00", "12:00", "12:00 PM"],
    ["12:30", "12:30", "12:30 PM"],
    ["15:00", "15:00", "3:00 PM"],
    ["23:59", "23:59", "11:59 PM"],
    ["00:45", "00:45", "12:45 AM"],
    ["11:59", "11:59", "11:59 AM"],
  ])("formats %s as %s (24h) and %s (12h)", (time, h24, h12) => {
    expect(formatTime(time, "24h")).toBe(h24);
    expect(formatTime(time, "12h")).toBe(h12);
  });

  it("defaults to the 24-hour clock", () => {
    expect(formatTime("08:00")).toBe("08:00");
  });

  it("returns unparseable input unchanged", () => {
    expect(formatTime("soon", "12h")).toBe("soon");
    expect(formatTime("", "24h")).toBe("");
  });
});

describe("formatTimeRange", () => {
  it("joins start and end with an en dash in either clock format", () => {
    expect(formatTimeRange("08:00", "09:30", "24h")).toBe("08:00–09:30");
    expect(formatTimeRange("08:00", "09:30", "12h")).toBe("8:00 AM–9:30 AM");
  });

  it("crosses noon and handles the day's edges", () => {
    expect(formatTimeRange("10:00", "12:00", "12h")).toBe("10:00 AM–12:00 PM");
    expect(formatTimeRange("12:30", "15:00", "12h")).toBe("12:30 PM–3:00 PM");
    expect(formatTimeRange("00:00", "23:59", "12h")).toBe("12:00 AM–11:59 PM");
    expect(formatTimeRange("00:00", "23:59", "24h")).toBe("00:00–23:59");
  });

  it("does not change the stored HH:MM inputs", () => {
    const shift = { startTime: "15:00", endTime: "18:00" };
    formatTimeRange(shift.startTime, shift.endTime, "12h");
    expect(shift).toEqual({ startTime: "15:00", endTime: "18:00" });
  });
});

describe("formatHourLabel", () => {
  it.each([
    [0, "00:00", "12 AM"],
    [7, "07:00", "7 AM"],
    [8, "08:00", "8 AM"],
    [12, "12:00", "12 PM"],
    [15, "15:00", "3 PM"],
    [19, "19:00", "7 PM"],
    [23, "23:00", "11 PM"],
    [24, "24:00", "12 AM"],
  ])("labels hour %i as %s (24h) and %s (12h)", (hour, h24, h12) => {
    expect(formatHourLabel(hour, "24h")).toBe(h24);
    expect(formatHourLabel(hour, "12h")).toBe(h12);
  });
});

describe("formatHours", () => {
  it("uses a decimal point and a tight unit in English", () => {
    expect(formatHours(7.5)).toBe("7.5h");
    expect(formatHours(8, "en")).toBe("8h");
    expect(formatHours(1.333, "en")).toBe("1.33h");
    expect(formatHours(0, "en")).toBe("0h");
    expect(formatHours(-0, "en")).toBe("0h");
  });

  it("uses a decimal comma and a spaced unit in Finnish", () => {
    expect(formatHours(7.5, "fi")).toBe("7,5 h");
    expect(formatHours(8, "fi")).toBe("8 h");
    expect(formatHours(1.333, "fi")).toBe("1,33 h");
    expect(formatHours(-0, "fi")).toBe("0 h");
  });
});

describe("createFormatter", () => {
  it("binds locale and clock format", () => {
    const f = createFormatter("fi", "12h");
    expect(f.hours(1.5)).toBe("1,5 h");
    expect(f.time("15:00")).toBe("3:00 PM");
    expect(f.timeRange("08:00", "09:30")).toBe("8:00 AM–9:30 AM");
    expect(f.hourLabel(7)).toBe("7 AM");

    const g = createFormatter("en", "24h");
    expect(g.hours(1.5)).toBe("1.5h");
    expect(g.timeRange("08:00", "09:30")).toBe("08:00–09:30");
    expect(g.hourLabel(7)).toBe("07:00");
  });
});
