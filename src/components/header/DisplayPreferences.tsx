import type { ReactNode } from "react";
import { CLOCK_FORMATS, LOCALES, type Locale } from "../../lib/format";
import { useLocale } from "../../i18n/useMessages";

/** Endonyms, shown the same in every locale. */
const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  fi: "Suomi",
};

function SegmentedGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5"
    >
      {children}
    </div>
  );
}

function SegmentButton({
  pressed,
  onClick,
  title,
  lang,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  title: string;
  lang?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      title={title}
      lang={lang}
      className={`tabular-nums rounded-md px-2 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 ${
        pressed
          ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
          : "text-slate-500 hover:text-slate-800"
      }`}
    >
      {children}
    </button>
  );
}

/** Compact `EN` / `FI` language switch and `24h` / `12h` clock toggle. */
export function DisplayPreferences() {
  const { locale, clockFormat, messages: t, setLocale, setClockFormat } = useLocale();

  return (
    <div
      role="group"
      aria-label={t.preferences.label}
      className="flex flex-wrap items-center gap-2"
    >
      <SegmentedGroup label={t.preferences.language}>
        {LOCALES.map((option) => (
          <SegmentButton
            key={option}
            pressed={locale === option}
            onClick={() => setLocale(option)}
            title={LANGUAGE_NAMES[option]}
            lang={option}
          >
            {option.toUpperCase()}
          </SegmentButton>
        ))}
      </SegmentedGroup>
      <SegmentedGroup label={t.preferences.clockFormat}>
        {CLOCK_FORMATS.map((option) => (
          <SegmentButton
            key={option}
            pressed={clockFormat === option}
            onClick={() => setClockFormat(option)}
            title={t.preferences.clockDescription[option]}
          >
            {t.preferences.clock[option]}
          </SegmentButton>
        ))}
      </SegmentedGroup>
    </div>
  );
}
