import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "../App";
import {
  CUSTOMERS,
  STORAGE_KEY,
  type DashboardState,
  type StorageLike,
} from "../data";
import { PREFERENCES_STORAGE_KEY } from "../i18n/preferences";

type User = ReturnType<typeof userEvent.setup>;

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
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

function readPersisted(storage: { store: Map<string, string> }): DashboardState {
  return JSON.parse(storage.store.get(STORAGE_KEY) ?? "{}").state;
}

/** Header language / clock-format group, located by its (localized) label. */
function preferenceButton(groupName: string, option: string) {
  return within(screen.getByRole("group", { name: groupName })).getByRole("button", {
    name: option,
  });
}

async function switchLanguage(user: User, to: "EN" | "FI") {
  // The group label is in the current language; the option names are not.
  const group = screen.getByRole("group", { name: /^(Language|Kieli)$/ });
  await user.click(within(group).getByRole("button", { name: to }));
}

async function switchClock(user: User, to: "12h" | "24h") {
  const group = screen.getByRole("group", {
    name: /^(Clock format|Kellonajan muoto)$/,
  });
  await user.click(within(group).getByRole("button", { name: to }));
}

function getStatusPills(name: string) {
  return within(screen.getByRole("list", { name }));
}

function getCleanerRow(name: string) {
  return within(screen.getByRole("listitem", { name }));
}

function getHourAxisLabels(name: string): string[] {
  return within(screen.getByRole("list", { name }))
    .getAllByRole("listitem")
    .map((item) => item.textContent ?? "");
}

async function markAbsent(
  user: User,
  cleanerName: string,
  rowButtonName: string,
  confirmButtonName = rowButtonName,
) {
  await user.click(getCleanerRow(cleanerName).getByRole("button", { name: rowButtonName }));
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: confirmButtonName }),
  );
}

async function openDrawer(user: User, shiftLabel: string, assignLabel: string) {
  await user.click(
    within(screen.getByRole("listitem", { name: shiftLabel })).getByRole("button", {
      name: assignLabel,
    }),
  );
}

