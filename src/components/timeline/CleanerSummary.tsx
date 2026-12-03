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
  /** Opens the Mark Absent / Mark Active confirmation. */
  onRequestStatusChange: (cleaner: Cleaner) => void;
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
          className={`truncate text-[0.8125rem] leading-tight font-semibold ${
            isAbsent ? "text-fg-muted" : "text-fg"
          }`}
        >
          {cleaner.name}
        </h3>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0 text-3xs leading-4 font-medium ${
            isAbsent
              ? "border-danger-200 bg-danger-50 text-danger-700"
              : "border-success-200 bg-success-50 text-success-700"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isAbsent ? "bg-danger-500" : "bg-success-500"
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
          barClassName="bg-accent-600"
        />
        <HourMeter
          label={t.timeline.weeklyHours}
          caption={t.timeline.weekly}
          worked={weeklyHours}
          cap={cleaner.maxWeeklyHours}
          barClassName="bg-success-600"
        />
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex min-w-0 items-center gap-1 truncate text-2xs text-fg-muted">
          <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-fg-faint" />
          <span className="sr-only">{t.timeline.homeArea}: </span>
          <span className="truncate">{cleaner.homeArea}</span>
        </p>

        <button
          type="button"
          onClick={() => onRequestStatusChange(cleaner)}
          className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-2xs font-medium transition-colors ${
            isAbsent
              ? "border-success-200 bg-success-50 text-success-700 hover:bg-success-100"
              : "border-line bg-surface text-fg-tertiary hover:border-danger-300 hover:bg-danger-50 hover:text-danger-700"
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
