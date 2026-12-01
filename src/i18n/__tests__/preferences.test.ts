import { describe, expect, it } from "vitest";
import type { StorageLike } from "../../data";
import {
  DEFAULT_CLOCK_FORMAT,
  PREFERENCES_STORAGE_KEY,
  loadPreferences,
  resolveClockFormat,
  savePreferences,
} from "../preferences";

function memoryStorage(initial: Record<string, string> = {}): StorageLike & {
  store: Map<string, string>;
} {
  const store = new Map(Object.entries(initial));
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => void store.set(key, value),
    removeItem: (key) => void store.delete(key),
  };
}

describe("display preferences", () => {
  it("defaults to English with the locale's default clock format", () => {
    const prefs = loadPreferences(memoryStorage());
    expect(prefs).toEqual({ locale: "en", clockFormat: null });
    expect(resolveClockFormat(prefs)).toBe(DEFAULT_CLOCK_FORMAT.en);
    expect(resolveClockFormat({ locale: "fi", clockFormat: null })).toBe("24h");
  });

  it("a manual clock format overrides the locale default", () => {
    expect(resolveClockFormat({ locale: "fi", clockFormat: "12h" })).toBe("12h");
  });

  it("round-trips through its own storage key", () => {
    const storage = memoryStorage();
    savePreferences({ locale: "fi", clockFormat: "12h" }, storage);
    expect([...storage.store.keys()]).toEqual([PREFERENCES_STORAGE_KEY]);
    expect(loadPreferences(storage)).toEqual({ locale: "fi", clockFormat: "12h" });
  });

  it("falls back per field on invalid or corrupt data", () => {
    expect(
      loadPreferences(
        memoryStorage({
          [PREFERENCES_STORAGE_KEY]: JSON.stringify({ locale: "sv", clockFormat: "12h" }),
        }),
      ),
    ).toEqual({ locale: "en", clockFormat: "12h" });
    expect(
      loadPreferences(memoryStorage({ [PREFERENCES_STORAGE_KEY]: "{not json" })),
    ).toEqual({ locale: "en", clockFormat: null });
    expect(loadPreferences(null)).toEqual({ locale: "en", clockFormat: null });
  });

  it("ignores storage write failures", () => {
    const storage = memoryStorage();
    storage.setItem = () => {
      throw new Error("quota");
    };
    expect(() =>
      savePreferences({ locale: "fi", clockFormat: null }, storage),
    ).not.toThrow();
  });
});
