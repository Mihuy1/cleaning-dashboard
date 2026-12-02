import type { ReactNode } from "react";
import { AlertTriangle, Clock, MapPin, Star } from "lucide-react";
import type { CandidateEvaluation } from "../../data";
import { formatHours } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";

interface HoursTransitionProps {
  label: string;
  current: number;
  projected: number;
  cap: number;
}

/** `Label: current → projected / cap`, with an over-cap projection in amber. */
function HoursTransition({ label, current, projected, cap }: HoursTransitionProps) {
  const overCap = projected > cap;
  return (
    <p className="m-0 tabular-nums rounded-md bg-slate-50 px-2.5 py-1.5 text-slate-600">
      <span className="text-slate-500">{label}: </span>
      <span className="text-slate-700">{formatHours(current)}</span>
      <span className="text-slate-400"> → </span>
      <span
        className={`font-semibold ${overCap ? "text-amber-700" : "text-slate-800"}`}
      >
        {formatHours(projected)}
      </span>
      <span className="text-slate-500"> / {formatHours(cap)}</span>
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
          ? "border-amber-300 bg-amber-50/50"
          : "border-slate-200 bg-white hover:border-teal-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums inline-flex h-5 items-center rounded bg-slate-900 px-1.5 text-[11px] font-semibold text-white">
              {rankLabel}
            </span>
            <h4 className="m-0 text-sm font-semibold text-slate-900">
              {cleaner.name}
            </h4>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <MapPin aria-hidden="true" className="h-3 w-3 text-slate-400" />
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
              className={`tabular-nums inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] ${
                isFamiliar
                  ? "border-emerald-200 bg-emerald-50 font-semibold text-emerald-800"
                  : "border-slate-200 bg-slate-100 font-medium text-slate-600"
              }`}
            >
              {isFamiliar && (
                <Star
                  aria-hidden="true"
                  className="h-3 w-3 fill-emerald-600 text-emerald-600"
                />
              )}
              {t.drawer.pastVisits(candidate.previousVisitsCount)}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
              <Clock aria-hidden="true" className="h-3 w-3 text-slate-400" />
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

      <div className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200/70 pt-2.5 text-xs sm:grid-cols-2">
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
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-100/70 px-3 py-1.5 text-xs text-amber-900">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5 text-amber-700" />
            {t.drawer.overtime[candidate.overtimeReason]}
          </span>
          <span className="text-[11px] font-medium text-amber-800">
            {t.drawer.consentRequired}
          </span>
        </div>
      )}

      {children}
    </li>
  );
}
