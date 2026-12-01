# Cleaning Dashboard - Mini-PRD

## 1. Problem & Goal

- **User**: Cleaning company shift supervisor
- **Problem**: When a cleaner calls in sick, manually figuring out if there's another cleaner available while avoiding schedule overlap or overtime is slow and the shift supervisor can make mistakes easily if there's no easy system for managing the shifts.
- **Goal**: Let a supervisor mark a cleaner absent, see all available replacement candidates ranked by best fit, and reassign or cancel the affected shifts.

## 2. Assumptions

- Cleaner shifts are assigned by the supervisor, not self-picked by the cleaners.
- Team consists of both full-time and part-time cleaners with daily and weekly hourly caps.
- All data is fictional, stored locally in the browser, with a quick one-click reset button.
- Demo covers only a single day.

## 3. Core Workflow

1. Supervisor opens the daily schedule view, which displays each cleaner's:

- Status (`active` or `absent`) and home postal area.
- Assigned shifts for the day (time window and postal area)
- Worked hours (today's total and weekly total up to today)

2. Supervisor clicks **"Mark Absent"** on a cleaner who called in sick.
3. That cleaner's status changes to `absent`, and all of their shifts for the day move to a separate **"Unassigned Shifts"** list.
4. Supervisor clicks **"Assign"** on an unassigned shift to open a ranked list of currently available cleaners.
5. Supervisor selects a replacement; the shift moves to that cleaner's schedule, and their daily and weekly hour totals update immediately.

## 4. Exception Handling

1. **Overtime Warning (daily or weekly)**:

- If a cleaner is available, but assigning them a shift pushes them over their daily (`maxDailyHours`) or weekly (`maxWeeklyHours`) limit, they remain selectable at the bottom of the ranked list, with a visual **Overtime** warning badge (noting that employee consent is required).

2. **No replacement available**:

- If all currently active cleaners are unavailable, an empty-state message is shown prompting the supervisor to cancel the shift.

3. **Shift cancellation**:

- Any shift (assigned or unassigned) can be cancelled at any time—for example, when no replacement is available, overtime is declined, or the customer cancels. Cancelling moves the shift to `cancelled` (`cleanerId: null`) and immediately updates the cleaner's daily/weekly hour totals if it was previously assigned. `cancelled` is a terminal state (reverted only via **Reset Demo**).

4. **Marking a cleaner active again**:

- An `absent` cleaner can be marked `active` again. This only restores their status to `active` so they become eligible for assignment—previously unassigned shifts remain in the unassigned queue rather than being auto-reclaimed.

5. **Creating & unassigning shifts**:

- The supervisor can create a new shift for any existing `Customer` by providing `customerId`, `startTime`, and `endTime` (`startTime < endTime` within `00:00`–`23:59`). New shifts start as `status: "unassigned"` (`cleanerId: null`) and enter the normal assignment workflow.
- An `assigned` shift can also be manually unassigned (`unassignShift`) to move it back to `unassigned` (`cleanerId: null`) for rebalancing without marking the cleaner absent.

## 5. Business Logic

### Availability:

Cleaner's eligibility to be assigned to a new shift.

- **Active Status**: A cleaner's status must be `status === "active"`.
- **No overlaps and buffer time**: For every shift already assigned to the cleaner today, there must be no time overlap, and there must be enough time to travel by car.
  - If there is an immediately preceding shift: `earlierShift.endTime + getTravelTimeMinutes(earlierShift.area, newShift.area) <= newShift.startTime`
  - If there is an immediately following shift: `newShift.endTime + getTravelTimeMinutes(newShift.area, nextShift.area) <= nextShift.startTime`
  - For ranking/display, `travelMinutes` is the travel time _to_ the new shift from `originArea` (the immediately preceding shift's `area`, or `cleaner.homeArea` if the cleaner has no earlier shift today).

### Overtime Check:

Logic for making sure the cleaner won't go into overtime (day or week) if a new shift is assigned to them.

- Calculate `projectedDailyHoursTotal = assignedDailyHours + newShiftDuration`
- Calculate `projectedWeeklyHoursTotal = hoursWorkedEarlierThisWeek + projectedDailyHoursTotal`
- Flag `isOvertime` if `projectedDailyHoursTotal > cleaner.maxDailyHours` OR `projectedWeeklyHoursTotal > cleaner.maxWeeklyHours`.

### Ranking Order

The evaluation function evaluates **all** cleaners for a target shift and returns a `CandidateEvaluation` for each—including structured reasons when a cleaner is unavailable (`unavailableReason`) or enters overtime (`overtimeReason`). A helper returns only available candidates (`isAvailable === true`) sorted by:

1. **No overtime first**: `isOvertime === false` before `isOvertime === true`.
2. **Most familiar cleaner first**: Highest `previousVisitsCount` first (e.g., 5 past visits beats 1 past visit, which beats 0).
3. **Shortest travel time to newly assigned shift**: Lowest `travelMinutes` (`getTravelTimeMinutes(originArea, customer.area)`).
4. **Lowest daily hours**: Lowest `scheduledDailyHours` as a tie-breaker to balance workload.

## 6. Data Shapes (TypeScript)

```ts
// Core Types
export type Area = "Pitäjänmäki" | "Leppävaara" | "Tapiola" | "Pasila";
export type CleanerStatus = "active" | "absent";
export type ShiftStatus = "assigned" | "unassigned" | "cancelled";
export type UnavailableReason = "absent" | "overlap" | "travel_buffer";
export type OvertimeReason = "daily" | "weekly" | "both";

// Static data (read-only in code; not stored in localStorage)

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

// Stored entities persisted in localStorage (under a versioned payload)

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
  customerId: string; // Customer name and area are resolved from CUSTOMERS
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  cleanerId: string | null;
  status: ShiftStatus;
}

// Derived output, computed on the fly for all cleaners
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

export const TRAVEL_TIME_MINUTES: Record<Area, Record<Area, number>> = {
  Pitäjänmäki: { Pitäjänmäki: 10, Leppävaara: 15, Tapiola: 20, Pasila: 20 },
  Leppävaara: { Pitäjänmäki: 15, Leppävaara: 10, Tapiola: 20, Pasila: 25 },
  Tapiola: { Pitäjänmäki: 20, Leppävaara: 20, Tapiola: 10, Pasila: 30 },
  Pasila: { Pitäjänmäki: 20, Leppävaara: 25, Tapiola: 30, Pasila: 10 },
};
```

## 7. Demo Seed Data Scenarios

The fictional seed dataset includes **5 cleaners** (mix of full-time `8h/40h` and part-time `5h/20h` caps across all 4 areas), **8 customers** (6 returning with 1–5 past visits and 2 new customers with `0` visits), and **~10 initial shifts**, crafted so that marking the featured cleaner absent immediately exercises:

- A shift where a **more familiar cleaner** (higher `previousVisitsCount`) outranks a closer or less-familiar candidate.
- A shift where an available candidate triggers an **Overtime** warning (`daily`, `weekly`, or `both`).
- A shift with **zero available replacements** (due to overlap or travel buffer), prompting cancellation.
- A **new-customer** shift (`0` past visits), ranked purely by travel time and lowest daily hours.

## 8. Out Of Scope

- **Backend, database, and authentication:** All state is stored locally in `localStorage` with no login.
- **Cleaner-facing view:** No cleaner-facing view, only shift supervisor.
- **Live notifications:** No real SMS, email, or push notifications to cleaners or customers.
- **Multi-day schedule:** Only one day is shown to keep the demo simple. Easy enough to expand to show a full week.
