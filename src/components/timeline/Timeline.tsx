import { useId, useMemo } from "react";
import type { Cleaner, DashboardState, Shift } from "../../data";
import { getAssignedShiftsForCleaner } from "../../app/selectors";
import { formatHourLabel } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";
import { CleanerSummary } from "./CleanerSummary";
import { HourLabels } from "./HourLabels";
import { SelectedShiftStrip } from "./SelectedShiftStrip";
import { TimelineTrack } from "./TimelineTrack";
import { computeTimelineAxis } from "./timelineAxis";

interface TimelineProps {
  state: DashboardState;
  onRequestStatusChange?: (cleaner: Cleaner) => void;
  /** Id of the selected Shift; only an assigned Shift shows as selected. */
  selectedShiftId?: string | null;
  /** Called with the Shift id to select, or `null` to clear the selection. */
  onSelectShift?: (shiftId: string | null) => void;
  onRequestUnassign?: (shift: Shift) => void;
  onRequestCancel?: (shift: Shift) => void;
}

/**
 * Horizontal timeline: pinned Cleaner column plus a proportional Shift track
 * per Cleaner. Desktop-first (≥ 1024px); below that each row stacks the
 * Cleaner summary above its own horizontally scrollable track.
 */
export function Timeline({
  state,
  onRequestStatusChange,
  selectedShiftId = null,
  onSelectShift,
  onRequestUnassign,
  onRequestCancel,
}: TimelineProps) {
  const t = useMessages();
  const idPrefix = useId();
  const axis = useMemo(() => computeTimelineAxis(state.shifts), [state.shifts]);
  const selectedShift = state.shifts.find(
    (shift) => shift.id === selectedShiftId && shift.status === "assigned",
  );
  const onToggleSelect = onSelectShift
    ? (shift: Shift) =>
        onSelectShift(shift.id === selectedShift?.id ? null : shift.id)
    : undefined;

  return (
    <section
      aria-label={t.timeline.label}
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="lg:overflow-x-auto">
        <div className="lg:min-w-[960px]">
          <div className="hidden border-b border-slate-200 bg-slate-50/80 lg:grid lg:grid-cols-[252px_1fr]">
            <div className="sticky left-0 z-10 flex items-center justify-between border-r border-slate-200 bg-slate-50 px-3 py-1.5">
              <h2 className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                {t.timeline.cleanersHeading(state.cleaners.length)}
              </h2>
              <span className="tabular-nums text-[11px] font-medium text-slate-400">
                {formatHourLabel(axis.startHour)}–{formatHourLabel(axis.endHour)}
              </span>
            </div>
            <HourLabels axis={axis} label={t.timeline.hoursAxis} className="h-8" />
          </div>

          <ul
            aria-label={t.timeline.cleanersList}
            className="m-0 list-none divide-y divide-slate-200 p-0"
          >
            {state.cleaners.map((cleaner) => {
              const isAbsent = cleaner.status === "absent";
              const headingId = `${idPrefix}-cleaner-${cleaner.id}`;
              return (
                <li
                  key={cleaner.id}
                  aria-labelledby={headingId}
                  className={`flex flex-col lg:grid lg:grid-cols-[252px_1fr] ${
                    isAbsent ? "bg-rose-50/30" : "bg-white"
                  }`}
                >
                  <div
                    className={`border-b border-slate-100 p-2.5 lg:sticky lg:left-0 lg:z-10 lg:border-r lg:border-b-0 lg:border-slate-200 ${
                      isAbsent ? "bg-rose-50/40" : "bg-white"
                    }`}
                  >
                    <CleanerSummary
                      cleaner={cleaner}
                      shifts={state.shifts}
                      headingId={headingId}
                      onRequestStatusChange={onRequestStatusChange}
                    />
                  </div>
                  <div className="overflow-x-auto lg:overflow-visible">
                    <div className="min-w-[680px] lg:min-w-0">
                      <HourLabels
                        axis={axis}
                        className="h-7 border-b border-slate-100 bg-slate-50/70 lg:hidden"
                      />
                      <TimelineTrack
                        cleaner={cleaner}
                        shifts={getAssignedShiftsForCleaner(state, cleaner.id)}
                        axis={axis}
                        selectedShiftId={selectedShift?.id ?? null}
                        onToggleSelect={onToggleSelect}
                        onRequestUnassign={onRequestUnassign}
                        onRequestCancel={onRequestCancel}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {selectedShift && onSelectShift && (
        <SelectedShiftStrip
          shift={selectedShift}
          cleaner={state.cleaners.find((c) => c.id === selectedShift.cleanerId)}
          onRequestUnassign={onRequestUnassign}
          onRequestCancel={onRequestCancel}
          onClose={() => onSelectShift(null)}
        />
      )}
    </section>
  );
}
