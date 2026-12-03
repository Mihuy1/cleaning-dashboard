import type { ReactNode } from "react";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { CLOCK_FORMATS, LOCALES, type Locale } from "../../lib/format";
import { useLocale } from "../../i18n/useMessages";
import { THEME_PREFERENCES, type ThemePreference } from "../../theme/theme";
import { useTheme } from "../../theme/useTheme";

/** Endonyms, shown the same in every locale. */
const LANGUAGE_NAMES: Record<Locale, string> = {
  en: "English",
  fi: "Suomi",
};

const THEME_ICONS: Record<ThemePreference, LucideIcon> = {
  system: Monitor,
  light: Sun,
  dark: Moon,
};

function SegmentedGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-lg border border-line bg-surface-muted p-0.5"
    >
      {children}
    </div>
  );
}

function SegmentButton({
  pressed,
  onClick,
  title,
  ariaLabel,
  lang,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  title: string;
  /** Accessible name for icon-only buttons. */
  ariaLabel?: string;
  lang?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      title={title}
      aria-label={ariaLabel}
      lang={lang}
      className={`tabular-nums rounded-md px-2 py-1 text-2xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 ${
        pressed
          ? "bg-surface text-fg shadow-xs ring-1 ring-line"
          : "text-fg-muted hover:text-fg-soft"
      }`}
    >
      {children}
    </button>
  );
}

/** Compact `EN` / `FI` language switch, `24h` / `12h` clock toggle and theme picker. */
export function DisplayPreferences() {
  const { locale, clockFormat, messages: t, setLocale, setClockFormat } = useLocale();
  const { preference: themePreference, setPreference: setThemePreference } = useTheme();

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
      <SegmentedGroup label={t.preferences.theme}>
        {THEME_PREFERENCES.map((option) => {
          const Icon = THEME_ICONS[option];
          return (
            <SegmentButton
              key={option}
              pressed={themePreference === option}
              onClick={() => setThemePreference(option)}
              title={t.preferences.themeOption[option]}
              ariaLabel={t.preferences.themeOption[option]}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            </SegmentButton>
          );
        })}
      </SegmentedGroup>
    </div>
  );
}
