import {
  evaluateCandidate,
  isValidTimeString,
  parseTimeToMinutes,
} from "./scheduling";
import { CUSTOMERS } from "./seed";
import type {
  CreateShiftInput,
  Customer,
  DashboardState,
  Shift,
} from "./types";

function generateNextShiftId(shifts: readonly Shift[]): string {
  let maxNum = 0;
  for (const shift of shifts) {
    const match = /^shift-(\d+)$/.exec(shift.id);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (Number.isSafeInteger(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }

  const existingIds = new Set(shifts.map((shift) => shift.id));
  const sequentialId = `shift-${maxNum + 1}`;
  if (!existingIds.has(sequentialId)) {
    return sequentialId;
  }

  let fallbackId = `shift-${Date.now()}`;
  let suffix = 1;
  while (existingIds.has(fallbackId)) {
    fallbackId = `shift-${Date.now()}-${suffix}`;
    suffix += 1;
  }
  return fallbackId;
}

export function markCleanerAbsent(
  state: DashboardState,
  cleanerId: string,
): DashboardState {
  const cleaner = state.cleaners.find((c) => c.id === cleanerId);
  if (!cleaner) {
    throw new Error(`Cleaner not found: ${cleanerId}`);
  }

  const hasAssignedShift = state.shifts.some(
    (shift) => shift.cleanerId === cleanerId && shift.status === "assigned",
  );
  if (cleaner.status === "absent" && !hasAssignedShift) {
    return state;
  }

  const cleaners =
    cleaner.status === "absent"
      ? state.cleaners
      : state.cleaners.map((c) =>
          c.id === cleanerId ? { ...c, status: "absent" as const } : c,
        );

  const shifts = hasAssignedShift
    ? state.shifts.map((shift) =>
        shift.cleanerId === cleanerId && shift.status === "assigned"
          ? { ...shift, status: "unassigned" as const, cleanerId: null }
          : shift,
      )
    : state.shifts;

  return { cleaners, shifts };
}

export function markCleanerActive(
  state: DashboardState,
  cleanerId: string,
): DashboardState {
  const cleaner = state.cleaners.find((c) => c.id === cleanerId);
  if (!cleaner) {
    throw new Error(`Cleaner not found: ${cleanerId}`);
  }
  if (cleaner.status === "active") {
    return state;
  }

  const cleaners = state.cleaners.map((c) =>
    c.id === cleanerId ? { ...c, status: "active" as const } : c,
  );

  return {
    cleaners,
    shifts: state.shifts,
  };
}

export function assignShift(
  state: DashboardState,
  shiftId: string,
  cleanerId: string,
  customers: readonly Customer[] = CUSTOMERS,
): DashboardState {
  const shift = state.shifts.find((s) => s.id === shiftId);
  if (!shift) {
    throw new Error(`Shift not found: ${shiftId}`);
  }
  if (shift.status !== "unassigned") {
    throw new Error(
      `Cannot assign shift "${shiftId}" because its status is "${shift.status}"`,
    );
  }

  const cleaner = state.cleaners.find((c) => c.id === cleanerId);
  if (!cleaner) {
    throw new Error(`Cleaner not found: ${cleanerId}`);
  }

  const evaluation = evaluateCandidate(cleaner, shift, state.shifts, customers);
  if (!evaluation.isAvailable) {
    const reason = evaluation.unavailableReason ?? "unavailable";
    throw new Error(
      `Cleaner "${cleanerId}" is not available for shift "${shiftId}" (${reason})`,
    );
  }

  const shifts = state.shifts.map((s) =>
    s.id === shiftId
      ? { ...s, status: "assigned" as const, cleanerId }
      : s,
  );

  return {
    cleaners: state.cleaners,
    shifts,
  };
}

export function unassignShift(
  state: DashboardState,
  shiftId: string,
): DashboardState {
  const shift = state.shifts.find((s) => s.id === shiftId);
  if (!shift) {
    throw new Error(`Shift not found: ${shiftId}`);
  }
  if (shift.status === "cancelled") {
    throw new Error(`Cannot unassign cancelled shift: ${shiftId}`);
  }
  if (shift.status === "unassigned") {
    return state;
  }

  const shifts = state.shifts.map((s) =>
    s.id === shiftId
      ? { ...s, status: "unassigned" as const, cleanerId: null }
      : s,
  );

  return {
    cleaners: state.cleaners,
    shifts,
  };
}

export function cancelShift(
  state: DashboardState,
  shiftId: string,
): DashboardState {
  const shift = state.shifts.find((s) => s.id === shiftId);
  if (!shift) {
    throw new Error(`Shift not found: ${shiftId}`);
  }
  if (shift.status === "cancelled") {
    return state;
  }

  const shifts = state.shifts.map((s) =>
    s.id === shiftId
      ? { ...s, status: "cancelled" as const, cleanerId: null }
      : s,
  );

  return {
    cleaners: state.cleaners,
    shifts,
  };
}

export function createShift(
  state: DashboardState,
  input: CreateShiftInput,
  customers: readonly Customer[] = CUSTOMERS,
): DashboardState {
  const customerExists = customers.some(
    (customer) => customer.id === input.customerId,
  );
  if (!customerExists) {
    throw new Error(`Unknown customer: ${input.customerId}`);
  }

  if (!isValidTimeString(input.startTime)) {
    throw new Error(`Invalid startTime: "${input.startTime}"`);
  }
  if (!isValidTimeString(input.endTime)) {
    throw new Error(`Invalid endTime: "${input.endTime}"`);
  }
  if (parseTimeToMinutes(input.startTime) >= parseTimeToMinutes(input.endTime)) {
    throw new Error(
      `Shift startTime ("${input.startTime}") must be earlier than endTime ("${input.endTime}")`,
    );
  }

  const newShift: Shift = {
    id: generateNextShiftId(state.shifts),
    customerId: input.customerId,
    startTime: input.startTime,
    endTime: input.endTime,
    cleanerId: null,
    status: "unassigned",
  };

  return {
    cleaners: state.cleaners,
    shifts: [...state.shifts, newShift],
  };
}
