import type { ReactNode } from "react";
import { AlertTriangle, Clock, MapPin, Star } from "lucide-react";
import type { CandidateEvaluation } from "../../data";
import { useFormat, useMessages } from "../../i18n/useMessages";

interface HoursTransitionProps {
  label: string;
  current: number;
  projected: number;
  cap: number;
}

/** `Label: current → projected / cap`, with an over-cap projection in amber. */
function HoursTransition({ label, current, projected, cap }: HoursTransitionProps) {
  const f = useFormat();
  const overCap = projected > cap;
  return (
    <p className="m-0 tabular-nums rounded-md bg-surface-muted px-2.5 py-1.5 text-fg-tertiary">
      <span className="text-fg-muted">{label}: </span>
      <span className="text-fg-secondary">{f.hours(current)}</span>
      <span className="text-fg-faint"> → </span>
      <span
        className={`font-semibold ${overCap ? "text-warning-700" : "text-fg-soft"}`}
      >
        {f.hours(projected)}
      </span>
      <span className="text-fg-muted"> / {f.hours(cap)}</span>
    </p>
  );
}

export interface CandidateCardProps {
  candidate: CandidateEvaluation;
  /** 1-based position in the domain ranking. */
  rank: number;
  /** The Cleaner's weekly hours before this assignment. */
  currentWeeklyHours: number;
  onAssign: (candidate: CandidateEvaluation) => void;
  /**
   * Optional content rendered at the bottom of the row, below the hours and
   * Overtime notice (e.g. a downstream impact strip).
   */
  children?: ReactNode;
}

/** One ranked available Cleaner inside the Assignment Drawer. */
export function CandidateCard({
  candidate,
  rank,
  currentWeeklyHours,
  onAssign,
  children,
}: CandidateCardProps) {
  const t = useMessages();
  const { cleaner } = candidate;
  const rankLabel = t.drawer.rank(rank);
  const isFamiliar = candidate.previousVisitsCount > 0;

  return (
    <li
      aria-label={`${rankLabel} ${cleaner.name}`}
      className={`rounded-xl border p-4 transition-colors ${
        candidate.isOvertime
          ? "border-warning-300 bg-warning-50/50"
          : "border-line bg-surface hover:border-accent-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums inline-flex h-5 items-center rounded bg-fg px-1.5 text-2xs font-semibold text-surface">
              {rankLabel}
            </span>
            <h4 className="m-0 text-sm font-semibold text-fg">
              {cleaner.name}
            </h4>
            <span className="inline-flex items-center gap-1 text-xs text-fg-muted">
              <MapPin aria-hidden="true" className="h-3 w-3 text-fg-faint" />
              <span className="sr-only">{t.drawer.homeArea}: </span>
              {cleaner.homeArea}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              title={
                isFamiliar
                  ? t.drawer.familiarCleaner(candidate.previousVisitsCount)
                  : t.drawer.newCustomer
              }
              className={`tabular-nums inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs ${
                isFamiliar
                  ? "border-success-200 bg-success-50 font-semibold text-success-800"
                  : "border-line bg-surface-strong font-medium text-fg-tertiary"
              }`}
            >
              {isFamiliar && (
                <Star
                  aria-hidden="true"
                  className="h-3 w-3 fill-success-600 text-success-600"
                />
              )}
              {t.drawer.pastVisits(candidate.previousVisitsCount)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 text-2xs font-medium text-fg-tertiary">
              <Clock aria-hidden="true" className="h-3 w-3 text-fg-faint" />
              <span className="sr-only">{t.drawer.travel}: </span>
              {t.drawer.travelMinutes(candidate.travelMinutes)}
            </span>
          </div>
        </div>

        <button
          type="button"
          aria-label={t.drawer.assignCleaner(cleaner.name)}
          onClick={() => onAssign(candidate)}
          className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
            candidate.isOvertime
              ? "bg-amber-600 hover:bg-amber-700 focus-visible:outline-amber-600"
              : "bg-teal-600 hover:bg-teal-700 focus-visible:outline-teal-600"
          }`}
        >
          {t.drawer.assign}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-line/70 pt-2.5 text-xs sm:grid-cols-2">
        <HoursTransition
          label={t.drawer.today}
          current={candidate.scheduledDailyHours}
          projected={candidate.projectedDailyHours}
          cap={cleaner.maxDailyHours}
        />
        <HoursTransition
          label={t.drawer.week}
          current={currentWeeklyHours}
          projected={candidate.projectedWeeklyHours}
          cap={cleaner.maxWeeklyHours}
        />
      </div>

      {candidate.isOvertime && candidate.overtimeReason && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning-300 bg-warning-100/70 px-3 py-1.5 text-xs text-warning-900">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 text-warning-700" />
            {t.drawer.overtime[candidate.overtimeReason]}
          </span>
          <span className="text-2xs font-medium text-warning-800">
            {t.drawer.consentRequired}
          </span>
        </div>
      )}

      {children}
    </li>
  );
}
