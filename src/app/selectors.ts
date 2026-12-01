import {
  CUSTOMERS,
  evaluateAllCandidates,
  evaluateCandidateImpacts,
  getRankedAvailableCandidates,
  parseTimeToMinutes,
  type CandidateEvaluation,
  type CandidateImpactSummary,
  type Customer,
  type DashboardState,
  type Shift,
  type ShiftStatus,
} from "../data";

export interface ScheduleCounts {
  activeCleaners: number;
  totalCleaners: number;
  assignedShifts: number;
  unassignedShifts: number;
  cancelledShifts: number;
}

export function getScheduleCounts(state: DashboardState): ScheduleCounts {
  const countByStatus = (status: ShiftStatus) =>
    state.shifts.filter((shift) => shift.status === status).length;

  return {
    activeCleaners: state.cleaners.filter((c) => c.status === "active").length,
    totalCleaners: state.cleaners.length,
    assignedShifts: countByStatus("assigned"),
    unassignedShifts: countByStatus("unassigned"),
    cancelledShifts: countByStatus("cancelled"),
  };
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

export function getShiftsByStatus(
  state: DashboardState,
  status: ShiftStatus,
): Shift[] {
  return sortShiftsByStartTime(
    state.shifts.filter((shift) => shift.status === status),
  );
}

export function getAssignedShiftsForCleaner(
  state: DashboardState,
  cleanerId: string,
): Shift[] {
  return sortShiftsByStartTime(
    state.shifts.filter(
      (shift) => shift.status === "assigned" && shift.cleanerId === cleanerId,
    ),
  );
}

export function findCustomer(
  customerId: string,
  customers: readonly Customer[] = CUSTOMERS,
): Customer | undefined {
  return customers.find((customer) => customer.id === customerId);
}

/** Number of past Customer Visits the Cleaner has with the Shift's Customer. */
export function getFamiliarVisitsCount(
  customerId: string,
  cleanerId: string,
  customers: readonly Customer[] = CUSTOMERS,
): number {
  const customer = findCustomer(customerId, customers);
  if (!customer) {
    return 0;
  }
  return customer.previousVisits.filter((visit) => visit.cleanerId === cleanerId)
    .length;
}

export interface AssignmentCandidates {
  /** Available Cleaners in the domain's exact ranking order. */
  available: CandidateEvaluation[];
  /** Every ineligible Cleaner with its structured `unavailableReason`. */
  unavailable: CandidateEvaluation[];
}

/** Ranked available and ineligible Cleaners for an Unassigned Shift. */
export function getAssignmentCandidates(
  state: DashboardState,
  shift: Shift,
): AssignmentCandidates {
  return {
    available: getRankedAvailableCandidates(shift, state.cleaners, state.shifts),
    unavailable: evaluateAllCandidates(shift, state.cleaners, state.shifts).filter(
      (candidate) => !candidate.isAvailable,
    ),
  };
}

/**
 * Downstream impact of each available Cleaner for an Unassigned Shift, keyed
 * by Cleaner id. Baseline rankings of the other Unassigned Shifts are shared.
 */
export function getCandidateImpacts(
  state: DashboardState,
  shift: Shift,
): Map<string, CandidateImpactSummary> {
  const candidateIds = getRankedAvailableCandidates(
    shift,
    state.cleaners,
    state.shifts,
  ).map((candidate) => candidate.cleaner.id);
  return evaluateCandidateImpacts(state, shift, candidateIds);
}
