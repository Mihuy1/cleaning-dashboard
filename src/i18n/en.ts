import type {
  CleanerStatus,
  ImpactSeverity,
  OvertimeReason,
  UnavailableReason,
} from "../data";
import type { ClockFormat } from "../lib/format";
import type { ThemePreference } from "../theme/theme";

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/**
 * English UI copy. Every user-facing string lives here; the Finnish
 * dictionary (`fi.ts`) has the same shape (`Messages`). Copy must follow
 * GLOSSARY.md terms strictly.
 */
export const en = {
  app: {
    documentTitle: "Cleaning Dashboard",
  },
  preferences: {
    label: "Display preferences",
    language: "Language",
    clockFormat: "Clock format",
    clock: {
      "24h": "24h",
      "12h": "12h",
    } satisfies Record<ClockFormat, string>,
    clockDescription: {
      "24h": "24-hour clock",
      "12h": "12-hour clock",
    } satisfies Record<ClockFormat, string>,
    theme: "Theme",
    themeOption: {
      system: "System theme",
      light: "Light theme",
      dark: "Dark theme",
    } satisfies Record<ThemePreference, string>,
  },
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
  errors: {
    actionFailed: "That change could not be applied. The schedule was left unchanged.",
    dismiss: "Dismiss error",
  },
  newShift: {
    title: "New Shift",
    description: "Creates an Unassigned Shift for today.",
    customer: "Customer",
    customerOption: (name: string, area: string) => `${name} — ${area}`,
    startTime: "Start time (HH:MM)",
    endTime: "End time (HH:MM)",
    timePlaceholder: "HH:MM",
    timeHint: (example: string, exampleDisplay: string) =>
      `Enter times in 24-hour format, e.g. ${example} for ${exampleDisplay}.`,
    submit: "Create Shift",
    errors: {
      startInvalid: "Enter a valid start time in 24-hour HH:MM format (00:00–23:59).",
      endInvalid: "Enter a valid end time in 24-hour HH:MM format (00:00–23:59).",
      endNotAfterStart: "End time must be later than start time.",
    },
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
      "Select Assign to rank available Cleaners by Overtime, Familiar Cleaner, and travel time.",
    noCancelled: "No Cancelled Shifts · Terminal until Reset Demo",
    cancelledHint: "Terminal until Reset Demo",
    unassignedList: "Unassigned Shifts",
    cancelledList: "Cancelled Shifts",
    unassignedBadge: "Unassigned",
    cancelledBadge: "Cancelled",
    duration: "Duration",
    area: "Area",
    assign: "Assign",
    cancel: "Cancel",
    cancelTitle: "Cancel Shift",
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
    unassign: "Unassign",
    unassignTitle: "Unassign Shift",
    cancel: "Cancel",
    cancelShift: "Cancel Shift",
    selectedShift: "Selected Shift",
    selectedShiftDetails: "Selected Shift details",
    closeSelectedShift: "Close Shift details",
    cleaner: "Cleaner",
    familiarCleanerShort: (visits: number) =>
      `Familiar Cleaner (${visits} past ${plural(visits, "Customer Visit", "Customer Visits")})`,
  },
  drawer: {
    eyebrow: "Assign Shift",
    close: "Close Assignment Drawer",
    shiftSummary: "Shift details",
    time: "Time",
    duration: "Duration",
    area: "Area",
    availableHeading: (count: number) => `Available Cleaners (${count})`,
    availableList: "Available Cleaners",
    rankingHint: "Ranked by Familiar Cleaner & fit",
    rank: (rank: number) => `#${rank}`,
    homeArea: "Home Area",
    pastVisits: (count: number) =>
      `${count} past ${plural(count, "visit", "visits")}`,
    familiarCleaner: (count: number) =>
      `Familiar Cleaner: ${count} past ${plural(count, "Customer Visit", "Customer Visits")}`,
    newCustomer: "No past Customer Visits with this Customer",
    travel: "Travel time",
    travelMinutes: (minutes: number) => `${minutes} min`,
    today: "Today",
    week: "Week",
    overtime: {
      daily: "Daily Overtime",
      weekly: "Weekly Overtime",
      both: "Daily & Weekly Overtime",
    } satisfies Record<OvertimeReason, string>,
    consentRequired: "Cleaner consent required",
    assign: "Assign",
    assignCleaner: (cleanerName: string) => `Assign ${cleanerName}`,
    noneAvailableTitle: "No available Cleaners",
    noneAvailableBody:
      "No active Cleaner can take this Shift without a time overlap or travel buffer conflict. Cancel the Shift, or check the reasons under Unavailable.",
    cancelShift: "Cancel Shift",
    unavailableToggle: (count: number) => `Unavailable (${count})`,
    unavailableList: "Unavailable Cleaners",
    unavailableReason: {
      absent: "Absent",
      overlap: "Time overlap",
      travel_buffer: "Not enough travel buffer",
    } satisfies Record<UnavailableReason, string>,
  },
  impact: {
    label: (cleanerName: string) => `Downstream impact of assigning ${cleanerName}`,
    severity: {
      critical: "Critical",
      warning: "Warning",
      caution: "Caution",
    } satisfies Record<ImpactSeverity, string>,
    moreShifts: (count: number) => `(+${count} more)`,
    details: "Details",
    hide: "Hide",
    affectedShifts: "Affected Unassigned Shifts",
    shiftLabel: (timeRange: string, customerName: string) =>
      `${timeRange} ${customerName}`,
    shiftDetails: (timeRange: string, customerName: string, area: string) =>
      `${timeRange} · ${customerName} (${area})`,
    before: "Before",
    after: "After",
    headline: {
      noCandidates: (shift: string) =>
        `Leaves ${shift} with 0 available Cleaners`,
      forcesOvertime: (shift: string) => `Forces Overtime on ${shift}`,
      increasesOvertime: (hours: string, shift: string) =>
        `+${hours} more Overtime on ${shift}`,
      noFamiliarLeft: (shift: string) => `No Familiar Cleaner left for ${shift}`,
      losesBestFamiliar: (shift: string) =>
        `Loses best Familiar Cleaner on ${shift}`,
      familiarNeedsOvertime: (cleanerName: string, shift: string) =>
        `Best Familiar Cleaner (${cleanerName}) on ${shift} now requires Overtime`,
    },
    value: {
      availableCleaners: (count: number) =>
        `${count} available ${plural(count, "Cleaner", "Cleaners")}`,
      nonOvertimeCleaners: (count: number) =>
        `${count} non-Overtime ${plural(count, "Cleaner", "Cleaners")}`,
      overtimeOnly: (count: number) =>
        `Overtime only (${count} ${plural(count, "Cleaner", "Cleaners")})`,
      cleanerOvertime: (cleanerName: string, hours: string) =>
        `${cleanerName} (+${hours} Overtime)`,
      familiarCleaner: (cleanerName: string, visits: number) =>
        `${cleanerName} (${visits} past ${plural(visits, "Customer Visit", "Customer Visits")})`,
      familiarCleanerNoOvertime: (cleanerName: string, visits: number) =>
        `${cleanerName} (${visits} past ${plural(visits, "Customer Visit", "Customer Visits")}, no Overtime)`,
      noFamiliarLeft: "No Familiar Cleaner left",
      noNonOvertimeFamiliarLeft: "No non-Overtime Familiar Cleaner left",
    },
  },
  dialog: {
    close: "Close dialog",
    dismiss: "Cancel",
    time: "Time",
    customer: "Customer",
    area: "Area",
    currentCleaner: "Current Cleaner",
    markAbsent: {
      title: (cleanerName: string) => `Mark ${cleanerName} Absent`,
      body: (cleanerName: string, shiftCount: number) =>
        `Marking ${cleanerName} Absent moves ${shiftCount} assigned ${plural(shiftCount, "Shift", "Shifts")} to Unassigned Shifts for reassignment.`,
      confirm: "Mark Absent",
    },
    markActive: {
      title: (cleanerName: string) => `Mark ${cleanerName} Active`,
      body: (cleanerName: string) =>
        `${cleanerName} returns to Active status and becomes available for new assignments.`,
      note: "Previously unassigned Shifts stay in Unassigned Shifts; they are not reassigned automatically.",
      confirm: "Mark Active",
    },
    unassignShift: {
      title: "Unassign Shift",
      body: "Move this Shift back to Unassigned Shifts? The Cleaner's hours are recalculated.",
      confirm: "Unassign Shift",
    },
    cancelShift: {
      title: "Cancel Shift",
      body: "Cancelling a Shift is permanent until Reset Demo.",
      confirm: "Cancel Shift",
      dismiss: "Keep Shift",
    },
    overtimeAssign: {
      title: "Confirm Overtime Assignment",
      body: (cleanerName: string, overtimeLabel: string) =>
        `Assigning ${cleanerName} to this Shift triggers ${overtimeLabel}.`,
      projectedDaily: "Projected daily hours",
      projectedWeekly: "Projected weekly hours",
      versusCap: (projected: string, cap: string) => `${projected} / ${cap} cap`,
      consent: "Cleaner consent is required before confirming Overtime.",
      confirm: "Confirm Overtime",
    },
    resetDemo: {
      title: "Reset Demo",
      body: "Restore all Cleaners and Shifts to the initial demo dataset? Every change made since the last reset is cleared.",
      confirm: "Reset Demo",
    },
  },
};

export type Messages = typeof en;
