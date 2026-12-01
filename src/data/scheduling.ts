import { CUSTOMERS } from "./seed";
import { getTravelTimeMinutes } from "./types";
import type {
  Area,
  CandidateEvaluation,
  Cleaner,
  Customer,
  OvertimeReason,
  Shift,
  UnavailableReason,
} from "./types";

const TIME_STRING_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidTimeString(time: string): boolean {
  return TIME_STRING_REGEX.test(time);
}

export function parseTimeToMinutes(time: string): number {
  if (!isValidTimeString(time)) {
    throw new Error(
      `Invalid time string "${time}". Expected strict 24-hour "HH:MM" format (00:00–23:59).`,
    );
  }
  const [hoursStr, minutesStr] = time.split(":");
  return Number(hoursStr) * 60 + Number(minutesStr);
}

export function getShiftDurationHours(
  shift: Pick<Shift, "startTime" | "endTime">,
): number {
  const startMinutes = parseTimeToMinutes(shift.startTime);
  const endMinutes = parseTimeToMinutes(shift.endTime);

  if (endMinutes <= startMinutes) {
    throw new Error(
      `Invalid shift time range: endTime "${shift.endTime}" must be after startTime "${shift.startTime}".`,
    );
  }

  return (endMinutes - startMinutes) / 60;
}

export function getCleanerDailyHours(
  cleanerId: string,
  shifts: readonly Shift[],
): number {
  let totalHours = 0;
  for (const shift of shifts) {
    if (shift.status === "assigned" && shift.cleanerId === cleanerId) {
      totalHours += getShiftDurationHours(shift);
    }
  }
  return totalHours;
}

export function getCleanerWeeklyHours(
  cleaner: Cleaner,
  shifts: readonly Shift[],
): number {
  return cleaner.hoursWorkedEarlierThisWeek + getCleanerDailyHours(cleaner.id, shifts);
}

function resolveCustomer(
  customerId: string,
  customers: readonly Customer[],
): Customer {
  const customer = customers.find((c) => c.id === customerId);
  if (!customer) {
    throw new Error(`Customer with id "${customerId}" not found.`);
  }
  return customer;
}

export function evaluateCandidate(
  cleaner: Cleaner,
  targetShift: Shift,
  allShifts: readonly Shift[],
  customers: readonly Customer[] = CUSTOMERS,
): CandidateEvaluation {
  const targetCustomer = resolveCustomer(targetShift.customerId, customers);
  const targetStart = parseTimeToMinutes(targetShift.startTime);
  const targetEnd = parseTimeToMinutes(targetShift.endTime);
  const newShiftDuration = getShiftDurationHours(targetShift);

  const previousVisitsCount = targetCustomer.previousVisits.filter(
    (visit) => visit.cleanerId === cleaner.id,
  ).length;

  const existingShifts = allShifts
    .filter(
      (shift) =>
        shift.status === "assigned" &&
        shift.cleanerId === cleaner.id &&
        shift.id !== targetShift.id,
    )
    .map((shift) => ({
      shift,
      startMinutes: parseTimeToMinutes(shift.startTime),
      endMinutes: parseTimeToMinutes(shift.endTime),
      durationHours: getShiftDurationHours(shift),
    }))
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const scheduledDailyHours = existingShifts.reduce(
    (sum, item) => sum + item.durationHours,
    0,
  );
  const projectedDailyHours = scheduledDailyHours + newShiftDuration;
  const projectedWeeklyHours =
    cleaner.hoursWorkedEarlierThisWeek + projectedDailyHours;

  const exceedsDaily = projectedDailyHours > cleaner.maxDailyHours;
  const exceedsWeekly = projectedWeeklyHours > cleaner.maxWeeklyHours;
  const isOvertime = exceedsDaily || exceedsWeekly;

  let overtimeReason: OvertimeReason | null = null;
  if (exceedsDaily && exceedsWeekly) {
    overtimeReason = "both";
  } else if (exceedsDaily) {
    overtimeReason = "daily";
  } else if (exceedsWeekly) {
    overtimeReason = "weekly";
  }

  let precedingShift: (typeof existingShifts)[number] | undefined;
  for (const item of existingShifts) {
    if (
      item.endMinutes <= targetStart &&
      (!precedingShift || item.endMinutes > precedingShift.endMinutes)
    ) {
      precedingShift = item;
    }
  }

  const followingShift = existingShifts.find(
    (item) => item.startMinutes >= targetEnd,
  );

  const originArea: Area = precedingShift
    ? resolveCustomer(precedingShift.shift.customerId, customers).area
    : cleaner.homeArea;
  const travelMinutes = getTravelTimeMinutes(originArea, targetCustomer.area);

  let unavailableReason: UnavailableReason | null = null;
  if (cleaner.status !== "active") {
    unavailableReason = "absent";
  } else {
    const hasOverlap = existingShifts.some(
      (item) => item.startMinutes < targetEnd && targetStart < item.endMinutes,
    );

    if (hasOverlap) {
      unavailableReason = "overlap";
    } else {
      const failsPrecedingBuffer =
        precedingShift !== undefined &&
        precedingShift.endMinutes + travelMinutes > targetStart;

      const failsFollowingBuffer =
        followingShift !== undefined &&
        targetEnd +
          getTravelTimeMinutes(
            targetCustomer.area,
            resolveCustomer(followingShift.shift.customerId, customers).area,
          ) >
          followingShift.startMinutes;

      if (failsPrecedingBuffer || failsFollowingBuffer) {
        unavailableReason = "travel_buffer";
      }
    }
  }

  return {
    cleaner,
    isAvailable: unavailableReason === null,
    unavailableReason,
    previousVisitsCount,
    travelMinutes,
    scheduledDailyHours,
    projectedDailyHours,
    projectedWeeklyHours,
    isOvertime,
    overtimeReason,
  };
}

export function evaluateAllCandidates(
  targetShift: Shift,
  cleaners: readonly Cleaner[],
  allShifts: readonly Shift[],
  customers: readonly Customer[] = CUSTOMERS,
): CandidateEvaluation[] {
  return cleaners.map((cleaner) =>
    evaluateCandidate(cleaner, targetShift, allShifts, customers),
  );
}

export function getRankedAvailableCandidates(
  targetShift: Shift,
  cleaners: readonly Cleaner[],
  allShifts: readonly Shift[],
  customers: readonly Customer[] = CUSTOMERS,
): CandidateEvaluation[] {
  return evaluateAllCandidates(targetShift, cleaners, allShifts, customers)
    .filter((evaluation) => evaluation.isAvailable)
    .sort((a, b) => {
      if (a.isOvertime !== b.isOvertime) {
        return a.isOvertime ? 1 : -1;
      }
      if (a.previousVisitsCount !== b.previousVisitsCount) {
        return b.previousVisitsCount - a.previousVisitsCount;
      }
      if (a.travelMinutes !== b.travelMinutes) {
        return a.travelMinutes - b.travelMinutes;
      }
      if (a.scheduledDailyHours !== b.scheduledDailyHours) {
        return a.scheduledDailyHours - b.scheduledDailyHours;
      }
      if (a.cleaner.id < b.cleaner.id) {
        return -1;
      }
      if (a.cleaner.id > b.cleaner.id) {
        return 1;
      }
      return 0;
    });
}
