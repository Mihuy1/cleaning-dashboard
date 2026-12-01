import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../App";
import {
  STORAGE_KEY,
  STORAGE_VERSION,
  createInitialState,
  unassignShift,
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

function renderApp(storage: StorageLike = createMemoryStorage()) {
  return render(<App storage={storage} />);
}

function getStatusPills() {
  return within(screen.getByRole("list", { name: "Schedule status" }));
}

function getCleanerRow(name: string) {
  return within(screen.getByRole("listitem", { name }));
}

function homeAreaText(area: string) {
  return (_content: string, element: Element | null) =>
    element?.tagName === "P" && element.textContent === `Home Area: ${area}`;
}

function getHourAxisLabels(): string[] {
  const axis = screen.getByRole("list", { name: "Timeline hours" });
  return within(axis)
    .getAllByRole("listitem")
    .map((item) => item.textContent ?? "");
}

describe("<App /> Daily Schedule shell", () => {
  it("renders the Daily Schedule header with live counts from seed state", () => {
    renderApp();

    expect(
      screen.getByRole("heading", { level: 1, name: "Daily Schedule" }),
    ).toBeInTheDocument();

    const pills = getStatusPills();
    expect(pills.getByText("5/5 Active Cleaners")).toBeInTheDocument();
    expect(pills.getByText("10 Assigned Shifts")).toBeInTheDocument();
    expect(pills.getByText("0 Unassigned Shifts")).toBeInTheDocument();
    expect(pills.getByText("0 Cancelled Shifts")).toBeInTheDocument();
  });

  it("renders + New Shift and Reset Demo header actions", () => {
    renderApp();

    const actions = within(
      screen.getByRole("group", { name: "Schedule actions" }),
    );
    expect(actions.getByRole("button", { name: "New Shift" })).toBeInTheDocument();
    expect(actions.getByRole("button", { name: "Reset Demo" })).toBeInTheDocument();
  });

  it("shows the demo tip on load and hides it when dismissed", async () => {
    const user = userEvent.setup();
    renderApp();

    const tip = screen.getByRole("complementary", { name: "Demo tip" });
    expect(tip).toHaveTextContent("Aino Korhonen");

    await user.click(screen.getByRole("button", { name: "Dismiss demo tip" }));

    expect(
      screen.queryByRole("complementary", { name: "Demo tip" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(/Aino Korhonen absent/)).not.toBeInTheDocument();
  });

  it("renders the queue bar above the timeline as a single line when nothing is unassigned or cancelled", async () => {
    const user = userEvent.setup();
    renderApp();

    const queue = screen.getByRole("region", { name: "Shift queue" });
    const timeline = screen.getByRole("region", { name: "Cleaner timeline" });
    expect(
      queue.compareDocumentPosition(timeline) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const unassignedTab = within(queue).getByRole("tab", {
      name: "Unassigned Shifts (0)",
    });
    expect(unassignedTab).toHaveAttribute("aria-selected", "true");
    expect(within(queue).getByText("All Shifts covered")).toBeInTheDocument();

    await user.click(
      within(queue).getByRole("tab", { name: "Cancelled Shifts (0)" }),
    );
    expect(
      within(queue).getByRole("tab", { name: "Cancelled Shifts (0)" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(
      within(queue).getByText(/No Cancelled Shifts/),
    ).toBeInTheDocument();
  });

  it("lists every Cleaner with status, home Area, and daily/weekly hours", () => {
    renderApp();

    const cleaners = within(screen.getByRole("list", { name: "Cleaners" }));
    expect(
      cleaners
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual([
      "Aino Korhonen",
      "Mikko Virtanen",
      "Sofia Mäkinen",
      "Eero Nieminen",
      "Helmi Laine",
    ]);

    const aino = getCleanerRow("Aino Korhonen");
    expect(aino.getByText("Active")).toBeInTheDocument();
    expect(aino.getByText(homeAreaText("Pitäjänmäki"))).toBeInTheDocument();
    expect(aino.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
      "8h / 8h",
    );
    expect(aino.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
      "32h / 40h",
    );
    expect(aino.getByRole("button", { name: "Mark Absent" })).toBeInTheDocument();

    const sofia = getCleanerRow("Sofia Mäkinen");
    expect(sofia.getByText(homeAreaText("Tapiola"))).toBeInTheDocument();
    expect(sofia.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
      "3.5h / 8h",
    );
    expect(sofia.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
      "38.5h / 40h",
    );

    const eero = getCleanerRow("Eero Nieminen");
    expect(eero.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
      "2.5h / 5h",
    );
    expect(eero.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
      "17.5h / 20h",
    );
    expect(eero.queryByText(/Overtime/)).not.toBeInTheDocument();
  });

  it("renders assigned Shifts on each Cleaner's track with time, Customer, Area, duration, and Familiar Cleaner star", () => {
    renderApp();

    const aino = getCleanerRow("Aino Korhonen");
    const ainoShifts = within(
      aino.getByRole("list", { name: "Shifts for Aino Korhonen" }),
    ).getAllByRole("listitem");
    expect(ainoShifts.map((shift) => shift.getAttribute("aria-label"))).toEqual(
      [
        "08:00–09:30, Sari Koskinen",
        "10:00–12:00, Pekka Heikkinen",
        "12:30–14:00, Tiina Hämäläinen",
        "15:00–18:00, Katriina Salonen",
      ],
    );

    const pekka = within(
      aino.getByRole("listitem", { name: "10:00–12:00, Pekka Heikkinen" }),
    );
    expect(pekka.getByText("10:00–12:00")).toBeInTheDocument();
    expect(pekka.getByText("Pekka Heikkinen")).toBeInTheDocument();
    expect(pekka.getByText("Leppävaara")).toBeInTheDocument();
    expect(pekka.getByText("2h")).toBeInTheDocument();
    expect(
      pekka.getByRole("img", {
        name: "Familiar Cleaner: 2 past Customer Visits",
      }),
    ).toBeInTheDocument();

    const katriina = within(
      aino.getByRole("listitem", { name: "15:00–18:00, Katriina Salonen" }),
    );
    expect(katriina.getByText("3h")).toBeInTheDocument();
    expect(
      katriina.getByRole("img", {
        name: "Familiar Cleaner: 1 past Customer Visit",
      }),
    ).toBeInTheDocument();

    const sari = within(
      aino.getByRole("listitem", { name: "08:00–09:30, Sari Koskinen" }),
    );
    expect(sari.getByText("1.5h")).toBeInTheDocument();
    expect(sari.queryByRole("img", { name: /Familiar Cleaner/ })).toBeNull();
  });

  it("uses a 07:00–19:00 axis by default", () => {
    renderApp();

    const labels = getHourAxisLabels();
    expect(labels[0]).toBe("07:00");
    expect(labels.at(-1)).toBe("19:00");
    expect(labels).toHaveLength(13);
  });

  it("expands the axis when a Shift falls outside 07:00–19:00", () => {
    const state = createInitialState();
    state.shifts.push(
      {
        id: "shift-early",
        customerId: "customer-8",
        startTime: "06:15",
        endTime: "07:00",
        cleanerId: "cleaner-5",
        status: "assigned",
      },
      {
        id: "shift-late",
        customerId: "customer-4",
        startTime: "18:30",
        endTime: "20:30",
        cleanerId: "cleaner-4",
        status: "assigned",
      },
    );

    renderApp(createMemoryStorage(state));

    const labels = getHourAxisLabels();
    expect(labels[0]).toBe("06:00");
    expect(labels.at(-1)).toBe("21:00");
  });

  it("hydrates persisted state from localStorage, including Absent Cleaners, queue counts, and over-cap hours", () => {
    const state = createInitialState();
    state.cleaners = state.cleaners.map((cleaner) => {
      if (cleaner.id === "cleaner-1") {
        return { ...cleaner, status: "absent" };
      }
      if (cleaner.id === "cleaner-4") {
        return { ...cleaner, hoursWorkedEarlierThisWeek: 19 };
      }
      return cleaner;
    });
    state.shifts = state.shifts.map((shift) => {
      if (shift.cleanerId === "cleaner-1") {
        return { ...shift, cleanerId: null, status: "unassigned" };
      }
      if (shift.id === "shift-5") {
        return { ...shift, cleanerId: null, status: "cancelled" };
      }
      return shift;
    });
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: STORAGE_VERSION, state }),
    );

    render(<App />);

    const pills = getStatusPills();
    expect(pills.getByText("4/5 Active Cleaners")).toBeInTheDocument();
    expect(pills.getByText("5 Assigned Shifts")).toBeInTheDocument();
    expect(pills.getByText("4 Unassigned Shifts")).toBeInTheDocument();
    expect(pills.getByText("1 Cancelled Shift")).toBeInTheDocument();

    const queue = within(screen.getByRole("region", { name: "Shift queue" }));
    expect(
      queue.getByRole("tab", { name: "Unassigned Shifts (4)" }),
    ).toBeInTheDocument();
    expect(
      queue.getByRole("tab", { name: "Cancelled Shifts (1)" }),
    ).toBeInTheDocument();

    const aino = getCleanerRow("Aino Korhonen");
    expect(aino.getByText("Absent")).toBeInTheDocument();
    expect(aino.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
      "0h / 8h",
    );
    expect(aino.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
      "24h / 40h",
    );
    expect(aino.getByRole("button", { name: "Mark Active" })).toBeInTheDocument();
    expect(aino.queryByRole("list", { name: /Shifts for/ })).toBeNull();

    const eero = getCleanerRow("Eero Nieminen");
    expect(eero.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
      "21.5h / 20h (Overtime)",
    );
    expect(eero.getByRole("group", { name: "Daily hours" })).not.toHaveTextContent(
      "Overtime",
    );
  });

  it("falls back to seed state and persists it when storage is empty", () => {
    const storage = createMemoryStorage();
    renderApp(storage);

    const saved = storage.store.get(STORAGE_KEY);
    expect(saved).toBeDefined();
    expect(JSON.parse(saved ?? "{}")).toEqual({
      version: STORAGE_VERSION,
      state: createInitialState(),
    });
  });

  it("never uses non-glossary vocabulary in user-facing copy", () => {
    const { container } = renderApp();
    const text = container.textContent ?? "";
    const labels = Array.from(container.querySelectorAll("[aria-label]"))
      .map((element) => element.getAttribute("aria-label"))
      .join(" ");

    expect(`${text} ${labels}`).not.toMatch(
      /\b(employee|worker|staff|client|household|job|appointment|booking|zone|district)s?\b/i,
    );
  });
});

function getQueue() {
  return within(screen.getByRole("region", { name: "Shift queue" }));
}

function getUnassignedCards() {
  return within(
    screen.getByRole("list", { name: "Unassigned Shifts" }),
  ).getAllByRole("listitem");
}

function readPersisted(storage: { store: Map<string, string> }): DashboardState {
  return JSON.parse(storage.store.get(STORAGE_KEY) ?? "{}").state;
}

async function markAbsent(
  user: ReturnType<typeof userEvent.setup>,
  cleanerName: string,
) {
  await user.click(
    getCleanerRow(cleanerName).getByRole("button", { name: "Mark Absent" }),
  );
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Mark Absent",
    }),
  );
}

function getSelectButton(cleanerName: string, shiftLabel: string) {
  return within(
    getCleanerRow(cleanerName).getByRole("listitem", { name: shiftLabel }),
  ).getByRole("button", { pressed: false });
}

describe("<App /> confirmation modal", () => {
  it("is an accessible dialog with a title, description, safe initial focus, and a focus trap", async () => {
    const user = userEvent.setup();
    renderApp();

    const trigger = getCleanerRow("Aino Korhonen").getByRole("button", {
      name: "Mark Absent",
    });
    await user.click(trigger);

    const dialog = screen.getByRole("dialog", {
      name: "Mark Aino Korhonen Absent",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAccessibleDescription(
      "Marking Aino Korhonen Absent moves 4 assigned Shifts to Unassigned Shifts for reassignment.",
    );

    const dismiss = within(dialog).getByRole("button", { name: "Cancel" });
    const confirm = within(dialog).getByRole("button", { name: "Mark Absent" });
    const close = within(dialog).getByRole("button", { name: "Close dialog" });
    expect(dismiss).toHaveFocus();

    await user.tab();
    expect(confirm).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirm).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it.each([
    ["Escape", async (user: ReturnType<typeof userEvent.setup>) => {
      await user.keyboard("{Escape}");
    }],
    ["the Cancel button", async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel" }),
      );
    }],
    ["the close button", async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: "Close dialog",
        }),
      );
    }],
    ["a backdrop click", async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByTestId("confirm-dialog-backdrop"));
    }],
  ])("dismissing Mark Absent via %s leaves state unchanged", async (_, dismiss) => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    const before = storage.store.get(STORAGE_KEY);

    await user.click(
      getCleanerRow("Aino Korhonen").getByRole("button", { name: "Mark Absent" }),
    );
    await dismiss(user);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const aino = getCleanerRow("Aino Korhonen");
    expect(aino.getByText("Active")).toBeInTheDocument();
    expect(aino.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
      "8h / 8h",
    );
    expect(getStatusPills().getByText("0 Unassigned Shifts")).toBeInTheDocument();
    expect(storage.store.get(STORAGE_KEY)).toBe(before);
  });
});

