import { describe, expect, it } from "vitest";
import {
  evaluateAllCandidates,
  evaluateCandidate,
  getCleanerDailyHours,
  getCleanerWeeklyHours,
  getRankedAvailableCandidates,
  getShiftDurationHours,
  isValidTimeString,
  parseTimeToMinutes,
} from "../scheduling";
import type { Cleaner, Customer, Shift } from "../types";

function makeCleaner(overrides: Partial<Cleaner> = {}): Cleaner {
  return {
    id: "cleaner-a",
    name: "Cleaner A",
    homeArea: "Pitäjänmäki",
    status: "active",
    maxDailyHours: 8,
    maxWeeklyHours: 40,
    hoursWorkedEarlierThisWeek: 20,
    ...overrides,
  };
}

function makeCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: "cust-1",
    name: "Customer 1",
    area: "Pitäjänmäki",
    previousVisits: [],
    ...overrides,
  };
}

function makeShift(overrides: Partial<Shift> = {}): Shift {
  return {
    id: "shift-1",
    customerId: "cust-1",
    startTime: "10:00",
    endTime: "12:00",
    cleanerId: null,
    status: "unassigned",
    ...overrides,
  };
}

describe("time parsing and shift duration", () => {
  it("validates strict 24-hour HH:MM time strings", () => {
    expect(isValidTimeString("00:00")).toBe(true);
    expect(isValidTimeString("08:30")).toBe(true);
    expect(isValidTimeString("23:59")).toBe(true);

    expect(isValidTimeString("8:30")).toBe(false);
    expect(isValidTimeString("24:00")).toBe(false);
    expect(isValidTimeString("12:60")).toBe(false);
    expect(isValidTimeString("-01:00")).toBe(false);
    expect(isValidTimeString("12:00:00")).toBe(false);
    expect(isValidTimeString("abc")).toBe(false);
    expect(isValidTimeString("")).toBe(false);
  });

  it("parses valid time strings to minutes from midnight and rejects invalid ones", () => {
    expect(parseTimeToMinutes("00:00")).toBe(0);
    expect(parseTimeToMinutes("08:30")).toBe(510);
    expect(parseTimeToMinutes("23:59")).toBe(1439);

    expect(() => parseTimeToMinutes("24:00")).toThrow(/Invalid time string/);
    expect(() => parseTimeToMinutes("9:00")).toThrow(/Invalid time string/);
    expect(() => parseTimeToMinutes("12:99")).toThrow(/Invalid time string/);
  });

  it("computes shift duration in hours and rejects end <= start or invalid times", () => {
    expect(getShiftDurationHours({ startTime: "08:00", endTime: "09:30" })).toBe(1.5);
    expect(getShiftDurationHours({ startTime: "10:00", endTime: "12:00" })).toBe(2);
    expect(getShiftDurationHours({ startTime: "08:15", endTime: "08:45" })).toBe(0.5);

    expect(() =>
      getShiftDurationHours({ startTime: "10:00", endTime: "10:00" }),
    ).toThrow(/must be after/);
    expect(() =>
      getShiftDurationHours({ startTime: "12:00", endTime: "10:00" }),
    ).toThrow(/must be after/);
    expect(() =>
      getShiftDurationHours({ startTime: "invalid", endTime: "10:00" }),
    ).toThrow(/Invalid time string/);
    expect(() =>
      getShiftDurationHours({ startTime: "10:00", endTime: "25:00" }),
    ).toThrow(/Invalid time string/);
  });
});

describe("daily and weekly hour calculations", () => {
  it("sums only assigned shifts for the cleaner and ignores unassigned and cancelled shifts", () => {
    const cleaner = makeCleaner({
      id: "c1",
      hoursWorkedEarlierThisWeek: 24,
    });
    const shifts: Shift[] = [
      makeShift({
        id: "s1",
        cleanerId: "c1",
        status: "assigned",
        startTime: "08:00",
        endTime: "09:30",
      }),
      makeShift({
        id: "s2",
        cleanerId: "c1",
        status: "assigned",
        startTime: "10:00",
        endTime: "12:00",
      }),
      makeShift({
        id: "s3",
        cleanerId: null,
        status: "unassigned",
        startTime: "13:00",
        endTime: "15:00",
      }),
      makeShift({
        id: "s4",
        cleanerId: "c1",
        status: "cancelled",
        startTime: "15:00",
        endTime: "17:00",
      }),
      makeShift({
        id: "s5",
        cleanerId: "c2",
        status: "assigned",
        startTime: "08:00",
        endTime: "12:00",
      }),
    ];

    expect(getCleanerDailyHours("c1", shifts)).toBe(3.5);
    expect(getCleanerWeeklyHours(cleaner, shifts)).toBe(27.5);
    expect(getCleanerDailyHours("c-none", shifts)).toBe(0);
  });
});

