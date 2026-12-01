import { describe, expect, it } from "vitest";
import { createInitialState } from "../seed";
import { markCleanerAbsent } from "../state";
import {
  STORAGE_KEY,
  STORAGE_VERSION,
  loadState,
  resetState,
  saveState,
} from "../storage";
import type { StorageLike } from "../storage";

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem(key: string): string | null {
      return store.has(key) ? (store.get(key) ?? null) : null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
    removeItem(key: string): void {
      store.delete(key);
    },
  };
}

function createThrowingStorage(): StorageLike {
  return {
    getItem(): string | null {
      throw new Error("storage read failure");
    },
    setItem(): void {
      throw new Error("storage write failure");
    },
    removeItem(): void {
      throw new Error("storage remove failure");
    },
  };
}

describe("storage persistence", () => {
  it("round-trips state with saveState and loadState", () => {
    const storage = createMemoryStorage();
    const modified = markCleanerAbsent(createInitialState(), "cleaner-1");

    saveState(modified, storage);
    const loaded = loadState(storage);

    expect(loaded).toEqual(modified);
  });

  it("falls back to createInitialState and saves it when the key is missing", () => {
    const storage = createMemoryStorage();

    const loaded = loadState(storage);

    expect(loaded).toEqual(createInitialState());
    const raw = storage.getItem(STORAGE_KEY);
    expect(raw).not.toBeNull();
    expect(JSON.parse(raw as string)).toEqual({
      version: STORAGE_VERSION,
      state: createInitialState(),
    });
  });

  it("falls back to createInitialState on version mismatch", () => {
    const storage = createMemoryStorage();
    const modified = markCleanerAbsent(createInitialState(), "cleaner-1");
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: STORAGE_VERSION + 1,
        state: modified,
      }),
    );

    const loaded = loadState(storage);

    expect(loaded).toEqual(createInitialState());
    expect(JSON.parse(storage.getItem(STORAGE_KEY) as string).version).toBe(
      STORAGE_VERSION,
    );
  });

  it("falls back to createInitialState on malformed JSON or invalid cleaner/shift shape", () => {
    const storage = createMemoryStorage();
    const expected = createInitialState();

    // Malformed JSON
    storage.setItem(STORAGE_KEY, "{not valid json");
    expect(loadState(storage)).toEqual(expected);

    // Invalid cleaner shape (invalid area)
    const badCleanerState = createInitialState();
    const invalidCleanerPayload = {
      version: STORAGE_VERSION,
      state: {
        ...badCleanerState,
        cleaners: [
          {
            ...badCleanerState.cleaners[0],
            homeArea: "UnknownArea",
          },
        ],
      },
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(invalidCleanerPayload));
    expect(loadState(storage)).toEqual(expected);

    // Invalid shift shape (bad startTime)
    const badShiftState = createInitialState();
    const invalidShiftPayload = {
      version: STORAGE_VERSION,
      state: {
        ...badShiftState,
        shifts: [
          {
            ...badShiftState.shifts[0],
            startTime: "99:99",
          },
        ],
      },
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(invalidShiftPayload));
    expect(loadState(storage)).toEqual(expected);

    // Invalid cleaner status / negative hours
    const negativeHoursPayload = {
      version: STORAGE_VERSION,
      state: {
        ...badCleanerState,
        cleaners: [
          {
            ...badCleanerState.cleaners[0],
            maxDailyHours: -2,
          },
        ],
      },
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(negativeHoursPayload));
    expect(loadState(storage)).toEqual(expected);
  });

  it("resetState restores fresh seed data and overwrites stored state", () => {
    const storage = createMemoryStorage();
    const modified = markCleanerAbsent(createInitialState(), "cleaner-1");
    saveState(modified, storage);

    const reset = resetState(storage);

    expect(reset).toEqual(createInitialState());
    expect(loadState(storage)).toEqual(createInitialState());
  });

  it("handles null storage and throwing storage without crashing", () => {
    const initial = createInitialState();
    const throwing = createThrowingStorage();

    expect(() => saveState(initial, null)).not.toThrow();
    expect(loadState(null)).toEqual(initial);
    expect(resetState(null)).toEqual(initial);

    expect(() => saveState(initial, throwing)).not.toThrow();
    expect(loadState(throwing)).toEqual(initial);
    expect(resetState(throwing)).toEqual(initial);
  });
});
