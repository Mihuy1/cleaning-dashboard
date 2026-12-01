export type Area = "Pitäjänmäki" | "Leppävaara" | "Tapiola" | "Pasila";

export type CleanerStatus = "active" | "absent";

export type ShiftStatus = "assigned" | "unassigned" | "cancelled";

export type UnavailableReason = "absent" | "overlap" | "travel_buffer";

export type OvertimeReason = "daily" | "weekly" | "both";

export interface CustomerVisit {
  date: string; // YYYY-MM-DD
  cleanerId: string;
}

export interface Customer {
  id: string;
  name: string;
  area: Area;
  previousVisits: CustomerVisit[];
}

export interface Cleaner {
  id: string;
  name: string;
  homeArea: Area;
  status: CleanerStatus;
  maxDailyHours: number;
  maxWeeklyHours: number;
  hoursWorkedEarlierThisWeek: number;
}

export interface Shift {
  id: string;
  customerId: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  cleanerId: string | null;
  status: ShiftStatus;
}

export interface CandidateEvaluation {
  cleaner: Cleaner;
  isAvailable: boolean;
  unavailableReason: UnavailableReason | null;
  previousVisitsCount: number;
  travelMinutes: number;
  scheduledDailyHours: number;
  projectedDailyHours: number;
  projectedWeeklyHours: number;
  isOvertime: boolean;
  overtimeReason: OvertimeReason | null;
}

export interface DashboardState {
  cleaners: Cleaner[];
  shifts: Shift[];
}

export interface CreateShiftInput {
  customerId: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
}

export const TRAVEL_TIME_MINUTES: Record<Area, Record<Area, number>> = {
  Pitäjänmäki: { Pitäjänmäki: 10, Leppävaara: 15, Tapiola: 20, Pasila: 20 },
  Leppävaara: { Pitäjänmäki: 15, Leppävaara: 10, Tapiola: 20, Pasila: 25 },
  Tapiola: { Pitäjänmäki: 20, Leppävaara: 20, Tapiola: 10, Pasila: 30 },
  Pasila: { Pitäjänmäki: 20, Leppävaara: 25, Tapiola: 30, Pasila: 10 },
};

export function getTravelTimeMinutes(from: Area, to: Area): number {
  return TRAVEL_TIME_MINUTES[from][to];
}
