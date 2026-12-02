import { describe, expect, it } from "vitest";
import {
  evaluateCandidateImpact,
  evaluateCandidateImpacts,
  getOvertimeHours,
} from "../impact";
import { getRankedAvailableCandidates } from "../scheduling";
import { createInitialState } from "../seed";
import { markCleanerAbsent } from "../state";
import type { Cleaner, Customer, DashboardState, Shift } from "../types";

function makeCleaner(overrides: Partial<Cleaner> = {}): Cleaner {
  return {
    id: "cleaner-a",
    name: "Cleaner A",
    homeArea: "Pitäjänmäki",
    status: "active",
    maxDailyHours: 8,
    maxWeeklyHours: 100,
    hoursWorkedEarlierThisWeek: 0,
    ...overrides,
  };
}

function makeShift(overrides: Partial<Shift> = {}): Shift {
  return {
    id: "shift-1",
    customerId: "cust-plain",
    startTime: "10:00",
    endTime: "12:00",
    cleanerId: null,
    status: "unassigned",
    ...overrides,
  };
}

function visits(cleanerId: string, count: number) {
  return Array.from({ length: count }, (_, i) => ({
    date: `2026-11-${String(i + 1).padStart(2, "0")}`,
    cleanerId,
  }));
}

const CUSTOMERS: Customer[] = [
  { id: "cust-plain", name: "Plain Customer", area: "Pitäjänmäki", previousVisits: [] },
  {
    id: "cust-fam",
    name: "Familiar Customer",
    area: "Pitäjänmäki",
    previousVisits: [...visits("c1", 3), ...visits("c2", 1)],
  },
];

const TARGET = makeShift({ id: "target", startTime: "08:00", endTime: "10:00" });

function state(cleaners: Cleaner[], shifts: Shift[]): DashboardState {
  return { cleaners, shifts };
}

function evaluate(s: DashboardState, cleanerId = "c1", target: Shift = TARGET) {
  return evaluateCandidateImpact(s, target, cleanerId, CUSTOMERS);
}

