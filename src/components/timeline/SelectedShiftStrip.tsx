import { Ban, MapPin, Star, UserMinus, X } from "lucide-react";
import { getShiftDurationHours, type Cleaner, type Shift } from "../../data";
import { findCustomer, getFamiliarVisitsCount } from "../../app/selectors";
import { useFormat, useMessages } from "../../i18n/useMessages";

interface SelectedShiftStripProps {
  shift: Shift;
  cleaner: Cleaner | undefined;
  onRequestUnassign: (shift: Shift) => void;
  onRequestCancel: (shift: Shift) => void;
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
  const f = useFormat();
  const customer = findCustomer(shift.customerId);
  const familiarVisits = cleaner
    ? getFamiliarVisitsCount(shift.customerId, cleaner.id)
    : 0;

  return (
    <div
      role="region"
      aria-label={t.timeline.selectedShiftDetails}
      className="flex flex-wrap items-center justify-between gap-3 border-t border-accent-200 bg-accent-50/40 px-4 py-2.5"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        <span className="inline-flex items-center rounded-full bg-teal-600 px-2.5 py-0.5 text-2xs font-semibold text-white">
          {t.timeline.selectedShift}
        </span>
        <span className="tabular-nums font-semibold text-fg">
          {f.timeRange(shift.startTime, shift.endTime)} (
          {f.hours(getShiftDurationHours(shift))})
        </span>
        <span className="font-semibold text-fg">
          {customer?.name ?? t.timeline.unknownCustomer}
        </span>
        <span className="inline-flex items-center gap-1 text-fg-tertiary">
          <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-fg-faint" />
          {customer?.area ?? t.timeline.unknownArea}
        </span>
        {cleaner && (
          <span className="text-fg-tertiary">
            {t.timeline.cleaner}:{" "}
            <strong className="font-semibold text-fg">{cleaner.name}</strong>
          </span>
        )}
        {familiarVisits > 0 && (
          <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-success-200 bg-success-50 px-2 py-0.5 text-2xs font-medium text-success-800">
            <Star aria-hidden="true" className="h-3 w-3 fill-success-600 text-success-600" />
            {t.timeline.familiarCleanerShort(familiarVisits)}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onRequestUnassign(shift)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-1 text-xs font-medium text-fg-secondary transition-colors hover:bg-surface-muted"
        >
          <UserMinus aria-hidden="true" className="h-3.5 w-3.5" />
          {t.timeline.unassign}
        </button>
        <button
          type="button"
          onClick={() => onRequestCancel(shift)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-danger-200 bg-danger-50 px-3 py-1 text-xs font-medium text-danger-700 transition-colors hover:bg-danger-100"
        >
          <Ban aria-hidden="true" className="h-3.5 w-3.5" />
          {t.timeline.cancelShift}
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.timeline.closeSelectedShift}
          className="rounded-lg p-1 text-fg-muted transition-colors hover:bg-surface-stronger/60 hover:text-fg-soft"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
