import {
  assignShift,
  getCustomerById,
  getRankedAvailableCandidates,
  parseTimeToMinutes,
  type CandidateEvaluation,
  type DashboardState,
  type Shift,
} from "../data";
import { formatHours, sortShiftsByStartTime } from "./types";

export type ImpactSeverity = "critical" | "warning" | "caution";

export type ImpactKind =
  | "no_candidates"
  | "forces_overtime"
  | "increases_overtime"
  | "loses_familiar";

export interface ShiftImpactItem {
  shift: Shift;
  customerName: string;
  customerArea: string;
  severity: ImpactSeverity;
  kind: ImpactKind;
  summary: string;
  beforeLabel: string;
  afterLabel: string;
}

export interface CandidateImpactSummary {
  worstSeverity: ImpactSeverity | null;
  headline: string | null;
  impacts: ShiftImpactItem[];
}

const SEVERITY_RANK: Record<ImpactSeverity, number> = {
  critical: 0,
  warning: 1,
  caution: 2,
};

const EMPTY_SUMMARY: CandidateImpactSummary = {
  worstSeverity: null,
  headline: null,
  impacts: [],
};

function getOvertimeExcessHours(evalItem: CandidateEvaluation): number {
  const dailyExcess = Math.max(
    0,
    evalItem.projectedDailyHours - evalItem.cleaner.maxDailyHours,
  );
  const weeklyExcess = Math.max(
    0,
    evalItem.projectedWeeklyHours - evalItem.cleaner.maxWeeklyHours,
  );
  const rounded = Math.round(Math.max(dailyExcess, weeklyExcess) * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function formatPastVisits(count: number): string {
  return `${count} past ${count === 1 ? "visit" : "visits"}`;
}

function findMostFamiliar(
  candidates: readonly CandidateEvaluation[],
): CandidateEvaluation | null {
  let best: CandidateEvaluation | null = null;
  for (const candidate of candidates) {
    if (!best || candidate.previousVisitsCount > best.previousVisitsCount) {
      best = candidate;
    }
  }
  return best;
}

function evaluateShiftDegradation(
  otherShift: Shift,
  customerName: string,
  customerArea: string,
  before: readonly CandidateEvaluation[],
  after: readonly CandidateEvaluation[],
): ShiftImpactItem | null {
  if (before.length === 0) {
    return null;
  }

  if (after.length === 0) {
    return {
      shift: otherShift,
      customerName,
      customerArea,
      severity: "critical",
      kind: "no_candidates",
      summary: `Leaves ${otherShift.startTime} ${customerName} with 0 available Cleaners`,
      beforeLabel: `${before.length} available ${before.length === 1 ? "Cleaner" : "Cleaners"}`,
      afterLabel: "0 available Cleaners (must cancel)",
    };
  }

  const nonOtBefore = before.filter((c) => !c.isOvertime);
  const nonOtAfter = after.filter((c) => !c.isOvertime);

  if (nonOtBefore.length > 0 && nonOtAfter.length === 0) {
    return {
      shift: otherShift,
      customerName,
      customerArea,
      severity: "warning",
      kind: "forces_overtime",
      summary: `Forces Overtime on ${otherShift.startTime} ${customerName}`,
      beforeLabel: `${nonOtBefore.length} non-Overtime ${nonOtBefore.length === 1 ? "option" : "options"}`,
      afterLabel: `Overtime only (${after.length} ${after.length === 1 ? "option" : "options"})`,
    };
  }

  const bestBeforeFamiliar = findMostFamiliar(before);
  const bestAfterFamiliar = findMostFamiliar(after);
  const beforeMaxFamiliar = bestBeforeFamiliar?.previousVisitsCount ?? 0;
  const afterMaxFamiliar = bestAfterFamiliar?.previousVisitsCount ?? 0;

  if (
    before[0].isOvertime &&
    after[0].isOvertime &&
    !(beforeMaxFamiliar > 0 && afterMaxFamiliar === 0)
  ) {
    const beforeExcess = getOvertimeExcessHours(before[0]);
    const afterExcess = getOvertimeExcessHours(after[0]);
    if (afterExcess > beforeExcess + 0.001) {
      const delta = formatHours(afterExcess - beforeExcess);
      return {
        shift: otherShift,
        customerName,
        customerArea,
        severity: "warning",
        kind: "increases_overtime",
        summary: `+${delta} more Overtime on ${otherShift.startTime} ${customerName}`,
        beforeLabel: `${before[0].cleaner.name} (+${formatHours(beforeExcess)} Overtime)`,
        afterLabel: `${after[0].cleaner.name} (+${formatHours(afterExcess)} Overtime)`,
      };
    }
  }

  if (
    beforeMaxFamiliar > 0 &&
    afterMaxFamiliar < beforeMaxFamiliar &&
    bestBeforeFamiliar
  ) {
    const lostAllFamiliar = afterMaxFamiliar === 0;
    const summaryPrefix = lostAllFamiliar
      ? "Only unfamiliar Cleaners left for "
      : "Loses best Familiar Cleaner on ";
    return {
      shift: otherShift,
      customerName,
      customerArea,
      severity: lostAllFamiliar ? "warning" : "caution",
      kind: "loses_familiar",
      summary: `${summaryPrefix}${otherShift.startTime} ${customerName}`,
      beforeLabel: `${bestBeforeFamiliar.cleaner.name} (${formatPastVisits(bestBeforeFamiliar.previousVisitsCount)})`,
      afterLabel:
        lostAllFamiliar || !bestAfterFamiliar
          ? "0 past visits (unfamiliar)"
          : `${bestAfterFamiliar.cleaner.name} (${formatPastVisits(bestAfterFamiliar.previousVisitsCount)})`,
    };
  }

  if (nonOtAfter.length > 0) {
    const bestBeforeNonOtFamiliar = findMostFamiliar(nonOtBefore);
    const bestAfterNonOtFamiliar = findMostFamiliar(nonOtAfter);
    const beforeNonOtFamiliar =
      bestBeforeNonOtFamiliar?.previousVisitsCount ?? 0;
    const afterNonOtFamiliar = bestAfterNonOtFamiliar?.previousVisitsCount ?? 0;

    if (
      beforeNonOtFamiliar > 0 &&
      afterNonOtFamiliar < beforeNonOtFamiliar &&
      bestBeforeNonOtFamiliar
    ) {
      const noNonOtFamiliarLeft = afterNonOtFamiliar === 0;
      return {
        shift: otherShift,
        customerName,
        customerArea,
        severity: "caution",
        kind: "loses_familiar",
        summary: noNonOtFamiliarLeft
          ? `Familiar Cleaner on ${otherShift.startTime} ${customerName} now requires Overtime`
          : `Best Familiar Cleaner (${bestBeforeNonOtFamiliar.cleaner.name}) on ${otherShift.startTime} ${customerName} now requires Overtime`,
        beforeLabel: `${bestBeforeNonOtFamiliar.cleaner.name} (${formatPastVisits(bestBeforeNonOtFamiliar.previousVisitsCount)}, no Overtime)`,
        afterLabel:
          noNonOtFamiliarLeft || !bestAfterNonOtFamiliar
            ? "No non-Overtime Familiar Cleaner left"
            : `${bestAfterNonOtFamiliar.cleaner.name} (${formatPastVisits(bestAfterNonOtFamiliar.previousVisitsCount)}, no Overtime)`,
      };
    }
  }

  return null;
}

/**
 * Simulates assigning `candidateCleanerId` to `targetShift` and reports any
 * downstream availability, Overtime, or Familiar Cleaner degradations on other
 * unassigned Shifts.
 */
export function evaluateCandidateImpact(
  state: DashboardState,
  targetShift: Shift,
  candidateCleanerId: string,
): CandidateImpactSummary {
  const otherUnassignedShifts = sortShiftsByStartTime(
    state.shifts.filter(
      (s) => s.status === "unassigned" && s.id !== targetShift.id,
    ),
  );

  if (otherUnassignedShifts.length === 0) {
    return EMPTY_SUMMARY;
  }

  let nextState: DashboardState;
  try {
    nextState = assignShift(state, targetShift.id, candidateCleanerId);
  } catch {
    return EMPTY_SUMMARY;
  }

  const impacts: ShiftImpactItem[] = [];

  for (const otherShift of otherUnassignedShifts) {
    const customer = getCustomerById(otherShift.customerId);
    const customerName = customer?.name ?? otherShift.customerId;
    const customerArea = customer?.area ?? "";

    const before = getRankedAvailableCandidates(
      otherShift,
      state.cleaners,
      state.shifts,
    );
    const after = getRankedAvailableCandidates(
      otherShift,
      nextState.cleaners,
      nextState.shifts,
    );

    const degradation = evaluateShiftDegradation(
      otherShift,
      customerName,
      customerArea,
      before,
      after,
    );
    if (degradation) {
      impacts.push(degradation);
    }
  }

  if (impacts.length === 0) {
    return EMPTY_SUMMARY;
  }

  impacts.sort((a, b) => {
    const severityDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (severityDiff !== 0) {
      return severityDiff;
    }
    const startDiff =
      parseTimeToMinutes(a.shift.startTime) -
      parseTimeToMinutes(b.shift.startTime);
    if (startDiff !== 0) {
      return startDiff;
    }
    const endDiff =
      parseTimeToMinutes(a.shift.endTime) -
      parseTimeToMinutes(b.shift.endTime);
    if (endDiff !== 0) {
      return endDiff;
    }
    return a.shift.id.localeCompare(b.shift.id);
  });

  const headline =
    impacts.length === 1
      ? impacts[0].summary
      : `${impacts[0].summary} (+${impacts.length - 1} more)`;

  return {
    worstSeverity: impacts[0].severity,
    headline,
    impacts,
  };
}
