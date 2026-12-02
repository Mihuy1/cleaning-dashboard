import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../App";
import {
  CUSTOMERS,
  STORAGE_KEY,
  STORAGE_VERSION,
  createInitialState,
  type DashboardState,
  type StorageLike,
} from "../data";

function createMemoryStorage(initial?: DashboardState): StorageLike & {
  store: Map<string, string>;
} {
  const store = new Map<string, string>();
  if (initial) {
    store.set(
      STORAGE_KEY,
      JSON.stringify({ version: STORAGE_VERSION, state: initial }),
    );
  }
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

type User = ReturnType<typeof userEvent.setup>;

function renderApp(storage: StorageLike = createMemoryStorage()) {
  return render(<App storage={storage} />);
}

async function openNewShift(user: User) {
  await user.click(screen.getByRole("button", { name: "New Shift" }));
  return screen.getByRole("dialog", { name: "New Shift" });
}

async function fillTimes(user: User, start: string, end: string) {
  const startInput = screen.getByLabelText("Start time (HH:MM)");
  const endInput = screen.getByLabelText("End time (HH:MM)");
  await user.clear(startInput);
  await user.type(startInput, start);
  await user.clear(endInput);
  await user.type(endInput, end);
}

function getStatusPills() {
  return within(screen.getByRole("list", { name: "Schedule status" }));
}

function getHourAxisLabels(): string[] {
  const axis = screen.getByRole("list", { name: "Timeline hours" });
  return within(axis)
    .getAllByRole("listitem")
    .map((item) => item.textContent ?? "");
}

describe("<App /> New Shift modal", () => {
  it("opens from + New Shift listing every Customer as name — Area with start and end time inputs", async () => {
    const user = userEvent.setup();
    renderApp();

    const dialog = within(await openNewShift(user));

    const options = dialog
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(options).toEqual(
      CUSTOMERS.map((customer) => `${customer.name} — ${customer.area}`),
    );
    expect(dialog.getByRole("combobox", { name: "Customer" })).toBeInTheDocument();
    expect(dialog.getByLabelText("Start time (HH:MM)")).toBeInTheDocument();
    expect(dialog.getByLabelText("End time (HH:MM)")).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Create Shift" })).toBeInTheDocument();
  });

  it("creates an Unassigned Shift, closes, updates the header count, and persists across remounts", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const { unmount } = renderApp(storage);
    expect(getStatusPills().getByText("0 Unassigned Shifts")).toBeInTheDocument();

    const dialog = within(await openNewShift(user));
    await user.selectOptions(
      dialog.getByRole("combobox", { name: "Customer" }),
      "Katriina Salonen — Tapiola",
    );
    await fillTimes(user, "09:30", "11:00");
    await user.click(dialog.getByRole("button", { name: "Create Shift" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getStatusPills().getByText("1 Unassigned Shift")).toBeInTheDocument();
    expect(getStatusPills().getByText("10 Assigned Shifts")).toBeInTheDocument();

    const queue = within(screen.getByRole("region", { name: "Shift queue" }));
    expect(
      queue.getByRole("tab", { name: "Unassigned Shifts (1)" }),
    ).toHaveAttribute("aria-selected", "true");
    const card = within(
      queue.getByRole("listitem", { name: "09:30–11:00, Katriina Salonen" }),
    );
    expect(card.getByText("Tapiola")).toBeInTheDocument();
    expect(card.getByText("1.5h")).toBeInTheDocument();
    expect(card.getByRole("button", { name: "Assign" })).toBeInTheDocument();
    expect(card.getByRole("button", { name: "Cancel" })).toBeInTheDocument();

    // The new Shift's Assign button opens the Assignment Drawer for that Shift.
    await user.click(card.getByRole("button", { name: "Assign" }));
    const drawer = screen.getByRole("dialog");
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(
      within(drawer).getByRole("heading", { level: 2, name: "Katriina Salonen" }),
    ).toBeInTheDocument();
    expect(drawer).toHaveTextContent("09:30–11:00");
    await user.click(
      within(drawer).getByRole("button", { name: "Close Assignment Drawer" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // Persisted: a fresh mount over the same storage shows the new Shift.
    unmount();
    renderApp(storage);
    expect(getStatusPills().getByText("1 Unassigned Shift")).toBeInTheDocument();
    expect(
      screen.getByRole("listitem", { name: "09:30–11:00, Katriina Salonen" }),
    ).toBeInTheDocument();
  });

  it("expands the timeline axis when the new Shift falls outside 07:00–19:00", async () => {
    const user = userEvent.setup();
    renderApp();
    const defaultLabels = getHourAxisLabels();
    expect(defaultLabels[0]).toBe("07:00");
    expect(defaultLabels[defaultLabels.length - 1]).toBe("19:00");

    await openNewShift(user);
    await fillTimes(user, "05:30", "08:00");
    await user.click(screen.getByRole("button", { name: "Create Shift" }));
    await openNewShift(user);
    await fillTimes(user, "18:00", "20:15");
    await user.click(screen.getByRole("button", { name: "Create Shift" }));

    const labels = getHourAxisLabels();
    expect(labels[0]).toBe("05:00");
    expect(labels[labels.length - 1]).toBe("21:00");
    expect(getStatusPills().getByText("2 Unassigned Shifts")).toBeInTheDocument();
  });

  it("a created Shift can be cancelled from the queue like any other", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);

    await openNewShift(user);
    await fillTimes(user, "13:00", "14:00");
    await user.click(screen.getByRole("button", { name: "Create Shift" }));

    const card = within(
      screen.getByRole("listitem", { name: "13:00–14:00, Sari Koskinen" }),
    );
    await user.click(card.getByRole("button", { name: "Cancel" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Cancel Shift" })).getByRole(
        "button",
        { name: "Cancel Shift" },
      ),
    );

    expect(getStatusPills().getByText("0 Unassigned Shifts")).toBeInTheDocument();
    expect(getStatusPills().getByText("1 Cancelled Shift")).toBeInTheDocument();
  });
});

describe("<App /> New Shift validation", () => {
  it.each([
    ["end equals start", "10:00", "10:00", "End time must be later than start time."],
    ["end before start", "14:00", "09:00", "End time must be later than start time."],
    [
      "start in the wrong format",
      "9am",
      "11:00",
      "Enter a valid start time in 24-hour HH:MM format (00:00–23:59).",
    ],
    [
      "end out of range",
      "10:00",
      "24:30",
      "Enter a valid end time in 24-hour HH:MM format (00:00–23:59).",
    ],
    [
      "start missing",
      "",
      "11:00",
      "Enter a valid start time in 24-hour HH:MM format (00:00–23:59).",
    ],
  ])(
    "shows an inline error and keeps the modal open when %s",
    async (_name, start, end, message) => {
      const user = userEvent.setup();
      const storage = createMemoryStorage();
      renderApp(storage);
      await openNewShift(user);
      const before = storage.store.get(STORAGE_KEY);

      const startInput = screen.getByLabelText("Start time (HH:MM)");
      const endInput = screen.getByLabelText("End time (HH:MM)");
      await user.clear(startInput);
      if (start) await user.type(startInput, start);
      await user.clear(endInput);
      if (end) await user.type(endInput, end);
      await user.click(screen.getByRole("button", { name: "Create Shift" }));

      const dialog = within(screen.getByRole("dialog", { name: "New Shift" }));
      expect(dialog.getByRole("alert")).toHaveTextContent(message);
      expect(getStatusPills().getByText("0 Unassigned Shifts")).toBeInTheDocument();
      expect(storage.store.get(STORAGE_KEY)).toBe(before);
    },
  );

  it("clears the error once the times are corrected and then allows creation", async () => {
    const user = userEvent.setup();
    renderApp();
    const dialog = within(await openNewShift(user));

    await fillTimes(user, "12:00", "11:00");
    await user.click(dialog.getByRole("button", { name: "Create Shift" }));
    expect(dialog.getByRole("alert")).toBeInTheDocument();
    expect(dialog.getByLabelText("End time (HH:MM)")).toBeInvalid();

    await fillTimes(user, "12:00", "13:00");
    expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
    expect(dialog.getByLabelText("End time (HH:MM)")).toBeValid();

    await user.click(dialog.getByRole("button", { name: "Create Shift" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getStatusPills().getByText("1 Unassigned Shift")).toBeInTheDocument();
  });

  it("ignores surrounding whitespace and stores the Shift times as HH:MM", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    const dialog = within(await openNewShift(user));

    await fillTimes(user, " 09:30", "11:00 ");
    await user.click(dialog.getByRole("button", { name: "Create Shift" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const persisted: DashboardState = JSON.parse(
      storage.store.get(STORAGE_KEY) ?? "{}",
    ).state;
    expect(persisted.shifts.at(-1)).toMatchObject({
      startTime: "09:30",
      endTime: "11:00",
      status: "unassigned",
      cleanerId: null,
    });
  });
});

describe("<App /> New Shift cancellation", () => {
  it.each([
    ["the Cancel button", async (user: User) => {
      await user.click(
        within(screen.getByRole("dialog", { name: "New Shift" })).getByRole(
          "button",
          { name: "Cancel" },
        ),
      );
    }],
    ["the close button", async (user: User) => {
      await user.click(screen.getByRole("button", { name: "Close dialog" }));
    }],
    ["Escape", async (user: User) => {
      await user.keyboard("{Escape}");
    }],
    ["a backdrop click", async (user: User) => {
      await user.click(screen.getByTestId("new-shift-backdrop"));
    }],
  ])("%s closes the modal without changing state", async (_name, dismiss) => {
    const user = userEvent.setup();
    const storage = createMemoryStorage(createInitialState());
    renderApp(storage);
    const before = storage.store.get(STORAGE_KEY);
    const newShiftButton = screen.getByRole("button", { name: "New Shift" });

    await openNewShift(user);
    await fillTimes(user, "09:00", "10:00");
    await dismiss(user);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getStatusPills().getByText("0 Unassigned Shifts")).toBeInTheDocument();
    expect(storage.store.get(STORAGE_KEY)).toBe(before);
    expect(newShiftButton).toHaveFocus();

    // Reopening starts from a fresh form.
    const dialog = within(await openNewShift(user));
    expect(dialog.getByLabelText("Start time (HH:MM)")).toHaveValue("13:00");
  });

  it("moves focus into the modal and keeps the page behind it inert", async () => {
    const user = userEvent.setup();
    renderApp();
    await openNewShift(user);

    expect(screen.getByRole("combobox", { name: "Customer" })).toHaveFocus();
    expect(screen.getByRole("main")).toHaveAttribute("inert");
  });
});