describe("evaluateCandidateImpact degradation kinds", () => {
  it("reports no_candidates (critical) when another Shift drops to 0 available Cleaners", () => {
    const other = makeShift({ id: "other", startTime: "09:00", endTime: "11:00" });
    const summary = evaluate(
      state([makeCleaner({ id: "c1", name: "One" })], [TARGET, other]),
    );

    expect(summary.worstSeverity).toBe("critical");
    expect(summary.impacts).toHaveLength(1);
    expect(summary.impacts[0]).toMatchObject({
      kind: "no_candidates",
      severity: "critical",
      shift: other,
      customer: { id: "cust-plain", name: "Plain Customer", area: "Pitäjänmäki" },
      availableBefore: 1,
      availableAfter: 0,
    });
  });

  it("reports forces_overtime (warning) when another Shift loses its last non-Overtime option", () => {
    const other = makeShift({ id: "other", startTime: "09:00", endTime: "11:00" });
    const summary = evaluate(
      state(
        [
          makeCleaner({ id: "c1", name: "One" }),
          makeCleaner({ id: "c2", name: "Two", maxWeeklyHours: 40, hoursWorkedEarlierThisWeek: 40 }),
          makeCleaner({ id: "c3", name: "Three", maxWeeklyHours: 40, hoursWorkedEarlierThisWeek: 39 }),
        ],
        [TARGET, other],
      ),
    );

    expect(summary.worstSeverity).toBe("warning");
    expect(summary.impacts).toEqual([
      expect.objectContaining({
        kind: "forces_overtime",
        severity: "warning",
        shift: other,
        nonOvertimeBefore: 1,
        overtimeOnlyAfter: 2,
      }),
    ]);
  });

  it("reports increases_overtime (warning) when an Overtime-only Shift's top candidate incurs more Overtime", () => {
    const other = makeShift({ id: "other", startTime: "12:00", endTime: "14:00" });
    const summary = evaluate(
      state(
        [makeCleaner({ id: "c1", name: "One", maxWeeklyHours: 40, hoursWorkedEarlierThisWeek: 40 })],
        [TARGET, other],
      ),
    );

    expect(summary.impacts).toEqual([
      expect.objectContaining({
        kind: "increases_overtime",
        severity: "warning",
        shift: other,
        before: {
          cleanerId: "c1",
          cleanerName: "One",
          previousVisitsCount: 0,
          isOvertime: true,
          overtimeHours: 2,
        },
        after: {
          cleanerId: "c1",
          cleanerName: "One",
          previousVisitsCount: 0,
          isOvertime: true,
          overtimeHours: 4,
        },
        addedOvertimeHours: 2,
      }),
    ]);
  });

  it("reports loses_familiar (warning) when no Familiar Cleaner remains", () => {
    const other = makeShift({
      id: "other",
      customerId: "cust-fam",
      startTime: "09:00",
      endTime: "11:00",
    });
    const summary = evaluate(
      state(
        [makeCleaner({ id: "c1", name: "One" }), makeCleaner({ id: "c3", name: "Three" })],
        [TARGET, other],
      ),
    );

    expect(summary.worstSeverity).toBe("warning");
    expect(summary.impacts).toEqual([
      expect.objectContaining({
        kind: "loses_familiar",
        severity: "warning",
        scope: "any",
        before: expect.objectContaining({ cleanerId: "c1", previousVisitsCount: 3 }),
        after: null,
      }),
    ]);
  });

  it("reports loses_familiar (caution) when the best Familiar Cleaner drops but another remains", () => {
    const other = makeShift({
      id: "other",
      customerId: "cust-fam",
      startTime: "09:00",
      endTime: "11:00",
    });
    const summary = evaluate(
      state(
        [
          makeCleaner({ id: "c1", name: "One" }),
          makeCleaner({ id: "c2", name: "Two" }),
          makeCleaner({ id: "c3", name: "Three" }),
        ],
        [TARGET, other],
      ),
    );

    expect(summary.worstSeverity).toBe("caution");
    expect(summary.impacts).toEqual([
      expect.objectContaining({
        kind: "loses_familiar",
        severity: "caution",
        scope: "any",
        before: expect.objectContaining({ cleanerId: "c1", previousVisitsCount: 3 }),
        after: expect.objectContaining({ cleanerId: "c2", previousVisitsCount: 1 }),
      }),
    ]);
  });

  it("reports loses_familiar (caution, non_overtime) when the best Familiar Cleaner is pushed into Overtime", () => {
    const other = makeShift({
      id: "other",
      customerId: "cust-fam",
      startTime: "12:00",
      endTime: "14:00",
    });
    const summary = evaluate(
      state(
        [
          makeCleaner({ id: "c1", name: "One", maxDailyHours: 3 }),
          makeCleaner({ id: "c2", name: "Two" }),
        ],
        [TARGET, other],
      ),
    );

    expect(summary.worstSeverity).toBe("caution");
    expect(summary.impacts).toEqual([
      expect.objectContaining({
        kind: "loses_familiar",
        severity: "caution",
        scope: "non_overtime",
        before: expect.objectContaining({
          cleanerId: "c1",
          previousVisitsCount: 3,
          isOvertime: false,
          overtimeHours: 0,
        }),
        after: expect.objectContaining({
          cleanerId: "c2",
          previousVisitsCount: 1,
          isOvertime: false,
        }),
      }),
    ]);
  });

  it("skips increases_overtime when all Familiar Cleaners were lost so that loss is not hidden", () => {
    const other = makeShift({
      id: "other",
      customerId: "cust-fam",
      startTime: "09:00",
      endTime: "11:00",
    });
    const s = state(
      [
        makeCleaner({ id: "c1", name: "One", maxWeeklyHours: 40, hoursWorkedEarlierThisWeek: 40 }),
        makeCleaner({ id: "c3", name: "Three", maxWeeklyHours: 40, hoursWorkedEarlierThisWeek: 41 }),
      ],
      [TARGET, other],
    );

    // Sanity check: the top candidate would otherwise incur more Overtime.
    const before = getRankedAvailableCandidates(other, s.cleaners, s.shifts, CUSTOMERS);
    expect(before.map((c) => [c.cleaner.id, getOvertimeHours(c)])).toEqual([
      ["c1", 2],
      ["c3", 3],
    ]);

    expect(evaluate(s).impacts).toEqual([
      expect.objectContaining({
        kind: "loses_familiar",
        severity: "warning",
        scope: "any",
        after: null,
      }),
    ]);
  });
});

