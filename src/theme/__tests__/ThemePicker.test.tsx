import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../../App";
import type { StorageLike } from "../../data";
import { THEME_STORAGE_KEY } from "../theme";

function createMemoryStorage(
  initial: Record<string, string> = {},
): StorageLike & { store: Map<string, string> } {
  const store = new Map(Object.entries(initial));
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => void store.set(key, value),
    removeItem: (key) => void store.delete(key),
  };
}

/** Stubs `matchMedia` with a controllable OS dark-mode setting. */
function stubSystemTheme(initiallyDark: boolean) {
  let matches = initiallyDark;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();
  vi.stubGlobal("matchMedia", (media: string) => ({
    media,
    get matches() {
      return matches;
    },
    addEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) =>
      listeners.add(fn),
    removeEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) =>
      listeners.delete(fn),
  }));
  return (dark: boolean) => {
    matches = dark;
    act(() => {
      listeners.forEach((fn) => fn({ matches: dark } as MediaQueryListEvent));
    });
  };
}

const themeAttr = () => document.documentElement.dataset.theme;
const themeButton = (name: string) =>
  within(screen.getByRole("group", { name: "Theme" })).getByRole("button", { name });

afterEach(() => {
  vi.unstubAllGlobals();
  delete document.documentElement.dataset.theme;
});

describe("theme picker", () => {
  it("follows the OS setting by default, including live changes", () => {
    const setSystemDark = stubSystemTheme(true);
    render(<App storage={createMemoryStorage()} />);

    expect(themeButton("System theme")).toHaveAttribute("aria-pressed", "true");
    expect(themeAttr()).toBe("dark");

    setSystemDark(false);
    expect(themeAttr()).toBe("light");
  });

  it("an explicit choice overrides the OS setting and is persisted", async () => {
    const user = userEvent.setup();
    const setSystemDark = stubSystemTheme(false);
    const storage = createMemoryStorage();
    render(<App storage={storage} />);

    await user.click(themeButton("Dark theme"));
    expect(themeAttr()).toBe("dark");
    expect(themeButton("Dark theme")).toHaveAttribute("aria-pressed", "true");
    expect(storage.store.get(THEME_STORAGE_KEY)).toBe("dark");

    setSystemDark(false);
    expect(themeAttr()).toBe("dark");
  });

  it("restores the saved choice on load", () => {
    stubSystemTheme(true);
    render(<App storage={createMemoryStorage({ [THEME_STORAGE_KEY]: "light" })} />);

    expect(themeAttr()).toBe("light");
    expect(themeButton("Light theme")).toHaveAttribute("aria-pressed", "true");
  });
});
