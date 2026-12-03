import { Ban, Star, UserMinus } from "lucide-react";
import {
  getShiftDurationHours,
  parseTimeToMinutes,
  type Shift,
} from "../../data";
import { findCustomer, getFamiliarVisitsCount } from "../../app/selectors";
import { useFormat, useMessages } from "../../i18n/useMessages";
import { axisPercent, type TimelineAxis } from "./timelineAxis";

export interface ShiftBlockActions {
  /** Toggles selection of this Shift. */
  onToggleSelect: (shift: Shift) => void;
  onRequestUnassign: (shift: Shift) => void;
  onRequestCancel: (shift: Shift) => void;
}

interface ShiftBlockProps extends ShiftBlockActions {
  shift: Shift;
  cleanerId: string;
  axis: TimelineAxis;
  isSelected?: boolean;
}

const QUICK_ACTION =
  "inline-flex items-center gap-0.5 rounded border bg-surface/95 px-1.5 py-0.5 text-3xs font-medium shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600";

/**
 * Assigned Shift card positioned proportionally on a Cleaner's track.
 * Clicking selects it (teal ring); hover/focus reveals quick Unassign and
 * Cancel actions.
 */
export function ShiftBlock({
  shift,
  cleanerId,
  axis,
  isSelected = false,
  onToggleSelect,
  onRequestUnassign,
  onRequestCancel,
}: ShiftBlockProps) {
  const t = useMessages();
  const f = useFormat();
  const customer = findCustomer(shift.customerId);
  const customerName = customer?.name ?? t.timeline.unknownCustomer;
  const startMinutes = parseTimeToMinutes(shift.startTime);
  const endMinutes = parseTimeToMinutes(shift.endTime);
  const left = axisPercent(axis, startMinutes);
  const width = axisPercent(axis, endMinutes) - left;
  const timeRange = f.timeRange(shift.startTime, shift.endTime);
  const familiarVisits = getFamiliarVisitsCount(shift.customerId, cleanerId);

  const content = (
    <>
      <span className="flex items-center justify-between gap-1 leading-tight">
        <span
          className={`tabular-nums truncate text-2xs font-semibold ${
            isSelected ? "text-accent-700" : "text-fg-secondary"
          }`}
        >
          {timeRange}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {familiarVisits > 0 && (
            <span
              role="img"
              aria-label={t.timeline.familiarCleaner(familiarVisits)}
              title={t.timeline.familiarCleaner(familiarVisits)}
              className="tabular-nums inline-flex items-center gap-0.5 rounded border border-line bg-surface-muted px-1 text-3xs font-semibold text-fg-secondary"
            >
              <Star
                aria-hidden="true"
                className="h-2.5 w-2.5 fill-success-600 text-success-600"
              />
              <span aria-hidden="true">{familiarVisits}</span>
            </span>
          )}
          <span className="tabular-nums text-3xs font-medium text-fg-muted">
            {f.hours(getShiftDurationHours(shift))}
          </span>
        </span>
      </span>

      <span className="block min-w-0 leading-tight">
        <span className="block truncate text-xs leading-tight font-semibold text-fg">
          {customerName}
        </span>
        <span className="block truncate text-2xs leading-tight text-fg-muted">
          {customer?.area ?? t.timeline.unknownArea}
        </span>
      </span>
    </>
  );

  const cardClass = `flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border-[1.5px] bg-surface px-2 py-1 text-left transition-all ${
    isSelected
      ? "border-accent-600 shadow-sm ring-2 ring-accent-500/30"
      : "border-line-strong shadow-xs"
  }`;

  return (
    <li
      aria-label={`${timeRange}, ${customerName}`}
      style={{ left: `${left}%`, width: `${width}%` }}
      className="group absolute inset-y-1.5 px-0.5"
    >
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={() => onToggleSelect(shift)}
        className={`${cardClass} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 ${
          isSelected ? "" : "hover:border-line-stronger hover:shadow-sm"
        }`}
      >
        {content}
      </button>

      <div className="pointer-events-none absolute right-1.5 bottom-1 flex items-center gap-1 opacity-0 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
        <button
          type="button"
          title={t.timeline.unassignTitle}
          onClick={() => onRequestUnassign(shift)}
          className={`${QUICK_ACTION} border-line text-fg-secondary hover:border-line-strong hover:bg-surface-muted`}
        >
          <UserMinus aria-hidden="true" className="h-2.5 w-2.5" />
          {t.timeline.unassign}
        </button>
        <button
          type="button"
          title={t.timeline.cancelShift}
          onClick={() => onRequestCancel(shift)}
          className={`${QUICK_ACTION} border-danger-200 text-danger-700 hover:bg-danger-50`}
        >
          <Ban aria-hidden="true" className="h-2.5 w-2.5" />
          {t.timeline.cancel}
        </button>
      </div>
    </li>
  );
}
