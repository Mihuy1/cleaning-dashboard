import type { Messages } from "./en";

/** Finnish numerals take the singular nominative for 1, partitive otherwise. */
function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

const cleaners = (count: number) => plural(count, "siivooja", "siivoojaa");
const customerVisits = (count: number) =>
  plural(count, "aiempi asiakaskäynti", "aiempaa asiakaskäyntiä");

/**
 * Finnish UI copy, same shape as `en`. Canonical glossary terms:
 * Cleaner = siivooja, Customer = asiakas, Shift = vuoro,
 * Customer Visit = asiakaskäynti, Area = alue,
 * Familiar Cleaner = tuttu siivooja, Overtime = ylityö,
 * Unassigned Shifts = vapaat vuorot.
 */
export const fi: Messages = {
  app: {
    documentTitle: "Siivouksen hallintapaneeli",
  },
  preferences: {
    label: "Näyttöasetukset",
    language: "Kieli",
    clockFormat: "Kellonajan muoto",
    clock: {
      "24h": "24h",
      "12h": "12h",
    },
    clockDescription: {
      "24h": "24 tunnin kello",
      "12h": "12 tunnin kello",
    },
    theme: "Teema",
    themeOption: {
      system: "Järjestelmän teema",
      light: "Vaalea teema",
      dark: "Tumma teema",
    },
  },
  header: {
    title: "Päivän aikataulu",
    statusLabel: "Aikataulun tila",
    actionsLabel: "Aikataulun toiminnot",
    activeCleaners: (active: number, total: number) =>
      `${active}/${total} ${plural(total, "aktiivinen siivooja", "aktiivista siivoojaa")}`,
    assignedShifts: (count: number) =>
      `${count} ${plural(count, "osoitettu vuoro", "osoitettua vuoroa")}`,
    unassignedShifts: (count: number) =>
      `${count} ${plural(count, "vapaa vuoro", "vapaata vuoroa")}`,
    cancelledShifts: (count: number) =>
      `${count} ${plural(count, "peruttu vuoro", "peruttua vuoroa")}`,
    newShift: "Uusi vuoro",
    resetDemo: "Palauta demo",
  },
  errors: {
    actionFailed: "Muutosta ei voitu tehdä. Aikataulu säilyi ennallaan.",
    dismiss: "Sulje virheilmoitus",
  },
  newShift: {
    title: "Uusi vuoro",
    description: "Luo tälle päivälle vapaan vuoron.",
    customer: "Asiakas",
    customerOption: (name: string, area: string) => `${name} — ${area}`,
    startTime: "Alkamisaika (TT:MM)",
    endTime: "Päättymisaika (TT:MM)",
    timePlaceholder: "TT:MM",
    timeHint: (example: string, exampleDisplay: string) =>
      `Syötä ajat 24 tunnin muodossa, esim. ${example} = ${exampleDisplay}.`,
    submit: "Luo vuoro",
    errors: {
      startInvalid:
        "Anna kelvollinen alkamisaika 24 tunnin muodossa TT:MM (00:00–23:59).",
      endInvalid:
        "Anna kelvollinen päättymisaika 24 tunnin muodossa TT:MM (00:00–23:59).",
      endNotAfterStart: "Päättymisajan on oltava alkamisajan jälkeen.",
    },
  },
  demoTip: {
    label: "Demovinkki",
    text: "Demovinkki: Merkitse Aino Korhonen poissaolevaksi, niin näet tuttujen siivoojien järjestyksen, ylityövaroitukset ja tilanteen, jossa korvaavaa siivoojaa ei löydy.",
    dismiss: "Sulje demovinkki",
  },
  queue: {
    label: "Vuorojono",
    tabsLabel: "Vuorojonon välilehdet",
    unassignedTab: (count: number) => `Vapaat vuorot (${count})`,
    cancelledTab: (count: number) => `Perutut vuorot (${count})`,
    allCovered: "Kaikki vuorot on osoitettu",
    unassignedHint:
      "Valitse Osoita, niin käytettävissä olevat siivoojat järjestetään ylityön, tuttuuden ja siirtymäajan mukaan.",
    noCancelled: "Ei peruttuja vuoroja · Pysyvä demon palautukseen asti",
    cancelledHint: "Pysyvä demon palautukseen asti",
    unassignedList: "Vapaat vuorot",
    cancelledList: "Perutut vuorot",
    unassignedBadge: "Vapaa",
    cancelledBadge: "Peruttu",
    duration: "Kesto",
    area: "Alue",
    assign: "Osoita",
    cancel: "Peru",
    cancelTitle: "Peru vuoro",
  },
  timeline: {
    label: "Siivoojien aikajana",
    cleanersList: "Siivoojat",
    cleanersHeading: (count: number) => `Siivoojat (${count})`,
    hoursAxis: "Aikajanan tunnit",
    status: {
      active: "Aktiivinen",
      absent: "Poissa",
    },
    homeArea: "Kotialue",
    dailyHours: "Päivän tunnit",
    weeklyHours: "Viikon tunnit",
    daily: "Päivä",
    weekly: "Viikko",
    overCap: "Ylityö",
    markAbsent: "Merkitse poissaolevaksi",
    markActive: "Merkitse aktiiviseksi",
    noShifts: "Ei osoitettuja vuoroja tänään",
    absentTrack: "Merkitty poissaolevaksi — vuorot siirretty vapaisiin vuoroihin",
    shiftsFor: (cleanerName: string) => `Siivoojan ${cleanerName} vuorot`,
    familiarCleaner: (visits: number) =>
      `Tuttu siivooja: ${visits} ${customerVisits(visits)}`,
    unknownCustomer: "Tuntematon asiakas",
    unknownArea: "Tuntematon alue",
    unassign: "Vapauta",
    unassignTitle: "Vapauta vuoro",
    cancel: "Peru",
    cancelShift: "Peru vuoro",
    selectedShift: "Valittu vuoro",
    selectedShiftDetails: "Valitun vuoron tiedot",
    closeSelectedShift: "Sulje vuoron tiedot",
    cleaner: "Siivooja",
    familiarCleanerShort: (visits: number) =>
      `Tuttu siivooja (${visits} ${customerVisits(visits)})`,
  },
  drawer: {
    eyebrow: "Osoita vuoro",
    close: "Sulje vuoron osoitus",
    shiftSummary: "Vuoron tiedot",
    time: "Aika",
    duration: "Kesto",
    area: "Alue",
    availableHeading: (count: number) => `Käytettävissä olevat siivoojat (${count})`,
    availableList: "Käytettävissä olevat siivoojat",
    rankingHint: "Järjestys: tuttu siivooja ja sopivuus",
    rank: (rank: number) => `#${rank}`,
    homeArea: "Kotialue",
    pastVisits: (count: number) =>
      `${count} ${plural(count, "aiempi käynti", "aiempaa käyntiä")}`,
    familiarCleaner: (count: number) =>
      `Tuttu siivooja: ${count} ${customerVisits(count)}`,
    newCustomer: "Ei aiempia asiakaskäyntejä tämän asiakkaan luona",
    travel: "Siirtymäaika",
    travelMinutes: (minutes: number) => `${minutes} min`,
    today: "Tänään",
    week: "Viikko",
    overtime: {
      daily: "Päivittäinen ylityö",
      weekly: "Viikoittainen ylityö",
      both: "Päivittäinen ja viikoittainen ylityö",
    },
    consentRequired: "Vaatii siivoojan suostumuksen",
    assign: "Osoita",
    assignCleaner: (cleanerName: string) => `Osoita ${cleanerName}`,
    noneAvailableTitle: "Ei käytettävissä olevia siivoojia",
    noneAvailableBody:
      "Yksikään aktiivinen siivooja ei voi ottaa tätä vuoroa ilman päällekkäisyyttä tai liian lyhyttä siirtymäaikaa. Peru vuoro tai tarkista syyt kohdasta Ei käytettävissä.",
    cancelShift: "Peru vuoro",
    unavailableToggle: (count: number) => `Ei käytettävissä (${count})`,
    unavailableList: "Siivoojat, jotka eivät ole käytettävissä",
    unavailableReason: {
      absent: "Poissa",
      overlap: "Päällekkäinen vuoro",
      travel_buffer: "Liian lyhyt siirtymäaika",
    },
  },
  impact: {
    label: (cleanerName: string) =>
      `Vaikutus muihin vuoroihin, jos ${cleanerName} osoitetaan`,
    severity: {
      critical: "Kriittinen",
      warning: "Varoitus",
      caution: "Huomio",
    },
    moreShifts: (count: number) => `(+${count} muuta)`,
    details: "Tiedot",
    hide: "Piilota",
    affectedShifts: "Vaikutuksen kohteena olevat vapaat vuorot",
    shiftLabel: (timeRange: string, customerName: string) =>
      `${timeRange} ${customerName}`,
    shiftDetails: (timeRange: string, customerName: string, area: string) =>
      `${timeRange} · ${customerName} (${area})`,
    before: "Ennen",
    after: "Jälkeen",
    headline: {
      noCandidates: (shift: string) =>
        `Vuorolle ${shift} ei jää yhtään käytettävissä olevaa siivoojaa`,
      forcesOvertime: (shift: string) => `Vuoro ${shift} vaatii ylityötä`,
      increasesOvertime: (hours: string, shift: string) =>
        `Vuoron ${shift} ylityö kasvaa +${hours}`,
      noFamiliarLeft: (shift: string) => `Vuorolle ${shift} ei jää tuttua siivoojaa`,
      losesBestFamiliar: (shift: string) =>
        `Vuoro ${shift} menettää parhaan tutun siivoojan`,
      familiarNeedsOvertime: (cleanerName: string, shift: string) =>
        `Paras tuttu siivooja (${cleanerName}) vaatii nyt ylityötä vuorossa ${shift}`,
    },
    value: {
      availableCleaners: (count: number) =>
        `${count} ${plural(count, "käytettävissä oleva siivooja", "käytettävissä olevaa siivoojaa")}`,
      nonOvertimeCleaners: (count: number) =>
        `${count} ${cleaners(count)} ilman ylityötä`,
      overtimeOnly: (count: number) =>
        `Vain ylityöllä (${count} ${cleaners(count)})`,
      cleanerOvertime: (cleanerName: string, hours: string) =>
        `${cleanerName} (+${hours} ylityötä)`,
      familiarCleaner: (cleanerName: string, visits: number) =>
        `${cleanerName} (${visits} ${customerVisits(visits)})`,
      familiarCleanerNoOvertime: (cleanerName: string, visits: number) =>
        `${cleanerName} (${visits} ${customerVisits(visits)}, ei ylityötä)`,
      noFamiliarLeft: "Tuttua siivoojaa ei jää",
      noNonOvertimeFamiliarLeft: "Tuttua siivoojaa ilman ylityötä ei jää",
    },
  },
  dialog: {
    close: "Sulje ikkuna",
    dismiss: "Peruuta",
    time: "Aika",
    customer: "Asiakas",
    area: "Alue",
    currentCleaner: "Nykyinen siivooja",
    markAbsent: {
      title: (cleanerName: string) => `Merkitse ${cleanerName} poissaolevaksi`,
      body: (cleanerName: string, shiftCount: number) =>
        `Kun ${cleanerName} merkitään poissaolevaksi, ${shiftCount} ${plural(shiftCount, "osoitettu vuoro siirtyy", "osoitettua vuoroa siirtyy")} vapaisiin vuoroihin uudelleen osoitettavaksi.`,
      confirm: "Merkitse poissaolevaksi",
    },
    markActive: {
      title: (cleanerName: string) => `Merkitse ${cleanerName} aktiiviseksi`,
      body: (cleanerName: string) =>
        `${cleanerName} palaa aktiiviseksi ja on käytettävissä uusiin vuoroihin.`,
      note: "Aiemmin vapautetut vuorot jäävät vapaisiin vuoroihin; niitä ei osoiteta automaattisesti uudelleen.",
      confirm: "Merkitse aktiiviseksi",
    },
    unassignShift: {
      title: "Vapauta vuoro",
      body: "Siirretäänkö tämä vuoro takaisin vapaisiin vuoroihin? Siivoojan tunnit lasketaan uudelleen.",
      confirm: "Vapauta vuoro",
    },
    cancelShift: {
      title: "Peru vuoro",
      body: "Vuoron peruminen on pysyvää demon palautukseen asti.",
      confirm: "Peru vuoro",
      dismiss: "Säilytä vuoro",
    },
    overtimeAssign: {
      title: "Vahvista ylityövuoro",
      body: (cleanerName: string, overtimeLabel: string) =>
        `Kun ${cleanerName} osoitetaan tähän vuoroon, syntyy ${overtimeLabel.toLowerCase()}.`,
      projectedDaily: "Arvioidut päivän tunnit",
      projectedWeekly: "Arvioidut viikon tunnit",
      versusCap: (projected: string, cap: string) => `${projected} (enimmäismäärä ${cap})`,
      consent: "Siivoojan suostumus tarvitaan ennen ylityön vahvistamista.",
      confirm: "Vahvista ylityö",
    },
    resetDemo: {
      title: "Palauta demo",
      body: "Palautetaanko kaikki siivoojat ja vuorot demon alkutilaan? Kaikki edellisen palautuksen jälkeen tehdyt muutokset poistetaan.",
      confirm: "Palauta demo",
    },
  },
};
