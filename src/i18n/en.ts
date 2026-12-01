import type { CleanerStatus } from "../data";

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/**
 * English UI copy. All user-facing strings live here so the localization
 * ticket can add a Finnish dictionary with the same shape (`Messages`).
 * Copy must follow GLOSSARY.md terms strictly.
 */
export const en = {
  header: {
    title: "Daily Schedule",
    statusLabel: "Schedule status",
    actionsLabel: "Schedule actions",
    activeCleaners: (active: number, total: number) =>
      `${active}/${total} Active ${plural(total, "Cleaner", "Cleaners")}`,
    assignedShifts: (count: number) =>
      `${count} Assigned ${plural(count, "Shift", "Shifts")}`,
    unassignedShifts: (count: number) =>
      `${count} Unassigned ${plural(count, "Shift", "Shifts")}`,
    cancelledShifts: (count: number) =>
      `${count} Cancelled ${plural(count, "Shift", "Shifts")}`,
    newShift: "New Shift",
    resetDemo: "Reset Demo",
  },
  demoTip: {
    label: "Demo tip",
    text: "Demo tip: Try marking Aino Korhonen absent to see Familiar Cleaner ranking, Overtime warnings, and zero-replacement handling.",
    dismiss: "Dismiss demo tip",
  },
  queue: {
    label: "Shift queue",
    tabsLabel: "Shift queue tabs",
    unassignedTab: (count: number) => `Unassigned Shifts (${count})`,
    cancelledTab: (count: number) => `Cancelled Shifts (${count})`,
    allCovered: "All Shifts covered",
    unassignedHint:
      "Select Assign to rank available Cleaners by Familiar Cleaner history and travel buffer.",
    noCancelled: "No Cancelled Shifts · Terminal until Reset Demo",
    cancelledHint: "Cancellation is terminal until Reset Demo.",
  },
  timeline: {
    label: "Cleaner timeline",
    cleanersList: "Cleaners",
    cleanersHeading: (count: number) => `Cleaners (${count})`,
    hoursAxis: "Timeline hours",
    status: {
      active: "Active",
      absent: "Absent",
    } satisfies Record<CleanerStatus, string>,
    homeArea: "Home Area",
    dailyHours: "Daily hours",
    weeklyHours: "Weekly hours",
    daily: "Daily",
    weekly: "Weekly",
    overCap: "Overtime",
    markAbsent: "Mark Absent",
    markActive: "Mark Active",
    noShifts: "No Shifts assigned today",
    absentTrack: "Marked Absent — Shifts moved to Unassigned Shifts",
    shiftsFor: (cleanerName: string) => `Shifts for ${cleanerName}`,
    familiarCleaner: (visits: number) =>
      `Familiar Cleaner: ${visits} past ${plural(visits, "Customer Visit", "Customer Visits")}`,
    unknownCustomer: "Unknown Customer",
    unknownArea: "Unknown Area",
  },
};

export type Messages = typeof en;
