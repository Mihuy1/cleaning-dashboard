import { describe, expect, it } from "vitest";
import type { StorageLike } from "../../data";
import {
  THEME_STORAGE_KEY,
  loadThemePreference,
  resolveTheme,
  saveThemePreference,
} from "../theme";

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

describe("theme preference", () => {
  it("defaults to following the system", () => {
    expect(loadThemePreference(memoryStorage())).toBe("system");
    expect(loadThemePreference(null)).toBe("system");
  });

  it("ignores invalid stored values", () => {
    const storage = memoryStorage({ [THEME_STORAGE_KEY]: "sepia" });
    expect(loadThemePreference(storage)).toBe("system");
  });

  it("round-trips through its own storage key as a bare string", () => {
    const storage = memoryStorage();
    saveThemePreference("dark", storage);
    expect(Object.fromEntries(storage.store)).toEqual({ [THEME_STORAGE_KEY]: "dark" });
    expect(loadThemePreference(storage)).toBe("dark");
  });

  it("resolves system against the OS setting; explicit choices win", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});