describe("<App /> language switch (EN ↔ FI)", () => {
  it("defaults to English with a 24h clock, and exposes pressed-state header controls", () => {
    renderApp();

    expect(document.documentElement.lang).toBe("en");
    expect(preferenceButton("Language", "EN")).toHaveAttribute("aria-pressed", "true");
    expect(preferenceButton("Language", "FI")).toHaveAttribute("aria-pressed", "false");
    expect(preferenceButton("Clock format", "24h")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(preferenceButton("Clock format", "12h")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("updates the header, KPI pills, timeline, status pills, queue, and confirmation dialog immediately without losing schedule state", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    await markAbsent(user, "Aino Korhonen", "Mark Absent");
    const stateBefore = storage.store.get(STORAGE_KEY);

    await switchLanguage(user, "FI");

    expect(document.documentElement.lang).toBe("fi");
    expect(
      screen.getByRole("heading", { level: 1, name: "Päivän aikataulu" }),
    ).toBeInTheDocument();
    const pills = getStatusPills("Aikataulun tila");
    expect(pills.getByText("4/5 aktiivista siivoojaa")).toBeInTheDocument();
    expect(pills.getByText("6 osoitettua vuoroa")).toBeInTheDocument();
    expect(pills.getByText("4 vapaata vuoroa")).toBeInTheDocument();
    expect(pills.getByText("0 peruttua vuoroa")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Uusi vuoro" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Palauta demo" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Demovinkki" })).toBeInTheDocument();

    // Schedule state survived the switch: Aino is still Absent.
    const aino = getCleanerRow("Aino Korhonen");
    expect(aino.getByText("Poissa")).toBeInTheDocument();
    expect(
      aino.getByText("Merkitty poissaolevaksi — vuorot siirretty vapaisiin vuoroihin"),
    ).toBeInTheDocument();
    expect(aino.getByRole("group", { name: "Päivän tunnit" })).toHaveTextContent(
      "0 h / 8 h",
    );
    expect(aino.getByRole("button", { name: "Merkitse aktiivinen" })).toBeInTheDocument();
    const sofia = getCleanerRow("Sofia Mäkinen");
    expect(sofia.getByText("Aktiivinen")).toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: "Sofia Mäkinen" })).toHaveTextContent(
      "Kotialue: Tapiola",
    );
    expect(getHourAxisLabels("Aikajanan tunnit")[0]).toBe("07:00");
    expect(
      screen.getByRole("list", { name: "Siivoojan Sofia Mäkinen vuorot" }),
    ).toBeInTheDocument();

    const queue = within(screen.getByRole("region", { name: "Vuorojono" }));
    expect(queue.getByRole("tab", { name: "Vapaat vuorot (4)" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(queue.getByRole("tab", { name: "Perutut vuorot (0)" })).toBeInTheDocument();
    const sariCard = within(
      queue.getByRole("listitem", { name: "08:00–09:30, Sari Koskinen" }),
    );
    expect(sariCard.getByText("Vapaa")).toBeInTheDocument();
    expect(sariCard.getByText("1,5 h")).toBeInTheDocument();
    expect(sariCard.getByRole("button", { name: "Osoita" })).toBeInTheDocument();
    expect(sariCard.getByRole("button", { name: "Peru" })).toBeInTheDocument();

    // Confirmation dialogs are localized.
    await user.click(
      getCleanerRow("Sofia Mäkinen").getByRole("button", {
        name: "Merkitse poissa",
      }),
    );
    const dialog = screen.getByRole("dialog", {
      name: "Merkitse Sofia Mäkinen poissaolevaksi",
    });
    expect(dialog).toHaveTextContent(/2 osoitettua vuoroa siirtyy vapaisiin vuoroihin/);
    await user.click(within(dialog).getByRole("button", { name: "Peruuta" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    expect(storage.store.get(STORAGE_KEY)).toBe(stateBefore);

    await switchLanguage(user, "EN");
    expect(document.documentElement.lang).toBe("en");
    expect(
      screen.getByRole("heading", { level: 1, name: "Daily Schedule" }),
    ).toBeInTheDocument();
    expect(
      getStatusPills("Schedule status").getByText("4 Unassigned Shifts"),
    ).toBeInTheDocument();
    expect(getCleanerRow("Aino Korhonen").getByText("Absent")).toBeInTheDocument();
  });

  it("localizes the Assignment Drawer: ranking, hours, Unavailable reasons, and the downstream impact strip", async () => {
    const user = userEvent.setup();
    renderApp();
    await switchLanguage(user, "FI");
    await markAbsent(user, "Aino Korhonen", "Merkitse poissa", "Merkitse poissaolevaksi");
    await openDrawer(user, "08:00–09:30, Sari Koskinen", "Osoita");

    const drawer = screen.getByRole("dialog", { name: "Osoita vuoro Sari Koskinen" });
    expect(drawer).toHaveTextContent("08:00–09:30");
    expect(drawer).toHaveTextContent("1,5 h");
    expect(
      within(drawer).getByRole("heading", {
        name: "Käytettävissä olevat siivoojat (3)",
      }),
    ).toBeInTheDocument();
    const rows = within(
      within(drawer).getByRole("list", { name: "Käytettävissä olevat siivoojat" }),
    ).getAllByRole("listitem");
    const sofia = rows[0];
    expect(sofia).toHaveAccessibleName("#1 Sofia Mäkinen");
    expect(sofia).toHaveTextContent("Kotialue: Tapiola");
    expect(sofia).toHaveTextContent("4 aiempaa käyntiä");
    expect(sofia).toHaveTextContent("Siirtymäaika: 20 min");
    expect(sofia).toHaveTextContent("Tänään: 3,5 h → 5 h / 8 h");
    expect(sofia).toHaveTextContent("Viikko: 38,5 h → 40 h / 40 h");
    expect(rows[1]).toHaveTextContent("1 aiempi käynti");
    expect(
      within(sofia).getByRole("button", { name: "Osoita Sofia Mäkinen" }),
    ).toBeInTheDocument();

    const strip = within(
      within(sofia).getByRole("group", {
        name: "Vaikutus muihin vuoroihin, jos Sofia Mäkinen osoitetaan",
      }),
    );
    expect(
      strip.getByText("Vuoron 15:00–18:00 Katriina Salonen ylityö kasvaa +1,5 h"),
    ).toBeInTheDocument();
    expect(strip.getByText(/^Varoitus/)).toBeInTheDocument();
    await user.click(strip.getByRole("button", { name: "Tiedot" }));
    const affected = within(
      strip.getByRole("list", { name: "Vaikutuksen kohteena olevat vapaat vuorot" }),
    ).getAllByRole("listitem");
    expect(affected[0]).toHaveTextContent("15:00–18:00 · Katriina Salonen (Tapiola)");
    expect(affected[0]).toHaveTextContent(
      "Ennen: Sofia Mäkinen (+1,5 h ylityötä) → Jälkeen: Sofia Mäkinen (+3 h ylityötä)",
    );
    expect(strip.getByRole("button", { name: "Piilota" })).toBeInTheDocument();

    await user.click(within(drawer).getByRole("button", { name: "Ei käytettävissä (2)" }));
    const unavailable = within(
      within(drawer).getByRole("list", {
        name: "Siivoojat, jotka eivät ole käytettävissä",
      }),
    )
      .getAllByRole("listitem")
      .map((item) => [item.getAttribute("aria-label"), item.lastElementChild?.textContent]);
    expect(unavailable).toEqual([
      ["Aino Korhonen", "Poissa"],
      ["Eero Nieminen", "Liian lyhyt siirtymäaika"],
    ]);

    await user.click(
      within(drawer).getByRole("button", { name: "Sulje vuoron osoitus" }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("localizes Overtime badges, consent notes, and the Overtime confirmation", async () => {
    const user = userEvent.setup();
    renderApp();
    await switchLanguage(user, "FI");
    await markAbsent(user, "Aino Korhonen", "Merkitse poissa", "Merkitse poissaolevaksi");
    await openDrawer(user, "15:00–18:00, Katriina Salonen", "Osoita");
    const drawer = screen.getByRole("dialog", {
      name: "Osoita vuoro Katriina Salonen",
    });

    const [sofia, helmi, eero] = within(
      within(drawer).getByRole("list", { name: "Käytettävissä olevat siivoojat" }),
    ).getAllByRole("listitem");
    expect(within(sofia).getByText("Viikoittainen ylityö")).toBeInTheDocument();
    expect(within(helmi).getByText("Päivittäinen ylityö")).toBeInTheDocument();
    expect(
      within(eero).getByText("Päivittäinen ja viikoittainen ylityö"),
    ).toBeInTheDocument();
    expect(within(helmi).getByText("Vaatii siivoojan suostumuksen")).toBeInTheDocument();

    await user.click(within(helmi).getByRole("button", { name: "Osoita Helmi Laine" }));
    const confirm = screen.getByRole("dialog", { name: "Vahvista ylityövuoro" });
    expect(confirm).toHaveTextContent(
      "Kun Helmi Laine osoitetaan tähän vuoroon, syntyy päivittäinen ylityö.",
    );
    expect(confirm).toHaveTextContent(
      /Arvioidut päivän tunnit\s*5,5 h \(enimmäismäärä 5 h\)/,
    );
    expect(confirm).toHaveTextContent(
      "Siivoojan suostumus tarvitaan ennen ylityön vahvistamista.",
    );
    expect(
      within(confirm).getByRole("button", { name: "Vahvista ylityö" }),
    ).toBeInTheDocument();
    await user.click(within(confirm).getByRole("button", { name: "Peruuta" }));
    expect(screen.queryByRole("dialog", { name: "Vahvista ylityövuoro" })).toBeNull();
  });

  it("keeps Finnish copy within the glossary vocabulary across the page and dialogs", async () => {
    const user = userEvent.setup();
    renderApp();
    await switchLanguage(user, "FI");
    await markAbsent(user, "Aino Korhonen", "Merkitse poissa", "Merkitse poissaolevaksi");
    const banned =
      /työntekijä|henkilökun|henkilöstö|asiakkuu|klient|kotitalou|keikka|varaus|ajanvara|piiri|vyöhyke|postinumero/i;
    const collect = () =>
      `${document.body.textContent ?? ""} ${Array.from(
        document.body.querySelectorAll("[aria-label],[title]"),
      )
        .map((el) => `${el.getAttribute("aria-label") ?? ""} ${el.getAttribute("title") ?? ""}`)
        .join(" ")}`;
    expect(collect()).not.toMatch(banned);

    await openDrawer(user, "15:00–18:00, Katriina Salonen", "Osoita");
    expect(collect()).not.toMatch(banned);
    await user.click(screen.getByRole("button", { name: "Osoita Helmi Laine" }));
    expect(collect()).not.toMatch(banned);
  });
});

describe("<App /> clock format switch (24h ↔ 12h)", () => {
  it("updates axis labels, Shift cards, queue cards, drawer summary, impact strip, and confirmation dialogs while stored times stay HH:MM", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);

    expect(getHourAxisLabels("Timeline hours")).toEqual([
      "07:00",
      "08:00",
      "09:00",
      "10:00",
      "11:00",
      "12:00",
      "13:00",
      "14:00",
      "15:00",
      "16:00",
      "17:00",
      "18:00",
      "19:00",
    ]);

    await switchClock(user, "12h");
    expect(preferenceButton("Clock format", "12h")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(getHourAxisLabels("Timeline hours")).toEqual([
      "7 AM",
      "8 AM",
      "9 AM",
      "10 AM",
      "11 AM",
      "12 PM",
      "1 PM",
      "2 PM",
      "3 PM",
      "4 PM",
      "5 PM",
      "6 PM",
      "7 PM",
    ]);
    expect(screen.getByText("7 AM–7 PM")).toBeInTheDocument();

    // Timeline Shift cards.
    const mikko = getCleanerRow("Mikko Virtanen");
    const olli = mikko.getByRole("listitem", { name: "10:00 AM–12:00 PM, Olli Tuominen" });
    expect(within(olli).getByText("10:00 AM–12:00 PM")).toBeInTheDocument();
    expect(screen.queryByText("10:00–12:00")).toBeNull();

    // Selected Shift strip and confirmation dialog.
    await user.click(within(olli).getByRole("button", { pressed: false }));
    const strip = screen.getByRole("region", { name: "Selected Shift details" });
    expect(strip).toHaveTextContent("10:00 AM–12:00 PM (2h)");
    await user.click(within(strip).getByRole("button", { name: "Cancel Shift" }));
    const cancelDialog = screen.getByRole("dialog", { name: "Cancel Shift" });
    expect(cancelDialog).toHaveTextContent(/Time\s*10:00 AM–12:00 PM/);
    await user.click(within(cancelDialog).getByRole("button", { name: "Keep Shift" }));

    // Queue cards after an absence.
    await markAbsent(user, "Aino Korhonen", "Mark Absent");
    const queue = within(screen.getByRole("region", { name: "Shift queue" }));
    expect(
      queue.getByRole("listitem", { name: "8:00 AM–9:30 AM, Sari Koskinen" }),
    ).toHaveTextContent("8:00 AM–9:30 AM");

    // Assignment Drawer summary and impact strip.
    await openDrawer(user, "8:00 AM–9:30 AM, Sari Koskinen", "Assign");
    const drawer = screen.getByRole("dialog", { name: "Assign Shift Sari Koskinen" });
    expect(drawer).toHaveTextContent("8:00 AM–9:30 AM");
    expect(
      within(drawer).getByText("+1.5h more Overtime on 3:00 PM–6:00 PM Katriina Salonen"),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");

    // Unassign confirmation in 12h.
    await user.click(
      within(
        getCleanerRow("Mikko Virtanen").getByRole("listitem", {
          name: "10:00 AM–12:00 PM, Olli Tuominen",
        }),
      ).getByRole("button", { name: "Unassign" }),
    );
    const unassign = screen.getByRole("dialog", { name: "Unassign Shift" });
    expect(unassign).toHaveTextContent(/Time\s*10:00 AM–12:00 PM/);
    await user.click(within(unassign).getByRole("button", { name: "Unassign Shift" }));

    // Back to 24h.
    await switchClock(user, "24h");
    expect(
      queue.getByRole("listitem", { name: "10:00–12:00, Olli Tuominen" }),
    ).toBeInTheDocument();
    expect(getHourAxisLabels("Timeline hours")[0]).toBe("07:00");

    // Stored Shift times are untouched 24-hour HH:MM strings.
    const persisted = readPersisted(storage);
    for (const shift of persisted.shifts) {
      expect(shift.startTime).toMatch(/^\d{2}:\d{2}$/);
      expect(shift.endTime).toMatch(/^\d{2}:\d{2}$/);
    }
    const olliShift = persisted.shifts.find(
      (shift) => shift.startTime === "10:00" && shift.endTime === "12:00",
    );
    expect(olliShift?.status).toBe("unassigned");
  });

  it("the New Shift modal keeps 24-hour HH:MM input in 12h mode, with a localized hint and errors", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    await switchLanguage(user, "FI");
    await switchClock(user, "12h");

    await user.click(screen.getByRole("button", { name: "Uusi vuoro" }));
    const dialog = within(screen.getByRole("dialog", { name: "Uusi vuoro" }));
    const start = dialog.getByLabelText("Alkamisaika (TT:MM)");
    const end = dialog.getByLabelText("Päättymisaika (TT:MM)");
    expect(
      dialog.getByText("Syötä ajat 24 tunnin muodossa, esim. 13:00 = 1:00 PM."),
    ).toBeInTheDocument();
    expect(start).toHaveAccessibleDescription(
      "Syötä ajat 24 tunnin muodossa, esim. 13:00 = 1:00 PM.",
    );

    await user.clear(end);
    await user.type(end, "12:00");
    await user.click(dialog.getByRole("button", { name: "Luo vuoro" }));
    expect(dialog.getByRole("alert")).toHaveTextContent(
      "Päättymisajan on oltava alkamisajan jälkeen.",
    );
    expect(end).toBeInvalid();

    await user.clear(start);
    await user.type(start, "9:00 PM");
    expect(dialog.getByRole("alert")).toHaveTextContent(
      "Anna kelvollinen alkamisaika 24 tunnin muodossa TT:MM (00:00–23:59).",
    );

    await user.clear(start);
    await user.type(start, "09:00");
    await user.clear(end);
    await user.type(end, "10:30");
    await user.click(dialog.getByRole("button", { name: "Luo vuoro" }));
    expect(screen.queryByRole("dialog")).toBeNull();

    const customerName = CUSTOMERS[0].name;
    expect(
      screen.getByRole("listitem", { name: `9:00 AM–10:30 AM, ${customerName}` }),
    ).toBeInTheDocument();
    const created = readPersisted(storage).shifts.at(-1);
    expect(created).toMatchObject({ startTime: "09:00", endTime: "10:30" });
  });
});

describe("<App /> display preference persistence", () => {
  it("persists language and clock format under their own key and restores them on remount", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    const { unmount } = renderApp(storage);
    await markAbsent(user, "Aino Korhonen", "Mark Absent");

    await switchLanguage(user, "FI");
    // Finnish defaults to the 24-hour clock until overridden.
    expect(preferenceButton("Kellonajan muoto", "24h")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await switchClock(user, "12h");

    expect(JSON.parse(storage.store.get(PREFERENCES_STORAGE_KEY) ?? "{}")).toEqual({
      locale: "fi",
      clockFormat: "12h",
    });
    // Domain state stays under its own key, unchanged in shape.
    expect(Object.keys(JSON.parse(storage.store.get(STORAGE_KEY) ?? "{}"))).toEqual([
      "version",
      "state",
    ]);

    unmount();
    renderApp(storage);

    expect(document.documentElement.lang).toBe("fi");
    expect(preferenceButton("Kieli", "FI")).toHaveAttribute("aria-pressed", "true");
    expect(preferenceButton("Kellonajan muoto", "12h")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByRole("heading", { level: 1, name: "Päivän aikataulu" }),
    ).toBeInTheDocument();
    expect(getHourAxisLabels("Aikajanan tunnit")[0]).toBe("7 AM");
    expect(
      screen.getByRole("listitem", { name: "8:00 AM–9:30 AM, Sari Koskinen" }),
    ).toBeInTheDocument();
    expect(getCleanerRow("Aino Korhonen").getByText("Poissa")).toBeInTheDocument();
  });
  it("Reset Demo restores the seed schedule but keeps the display preferences", async () => {
    const user = userEvent.setup();
    const storage = createMemoryStorage();
    renderApp(storage);
    await markAbsent(user, "Aino Korhonen", "Mark Absent");
    await switchLanguage(user, "FI");
    await switchClock(user, "12h");

    await user.click(screen.getByRole("button", { name: "Palauta demo" }));
    await user.click(
      within(screen.getByRole("dialog", { name: "Palauta demo" })).getByRole(
        "button",
        { name: "Palauta demo" },
      ),
    );

    expect(getCleanerRow("Aino Korhonen").getByText("Aktiivinen")).toBeInTheDocument();
    expect(preferenceButton("Kieli", "FI")).toHaveAttribute("aria-pressed", "true");
    expect(preferenceButton("Kellonajan muoto", "12h")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      getCleanerRow("Aino Korhonen").getByRole("listitem", {
        name: "8:00 AM–9:30 AM, Sari Koskinen",
      }),
    ).toBeInTheDocument();
    expect(JSON.parse(storage.store.get(PREFERENCES_STORAGE_KEY) ?? "{}")).toEqual({
      locale: "fi",
      clockFormat: "12h",
    });
  });
});
