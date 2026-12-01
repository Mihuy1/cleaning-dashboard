import { getRankedAvailableCandidates, parseTimeToMinutes } from "./scheduling";
import { CUSTOMERS } from "./seed";
import { assignShift } from "./state";
import type {
  CandidateEvaluation,
  Customer,
  DashboardState,
  Shift,
} from "./types";

/**
 * Downstream impact lookahead: a pure, deterministic 1-step simulation of
 * assigning a candidate Cleaner to an Unassigned Shift, reporting how that
 * choice degrades every *other* Unassigned Shift.
 *
 * The output is structured data only (kinds, severities, counts, Cleaner
 * snapshots) so the UI can render localized copy.
 */

export type ImpactSeverity = "critical" | "warning" | "caution";

export type ImpactKind =
  | "no_candidates"
  | "forces_overtime"
  | "increases_overtime"
  | "loses_familiar";

/** A ranked candidate as seen on an affected Shift, before or after. */
export interface ImpactCleanerSnapshot {
  cleanerId: string;
  cleanerName: string;
  /** Past Customer Visits with the affected Shift's Customer. */
  previousVisitsCount: number;
  isOvertime: boolean;
  /** Hours beyond the stricter of the daily and weekly caps (0 if none). */
  overtimeHours: number;
}

interface ShiftImpactBase {
  /** The other Unassigned Shift that is degraded. */
  shift: Shift;
  /** The affected Shift's Customer, or `null` if it is unknown. */
  customer: Customer | null;
  severity: ImpactSeverity;
}

/** The Shift drops from at least one available Cleaner to none. */
export interface NoCandidatesImpact extends ShiftImpactBase {
  kind: "no_candidates";
  severity: "critical";
  availableBefore: number;
  availableAfter: 0;
}

/** The Shift loses its last non-Overtime option. */
export interface ForcesOvertimeImpact extends ShiftImpactBase {
  kind: "forces_overtime";
  severity: "warning";
  nonOvertimeBefore: number;
  /** Available (all Overtime) Cleaners left. */
  overtimeOnlyAfter: number;
}

/** An Overtime-only Shift's top candidate now incurs more Overtime. */
export interface IncreasesOvertimeImpact extends ShiftImpactBase {
  kind: "increases_overtime";
  severity: "warning";
  before: ImpactCleanerSnapshot;
  after: ImpactCleanerSnapshot;
  addedOvertimeHours: number;
}

/**
 * The Shift's best Familiar Cleaner is lost.
 *
 * - `scope: "any"` — the best Familiar Cleaner among all available Cleaners
 *   drops. `after` is the best remaining Familiar Cleaner, or `null` when no
 *   Familiar Cleaner remains (severity `warning`; otherwise `caution`).
 * - `scope: "non_overtime"` — the best non-Overtime Familiar Cleaner is pushed
 *   into Overtime (severity `caution`). `after` is the best remaining
 *   non-Overtime Familiar Cleaner, or `null` when none remains.
 */
export interface LosesFamiliarImpact extends ShiftImpactBase {
  kind: "loses_familiar";
  severity: "warning" | "caution";
  scope: "any" | "non_overtime";
  before: ImpactCleanerSnapshot;
  after: ImpactCleanerSnapshot | null;
}

export type ShiftImpactItem =
  | NoCandidatesImpact
  | ForcesOvertimeImpact
  | IncreasesOvertimeImpact
  | LosesFamiliarImpact;

export interface CandidateImpactSummary {
  worstSeverity: ImpactSeverity | null;
  /** Sorted by severity (critical → warning → caution), then Shift startTime. */
  impacts: ShiftImpactItem[];
}

const SEVERITY_RANK: Record<ImpactSeverity, number> = {
  critical: 0,
  warning: 1,
  caution: 2,
};

const EPSILON = 0.001;

function emptySummary(): CandidateImpactSummary {
  return { worstSeverity: null, impacts: [] };
}

