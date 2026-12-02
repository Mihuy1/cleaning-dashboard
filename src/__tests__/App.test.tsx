import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../App";
import {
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