describe("<App /> Mark Absent / Mark Active", () => {
  it("shows the exact count of affected Shifts in the Mark Absent confirmation", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(
      getCleanerRow("Mikko Virtanen").getByRole("button", { name: "Mark Absent" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("moves 2 assigned Shifts");
    await user.keyboard("{Escape}");

    await user.click(
      getCleanerRow("Helmi Laine").getByRole("button", { name: "Mark Absent" }),
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("moves 1 assigned Shift to");
  });

  it("confirming Mark Absent moves the Cleaner's Shifts to the Unassigned queue, dims the track, updates hours, and persists across reload", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const { unmount } = renderApp(storage);

    await markAbsent(user, "Aino Korhonen");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const assertAbsentAino = () => {
      const aino = getCleanerRow("Aino Korhonen");
      expect(aino.getByText("Absent")).toBeInTheDocument();
      expect(
        aino.getByText("Marked Absent — Shifts moved to Unassigned Shifts"),
      ).toBeInTheDocument();
      expect(aino.queryByRole("list", { name: /Shifts for/ })).toBeNull();
      expect(aino.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
        "0h / 8h",
      );
      expect(aino.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
        "24h / 40h",
      );
      expect(aino.getByRole("button", { name: "Mark Active" })).toBeInTheDocument();

      const pills = getStatusPills();
      expect(pills.getByText("4/5 Active Cleaners")).toBeInTheDocument();
      expect(pills.getByText("6 Assigned Shifts")).toBeInTheDocument();
      expect(pills.getByText("4 Unassigned Shifts")).toBeInTheDocument();

      expect(
        getQueue().getByRole("tab", { name: "Unassigned Shifts (4)" }),
      ).toHaveAttribute("aria-selected", "true");
      expect(
        getUnassignedCards().map((card) => card.getAttribute("aria-label")),
      ).toEqual([
        "08:00–09:30, Sari Koskinen",
        "10:00–12:00, Pekka Heikkinen",
        "12:30–14:00, Tiina Hämäläinen",
        "15:00–18:00, Katriina Salonen",
      ]);
    };
    assertAbsentAino();

    const katriina = within(getUnassignedCards()[3]);
    expect(katriina.getByText("15:00–18:00")).toBeInTheDocument();
    expect(katriina.getByText("3h")).toBeInTheDocument();
    expect(
      katriina.getByRole("heading", { name: "Katriina Salonen" }),
    ).toBeInTheDocument();
    expect(katriina.getByText("Tapiola")).toBeInTheDocument();
    expect(katriina.getByRole("button", { name: "Cancel" })).toBeEnabled();
    expect(katriina.getByRole("button", { name: "Assign" })).toBeEnabled();

    const persisted = readPersisted(storage);
    expect(persisted.cleaners.find((c) => c.id === "cleaner-1")?.status).toBe(
      "absent",
    );

    unmount();
    renderApp(storage);
    assertAbsentAino();
  });

  it("Mark Active requires confirmation, notes Shifts stay unassigned, and does not reclaim them", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const { unmount } = renderApp(storage);
    await markAbsent(user, "Aino Korhonen");

    const openMarkActive = () =>
      user.click(
        getCleanerRow("Aino Korhonen").getByRole("button", { name: "Mark Active" }),
      );

    await openMarkActive();
    const dialog = screen.getByRole("dialog", { name: "Mark Aino Korhonen Active" });
    expect(dialog).toHaveTextContent(
      "Previously unassigned Shifts stay in Unassigned Shifts",
    );
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(getCleanerRow("Aino Korhonen").getByText("Absent")).toBeInTheDocument();
    expect(getStatusPills().getByText("4/5 Active Cleaners")).toBeInTheDocument();

    await openMarkActive();
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Mark Active" }),
    );

    const assertActiveWithoutShifts = () => {
      const aino = getCleanerRow("Aino Korhonen");
      expect(aino.getByText("Active")).toBeInTheDocument();
      expect(aino.getByText("No Shifts assigned today")).toBeInTheDocument();
      expect(aino.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
        "0h / 8h",
      );
      expect(getStatusPills().getByText("5/5 Active Cleaners")).toBeInTheDocument();
      expect(getStatusPills().getByText("4 Unassigned Shifts")).toBeInTheDocument();
      expect(getUnassignedCards()).toHaveLength(4);
    };
    assertActiveWithoutShifts();

    unmount();
    renderApp(storage);
    assertActiveWithoutShifts();
  });
});

