import { MapPin, UserCheck, UserX } from "lucide-react";
import {
  getCleanerDailyHours,
  getCleanerWeeklyHours,
  type Cleaner,
  type Shift,
} from "../../data";
import { useMessages } from "../../i18n/useMessages";
import { HourMeter } from "./HourMeter";

interface CleanerSummaryProps {
  cleaner: Cleaner;
  shifts: readonly Shift[];
  headingId: string;
  /** Opens the Mark Absent / Mark Active confirmation; disabled when omitted. */
  onRequestStatusChange?: (cleaner: Cleaner) => void;
}

/** Pinned Cleaner column: name, status pill, home Area, hour meters, status action. */
export function CleanerSummary({
  cleaner,
  shifts,
  headingId,
  onRequestStatusChange,
}: CleanerSummaryProps) {
  const t = useMessages();
  const isAbsent = cleaner.status === "absent";
  const dailyHours = getCleanerDailyHours(cleaner.id, shifts);
  const weeklyHours = getCleanerWeeklyHours(cleaner, shifts);

  return (
    <div className="flex flex-col justify-between gap-1.5">
      <div className="flex items-center justify-between gap-1.5">
        <h3
          id={headingId}
          className={`truncate text-[13px] leading-tight font-semibold ${
            isAbsent ? "text-slate-500" : "text-slate-900"
          }`}
        >
          {cleaner.name}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0 text-[10px] leading-4 font-medium ${
            isAbsent
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isAbsent ? "bg-rose-500" : "bg-emerald-500"
            }`}
          />
          {t.timeline.status[cleaner.status]}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <HourMeter
          label={t.timeline.dailyHours}
          caption={t.timeline.daily}
          worked={dailyHours}
          cap={cleaner.maxDailyHours}
          barClassName="bg-teal-600"
        />
        <HourMeter
          label={t.timeline.weeklyHours}
          caption={t.timeline.weekly}
          worked={weeklyHours}
          cap={cleaner.maxWeeklyHours}
          barClassName="bg-emerald-600"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex min-w-0 items-center gap-1 truncate text-[11px] text-slate-500">
          <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="sr-only">{t.timeline.homeArea}: </span>
          <span className="truncate">{cleaner.homeArea}</span>
        </p>

        <button
          type="button"
          disabled={!onRequestStatusChange}
          onClick={() => onRequestStatusChange?.(cleaner)}
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
            isAbsent
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 enabled:hover:bg-emerald-100"
              : "border-slate-200 bg-white text-slate-600 enabled:hover:border-rose-300 enabled:hover:bg-rose-50 enabled:hover:text-rose-700"
          }`}
        >
          {isAbsent ? (
            <UserCheck aria-hidden="true" className="h-3 w-3" />
          ) : (
            <UserX aria-hidden="true" className="h-3 w-3" />
          )}
          {isAbsent ? t.timeline.markActive : t.timeline.markAbsent}
        </button>
      </div>
    </div>
  );
}