describe("evaluateCandidateImpact ordering and quiet cases", () => {
  it("sorts impacts by severity, then Shift startTime", () => {
    const busyAllMorning = (id: string, cleanerId: string) =>
      makeShift({ id, cleanerId, status: "assigned", startTime: "07:00", endTime: "12:00" });
    const target = makeShift({ id: "target", startTime: "08:00", endTime: "09:00" });
    const caution = makeShift({ id: "caution", customerId: "cust-fam", startTime: "16:00", endTime: "17:00" });
    const warning = makeShift({ id: "warning", startTime: "13:00", endTime: "14:00" });
    const criticalLate = makeShift({ id: "critical-late", startTime: "08:30", endTime: "09:30" });
    const criticalEarly = makeShift({ id: "critical-early", startTime: "08:15", endTime: "08:45" });

    const summary = evaluate(
      state(
        [
          makeCleaner({ id: "c1", name: "One", maxDailyHours: 1.5 }),
          makeCleaner({ id: "c2", name: "Two" }),
          makeCleaner({ id: "c3", name: "Three", maxDailyHours: 5 }),
        ],
        [
          caution,
          busyAllMorning("c2-morning", "c2"),
          makeShift({ id: "c2-midday", cleanerId: "c2", status: "assigned", startTime: "12:30", endTime: "14:30" }),
          warning,
          busyAllMorning("c3-morning", "c3"),
          criticalLate,
          target,
          criticalEarly,
        ],
      ),
      "c1",
      target,
    );

    expect(summary.worstSeverity).toBe("critical");
    expect(summary.impacts.map((i) => [i.shift.id, i.kind, i.severity])).toEqual([
      ["critical-early", "no_candidates", "critical"],
      ["critical-late", "no_candidates", "critical"],
      ["warning", "forces_overtime", "warning"],
      ["caution", "loses_familiar", "caution"],
    ]);
  });

  it("returns an empty summary when the target is the only Unassigned Shift", () => {
    expect(evaluate(state([makeCleaner({ id: "c1" })], [TARGET]))).toEqual({
      worstSeverity: null,
      impacts: [],
    });
  });

  it("returns an empty summary when no other Unassigned Shift is degraded", () => {
    const other = makeShift({ id: "other", startTime: "12:00", endTime: "14:00" });
    expect(
      evaluate(state([makeCleaner({ id: "c1" }), makeCleaner({ id: "c2" })], [TARGET, other])),
    ).toEqual({ worstSeverity: null, impacts: [] });
  });

  it("ignores Shifts that already had no available Cleaners and candidates that cannot take the target", () => {
    // `other` overlaps c1's assigned Shift, so it had no available Cleaner before.
    const other = makeShift({ id: "other", startTime: "10:00", endTime: "11:00" });
    const s = state(
      [makeCleaner({ id: "c1" }), makeCleaner({ id: "c2", status: "absent" })],
      [TARGET, other, makeShift({ id: "busy", startTime: "10:30", endTime: "11:30", cleanerId: "c1", status: "assigned" })],
    );
    expect(evaluate(s, "c1").impacts).toEqual([]);
    expect(evaluate(s, "c2").impacts).toEqual([]);
  });

  it("does not mutate the input state", () => {
    const other = makeShift({ id: "other", startTime: "09:00", endTime: "11:00" });
    const s = state([makeCleaner({ id: "c1" })], [TARGET, other]);
    const snapshot = structuredClone(s);
    evaluate(s);
    expect(s).toEqual(snapshot);
  });
});

describe("evaluateCandidateImpact with the seed absence scenario", () => {
  const absent = markCleanerAbsent(createInitialState(), "cleaner-1");
  const shift = (id: string) => absent.shifts.find((s) => s.id === id)!;

  it("warns that Sofia Mäkinen on Sari Koskinen 08:00–09:30 adds 1.5h Overtime to Katriina Salonen 15:00–18:00", () => {
    const summary = evaluateCandidateImpact(absent, shift("shift-1"), "cleaner-3");
    expect(summary.worstSeverity).toBe("warning");
    expect(summary.impacts).toEqual([
      expect.objectContaining({
        kind: "increases_overtime",
        shift: shift("shift-4"),
        before: expect.objectContaining({ cleanerName: "Sofia Mäkinen", overtimeHours: 1.5 }),
        after: expect.objectContaining({ cleanerName: "Sofia Mäkinen", overtimeHours: 3 }),
        addedOvertimeHours: 1.5,
      }),
    ]);
    expect(evaluateCandidateImpact(absent, shift("shift-1"), "cleaner-5").impacts).toEqual([]);
  });

  it("cautions that Sofia Mäkinen on Katriina Salonen 15:00–18:00 pushes the best Familiar Cleaner of Sari Koskinen into Overtime", () => {
    const summary = evaluateCandidateImpact(absent, shift("shift-4"), "cleaner-3");
    expect(summary.impacts).toEqual([
      expect.objectContaining({
        kind: "loses_familiar",
        severity: "caution",
        scope: "non_overtime",
        shift: shift("shift-1"),
        before: expect.objectContaining({ cleanerName: "Sofia Mäkinen", previousVisitsCount: 4 }),
        after: expect.objectContaining({ cleanerName: "Helmi Laine", previousVisitsCount: 1, isOvertime: false }),
      }),
    ]);
  });

  it("batch evaluation matches per-candidate evaluation", () => {
    const target = shift("shift-1");
    const ids = getRankedAvailableCandidates(target, absent.cleaners, absent.shifts).map(
      (c) => c.cleaner.id,
    );
    const batch = evaluateCandidateImpacts(absent, target, ids);
    expect([...batch.keys()]).toEqual(ids);
    for (const id of ids) {
      expect(batch.get(id)).toEqual(evaluateCandidateImpact(absent, target, id));
    }
  });
});