describe("<App /> Shift selection, Unassign, and Cancel Shift", () => {
  it("selecting an assigned Shift highlights it and reveals a detail strip with Unassign and Cancel Shift", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(getSelectButton("Aino Korhonen", "10:00–12:00, Pekka Heikkinen"));

    const card = within(
      getCleanerRow("Aino Korhonen").getByRole("listitem", {
        name: "10:00–12:00, Pekka Heikkinen",
      }),
    );
    expect(card.getByRole("button", { pressed: true })).toBeInTheDocument();

    const strip = within(
      screen.getByRole("region", { name: "Selected Shift details" }),
    );
    expect(strip.getByText("10:00–12:00 (2h)")).toBeInTheDocument();
    expect(strip.getByText("Pekka Heikkinen")).toBeInTheDocument();
    expect(strip.getByText("Leppävaara")).toBeInTheDocument();
    expect(strip.getByText("Aino Korhonen")).toBeInTheDocument();
    expect(
      strip.getByText("Familiar Cleaner (2 past Customer Visits)"),
    ).toBeInTheDocument();
    expect(strip.getByRole("button", { name: "Unassign" })).toBeInTheDocument();
    expect(strip.getByRole("button", { name: "Cancel Shift" })).toBeInTheDocument();

    // Clicking the selected card again clears the selection.
    await user.click(card.getByRole("button", { pressed: true }));
    expect(
      screen.queryByRole("region", { name: "Selected Shift details" }),
    ).not.toBeInTheDocument();

    await user.click(getSelectButton("Aino Korhonen", "10:00–12:00, Pekka Heikkinen"));
    await user.click(screen.getByRole("button", { name: "Close Shift details" }));
    expect(
      screen.queryByRole("region", { name: "Selected Shift details" }),
    ).not.toBeInTheDocument();
  });

  it("drops the selection when the selected Shift leaves the timeline, so a reassigned Shift is not re-selected", async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(getSelectButton("Aino Korhonen", "08:00–09:30, Sari Koskinen"));
    expect(
      screen.getByRole("region", { name: "Selected Shift details" }),
    ).toBeInTheDocument();

    await markAbsent(user, "Aino Korhonen");
    expect(
      screen.queryByRole("region", { name: "Selected Shift details" }),
    ).not.toBeInTheDocument();

    await openDrawer(user, "08:00–09:30, Sari Koskinen");
    await user.click(
      within(getDrawer("Sari Koskinen")).getByRole("button", {
        name: "Assign Sofia Mäkinen",
      }),
    );

    const card = within(
      getCleanerRow("Sofia Mäkinen").getByRole("listitem", {
        name: "08:00–09:30, Sari Koskinen",
      }),
    );
    expect(card.getByRole("button", { pressed: false })).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Selected Shift details" }),
    ).not.toBeInTheDocument();
  });

  it("Unassign from the detail strip shows the Shift and current Cleaner, and dismissing leaves state unchanged", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    const before = storage.store.get(STORAGE_KEY);

    await user.click(getSelectButton("Aino Korhonen", "10:00–12:00, Pekka Heikkinen"));
    await user.click(
      within(screen.getByRole("region", { name: "Selected Shift details" })).getByRole(
        "button",
        { name: "Unassign" },
      ),
    );

    const dialog = screen.getByRole("dialog", { name: "Unassign Shift" });
    const terms = within(dialog);
    expect(terms.getByText("10:00–12:00")).toBeInTheDocument();
    expect(terms.getByText("Pekka Heikkinen")).toBeInTheDocument();
    expect(terms.getByText("Leppävaara")).toBeInTheDocument();
    expect(terms.getByText("Current Cleaner")).toBeInTheDocument();
    expect(terms.getByText("Aino Korhonen")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(storage.store.get(STORAGE_KEY)).toBe(before);
    expect(
      getCleanerRow("Aino Korhonen").getByRole("listitem", {
        name: "10:00–12:00, Pekka Heikkinen",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Selected Shift details" }),
    ).toBeInTheDocument();
  });

  it("confirming Unassign moves the Shift to Unassigned Shifts, recalculates hours, and persists across reload", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const { unmount } = renderApp(storage);

    await user.click(getSelectButton("Aino Korhonen", "10:00–12:00, Pekka Heikkinen"));
    await user.click(
      within(screen.getByRole("region", { name: "Selected Shift details" })).getByRole(
        "button",
        { name: "Unassign" },
      ),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Unassign Shift" }),
    );

    const assertUnassigned = () => {
      const aino = getCleanerRow("Aino Korhonen");
      expect(
        aino.queryByRole("listitem", { name: "10:00–12:00, Pekka Heikkinen" }),
      ).toBeNull();
      expect(aino.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
        "6h / 8h",
      );
      expect(aino.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
        "30h / 40h",
      );
      expect(
        getUnassignedCards().map((card) => card.getAttribute("aria-label")),
      ).toEqual(["10:00–12:00, Pekka Heikkinen"]);
      expect(getStatusPills().getByText("9 Assigned Shifts")).toBeInTheDocument();
      expect(getStatusPills().getByText("1 Unassigned Shift")).toBeInTheDocument();
    };
    assertUnassigned();
    expect(
      screen.queryByRole("region", { name: "Selected Shift details" }),
    ).not.toBeInTheDocument();

    unmount();
    renderApp(storage);
    assertUnassigned();
  });

  it("Unassign is also available as a quick action on the timeline Shift card", async () => {
    const user = userEvent.setup();
    renderApp();

    const card = within(
      getCleanerRow("Mikko Virtanen").getByRole("listitem", {
        name: "10:00–12:00, Olli Tuominen",
      }),
    );
    await user.click(card.getByRole("button", { name: "Unassign" }));
    const dialog = screen.getByRole("dialog", { name: "Unassign Shift" });
    expect(dialog).toHaveTextContent("Mikko Virtanen");
    await user.click(within(dialog).getByRole("button", { name: "Unassign Shift" }));

    expect(
      getCleanerRow("Mikko Virtanen").getByRole("group", { name: "Daily hours" }),
    ).toHaveTextContent("3h / 8h");
    expect(
      getUnassignedCards().map((card) => card.getAttribute("aria-label")),
    ).toEqual(["10:00–12:00, Olli Tuominen"]);
  });

  it("Cancel Shift from the timeline is a danger confirmation; keeping the Shift leaves state unchanged and confirming moves it to Cancelled Shifts", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const { unmount } = renderApp(storage);
    const before = storage.store.get(STORAGE_KEY);

    const openCancel = async () => {
      await user.click(getSelectButton("Mikko Virtanen", "15:00–18:00, Timo Lindholm"));
      await user.click(
        within(
          screen.getByRole("region", { name: "Selected Shift details" }),
        ).getByRole("button", { name: "Cancel Shift" }),
      );
      return screen.getByRole("dialog", { name: "Cancel Shift" });
    };

    let dialog = await openCancel();
    expect(dialog).toHaveTextContent("Timo Lindholm");
    expect(dialog).toHaveTextContent("Pasila");
    expect(dialog).toHaveTextContent("Mikko Virtanen");
    expect(dialog).toHaveTextContent(
      "Cancelling a Shift is permanent until Reset Demo.",
    );
    await user.click(within(dialog).getByRole("button", { name: "Keep Shift" }));
    expect(storage.store.get(STORAGE_KEY)).toBe(before);
    expect(getStatusPills().getByText("0 Cancelled Shifts")).toBeInTheDocument();

    // Re-selecting toggles the current selection off, so clear it first.
    await user.click(screen.getByRole("button", { name: "Close Shift details" }));
    dialog = await openCancel();
    await user.click(within(dialog).getByRole("button", { name: "Cancel Shift" }));

    const assertCancelled = async () => {
      const mikko = getCleanerRow("Mikko Virtanen");
      expect(
        mikko.queryByRole("listitem", { name: "15:00–18:00, Timo Lindholm" }),
      ).toBeNull();
      expect(mikko.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
        "2h / 8h",
      );
      expect(getStatusPills().getByText("1 Cancelled Shift")).toBeInTheDocument();
      expect(getStatusPills().getByText("0 Unassigned Shifts")).toBeInTheDocument();

      await user.click(getQueue().getByRole("tab", { name: "Cancelled Shifts (1)" }));
      const cancelled = within(
        screen.getByRole("list", { name: "Cancelled Shifts" }),
      ).getAllByRole("listitem");
      expect(cancelled.map((card) => card.getAttribute("aria-label"))).toEqual([
        "15:00–18:00, Timo Lindholm",
      ]);
      expect(within(cancelled[0]).getByText("Cancelled")).toBeInTheDocument();
      expect(getQueue().getByText("Terminal until Reset Demo")).toBeInTheDocument();
    };
    await assertCancelled();

    unmount();
    renderApp(storage);
    await assertCancelled();
  });

  it("Cancel Shift is also available as a quick action on the timeline Shift card", async () => {
    const user = userEvent.setup();
    renderApp();

    const card = within(
      getCleanerRow("Helmi Laine").getByRole("listitem", {
        name: "12:10–14:40, Katriina Salonen",
      }),
    );
    await user.click(card.getByRole("button", { name: "Cancel" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Cancel Shift" })).getByRole(
        "button",
        { name: "Cancel Shift" },
      ),
    );

    expect(
      getCleanerRow("Helmi Laine").getByText("No Shifts assigned today"),
    ).toBeInTheDocument();
    expect(getStatusPills().getByText("1 Cancelled Shift")).toBeInTheDocument();
  });

  it("cancels an Unassigned Shift from the queue and switches queue tabs from the KPI pills", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    await markAbsent(user, "Aino Korhonen");
    const afterAbsent = storage.store.get(STORAGE_KEY);

    const sari = () =>
      within(
        screen.getByRole("listitem", { name: "08:00–09:30, Sari Koskinen" }),
      );

    await user.click(sari().getByRole("button", { name: "Cancel" }));
    let dialog = screen.getByRole("dialog", { name: "Cancel Shift" });
    expect(dialog).toHaveTextContent("Sari Koskinen");
    expect(within(dialog).queryByText("Current Cleaner")).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Keep Shift" }));
    expect(storage.store.get(STORAGE_KEY)).toBe(afterAbsent);
    expect(getUnassignedCards()).toHaveLength(4);

    await user.click(sari().getByRole("button", { name: "Cancel" }));
    dialog = screen.getByRole("dialog", { name: "Cancel Shift" });
    await user.click(within(dialog).getByRole("button", { name: "Cancel Shift" }));

    expect(getUnassignedCards()).toHaveLength(3);
    expect(getStatusPills().getByText("3 Unassigned Shifts")).toBeInTheDocument();
    expect(
      readPersisted(storage).shifts.find((s) => s.id === "shift-1")?.status,
    ).toBe("cancelled");

    await user.click(
      getStatusPills().getByRole("button", { name: "1 Cancelled Shift" }),
    );
    expect(
      getQueue().getByRole("tab", { name: "Cancelled Shifts (1)" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(
      within(screen.getByRole("tabpanel")).getByRole("listitem", {
        name: "08:00–09:30, Sari Koskinen",
      }),
    ).toBeInTheDocument();

    await user.click(
      getStatusPills().getByRole("button", { name: "3 Unassigned Shifts" }),
    );
    expect(
      getQueue().getByRole("tab", { name: "Unassigned Shifts (3)" }),
    ).toHaveAttribute("aria-selected", "true");
    expect(getUnassignedCards()).toHaveLength(3);
  });
});

describe("<App /> Reset Demo", () => {
  it("requires confirmation; dismissing keeps changes and confirming restores the seed dataset", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const { unmount } = renderApp(storage);
    await markAbsent(user, "Aino Korhonen");
    await user.click(
      within(
        screen.getByRole("listitem", { name: "08:00–09:30, Sari Koskinen" }),
      ).getByRole("button", { name: "Cancel" }),
    );
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancel Shift" }),
    );

    const resetButton = screen.getByRole("button", { name: "Reset Demo" });
    await user.click(resetButton);
    let dialog = screen.getByRole("dialog", { name: "Reset Demo" });
    expect(dialog).toHaveTextContent("initial demo dataset");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(getStatusPills().getByText("4/5 Active Cleaners")).toBeInTheDocument();
    expect(getStatusPills().getByText("1 Cancelled Shift")).toBeInTheDocument();

    await user.click(resetButton);
    dialog = screen.getByRole("dialog", { name: "Reset Demo" });
    await user.click(within(dialog).getByRole("button", { name: "Reset Demo" }));

    const assertSeed = () => {
      const pills = getStatusPills();
      expect(pills.getByText("5/5 Active Cleaners")).toBeInTheDocument();
      expect(pills.getByText("10 Assigned Shifts")).toBeInTheDocument();
      expect(pills.getByText("0 Unassigned Shifts")).toBeInTheDocument();
      expect(pills.getByText("0 Cancelled Shifts")).toBeInTheDocument();
      const aino = getCleanerRow("Aino Korhonen");
      expect(aino.getByText("Active")).toBeInTheDocument();
      expect(aino.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
        "8h / 8h",
      );
      expect(getQueue().getByText("All Shifts covered")).toBeInTheDocument();
    };
    assertSeed();
    expect(readPersisted(storage)).toEqual(createInitialState());

    unmount();
    renderApp(storage);
    assertSeed();
  });
});

