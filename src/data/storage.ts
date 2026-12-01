import { isValidTimeString } from "./scheduling";
import { createInitialState } from "./seed";
import type {
  Area,
  Cleaner,
  CleanerStatus,
  DashboardState,
  Shift,
  ShiftStatus,
} from "./types";

export const STORAGE_KEY = "cleaning-dashboard-state";
export const STORAGE_VERSION = 1;

export interface PersistedPayload {
  version: number;
  state: DashboardState;
}

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const VALID_AREAS: ReadonlySet<string> = new Set<Area>([
  "Pitäjänmäki",
  "Leppävaara",
  "Tapiola",
  "Pasila",
]);

const VALID_CLEANER_STATUSES: ReadonlySet<string> = new Set<CleanerStatus>([
  "active",
  "absent",
]);

const VALID_SHIFT_STATUSES: ReadonlySet<string> = new Set<ShiftStatus>([
  "assigned",
  "unassigned",
  "cancelled",
]);

export function getDefaultStorage(): StorageLike | null {
  try {
    if (
      typeof globalThis !== "undefined" &&
      "localStorage" in globalThis &&
      globalThis.localStorage
    ) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted storage environments
  }
  return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isValidCleaner(value: unknown): value is Cleaner {
  if (!isRecord(value)) {
    return false;
  }

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    typeof value.homeArea === "string" &&
    VALID_AREAS.has(value.homeArea) &&
    typeof value.status === "string" &&
    VALID_CLEANER_STATUSES.has(value.status) &&
    isNonNegativeNumber(value.maxDailyHours) &&
    isNonNegativeNumber(value.maxWeeklyHours) &&
    isNonNegativeNumber(value.hoursWorkedEarlierThisWeek)
  );
}

function isValidShift(value: unknown): value is Shift {
  if (!isRecord(value)) {
    return false;
  }

  const validCleanerId =
    value.cleanerId === null || isNonEmptyString(value.cleanerId);

  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.customerId) &&
    typeof value.startTime === "string" &&
    isValidTimeString(value.startTime) &&
    typeof value.endTime === "string" &&
    isValidTimeString(value.endTime) &&
    validCleanerId &&
    typeof value.status === "string" &&
    VALID_SHIFT_STATUSES.has(value.status)
  );
}

function isValidDashboardState(value: unknown): value is DashboardState {
  if (!isRecord(value)) {
    return false;
  }

  return (
    Array.isArray(value.cleaners) &&
    value.cleaners.every(isValidCleaner) &&
    Array.isArray(value.shifts) &&
    value.shifts.every(isValidShift)
  );
}

function isValidPersistedPayload(value: unknown): value is PersistedPayload {
  if (!isRecord(value)) {
    return false;
  }

  return (
    value.version === STORAGE_VERSION && isValidDashboardState(value.state)
  );
}

export function saveState(
  state: DashboardState,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) {
    return;
  }

  try {
    const payload: PersistedPayload = {
      version: STORAGE_VERSION,
      state,
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Gracefully ignore storage quota or availability errors
  }
}

export function loadState(
  storage: StorageLike | null = getDefaultStorage(),
): DashboardState {
  if (storage) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (isValidPersistedPayload(parsed)) {
          return parsed.state;
        }
      }
    } catch {
      // Fall back to initial state on parse or read error
    }
  }

  const initialState = createInitialState();
  saveState(initialState, storage);
  return initialState;
}

export function resetState(
  storage: StorageLike | null = getDefaultStorage(),
): DashboardState {
  const initialState = createInitialState();
  saveState(initialState, storage);
  return initialState;
}