function roundHours(hours: number): number {
  const rounded = Math.round(hours * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/** Hours beyond the cap that is exceeded the most (daily or weekly). */
export function getOvertimeHours(candidate: CandidateEvaluation): number {
  const dailyExcess =
    candidate.projectedDailyHours - candidate.cleaner.maxDailyHours;
  const weeklyExcess =
    candidate.projectedWeeklyHours - candidate.cleaner.maxWeeklyHours;
  return roundHours(Math.max(0, dailyExcess, weeklyExcess));
}

function snapshot(candidate: CandidateEvaluation): ImpactCleanerSnapshot {
  return {
    cleanerId: candidate.cleaner.id,
    cleanerName: candidate.cleaner.name,
    previousVisitsCount: candidate.previousVisitsCount,
    isOvertime: candidate.isOvertime,
    overtimeHours: getOvertimeHours(candidate),
  };
}

/** Most Familiar Cleaner (first in rank order on ties), or null if none. */
function findBestFamiliar(
  candidates: readonly CandidateEvaluation[],
): CandidateEvaluation | null {
  let best: CandidateEvaluation | null = null;
  for (const candidate of candidates) {
    if (
      candidate.previousVisitsCount > 0 &&
      (!best || candidate.previousVisitsCount > best.previousVisitsCount)
    ) {
      best = candidate;
    }
  }
  return best;
}

type Degradation =
  | Omit<NoCandidatesImpact, "shift" | "customer">
  | Omit<ForcesOvertimeImpact, "shift" | "customer">
  | Omit<IncreasesOvertimeImpact, "shift" | "customer">
  | Omit<LosesFamiliarImpact, "shift" | "customer">;

/** Classifies the single highest-priority degradation of one Shift. */
function classifyDegradation(
  before: readonly CandidateEvaluation[],
  after: readonly CandidateEvaluation[],
): Degradation | null {
  if (before.length === 0) {
    return null;
  }

  if (after.length === 0) {
    return {
      kind: "no_candidates",
      severity: "critical",
      availableBefore: before.length,
      availableAfter: 0,
    };
  }

  const nonOvertimeBefore = before.filter((c) => !c.isOvertime);
  const nonOvertimeAfter = after.filter((c) => !c.isOvertime);

  if (nonOvertimeBefore.length > 0 && nonOvertimeAfter.length === 0) {
    return {
      kind: "forces_overtime",
      severity: "warning",
      nonOvertimeBefore: nonOvertimeBefore.length,
      overtimeOnlyAfter: after.length,
    };
  }

  const bestFamiliarBefore = findBestFamiliar(before);
  const bestFamiliarAfter = findBestFamiliar(after);
  const lostAllFamiliar =
    bestFamiliarBefore !== null && bestFamiliarAfter === null;

  if (before[0].isOvertime && after[0].isOvertime && !lostAllFamiliar) {
    const beforeTop = snapshot(before[0]);
    const afterTop = snapshot(after[0]);
    if (afterTop.overtimeHours > beforeTop.overtimeHours + EPSILON) {
      return {
        kind: "increases_overtime",
        severity: "warning",
        before: beforeTop,
        after: afterTop,
        addedOvertimeHours: roundHours(
          afterTop.overtimeHours - beforeTop.overtimeHours,
        ),
      };
    }
  }

  if (
    bestFamiliarBefore &&
    (bestFamiliarAfter?.previousVisitsCount ?? 0) <
      bestFamiliarBefore.previousVisitsCount
  ) {
    return {
      kind: "loses_familiar",
      severity: bestFamiliarAfter ? "caution" : "warning",
      scope: "any",
      before: snapshot(bestFamiliarBefore),
      after: bestFamiliarAfter ? snapshot(bestFamiliarAfter) : null,
    };
  }

  const bestNonOvertimeFamiliarBefore = findBestFamiliar(nonOvertimeBefore);
  const bestNonOvertimeFamiliarAfter = findBestFamiliar(nonOvertimeAfter);
  if (
    bestNonOvertimeFamiliarBefore &&
    (bestNonOvertimeFamiliarAfter?.previousVisitsCount ?? 0) <
      bestNonOvertimeFamiliarBefore.previousVisitsCount
  ) {
    return {
      kind: "loses_familiar",
      severity: "caution",
      scope: "non_overtime",
      before: snapshot(bestNonOvertimeFamiliarBefore),
      after: bestNonOvertimeFamiliarAfter
        ? snapshot(bestNonOvertimeFamiliarAfter)
        : null,
    };
  }

  return null;
}

function compareImpacts(a: ShiftImpactItem, b: ShiftImpactItem): number {
  const severityDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
  if (severityDiff !== 0) {
    return severityDiff;
  }
  const startDiff =
    parseTimeToMinutes(a.shift.startTime) - parseTimeToMinutes(b.shift.startTime);
  if (startDiff !== 0) {
    return startDiff;
  }
  const endDiff =
    parseTimeToMinutes(a.shift.endTime) - parseTimeToMinutes(b.shift.endTime);
  if (endDiff !== 0) {
    return endDiff;
  }
  return a.shift.id.localeCompare(b.shift.id);
}

interface OtherShiftBaseline {
  shift: Shift;
  customer: Customer | null;
  before: CandidateEvaluation[];
}

function computeBaselines(
  state: DashboardState,
  targetShift: Shift,
  customers: readonly Customer[],
): OtherShiftBaseline[] {
  return state.shifts
    .filter((s) => s.status === "unassigned" && s.id !== targetShift.id)
    .map((shift) => ({
      shift,
      customer: customers.find((c) => c.id === shift.customerId) ?? null,
      before: getRankedAvailableCandidates(
        shift,
        state.cleaners,
        state.shifts,
        customers,
      ),
    }));
}

function evaluateAgainstBaselines(
  state: DashboardState,
  targetShift: Shift,
  candidateCleanerId: string,
  baselines: readonly OtherShiftBaseline[],
  customers: readonly Customer[],
): CandidateImpactSummary {
  if (baselines.length === 0) {
    return emptySummary();
  }

  let nextState: DashboardState;
  try {
    nextState = assignShift(state, targetShift.id, candidateCleanerId, customers);
  } catch {
    // The candidate cannot take the target Shift, so there is nothing to simulate.
    return emptySummary();
  }

  const impacts: ShiftImpactItem[] = [];
  for (const { shift, customer, before } of baselines) {
    const after = getRankedAvailableCandidates(
      shift,
      nextState.cleaners,
      nextState.shifts,
      customers,
    );
    const degradation = classifyDegradation(before, after);
    if (degradation) {
      impacts.push({ ...degradation, shift, customer } as ShiftImpactItem);
    }
  }

  impacts.sort(compareImpacts);
  return {
    worstSeverity: impacts[0]?.severity ?? null,
    impacts,
  };
}

/**
 * Simulates assigning `candidateCleanerId` to `targetShift` and reports, per
 * other Unassigned Shift, the highest-priority degradation:
 * `no_candidates` → `forces_overtime` → `increases_overtime` → `loses_familiar`.
 * Returns an empty summary when no other Unassigned Shift exists, none is
 * degraded, or the candidate cannot take the target Shift.
 */
export function evaluateCandidateImpact(
  state: DashboardState,
  targetShift: Shift,
  candidateCleanerId: string,
  customers: readonly Customer[] = CUSTOMERS,
): CandidateImpactSummary {
  return evaluateAgainstBaselines(
    state,
    targetShift,
    candidateCleanerId,
    computeBaselines(state, targetShift, customers),
    customers,
  );
}

/**
 * Batch form of {@link evaluateCandidateImpact} for several candidates of the
 * same target Shift. The "before" rankings of the other Unassigned Shifts are
 * computed once and shared. Keyed by Cleaner id.
 */
export function evaluateCandidateImpacts(
  state: DashboardState,
  targetShift: Shift,
  candidateCleanerIds: readonly string[],
  customers: readonly Customer[] = CUSTOMERS,
): Map<string, CandidateImpactSummary> {
  const baselines = computeBaselines(state, targetShift, customers);
  const result = new Map<string, CandidateImpactSummary>();
  for (const cleanerId of candidateCleanerIds) {
    result.set(
      cleanerId,
      evaluateAgainstBaselines(state, targetShift, cleanerId, baselines, customers),
    );
  }
  return result;
}