describe("<App /> workflow copy", () => {
  it("never uses non-glossary vocabulary in queues, the detail strip, or confirmation dialogs", async () => {
    const user = userEvent.setup();
    const { container } = renderApp();
    const banned =
      /\b(employee|worker|staff|client|household|job|appointment|booking|zone|district)s?\b/i;
    const collect = () =>
      `${document.body.textContent ?? ""} ${Array.from(
        document.body.querySelectorAll("[aria-label],[title]"),
      )
        .map((el) => `${el.getAttribute("aria-label") ?? ""} ${el.getAttribute("title") ?? ""}`)
        .join(" ")}`;

    await markAbsent(user, "Aino Korhonen");
    await user.click(getSelectButton("Mikko Virtanen", "10:00–12:00, Olli Tuominen"));
    expect(collect()).not.toMatch(banned);

    for (const open of [
      () => getCleanerRow("Aino Korhonen").getByRole("button", { name: "Mark Active" }),
      () => getCleanerRow("Sofia Mäkinen").getByRole("button", { name: "Mark Absent" }),
      () =>
        within(
          screen.getByRole("region", { name: "Selected Shift details" }),
        ).getByRole("button", { name: "Unassign" }),
      () =>
        within(
          screen.getByRole("region", { name: "Selected Shift details" }),
        ).getByRole("button", { name: "Cancel Shift" }),
      () => screen.getByRole("button", { name: "Reset Demo" }),
    ]) {
      await user.click(open());
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(collect()).not.toMatch(banned);
      await user.keyboard("{Escape}");
    }

    await user.click(getQueue().getByRole("tab", { name: /Cancelled Shifts/ }));
    expect(container.textContent).not.toMatch(banned);
  });
});

