import { Ban, Star, UserMinus } from "lucide-react";
import {
  getShiftDurationHours,
  parseTimeToMinutes,
  type Shift,
} from "../../data";
import { findCustomer, getFamiliarVisitsCount } from "../../app/selectors";
import { formatHours, formatTimeRange } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";
import { axisPercent, type TimelineAxis } from "./timelineAxis";

export interface ShiftBlockActions {
  /** Toggles selection of this Shift; the card is read-only when omitted. */
  onToggleSelect?: (shift: Shift) => void;
  onRequestUnassign?: (shift: Shift) => void;
  onRequestCancel?: (shift: Shift) => void;
}

interface ShiftBlockProps extends ShiftBlockActions {
  shift: Shift;
  cleanerId: string;
  axis: TimelineAxis;
  isSelected?: boolean;
}

const QUICK_ACTION =
  "inline-flex items-center gap-0.5 rounded border bg-white/95 px-1.5 py-0.5 text-[10px] font-medium shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600";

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
  const customer = findCustomer(shift.customerId);
  const customerName = customer?.name ?? t.timeline.unknownCustomer;
  const startMinutes = parseTimeToMinutes(shift.startTime);
  const endMinutes = parseTimeToMinutes(shift.endTime);
  const left = axisPercent(axis, startMinutes);
  const width = axisPercent(axis, endMinutes) - left;
  const timeRange = formatTimeRange(shift.startTime, shift.endTime);
  const familiarVisits = getFamiliarVisitsCount(shift.customerId, cleanerId);

  const content = (
    <>
      <span className="flex items-center justify-between gap-1 leading-tight">
        <span
          className={`tabular-nums truncate text-[11px] font-semibold ${
            isSelected ? "text-teal-700" : "text-slate-700"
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
              className="tabular-nums inline-flex items-center gap-0.5 rounded border border-slate-200 bg-slate-50 px-1 text-[10px] font-semibold text-slate-700"
            >
              <Star
                aria-hidden="true"
                className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600"
              />
              <span aria-hidden="true">{familiarVisits}</span>
            </span>
          )}
          <span className="tabular-nums text-[10px] font-medium text-slate-500">
            {formatHours(getShiftDurationHours(shift))}
          </span>
        </span>
      </span>

      <span className="block min-w-0 leading-tight">
        <span className="block truncate text-xs leading-tight font-semibold text-slate-900">
          {customerName}
        </span>
        <span className="block truncate text-[11px] leading-tight text-slate-500">
          {customer?.area ?? t.timeline.unknownArea}
        </span>
      </span>
    </>
  );

  const cardClass = `flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border-[1.5px] bg-white px-2 py-1 text-left transition-all ${
    isSelected
      ? "border-teal-600 shadow-sm ring-2 ring-teal-500/30"
      : "border-slate-300 shadow-xs"
  }`;

  const hasQuickActions = Boolean(onRequestUnassign || onRequestCancel);

  return (
    <li
      aria-label={`${timeRange}, ${customerName}`}
      style={{ left: `${left}%`, width: `${width}%` }}
      className="group absolute inset-y-1.5 px-0.5"
    >
      {onToggleSelect ? (
        <button
          type="button"
          aria-pressed={isSelected}
          onClick={() => onToggleSelect(shift)}
          className={`${cardClass} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 ${
            isSelected ? "" : "hover:border-slate-400 hover:shadow-sm"
          }`}
        >
          {content}
        </button>
      ) : (
        <div className={cardClass}>{content}</div>
      )}

      {hasQuickActions && (
        <div className="pointer-events-none absolute right-1.5 bottom-1 flex items-center gap-1 opacity-0 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
          {onRequestUnassign && (
            <button
              type="button"
              title={t.timeline.unassignTitle}
              onClick={() => onRequestUnassign(shift)}
              className={`${QUICK_ACTION} border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50`}
            >
              <UserMinus aria-hidden="true" className="h-2.5 w-2.5" />
              {t.timeline.unassign}
            </button>
          )}
          {onRequestCancel && (
            <button
              type="button"
              title={t.timeline.cancelShift}
              onClick={() => onRequestCancel(shift)}
              className={`${QUICK_ACTION} border-rose-200 text-rose-700 hover:bg-rose-50`}
            >
              <Ban aria-hidden="true" className="h-2.5 w-2.5" />
              {t.timeline.cancel}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
