import { Star } from "lucide-react";
import {
  getShiftDurationHours,
  parseTimeToMinutes,
  type Shift,
} from "../../data";
import { findCustomer, getFamiliarVisitsCount } from "../../app/selectors";
import { formatHours, formatTimeRange } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";
import { axisPercent, type TimelineAxis } from "./timelineAxis";

interface ShiftBlockProps {
  shift: Shift;
  cleanerId: string;
  axis: TimelineAxis;
}

/** Assigned Shift card positioned proportionally on a Cleaner's track. */
export function ShiftBlock({ shift, cleanerId, axis }: ShiftBlockProps) {
  const t = useMessages();
  const customer = findCustomer(shift.customerId);
  const customerName = customer?.name ?? t.timeline.unknownCustomer;
  const startMinutes = parseTimeToMinutes(shift.startTime);
  const endMinutes = parseTimeToMinutes(shift.endTime);
  const left = axisPercent(axis, startMinutes);
  const width = axisPercent(axis, endMinutes) - left;
  const timeRange = formatTimeRange(shift.startTime, shift.endTime);
  const familiarVisits = getFamiliarVisitsCount(shift.customerId, cleanerId);

  return (
    <li
      aria-label={`${timeRange}, ${customerName}`}
      style={{ left: `${left}%`, width: `${width}%` }}
      className="absolute inset-y-1.5 px-0.5"
    >
      <div className="flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border-[1.5px] border-slate-300 bg-white px-2 py-1 shadow-xs">
        <div className="flex items-center justify-between gap-1 leading-tight">
          <span className="tabular-nums truncate text-[11px] font-semibold text-slate-700">
            {timeRange}
          </span>
          <div className="flex shrink-0 items-center gap-1">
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
          </div>
        </div>

        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs leading-tight font-semibold text-slate-900">
            {customerName}
          </p>
          <p className="truncate text-[11px] leading-tight text-slate-500">
            {customer?.area ?? t.timeline.unknownArea}
          </p>
        </div>
      </div>
    </li>
  );
}