function getDrawer(customerName: string) {
  return screen.getByRole("dialog", { name: `Assign Shift ${customerName}` });
}

async function openDrawer(
  user: ReturnType<typeof userEvent.setup>,
  shiftLabel: string,
) {
  await user.click(
    within(screen.getByRole("listitem", { name: shiftLabel })).getByRole(
      "button",
      { name: "Assign" },
    ),
  );
}

function getCandidateRows(drawer: HTMLElement) {
  return within(
    within(drawer).getByRole("list", { name: "Available Cleaners" }),
  ).getAllByRole("listitem");
}

async function expandUnavailable(
  user: ReturnType<typeof userEvent.setup>,
  drawer: HTMLElement,
  count: number,
) {
  const toggle = within(drawer).getByRole("button", {
    name: `Unavailable (${count})`,
  });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(
    within(drawer).queryByRole("list", { name: "Unavailable Cleaners" }),
  ).toBeNull();
  await user.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  const list = within(drawer).getByRole("list", { name: "Unavailable Cleaners" });
  return within(list)
    .getAllByRole("listitem")
    .map((item) => [
      item.getAttribute("aria-label"),
      item.lastElementChild?.textContent,
    ]);
}

function cleanerIdByName(state: DashboardState, name: string): string {
  const cleaner = state.cleaners.find((c) => c.name === name);
  if (!cleaner) {
    throw new Error(`No Cleaner named ${name}`);
  }
  return cleaner.id;
}