describe("evaluateCandidate and evaluateAllCandidates", () => {
  const customers: Customer[] = [
    makeCustomer({ id: "c-pit", area: "Pitäjänmäki" }),
    makeCustomer({ id: "c-lep", area: "Leppävaara" }),
    makeCustomer({ id: "c-tap", area: "Tapiola" }),
    makeCustomer({ id: "c-pas", area: "Pasila" }),
  ];

  it("marks absent cleaners as unavailable with reason 'absent'", () => {
    const cleaner = makeCleaner({ status: "absent" });
    const target = makeShift({ customerId: "c-pit", startTime: "10:00", endTime: "12:00" });

    const evaluation = evaluateCandidate(cleaner, target, [target], customers);

    expect(evaluation.isAvailable).toBe(false);
    expect(evaluation.unavailableReason).toBe("absent");
  });

  it("detects exact, partial, and enclosing overlaps", () => {
    const cleaner = makeCleaner({ id: "c1" });
    const target = makeShift({
      id: "target",
      customerId: "c-pit",
      startTime: "10:00",
      endTime: "12:00",
    });

    const exactOverlap = makeShift({
      id: "s-exact",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "10:00",
      endTime: "12:00",
    });
    const partialOverlap = makeShift({
      id: "s-partial",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "11:30",
      endTime: "13:00",
    });
    const enclosingOverlap = makeShift({
      id: "s-enclosing",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "09:00",
      endTime: "13:00",
    });

    for (const existing of [exactOverlap, partialOverlap, enclosingOverlap]) {
      const evaluation = evaluateCandidate(cleaner, target, [target, existing], customers);
      expect(evaluation.isAvailable).toBe(false);
      expect(evaluation.unavailableReason).toBe("overlap");
    }
  });

  it("enforces preceding and following travel buffers and allows exact boundary end + travel === start", () => {
    const cleaner = makeCleaner({ id: "c1", homeArea: "Pitäjänmäki" });
    // Pitäjänmäki <-> Leppävaara is 15 minutes
    const target = makeShift({
      id: "target",
      customerId: "c-lep",
      startTime: "10:00",
      endTime: "12:00",
    });

    // Preceding shift ends 09:46 -> 09:46 + 15m = 10:01 > 10:00 -> fails travel_buffer
    const tightPreceding = makeShift({
      id: "s-prev-fail",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "08:00",
      endTime: "09:46",
    });
    const prevFailEval = evaluateCandidate(cleaner, target, [target, tightPreceding], customers);
    expect(prevFailEval.isAvailable).toBe(false);
    expect(prevFailEval.unavailableReason).toBe("travel_buffer");

    // Preceding shift ends 09:45 -> 09:45 + 15m = 10:00 === 10:00 -> available
    const exactPreceding = makeShift({
      id: "s-prev-ok",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "08:00",
      endTime: "09:45",
    });
    const prevOkEval = evaluateCandidate(cleaner, target, [target, exactPreceding], customers);
    expect(prevOkEval.isAvailable).toBe(true);
    expect(prevOkEval.unavailableReason).toBeNull();
    expect(prevOkEval.travelMinutes).toBe(15);

    // Following shift starts 12:14 in Pitäjänmäki -> 12:00 + 15m = 12:15 > 12:14 -> fails travel_buffer
    const tightFollowing = makeShift({
      id: "s-next-fail",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "12:14",
      endTime: "14:00",
    });
    const nextFailEval = evaluateCandidate(cleaner, target, [target, tightFollowing], customers);
    expect(nextFailEval.isAvailable).toBe(false);
    expect(nextFailEval.unavailableReason).toBe("travel_buffer");

    // Following shift starts 12:15 in Pitäjänmäki -> 12:00 + 15m = 12:15 === 12:15 -> available
    const exactFollowing = makeShift({
      id: "s-next-ok",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "12:15",
      endTime: "14:00",
    });
    const nextOkEval = evaluateCandidate(cleaner, target, [target, exactFollowing], customers);
    expect(nextOkEval.isAvailable).toBe(true);
    expect(nextOkEval.unavailableReason).toBeNull();
  });

  it("computes travelMinutes from homeArea when no earlier shift exists (even with an afternoon shift) and from preceding shift area otherwise", () => {
    const cleaner = makeCleaner({ id: "c1", homeArea: "Pasila" });
    const target = makeShift({
      id: "target",
      customerId: "c-tap",
      startTime: "10:00",
      endTime: "12:00",
    });

    // Only an afternoon shift exists -> origin is homeArea (Pasila -> Tapiola = 30m)
    const afternoonShift = makeShift({
      id: "s-afternoon",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "14:00",
      endTime: "16:00",
    });
    const fromHomeEval = evaluateCandidate(cleaner, target, [target, afternoonShift], customers);
    expect(fromHomeEval.travelMinutes).toBe(30);

    // Preceding shift in Leppävaara -> origin is Leppävaara (Leppävaara -> Tapiola = 20m)
    const morningShift = makeShift({
      id: "s-morning",
      customerId: "c-lep",
      cleanerId: "c1",
      status: "assigned",
      startTime: "08:00",
      endTime: "09:30",
    });
    const fromPrevEval = evaluateCandidate(
      cleaner,
      target,
      [target, morningShift, afternoonShift],
      customers,
    );
    expect(fromPrevEval.travelMinutes).toBe(20);
  });

  it("classifies overtimeReason as null, 'daily', 'weekly', or 'both' and treats exact boundary as non-overtime", () => {
    const target = makeShift({
      id: "target",
      customerId: "c-pit",
      startTime: "13:00",
      endTime: "15:00", // 2 hours
    });
    const existing = makeShift({
      id: "s1",
      customerId: "c-pit",
      cleanerId: "c1",
      status: "assigned",
      startTime: "08:00",
      endTime: "11:00", // 3 hours
    });

    // Exact boundary: projectedDaily = 5 === maxDaily 5, projectedWeekly = 20 === maxWeekly 20
    const exactBoundary = evaluateCandidate(
      makeCleaner({
        id: "c1",
        maxDailyHours: 5,
        maxWeeklyHours: 20,
        hoursWorkedEarlierThisWeek: 15,
      }),
      target,
      [target, existing],
      customers,
    );
    expect(exactBoundary.projectedDailyHours).toBe(5);
    expect(exactBoundary.projectedWeeklyHours).toBe(20);
    expect(exactBoundary.isOvertime).toBe(false);
    expect(exactBoundary.overtimeReason).toBeNull();

    // Daily only: projectedDaily = 5 > 4, projectedWeekly = 15 <= 20
    const dailyOnly = evaluateCandidate(
      makeCleaner({
        id: "c1",
        maxDailyHours: 4,
        maxWeeklyHours: 20,
        hoursWorkedEarlierThisWeek: 10,
      }),
      target,
      [target, existing],
      customers,
    );
    expect(dailyOnly.isOvertime).toBe(true);
    expect(dailyOnly.overtimeReason).toBe("daily");

    // Weekly only: projectedDaily = 5 <= 8, projectedWeekly = 41 > 40
    const weeklyOnly = evaluateCandidate(
      makeCleaner({
        id: "c1",
        maxDailyHours: 8,
        maxWeeklyHours: 40,
        hoursWorkedEarlierThisWeek: 36,
      }),
      target,
      [target, existing],
      customers,
    );
    expect(weeklyOnly.isOvertime).toBe(true);
    expect(weeklyOnly.overtimeReason).toBe("weekly");

    // Both: projectedDaily = 5 > 4, projectedWeekly = 21 > 20
    const both = evaluateCandidate(
      makeCleaner({
        id: "c1",
        maxDailyHours: 4,
        maxWeeklyHours: 20,
        hoursWorkedEarlierThisWeek: 16,
      }),
      target,
      [target, existing],
      customers,
    );
    expect(both.isOvertime).toBe(true);
    expect(both.overtimeReason).toBe("both");
  });

  it("evaluateAllCandidates evaluates every cleaner in input order", () => {
    const cleaners = [
      makeCleaner({ id: "c1" }),
      makeCleaner({ id: "c2", status: "absent" }),
    ];
    const target = makeShift({ customerId: "c-pit" });

    const results = evaluateAllCandidates(target, cleaners, [target], customers);

    expect(results.map((r) => r.cleaner.id)).toEqual(["c1", "c2"]);
    expect(results[0].isAvailable).toBe(true);
    expect(results[1].isAvailable).toBe(false);
    expect(results[1].unavailableReason).toBe("absent");
  });
});

