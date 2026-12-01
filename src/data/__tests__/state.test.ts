import { describe, expect, it } from "vitest";
import { createInitialState } from "../seed";
import {
  assignShift,
  cancelShift,
  createShift,
  markCleanerAbsent,
  markCleanerActive,
  unassignShift,
} from "../state";
import type { DashboardState } from "../types";

describe("markCleanerAbsent and markCleanerActive", () => {
  it("marks cleaner absent, unassigns all their assigned shifts, leaves cancelled shifts untouched, and preserves immutability", () => {
    const initial = createInitialState();
    const withCancelled = cancelShift(initial, "shift-1");
    const snapshot = structuredClone(withCancelled);

    const next = markCleanerAbsent(withCancelled, "cleaner-1");

    expect(withCancelled).toEqual(snapshot);
    expect(next).not.toBe(withCancelled);

    const cleaner1 = next.cleaners.find((c) => c.id === "cleaner-1");
    expect(cleaner1?.status).toBe("absent");

    // shift-1 was cancelled and stays cancelled
    const shift1 = next.shifts.find((s) => s.id === "shift-1");
    expect(shift1?.status).toBe("cancelled");
    expect(shift1?.cleanerId).toBeNull();

    // shift-2, shift-3, shift-4 were assigned to cleaner-1 and become unassigned
    for (const shiftId of ["shift-2", "shift-3", "shift-4"]) {
      const shift = next.shifts.find((s) => s.id === shiftId);
      expect(shift?.status).toBe("unassigned");
      expect(shift?.cleanerId).toBeNull();
    }

    // Other cleaners' shifts remain assigned
    const shift5 = next.shifts.find((s) => s.id === "shift-5");
    expect(shift5?.status).toBe("assigned");
    expect(shift5?.cleanerId).toBe("cleaner-2");
  });

  it("throws for an unknown cleanerId", () => {
    const initial = createInitialState();
    expect(() => markCleanerAbsent(initial, "cleaner-unknown")).toThrow(
      /Cleaner not found: cleaner-unknown/,
    );
    expect(() => markCleanerActive(initial, "cleaner-unknown")).toThrow(
      /Cleaner not found: cleaner-unknown/,
    );
  });

  it("is an idempotent no-op when already in the target status", () => {
    const initial = createInitialState();
    expect(markCleanerActive(initial, "cleaner-1")).toBe(initial);

    const afterAbsent = markCleanerAbsent(initial, "cleaner-1");
    expect(markCleanerAbsent(afterAbsent, "cleaner-1")).toBe(afterAbsent);
  });

  it("still unassigns assigned shifts if an absent cleaner has any", () => {
    const initial = createInitialState();
    const inconsistent: DashboardState = {
      cleaners: initial.cleaners.map((c) =>
        c.id === "cleaner-1" ? { ...c, status: "absent" } : c,
      ),
      shifts: initial.shifts,
    };

    const next = markCleanerAbsent(inconsistent, "cleaner-1");
    expect(next).not.toBe(inconsistent);
    expect(next.cleaners).toBe(inconsistent.cleaners);
    for (const shiftId of ["shift-1", "shift-2", "shift-3", "shift-4"]) {
      const shift = next.shifts.find((s) => s.id === shiftId);
      expect(shift?.status).toBe("unassigned");
      expect(shift?.cleanerId).toBeNull();
    }
  });

  it("marks an absent cleaner active without reclaiming previously unassigned shifts", () => {
    const initial = createInitialState();
    const afterAbsent = markCleanerAbsent(initial, "cleaner-1");
    const afterActive = markCleanerActive(afterAbsent, "cleaner-1");

    const cleaner1 = afterActive.cleaners.find((c) => c.id === "cleaner-1");
    expect(cleaner1?.status).toBe("active");

    for (const shiftId of ["shift-1", "shift-2", "shift-3", "shift-4"]) {
      const shift = afterActive.shifts.find((s) => s.id === shiftId);
      expect(shift?.status).toBe("unassigned");
      expect(shift?.cleanerId).toBeNull();
    }
  });
});

describe("assignShift", () => {
  it("assigns an unassigned shift to an available cleaner", () => {
    const state = markCleanerAbsent(createInitialState(), "cleaner-1");
    const next = assignShift(state, "shift-1", "cleaner-3");

    const shift1 = next.shifts.find((s) => s.id === "shift-1");
    expect(shift1?.status).toBe("assigned");
    expect(shift1?.cleanerId).toBe("cleaner-3");
  });

  it("allows assigning an unassigned shift to an available cleaner even if it causes overtime", () => {
    const state = markCleanerAbsent(createInitialState(), "cleaner-1");
    // shift-4 puts cleaner-3 into weekly overtime, cleaner-5 into daily overtime, cleaner-4 into both
    const next = assignShift(state, "shift-4", "cleaner-3");

    const shift4 = next.shifts.find((s) => s.id === "shift-4");
    expect(shift4?.status).toBe("assigned");
    expect(shift4?.cleanerId).toBe("cleaner-3");
  });

  it("rejects absent, overlapping, and travel-buffer-failing cleaners", () => {
    const state = markCleanerAbsent(createInitialState(), "cleaner-1");

    // Absent cleaner
    expect(() => assignShift(state, "shift-1", "cleaner-1")).toThrow(/absent/);
    // Overlapping cleaner (cleaner-2 has shift-5 10:00-12:00)
    expect(() => assignShift(state, "shift-2", "cleaner-2")).toThrow(/overlap/);
    // Travel buffer failure (cleaner-4 has shift-9 09:30-12:00 in Pasila; shift-1 ends 09:30 in Pitäjänmäki)
    expect(() => assignShift(state, "shift-1", "cleaner-4")).toThrow(/travel_buffer/);
  });

  it("rejects already-assigned, cancelled, or unknown shifts and unknown cleaners", () => {
    const state = markCleanerAbsent(createInitialState(), "cleaner-1");
    const withCancelled = cancelShift(state, "shift-1");

    expect(() => assignShift(state, "shift-5", "cleaner-3")).toThrow(/status is "assigned"/);
    expect(() => assignShift(withCancelled, "shift-1", "cleaner-3")).toThrow(
      /status is "cancelled"/,
    );
    expect(() => assignShift(state, "shift-999", "cleaner-3")).toThrow(/Shift not found/);
    expect(() => assignShift(state, "shift-1", "cleaner-999")).toThrow(/Cleaner not found/);
  });
});