describe("<App /> Assignment Drawer", () => {
  it("opens from Assign with a Shift summary, highlights the active card, and closes via the close button and Escape", async () => {
    const user = userEvent.setup();
    renderApp();
    await markAbsent(user, "Aino Korhonen");

    await openDrawer(user, "08:00–09:30, Sari Koskinen");
    const drawer = getDrawer("Sari Koskinen");
    expect(drawer).toHaveAttribute("aria-modal", "true");
    expect(
      within(drawer).getByRole("heading", { level: 2, name: "Sari Koskinen" }),
    ).toBeInTheDocument();
    expect(drawer).toHaveTextContent("Pitäjänmäki");
    expect(drawer).toHaveTextContent("08:00–09:30");
    expect(drawer).toHaveTextContent("1.5h");
    expect(
      screen.getByRole("listitem", { name: "08:00–09:30, Sari Koskinen" }),
    ).toHaveAttribute("aria-current", "true");
    expect(
      within(drawer).getByRole("button", { name: "Close Assignment Drawer" }),
    ).toHaveFocus();

    await user.click(
      within(drawer).getByRole("button", { name: "Close Assignment Drawer" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("listitem", { name: "08:00–09:30, Sari Koskinen" }),
    ).not.toHaveAttribute("aria-current");

    await openDrawer(user, "12:30–14:00, Tiina Hämäläinen");
    expect(getDrawer("Tiina Hämäläinen")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUnassignedCards()).toHaveLength(4);

    // A click on the light backdrop beside the drawer closes it too, and
    // focus returns to the Assign button that opened it.
    const assign = within(
      screen.getByRole("listitem", { name: "15:00–18:00, Katriina Salonen" }),
    ).getByRole("button", { name: "Assign" });
    await user.click(assign);
    expect(getDrawer("Katriina Salonen")).toBeInTheDocument();
    await user.click(screen.getByTestId("assignment-drawer-backdrop"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(assign).toHaveFocus();
    expect(getUnassignedCards()).toHaveLength(4);
  });

  it("Familiar Cleaner outranking: Sari Koskinen ranks Sofia Mäkinen #1 with exact visits, travel, and projected hours", async () => {
    const user = userEvent.setup();
    renderApp();
    await markAbsent(user, "Aino Korhonen");
    await openDrawer(user, "08:00–09:30, Sari Koskinen");
    const drawer = getDrawer("Sari Koskinen");

    expect(
      within(drawer).getByRole("heading", { name: "Available Cleaners (3)" }),
    ).toBeInTheDocument();
    const rows = getCandidateRows(drawer);
    expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
      "#1 Sofia Mäkinen",
      "#2 Helmi Laine",
      "#3 Mikko Virtanen",
    ]);

    const [sofia, helmi, mikko] = rows;
    expect(
      within(sofia).getByRole("heading", { name: "Sofia Mäkinen" }),
    ).toBeInTheDocument();
    expect(sofia).toHaveTextContent("Home Area: Tapiola");
    expect(sofia).toHaveTextContent("4 past visits");
    expect(sofia).toHaveTextContent("Travel time: 20 min");
    expect(sofia).toHaveTextContent("Today: 3.5h → 5h / 8h");
    expect(sofia).toHaveTextContent("Week: 38.5h → 40h / 40h");
    // Sofia herself stays within her caps here; her row's only Overtime
    // mention is the downstream impact strip for another Shift.
    expect(sofia).not.toHaveTextContent("Daily Overtime");
    expect(sofia).not.toHaveTextContent("Weekly Overtime");
    expect(sofia).not.toHaveTextContent("Cleaner consent required");

    expect(helmi).toHaveTextContent("Home Area: Pitäjänmäki");
    expect(helmi).toHaveTextContent("1 past visit");
    expect(helmi).toHaveTextContent("Travel time: 10 min");
    expect(helmi).toHaveTextContent("Today: 2.5h → 4h / 5h");
    expect(helmi).toHaveTextContent("Week: 14.5h → 16h / 20h");

    expect(mikko).toHaveTextContent("Home Area: Leppävaara");
    expect(mikko).toHaveTextContent("0 past visits");
    expect(mikko).toHaveTextContent("Travel time: 15 min");
    expect(mikko).toHaveTextContent("Today: 5h → 6.5h / 8h");
    expect(mikko).toHaveTextContent("Week: 31h → 32.5h / 40h");

    expect(await expandUnavailable(user, drawer, 2)).toEqual([
      ["Aino Korhonen", "Absent"],
      ["Eero Nieminen", "Not enough travel buffer"],
    ]);
  });

  it("assigns a non-Overtime candidate in 1 click, auto-closes the drawer, updates hours, and persists", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    await markAbsent(user, "Aino Korhonen");
    await openDrawer(user, "08:00–09:30, Sari Koskinen");

    await user.click(
      within(getDrawer("Sari Koskinen")).getByRole("button", {
        name: "Assign Sofia Mäkinen",
      }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUnassignedCards()).toHaveLength(3);
    expect(
      within(screen.getByRole("list", { name: "Unassigned Shifts" })).queryByRole(
        "listitem",
        { name: "08:00–09:30, Sari Koskinen" },
      ),
    ).toBeNull();
    expect(getStatusPills().getByText("3 Unassigned Shifts")).toBeInTheDocument();
    expect(getStatusPills().getByText("7 Assigned Shifts")).toBeInTheDocument();

    const sofia = getCleanerRow("Sofia Mäkinen");
    expect(
      sofia.getByRole("listitem", { name: "08:00–09:30, Sari Koskinen" }),
    ).toBeInTheDocument();
    expect(sofia.getByRole("group", { name: "Daily hours" })).toHaveTextContent(
      "5h / 8h",
    );
    expect(sofia.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
      "40h / 40h",
    );

    const persisted = readPersisted(storage);
    const shift = persisted.shifts.find((s) => s.id === "shift-1");
    expect(shift?.status).toBe("assigned");
    expect(shift?.cleanerId).toBe(cleanerIdByName(persisted, "Sofia Mäkinen"));
  });

  it("zero available replacements: Pekka Heikkinen lists exact Unavailable reasons and prompts Cancel Shift", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    await markAbsent(user, "Aino Korhonen");
    await openDrawer(user, "10:00–12:00, Pekka Heikkinen");
    const drawer = getDrawer("Pekka Heikkinen");

    expect(
      within(drawer).getByRole("heading", { name: "Available Cleaners (0)" }),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByRole("heading", { name: "No available Cleaners" }),
    ).toBeInTheDocument();
    expect(
      within(drawer).queryByRole("list", { name: "Available Cleaners" }),
    ).toBeNull();

    expect(await expandUnavailable(user, drawer, 5)).toEqual([
      ["Aino Korhonen", "Absent"],
      ["Mikko Virtanen", "Time overlap"],
      ["Sofia Mäkinen", "Time overlap"],
      ["Eero Nieminen", "Time overlap"],
      ["Helmi Laine", "Not enough travel buffer"],
    ]);

    // Keeping the Shift returns to the open drawer with state unchanged.
    const before = storage.store.get(STORAGE_KEY);
    await user.click(within(drawer).getByRole("button", { name: "Cancel Shift" }));
    let confirm = screen.getByRole("dialog", { name: "Cancel Shift" });
    expect(confirm).toHaveTextContent("Pekka Heikkinen");
    expect(confirm).toHaveTextContent("Cancelling a Shift is permanent until Reset Demo.");
    await user.click(within(confirm).getByRole("button", { name: "Keep Shift" }));
    expect(screen.queryByRole("dialog", { name: "Cancel Shift" })).toBeNull();
    expect(getDrawer("Pekka Heikkinen")).toBeInTheDocument();
    expect(storage.store.get(STORAGE_KEY)).toBe(before);

    await user.click(
      within(getDrawer("Pekka Heikkinen")).getByRole("button", {
        name: "Cancel Shift",
      }),
    );
    confirm = screen.getByRole("dialog", { name: "Cancel Shift" });
    await user.click(within(confirm).getByRole("button", { name: "Cancel Shift" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getStatusPills().getByText("3 Unassigned Shifts")).toBeInTheDocument();
    expect(getStatusPills().getByText("1 Cancelled Shift")).toBeInTheDocument();
    expect(
      readPersisted(storage).shifts.find((s) => s.id === "shift-2")?.status,
    ).toBe("cancelled");
  });

  it("new-Customer ranking: Tiina Hämäläinen ranks by travel time when no Cleaner has past Customer Visits", async () => {
    const user = userEvent.setup();
    renderApp();
    await markAbsent(user, "Aino Korhonen");
    await openDrawer(user, "12:30–14:00, Tiina Hämäläinen");
    const drawer = getDrawer("Tiina Hämäläinen");

    const rows = getCandidateRows(drawer);
    expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
      "#1 Mikko Virtanen",
      "#2 Eero Nieminen",
    ]);
    expect(rows[0]).toHaveTextContent("0 past visits");
    expect(rows[0]).toHaveTextContent("Travel time: 15 min");
    expect(rows[0]).toHaveTextContent("Today: 5h → 6.5h / 8h");
    expect(rows[0]).toHaveTextContent("Week: 31h → 32.5h / 40h");
    expect(rows[1]).toHaveTextContent("0 past visits");
    expect(rows[1]).toHaveTextContent("Travel time: 20 min");
    expect(rows[1]).toHaveTextContent("Today: 2.5h → 4h / 5h");
    expect(rows[1]).toHaveTextContent("Week: 17.5h → 19h / 20h");
    expect(drawer).not.toHaveTextContent("Overtime");

    expect(await expandUnavailable(user, drawer, 3)).toEqual([
      ["Aino Korhonen", "Absent"],
      ["Sofia Mäkinen", "Time overlap"],
      ["Helmi Laine", "Time overlap"],
    ]);
  });

  it("Overtime: Katriina Salonen lists Overtime candidates with badges and consent notes, and requires a consent confirmation", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    await markAbsent(user, "Aino Korhonen");
    await openDrawer(user, "15:00–18:00, Katriina Salonen");
    let drawer = getDrawer("Katriina Salonen");

    const rows = getCandidateRows(drawer);
    expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
      "#1 Sofia Mäkinen",
      "#2 Helmi Laine",
      "#3 Eero Nieminen",
    ]);
    const [sofia, helmi, eero] = rows;
    expect(within(sofia).getByText("Weekly Overtime")).toBeInTheDocument();
    expect(sofia).toHaveTextContent("3 past visits");
    expect(sofia).toHaveTextContent("Today: 3.5h → 6.5h / 8h");
    expect(sofia).toHaveTextContent("Week: 38.5h → 41.5h / 40h");
    expect(within(helmi).getByText("Daily Overtime")).toBeInTheDocument();
    expect(helmi).toHaveTextContent("Today: 2.5h → 5.5h / 5h");
    expect(helmi).toHaveTextContent("Week: 14.5h → 17.5h / 20h");
    expect(within(eero).getByText("Daily & Weekly Overtime")).toBeInTheDocument();
    expect(eero).toHaveTextContent("Travel time: 30 min");
    expect(eero).toHaveTextContent("Today: 2.5h → 5.5h / 5h");
    expect(eero).toHaveTextContent("Week: 17.5h → 20.5h / 20h");
    for (const row of rows) {
      expect(within(row).getByText("Cleaner consent required")).toBeInTheDocument();
    }

    expect(await expandUnavailable(user, drawer, 2)).toEqual([
      ["Aino Korhonen", "Absent"],
      ["Mikko Virtanen", "Time overlap"],
    ]);

    // Dismissing the Overtime confirmation keeps the drawer and state unchanged.
    const before = storage.store.get(STORAGE_KEY);
    await user.click(
      within(drawer).getByRole("button", { name: "Assign Helmi Laine" }),
    );
    let confirm = screen.getByRole("dialog", {
      name: "Confirm Overtime Assignment",
    });
    expect(confirm).toHaveTextContent(
      "Assigning Helmi Laine to this Shift triggers Daily Overtime.",
    );
    expect(confirm).toHaveTextContent("Katriina Salonen");
    expect(confirm).toHaveTextContent(/Projected daily hours\s*5\.5h \/ 5h cap/);
    expect(confirm).toHaveTextContent(/Projected weekly hours\s*17\.5h \/ 20h cap/);
    expect(confirm).toHaveTextContent(
      "Cleaner consent is required before confirming Overtime.",
    );
    await user.click(within(confirm).getByRole("button", { name: "Cancel" }));
    expect(
      screen.queryByRole("dialog", { name: "Confirm Overtime Assignment" }),
    ).toBeNull();
    drawer = getDrawer("Katriina Salonen");
    expect(storage.store.get(STORAGE_KEY)).toBe(before);

    // Escape on the stacked confirmation closes only the confirmation.
    await user.click(
      within(drawer).getByRole("button", { name: "Assign Eero Nieminen" }),
    );
    confirm = screen.getByRole("dialog", { name: "Confirm Overtime Assignment" });
    expect(confirm).toHaveTextContent("Daily & Weekly Overtime");
    expect(confirm).toHaveTextContent(/Projected weekly hours\s*20\.5h \/ 20h cap/);
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "Confirm Overtime Assignment" }),
    ).toBeNull();
    expect(getDrawer("Katriina Salonen")).toBeInTheDocument();

    // Confirming commits the Overtime assignment and closes the drawer.
    await user.click(
      within(getDrawer("Katriina Salonen")).getByRole("button", {
        name: "Assign Sofia Mäkinen",
      }),
    );
    confirm = screen.getByRole("dialog", { name: "Confirm Overtime Assignment" });
    expect(confirm).toHaveTextContent("Weekly Overtime");
    expect(confirm).toHaveTextContent(/Projected daily hours\s*6\.5h \/ 8h cap/);
    expect(confirm).toHaveTextContent(/Projected weekly hours\s*41\.5h \/ 40h cap/);
    await user.click(
      within(confirm).getByRole("button", { name: "Confirm Overtime" }),
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(getUnassignedCards()).toHaveLength(3);
    const sofiaRow = getCleanerRow("Sofia Mäkinen");
    expect(
      sofiaRow.getByRole("listitem", { name: "15:00–18:00, Katriina Salonen" }),
    ).toBeInTheDocument();
    expect(sofiaRow.getByRole("group", { name: "Weekly hours" })).toHaveTextContent(
      "41.5h / 40h",
    );
    const persisted = readPersisted(storage);
    expect(persisted.shifts.find((s) => s.id === "shift-4")?.cleanerId).toBe(
      cleanerIdByName(persisted, "Sofia Mäkinen"),
    );
  });

  it("never uses non-glossary vocabulary in the drawer or the Overtime confirmation", async () => {
    const user = userEvent.setup();
    renderApp();
    const banned =
      /\b(employee|worker|staff|client|household|job|appointment|booking|zone|district)s?\b/i;
    const collect = () =>
      `${document.body.textContent ?? ""} ${Array.from(
        document.body.querySelectorAll("[aria-label],[title]"),
      )
        .map((el) => `${el.getAttribute("aria-label") ?? ""} ${el.getAttribute("title") ?? ""}`)
        .join(" ")}`;

    await markAbsent(user, "Aino Korhonen");
    for (const [label, customer, unavailable] of [
      ["08:00–09:30, Sari Koskinen", "Sari Koskinen", 2],
      ["10:00–12:00, Pekka Heikkinen", "Pekka Heikkinen", 5],
      ["15:00–18:00, Katriina Salonen", "Katriina Salonen", 2],
    ] as const) {
      await openDrawer(user, label);
      await expandUnavailable(user, getDrawer(customer), unavailable);
      expect(collect()).not.toMatch(banned);
      await user.keyboard("{Escape}");
    }

    await openDrawer(user, "15:00–18:00, Katriina Salonen");
    await user.click(
      within(getDrawer("Katriina Salonen")).getByRole("button", {
        name: "Assign Eero Nieminen",
      }),
    );
    expect(collect()).not.toMatch(banned);
  });
});

