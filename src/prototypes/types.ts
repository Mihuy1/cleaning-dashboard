import {
  getCustomerById,
  parseTimeToMinutes,
  type CandidateEvaluation,
  type Cleaner,
  type DashboardState,
  type OvertimeReason,
  type Shift,
  type UnavailableReason,
} from "../data";

export interface PrototypeProps {
  state: DashboardState;
  showDemoTip: boolean;
  onDismissDemoTip: () => void;
  onRequestMarkAbsent: (cleaner: Cleaner) => void;
  onRequestMarkActive: (cleaner: Cleaner) => void;
  onRequestUnassignShift: (shift: Shift) => void;
  onRequestCancelShift: (shift: Shift) => void;
  onAssignShift: (shift: Shift, evaluation: CandidateEvaluation) => void;
  onOpenNewShiftModal: () => void;
  onRequestResetDemo: () => void;
}

export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 100) / 100;
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return `${normalized}h`;
}

export function formatUnavailableReason(
  reason: UnavailableReason | null,
): string {
  switch (reason) {
    case "absent":
      return "Absent";
    case "overlap":
      return "Time overlap";
    case "travel_buffer":
      return "Not enough travel buffer";
    case null:
      return "";
  }
}

export function formatOvertimeReason(reason: OvertimeReason | null): string {
  switch (reason) {
    case "daily":
      return "Daily Overtime";
    case "weekly":
      return "Weekly Overtime";
    case "both":
      return "Daily & Weekly Overtime";
    case null:
      return "";
  }
}

export function getFamiliarVisitsCount(
  customerId: string,
  cleanerId: string,
): number {
  const customer = getCustomerById(customerId);
  if (!customer) {
    return 0;
  }
  return customer.previousVisits.filter(
    (visit) => visit.cleanerId === cleanerId,
  ).length;
}

export function sortShiftsByStartTime(shifts: readonly Shift[]): Shift[] {
  return [...shifts].sort((a, b) => {
    const startDiff =
      parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime);
    if (startDiff !== 0) {
      return startDiff;
    }
    const endDiff =
      parseTimeToMinutes(a.endTime) - parseTimeToMinutes(b.endTime);
    if (endDiff !== 0) {
      return endDiff;
    }
    return a.id.localeCompare(b.id);
  });
}
