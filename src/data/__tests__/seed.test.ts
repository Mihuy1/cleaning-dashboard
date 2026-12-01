import { describe, expect, it } from "vitest";
import {
  evaluateAllCandidates,
  evaluateCandidate,
  getRankedAvailableCandidates,
  getShiftDurationHours,
} from "../scheduling";
import {
  CUSTOMERS,
  INITIAL_CLEANERS,
  INITIAL_SHIFTS,
  createInitialState,
  getCustomerById,
} from "../seed";
import { markCleanerAbsent } from "../state";

describe("seed data integrity", () => {
  it("has valid customer and cleaner references, valid time windows, and zero overlaps, travel violations, or overtime", () => {
    const state = createInitialState();
    const cleanerIds = new Set(state.cleaners.map((c) => c.id));

    expect(INITIAL_CLEANERS.length).toBeGreaterThan(0);
    expect(INITIAL_SHIFTS.length).toBeGreaterThan(0);
    expect(CUSTOMERS.length).toBeGreaterThan(0);

    for (const shift of state.shifts) {
      expect(getCustomerById(shift.customerId)).toBeDefined();
      expect(shift.status).toBe("assigned");
      expect(shift.cleanerId).not.toBeNull();
      expect(cleanerIds.has(shift.cleanerId as string)).toBe(true);
      expect(getShiftDurationHours(shift)).toBeGreaterThan(0);

      const cleaner = state.cleaners.find((c) => c.id === shift.cleanerId);
      expect(cleaner).toBeDefined();

      // Evaluating the assigned cleaner against their own shift excludes that shift from existingShifts,
      // verifying no overlap, no travel buffer violation, and no initial overtime.
      const evaluation = evaluateCandidate(
        cleaner!,
        shift,
        state.shifts,
        CUSTOMERS,
      );
      expect(evaluation.isAvailable).toBe(true);
      expect(evaluation.unavailableReason).toBeNull();
      expect(evaluation.isOvertime).toBe(false);
      expect(evaluation.overtimeReason).toBeNull();
    }
  });
});

describe("demo scenarios after marking cleaner-1 absent", () => {
  const afterAbsent = markCleanerAbsent(createInitialState(), "cleaner-1");

  const getShift = (id: string) => {
    const shift = afterAbsent.shifts.find((s) => s.id === id);
    if (!shift) {
      throw new Error(`Missing shift ${id}`);
    }
    return shift;
  };

  it("shift-1: familiarity wins (cleaner-3 beats closer cleaner-5 and cleaner-2)", () => {
    const shift1 = getShift("shift-1");
    expect(shift1.status).toBe("unassigned");

    const ranked = getRankedAvailableCandidates(
      shift1,
      afterAbsent.cleaners,
      afterAbsent.shifts,
      CUSTOMERS,
    );

    expect(ranked.map((r) => r.cleaner.id)).toEqual([
      "cleaner-3",
      "cleaner-5",
      "cleaner-2",
    ]);
    expect(ranked[0].previousVisitsCount).toBe(4);
    expect(ranked[0].travelMinutes).toBe(20);
    expect(ranked[0].isOvertime).toBe(false);
    expect(ranked[1].previousVisitsCount).toBe(1);
    expect(ranked[1].travelMinutes).toBe(10);
  });

  it("shift-2: zero available replacements (overlap and travel_buffer cover all active cleaners)", () => {
    const shift2 = getShift("shift-2");
    expect(shift2.status).toBe("unassigned");

    const ranked = getRankedAvailableCandidates(
      shift2,
      afterAbsent.cleaners,
      afterAbsent.shifts,
      CUSTOMERS,
    );
    expect(ranked).toHaveLength(0);

    const all = evaluateAllCandidates(
      shift2,
      afterAbsent.cleaners,
      afterAbsent.shifts,
      CUSTOMERS,
    );
    const byId = Object.fromEntries(
      all.map((e) => [e.cleaner.id, e.unavailableReason]),
    );
    expect(byId).toEqual({
      "cleaner-1": "absent",
      "cleaner-2": "overlap",
      "cleaner-3": "overlap",
      "cleaner-4": "overlap",
      "cleaner-5": "travel_buffer",
    });
  });

  it("shift-3: new customer ranked by travel time (cleaner-2 15m beats cleaner-4 20m)", () => {
    const shift3 = getShift("shift-3");
    expect(shift3.status).toBe("unassigned");

    const ranked = getRankedAvailableCandidates(
      shift3,
      afterAbsent.cleaners,
      afterAbsent.shifts,
      CUSTOMERS,
    );

    expect(ranked.map((r) => r.cleaner.id)).toEqual(["cleaner-2", "cleaner-4"]);
    expect(ranked[0].previousVisitsCount).toBe(0);
    expect(ranked[1].previousVisitsCount).toBe(0);
    expect(ranked[0].travelMinutes).toBe(15);
    expect(ranked[1].travelMinutes).toBe(20);
    expect(ranked[0].isOvertime).toBe(false);
    expect(ranked[1].isOvertime).toBe(false);
  });

  it("shift-4: all available candidates are overtime covering weekly, daily, and both", () => {
    const shift4 = getShift("shift-4");
    expect(shift4.status).toBe("unassigned");

    const ranked = getRankedAvailableCandidates(
      shift4,
      afterAbsent.cleaners,
      afterAbsent.shifts,
      CUSTOMERS,
    );

    expect(ranked).toHaveLength(3);
    expect(ranked.every((r) => r.isOvertime)).toBe(true);

    const overtimeByCleaner = Object.fromEntries(
      ranked.map((r) => [r.cleaner.id, r.overtimeReason]),
    );
    expect(overtimeByCleaner).toEqual({
      "cleaner-3": "weekly",
      "cleaner-5": "daily",
      "cleaner-4": "both",
    });
  });
});