describe("<App /> downstream impact lookahead", () => {
  function getCandidateRow(drawer: HTMLElement, name: string) {
    return within(
      within(drawer).getByRole("listitem", { name }),
    );
  }

  it("Sari Koskinen: Sofia Mäkinen warns about +1.5h more Overtime on Katriina Salonen, expandable to Before → After; Helmi Laine stays quiet", async () => {
    const user = userEvent.setup();
    renderApp();
    await markAbsent(user, "Aino Korhonen");
    await openDrawer(user, "08:00–09:30, Sari Koskinen");
    const drawer = getDrawer("Sari Koskinen");

    const sofia = getCandidateRow(drawer, "#1 Sofia Mäkinen");
    const strip = within(
      sofia.getByRole("group", {
        name: "Downstream impact of assigning Sofia Mäkinen",
      }),
    );
    expect(
      strip.getByText("+1.5h more Overtime on 15:00–18:00 Katriina Salonen"),
    ).toBeInTheDocument();
    expect(strip.getByText(/^Warning/)).toBeInTheDocument();
    expect(strip.queryByText(/more\)/)).not.toBeInTheDocument();

    const toggle = strip.getByRole("button", { name: "Details" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(
      strip.queryByRole("list", { name: "Affected Unassigned Shifts" }),
    ).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveAccessibleName("Hide");
    const items = within(
      strip.getByRole("list", { name: "Affected Unassigned Shifts" }),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]).toHaveTextContent("15:00–18:00 · Katriina Salonen (Tapiola)");
    expect(items[0]).toHaveTextContent(
      "Before: Sofia Mäkinen (+1.5h Overtime) → After: Sofia Mäkinen (+3h Overtime)",
    );

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAccessibleName("Details");
    expect(
      strip.queryByRole("list", { name: "Affected Unassigned Shifts" }),
    ).not.toBeInTheDocument();

    for (const name of ["#2 Helmi Laine", "#3 Mikko Virtanen"]) {
      const row = getCandidateRow(drawer, name);
      expect(row.queryByRole("group", { name: /Downstream impact/ })).toBeNull();
      expect(row.queryByRole("button", { name: "Details" })).toBeNull();
    }
  });

  it("Katriina Salonen: Sofia Mäkinen cautions that the best Familiar Cleaner on Sari Koskinen now requires Overtime while Helmi Laine remains", async () => {
    const user = userEvent.setup();
    renderApp();
    await markAbsent(user, "Aino Korhonen");
    await openDrawer(user, "15:00–18:00, Katriina Salonen");
    const drawer = getDrawer("Katriina Salonen");

    const strip = within(
      getCandidateRow(drawer, "#1 Sofia Mäkinen").getByRole("group", {
        name: "Downstream impact of assigning Sofia Mäkinen",
      }),
    );
    expect(
      strip.getByText(
        "Best Familiar Cleaner (Sofia Mäkinen) on 08:00–09:30 Sari Koskinen now requires Overtime",
      ),
    ).toBeInTheDocument();
    expect(strip.getByText(/^Caution/)).toBeInTheDocument();

    await user.click(strip.getByRole("button", { name: "Details" }));
    const [item] = within(
      strip.getByRole("list", { name: "Affected Unassigned Shifts" }),
    ).getAllByRole("listitem");
    expect(item).toHaveTextContent("08:00–09:30 · Sari Koskinen (Pitäjänmäki)");
    expect(item).toHaveTextContent(
      "Before: Sofia Mäkinen (4 past Customer Visits, no Overtime) → After: Helmi Laine (1 past Customer Visit, no Overtime)",
    );

    for (const name of ["#2 Helmi Laine", "#3 Eero Nieminen"]) {
      expect(
        getCandidateRow(drawer, name).queryByRole("group", {
          name: /Downstream impact/,
        }),
      ).toBeNull();
    }
  });

  it("headlines the worst impact with (+N more) and lists every affected Shift when several are degraded", async () => {
    const user = userEvent.setup();
    const seed = createInitialState();
    const unassigned = (id: string, customerId: string, startTime: string, endTime: string) => ({
      id,
      customerId,
      startTime,
      endTime,
      cleanerId: null,
      status: "unassigned" as const,
    });
    renderApp(
      createMemoryStorage({
        // Only Helmi Laine is active, so each Shift has exactly one candidate.
        cleaners: seed.cleaners.map((cleaner) =>
          cleaner.name === "Helmi Laine" ? cleaner : { ...cleaner, status: "absent" },
        ),
        shifts: [
          unassigned("shift-a", "customer-5", "08:00", "09:00"),
          unassigned("shift-b", "customer-8", "08:30", "09:30"),
          unassigned("shift-c", "customer-4", "08:15", "08:45"),
        ],
      }),
    );

    await openDrawer(user, "08:00–09:00, Tiina Hämäläinen");
    const strip = within(
      within(getDrawer("Tiina Hämäläinen")).getByRole("group", {
        name: "Downstream impact of assigning Helmi Laine",
      }),
    );
    expect(
      strip.getByText(
        "Leaves 08:15–08:45 Juha Rantanen with 0 available Cleaners (+1 more)",
      ),
    ).toBeInTheDocument();
    expect(strip.getByText(/^Critical/)).toBeInTheDocument();

    await user.click(strip.getByRole("button", { name: "Details" }));
    const items = within(
      strip.getByRole("list", { name: "Affected Unassigned Shifts" }),
    ).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(
      "Critical: 08:15–08:45 · Juha Rantanen (Pasila)",
    );
    expect(items[1]).toHaveTextContent(
      "Critical: 08:30–09:30 · Timo Lindholm (Pasila)",
    );
    for (const item of items) {
      expect(item).toHaveTextContent(
        "Before: 1 available Cleaner → After: 0 available Cleaners",
      );
    }
  });

  it("stays quiet when the inspected Shift is the only Unassigned Shift", async () => {
    const user = userEvent.setup();
    renderApp(
      createMemoryStorage(unassignShift(createInitialState(), "shift-4")),
    );
    await openDrawer(user, "15:00–18:00, Katriina Salonen");
    expect(
      within(getDrawer("Katriina Salonen")).queryByRole("group", {
        name: /Downstream impact/,
      }),
    ).toBeNull();
  });
});
