import { Ban, MapPin, Star, UserMinus, X } from "lucide-react";
import { getShiftDurationHours, type Cleaner, type Shift } from "../../data";
import { findCustomer, getFamiliarVisitsCount } from "../../app/selectors";
import { formatHours, formatTimeRange } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";

interface SelectedShiftStripProps {
  shift: Shift;
  cleaner: Cleaner | undefined;
  onRequestUnassign?: (shift: Shift) => void;
  onRequestCancel?: (shift: Shift) => void;
  onClose: () => void;
}

/** Compact footer strip describing the selected assigned Shift with its actions. */
export function SelectedShiftStrip({
  shift,
  cleaner,
  onRequestUnassign,
  onRequestCancel,
  onClose,
}: SelectedShiftStripProps) {
  const t = useMessages();
  const customer = findCustomer(shift.customerId);
  const familiarVisits = cleaner
    ? getFamiliarVisitsCount(shift.customerId, cleaner.id)
    : 0;

  return (
    <div
      role="region"
      aria-label={t.timeline.selectedShiftDetails}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-teal-200 bg-teal-50/40 px-4 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        <span className="inline-flex items-center rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
          {t.timeline.selectedShift}
        </span>
        <span className="tabular-nums font-semibold text-slate-900">
          {formatTimeRange(shift.startTime, shift.endTime)} (
          {formatHours(getShiftDurationHours(shift))})
        </span>
        <span className="font-semibold text-slate-900">
          {customer?.name ?? t.timeline.unknownCustomer}
        </span>
        <span className="inline-flex items-center gap-1 text-slate-600">
          <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
          {customer?.area ?? t.timeline.unknownArea}
        </span>
        {cleaner && (
          <span className="text-slate-600">
            {t.timeline.cleaner}:{" "}
            <strong className="font-semibold text-slate-900">{cleaner.name}</strong>
          </span>
        )}
        {familiarVisits > 0 && (
          <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
            <Star aria-hidden="true" className="h-3 w-3 fill-emerald-600 text-emerald-600" />
            {t.timeline.familiarCleanerShort(familiarVisits)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        {onRequestUnassign && (
          <button
            type="button"
            onClick={() => onRequestUnassign(shift)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <UserMinus aria-hidden="true" className="h-3.5 w-3.5" />
            {t.timeline.unassign}
          </button>
        )}
        {onRequestCancel && (
          <button
            type="button"
            onClick={() => onRequestCancel(shift)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
          >
            <Ban aria-hidden="true" className="h-3.5 w-3.5" />
            {t.timeline.cancelShift}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label={t.timeline.closeSelectedShift}
          className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