describe("getRankedAvailableCandidates", () => {
  it("ranks non-overtime before overtime even when overtime cleaner has more past visits", () => {
    const customer = makeCustomer({
      id: "cust-1",
      area: "Pitäjänmäki",
      previousVisits: [
        { date: "2026-10-01", cleanerId: "c-ot" },
        { date: "2026-10-15", cleanerId: "c-ot" },
        { date: "2026-11-01", cleanerId: "c-ot" },
      ],
    });
    const target = makeShift({
      id: "target",
      customerId: "cust-1",
      startTime: "10:00",
      endTime: "12:00",
    });
    const cleaners = [
      makeCleaner({
        id: "c-ot",
        homeArea: "Pitäjänmäki",
        maxWeeklyHours: 40,
        hoursWorkedEarlierThisWeek: 39,
      }),
      makeCleaner({
        id: "c-regular",
        homeArea: "Pasila",
        maxWeeklyHours: 40,
        hoursWorkedEarlierThisWeek: 20,
      }),
    ];

    const ranked = getRankedAvailableCandidates(target, cleaners, [target], [customer]);

    expect(ranked.map((r) => r.cleaner.id)).toEqual(["c-regular", "c-ot"]);
    expect(ranked[0].isOvertime).toBe(false);
    expect(ranked[1].isOvertime).toBe(true);
  });

  it("ranks higher previousVisitsCount ahead of shorter travel time", () => {
    const customer = makeCustomer({
      id: "cust-1",
      area: "Pitäjänmäki",
      previousVisits: [
        { date: "2026-10-01", cleanerId: "c-familiar" },
        { date: "2026-10-15", cleanerId: "c-familiar" },
      ],
    });
    const target = makeShift({
      id: "target",
      customerId: "cust-1",
      startTime: "10:00",
      endTime: "12:00",
    });
    const cleaners = [
      makeCleaner({ id: "c-close", homeArea: "Pitäjänmäki" }), // 10m travel, 0 visits
      makeCleaner({ id: "c-familiar", homeArea: "Tapiola" }), // 20m travel, 2 visits
    ];

    const ranked = getRankedAvailableCandidates(target, cleaners, [target], [customer]);

    expect(ranked.map((r) => r.cleaner.id)).toEqual(["c-familiar", "c-close"]);
  });

  it("breaks ties by shorter travelMinutes, then lower scheduledDailyHours, and excludes unavailable cleaners", () => {
    const customers: Customer[] = [
      makeCustomer({ id: "cust-pit", area: "Pitäjänmäki" }),
      makeCustomer({ id: "cust-pas", area: "Pasila" }),
    ];
    const target = makeShift({
      id: "target",
      customerId: "cust-pit",
      startTime: "12:00",
      endTime: "14:00",
    });
    const cleaners = [
      makeCleaner({ id: "c-absent", homeArea: "Pitäjänmäki", status: "absent" }),
      makeCleaner({ id: "c-far", homeArea: "Tapiola" }), // 20m travel, 0h scheduled
      makeCleaner({ id: "c-close-busy", homeArea: "Pitäjänmäki" }), // 10m travel, 2h scheduled
      makeCleaner({ id: "c-close-light", homeArea: "Pitäjänmäki" }), // 10m travel, 1h scheduled
    ];
    const shifts: Shift[] = [
      target,
      makeShift({
        id: "s-busy",
        customerId: "cust-pit",
        cleanerId: "c-close-busy",
        status: "assigned",
        startTime: "08:00",
        endTime: "10:00", // 2h
      }),
      makeShift({
        id: "s-light",
        customerId: "cust-pit",
        cleanerId: "c-close-light",
        status: "assigned",
        startTime: "08:00",
        endTime: "09:00", // 1h
      }),
    ];

    const ranked = getRankedAvailableCandidates(target, cleaners, shifts, customers);

    expect(ranked.map((r) => r.cleaner.id)).toEqual([
      "c-close-light",
      "c-close-busy",
      "c-far",
    ]);
  });
});
