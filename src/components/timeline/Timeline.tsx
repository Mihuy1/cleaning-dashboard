import { useId, useMemo } from "react";
import type { Cleaner, DashboardState, Shift } from "../../data";
import { getAssignedShiftsForCleaner } from "../../app/selectors";
import { useFormat, useMessages } from "../../i18n/useMessages";
import { CleanerSummary } from "./CleanerSummary";
import { HourLabels } from "./HourLabels";
import { SelectedShiftStrip } from "./SelectedShiftStrip";
import { TimelineTrack } from "./TimelineTrack";
import { computeTimelineAxis } from "./timelineAxis";

const ROW_GRID = "lg:grid lg:grid-cols-[288px_1fr]";

interface TimelineProps {
  state: DashboardState;
  onRequestStatusChange: (cleaner: Cleaner) => void;
  /** Id of the selected Shift; only an assigned Shift shows as selected. */
  selectedShiftId: string | null;
  /** Called with the Shift id to select, or `null` to clear the selection. */
  onSelectShift: (shiftId: string | null) => void;
  onRequestUnassign: (shift: Shift) => void;
  onRequestCancel: (shift: Shift) => void;
}

/**
 * Horizontal timeline: pinned Cleaner column plus a proportional Shift track
 * per Cleaner. Desktop-first (≥ 1024px); below that each row stacks the
 * Cleaner summary above its own horizontally scrollable track.
 */
export function Timeline({
  state,
  onRequestStatusChange,
  selectedShiftId,
  onSelectShift,
  onRequestUnassign,
  onRequestCancel,
}: TimelineProps) {
  const t = useMessages();
  const f = useFormat();
  const idPrefix = useId();
  const axis = useMemo(() => computeTimelineAxis(state.shifts), [state.shifts]);
  const selectedShift = state.shifts.find(
    (shift) => shift.id === selectedShiftId && shift.status === "assigned",
  );
  const onToggleSelect = (shift: Shift) =>
    onSelectShift(shift.id === selectedShift?.id ? null : shift.id);

  return (
    <section
      aria-label={t.timeline.label}
      className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs"
    >
      <div className="lg:overflow-x-auto">
        <div className="lg:min-w-240">
          <div
            className={`hidden border-b border-line bg-surface-muted/80 ${ROW_GRID}`}
          >
            <div className="sticky left-0 z-10 flex items-center justify-between border-r border-line bg-surface-muted px-3 py-1.5">
              <h2 className="text-2xs font-semibold tracking-wide text-fg-muted uppercase">
                {t.timeline.cleanersHeading(state.cleaners.length)}
              </h2>
              <span className="tabular-nums text-2xs font-medium text-fg-faint">
                {f.hourLabel(axis.startHour)}–{f.hourLabel(axis.endHour)}
              </span>
            </div>
            <HourLabels
              axis={axis}
              label={t.timeline.hoursAxis}
              className="h-8"
            />
          </div>

          <ul
            aria-label={t.timeline.cleanersList}
            className="m-0 list-none divide-y divide-line p-0"
          >
            {state.cleaners.map((cleaner) => {
              const isAbsent = cleaner.status === "absent";
              const headingId = `${idPrefix}-cleaner-${cleaner.id}`;
              return (
                <li
                  key={cleaner.id}
                  aria-labelledby={headingId}
                  className={`flex flex-col ${ROW_GRID} ${
                    isAbsent ? "bg-danger-50/30" : "bg-surface"
                  }`}
                >
                  <div
                    className={`border-b border-line-faint p-4 lg:sticky lg:left-0 lg:z-10 lg:border-r lg:border-b-0 lg:border-line ${
                      isAbsent ? "bg-danger-50/40" : "bg-surface"
                    }`}
                  >
                    <CleanerSummary
                      cleaner={cleaner}
                      shifts={state.shifts}
                      headingId={headingId}
                      onRequestStatusChange={onRequestStatusChange}
                    />
                  </div>
                  <div className="flex flex-col overflow-x-auto lg:overflow-visible">
                    <div className="flex min-w-170 flex-1 flex-col lg:min-w-0">
                      <HourLabels
                        axis={axis}
                        className="h-7 border-b border-line-faint bg-surface-muted/70 lg:hidden"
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

      {selectedShift && (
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
