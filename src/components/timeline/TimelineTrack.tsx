import { UserX } from "lucide-react";
import type { Cleaner, Shift } from "../../data";
import { useMessages } from "../../i18n/useMessages";
import { ShiftBlock, type ShiftBlockActions } from "./ShiftBlock";
import { axisPercent, type TimelineAxis } from "./timelineAxis";

interface TimelineTrackProps extends ShiftBlockActions {
  cleaner: Cleaner;
  /** The Cleaner's assigned Shifts, sorted by start time. */
  shifts: readonly Shift[];
  axis: TimelineAxis;
  selectedShiftId: string | null;
}

/** One Cleaner's horizontal track with hour gridlines and Shift cards. */
export function TimelineTrack({
  cleaner,
  shifts,
  axis,
  selectedShiftId,
  ...actions
}: TimelineTrackProps) {
  const t = useMessages();
  const isAbsent = cleaner.status === "absent";

  return (
    <div
      className={`relative min-h-20 w-full flex-1 ${
        isAbsent ? "bg-danger-50/30 opacity-80" : "bg-surface"
      }`}
    >
      {axis.hours.map((hour) => (
        <div
          key={hour}
          aria-hidden="true"
          style={{ left: `${axisPercent(axis, hour * 60)}%` }}
          className="pointer-events-none absolute top-0 bottom-0 border-l border-line-faint"
        />
      ))}

      {shifts.length > 0 && (
        <ol
          aria-label={t.timeline.shiftsFor(cleaner.name)}
          className="absolute inset-0 m-0 list-none p-0"
        >
          {shifts.map((shift) => (
            <ShiftBlock
              key={shift.id}
              shift={shift}
              cleanerId={cleaner.id}
              axis={axis}
              isSelected={shift.id === selectedShiftId}
              {...actions}
            />
          ))}
        </ol>
      )}

      {shifts.length === 0 && (
        <div className="flex h-full min-h-20 items-center justify-center px-4">
          {isAbsent ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-danger-200/80 bg-danger-50/80 px-2.5 py-0.5 text-xs font-medium text-danger-700">
              <UserX aria-hidden="true" className="h-3.5 w-3.5" />
              {t.timeline.absentTrack}
            </span>
          ) : (
            <span className="text-xs text-fg-faint">{t.timeline.noShifts}</span>
          )}
        </div>
      )}
    </div>
  );
}