describe("unassignShift and cancelShift", () => {
  it("moves an assigned shift back to unassigned, is a no-op for unassigned, and rejects cancelled", () => {
    const initial = createInitialState();
    const afterUnassign = unassignShift(initial, "shift-1");

    const shift1 = afterUnassign.shifts.find((s) => s.id === "shift-1");
    expect(shift1?.status).toBe("unassigned");
    expect(shift1?.cleanerId).toBeNull();

    // No-op if already unassigned
    expect(unassignShift(afterUnassign, "shift-1")).toBe(afterUnassign);

    // Rejects cancelled shift
    const cancelled = cancelShift(afterUnassign, "shift-1");
    expect(() => unassignShift(cancelled, "shift-1")).toThrow(/cancelled/);
    expect(() => unassignShift(initial, "shift-999")).toThrow(/Shift not found/);
  });

  it("cancels both assigned and unassigned shifts, clears cleanerId, and is terminal/idempotent", () => {
    const initial = createInitialState();

    // Cancel assigned shift
    const afterCancelAssigned = cancelShift(initial, "shift-1");
    const shift1 = afterCancelAssigned.shifts.find((s) => s.id === "shift-1");
    expect(shift1?.status).toBe("cancelled");
    expect(shift1?.cleanerId).toBeNull();

    // Idempotent when already cancelled
    expect(cancelShift(afterCancelAssigned, "shift-1")).toBe(afterCancelAssigned);

    // Cancel unassigned shift
    const withUnassigned = unassignShift(afterCancelAssigned, "shift-2");
    const afterCancelUnassigned = cancelShift(withUnassigned, "shift-2");
    const shift2 = afterCancelUnassigned.shifts.find((s) => s.id === "shift-2");
    expect(shift2?.status).toBe("cancelled");
    expect(shift2?.cleanerId).toBeNull();

    // Terminal: cannot be assigned or unassigned
    expect(() => assignShift(afterCancelUnassigned, "shift-2", "cleaner-3")).toThrow(
      /cancelled/,
    );
    expect(() => unassignShift(afterCancelUnassigned, "shift-2")).toThrow(/cancelled/);
    expect(() => cancelShift(initial, "shift-999")).toThrow(/Shift not found/);
  });
});

describe("createShift", () => {
  it("creates an unassigned shift with the next sequential ID", () => {
    const initial = createInitialState();
    const next = createShift(initial, {
      customerId: "customer-1",
      startTime: "18:30",
      endTime: "20:00",
    });

    expect(next.shifts).toHaveLength(initial.shifts.length + 1);
    const created = next.shifts[next.shifts.length - 1];
    expect(created).toEqual({
      id: "shift-11",
      customerId: "customer-1",
      startTime: "18:30",
      endTime: "20:00",
      cleanerId: null,
      status: "unassigned",
    });

    // Empty shifts list starts at shift-1
    const emptyState: DashboardState = { cleaners: initial.cleaners, shifts: [] };
    const first = createShift(emptyState, {
      customerId: "customer-2",
      startTime: "08:00",
      endTime: "10:00",
    });
    expect(first.shifts[0].id).toBe("shift-1");
  });

  it("validates customerId, time formats, and startTime < endTime", () => {
    const initial = createInitialState();

    expect(() =>
      createShift(initial, {
        customerId: "customer-unknown",
        startTime: "08:00",
        endTime: "10:00",
      }),
    ).toThrow(/Unknown customer/);

    expect(() =>
      createShift(initial, {
        customerId: "customer-1",
        startTime: "8:00",
        endTime: "10:00",
      }),
    ).toThrow(/Invalid startTime/);

    expect(() =>
      createShift(initial, {
        customerId: "customer-1",
        startTime: "08:00",
        endTime: "24:00",
      }),
    ).toThrow(/Invalid endTime/);

    expect(() =>
      createShift(initial, {
        customerId: "customer-1",
        startTime: "10:00",
        endTime: "10:00",
      }),
    ).toThrow(/must be earlier than endTime/);

    expect(() =>
      createShift(initial, {
        customerId: "customer-1",
        startTime: "12:00",
        endTime: "10:00",
      }),
    ).toThrow(/must be earlier than endTime/);
  });
});
