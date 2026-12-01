import type { Cleaner, Customer, DashboardState, Shift } from "./types";

export const CUSTOMERS: readonly Customer[] = [
  {
    id: "customer-1",
    name: "Sari Koskinen",
    area: "Pitäjänmäki",
    previousVisits: [
      { date: "2026-10-05", cleanerId: "cleaner-3" },
      { date: "2026-10-19", cleanerId: "cleaner-3" },
      { date: "2026-11-02", cleanerId: "cleaner-3" },
      { date: "2026-11-16", cleanerId: "cleaner-3" },
      { date: "2026-11-23", cleanerId: "cleaner-5" },
    ],
  },
  {
    id: "customer-2",
    name: "Pekka Heikkinen",
    area: "Leppävaara",
    previousVisits: [
      { date: "2026-10-22", cleanerId: "cleaner-1" },
      { date: "2026-11-12", cleanerId: "cleaner-1" },
      { date: "2026-11-26", cleanerId: "cleaner-2" },
    ],
  },
  {
    id: "customer-3",
    name: "Katriina Salonen",
    area: "Tapiola",
    previousVisits: [
      { date: "2026-10-12", cleanerId: "cleaner-3" },
      { date: "2026-11-09", cleanerId: "cleaner-3" },
      { date: "2026-11-16", cleanerId: "cleaner-1" },
      { date: "2026-11-23", cleanerId: "cleaner-3" },
    ],
  },
  {
    id: "customer-4",
    name: "Juha Rantanen",
    area: "Pasila",
    previousVisits: [
      { date: "2026-11-04", cleanerId: "cleaner-4" },
      { date: "2026-11-18", cleanerId: "cleaner-4" },
    ],
  },
  {
    id: "customer-5",
    name: "Tiina Hämäläinen",
    area: "Pitäjänmäki",
    previousVisits: [],
  },
  {
    id: "customer-6",
    name: "Olli Tuominen",
    area: "Leppävaara",
    previousVisits: [
      { date: "2026-11-05", cleanerId: "cleaner-2" },
      { date: "2026-11-19", cleanerId: "cleaner-2" },
    ],
  },
  {
    id: "customer-7",
    name: "Laura Hakala",
    area: "Tapiola",
    previousVisits: [{ date: "2026-11-20", cleanerId: "cleaner-5" }],
  },
  {
    id: "customer-8",
    name: "Timo Lindholm",
    area: "Pasila",
    previousVisits: [],
  },
];

export function getCustomerById(customerId: string): Customer | undefined {
  return CUSTOMERS.find((customer) => customer.id === customerId);
}

export const INITIAL_CLEANERS: readonly Cleaner[] = [
  {
    id: "cleaner-1",
    name: "Aino Korhonen",
    homeArea: "Pitäjänmäki",
    status: "active",
    maxDailyHours: 8,
    maxWeeklyHours: 40,
    hoursWorkedEarlierThisWeek: 24,
  },
  {
    id: "cleaner-2",
    name: "Mikko Virtanen",
    homeArea: "Leppävaara",
    status: "active",
    maxDailyHours: 8,
    maxWeeklyHours: 40,
    hoursWorkedEarlierThisWeek: 26,
  },
  {
    id: "cleaner-3",
    name: "Sofia Mäkinen",
    homeArea: "Tapiola",
    status: "active",
    maxDailyHours: 8,
    maxWeeklyHours: 40,
    hoursWorkedEarlierThisWeek: 35,
  },
  {
    id: "cleaner-4",
    name: "Eero Nieminen",
    homeArea: "Pasila",
    status: "active",
    maxDailyHours: 5,
    maxWeeklyHours: 20,
    hoursWorkedEarlierThisWeek: 15,
  },
  {
    id: "cleaner-5",
    name: "Helmi Laine",
    homeArea: "Pitäjänmäki",
    status: "active",
    maxDailyHours: 5,
    maxWeeklyHours: 20,
    hoursWorkedEarlierThisWeek: 12,
  },
];

export const INITIAL_SHIFTS: readonly Shift[] = [
  {
    id: "shift-1",
    customerId: "customer-1",
    startTime: "08:00",
    endTime: "09:30",
    cleanerId: "cleaner-1",
    status: "assigned",
  },
  {
    id: "shift-2",
    customerId: "customer-2",
    startTime: "10:00",
    endTime: "12:00",
    cleanerId: "cleaner-1",
    status: "assigned",
  },
  {
    id: "shift-3",
    customerId: "customer-5",
    startTime: "12:30",
    endTime: "14:00",
    cleanerId: "cleaner-1",
    status: "assigned",
  },
  {
    id: "shift-4",
    customerId: "customer-3",
    startTime: "15:00",
    endTime: "18:00",
    cleanerId: "cleaner-1",
    status: "assigned",
  },
  {
    id: "shift-5",
    customerId: "customer-6",
    startTime: "10:00",
    endTime: "12:00",
    cleanerId: "cleaner-2",
    status: "assigned",
  },
  {
    id: "shift-6",
    customerId: "customer-8",
    startTime: "15:00",
    endTime: "18:00",
    cleanerId: "cleaner-2",
    status: "assigned",
  },
  {
    id: "shift-7",
    customerId: "customer-7",
    startTime: "10:00",
    endTime: "12:00",
    cleanerId: "cleaner-3",
    status: "assigned",
  },
  {
    id: "shift-8",
    customerId: "customer-6",
    startTime: "12:30",
    endTime: "14:00",
    cleanerId: "cleaner-3",
    status: "assigned",
  },
  {
    id: "shift-9",
    customerId: "customer-4",
    startTime: "09:30",
    endTime: "12:00",
    cleanerId: "cleaner-4",
    status: "assigned",
  },
  {
    id: "shift-10",
    customerId: "customer-3",
    startTime: "12:10",
    endTime: "14:40",
    cleanerId: "cleaner-5",
    status: "assigned",
  },
];

export function createInitialState(): DashboardState {
  return {
    cleaners: INITIAL_CLEANERS.map((cleaner) => ({ ...cleaner })),
    shifts: INITIAL_SHIFTS.map((shift) => ({ ...shift })),
  };
}
