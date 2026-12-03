import { Ban, Clock, MapPin } from "lucide-react";
import { getShiftDurationHours, type Shift } from "../../data";
import { findCustomer } from "../../app/selectors";
import { useFormat, useMessages } from "../../i18n/useMessages";

const GRID = "m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2 lg:grid-cols-4";

function useShiftDisplay(shift: Shift) {
  const t = useMessages();
  const f = useFormat();
  const customer = findCustomer(shift.customerId);
  const customerName = customer?.name ?? t.timeline.unknownCustomer;
  const timeRange = f.timeRange(shift.startTime, shift.endTime);
  return {
    customerName,
    area: customer?.area ?? t.timeline.unknownArea,
    timeRange,
    duration: f.hours(getShiftDurationHours(shift)),
    label: `${timeRange}, ${customerName}`,
  };
}

interface UnassignedShiftCardProps {
  shift: Shift;
  /** True while this Shift is open in the Assignment Drawer. */
  isActive?: boolean;
  onAssign: (shift: Shift) => void;
  onRequestCancel: (shift: Shift) => void;
}

function UnassignedShiftCard({
  shift,
  isActive = false,
  onAssign,
  onRequestCancel,
}: UnassignedShiftCardProps) {
  const t = useMessages();
  const view = useShiftDisplay(shift);

  return (
    <li
      aria-label={view.label}
      aria-current={isActive ? "true" : undefined}
      className={`flex flex-col justify-between gap-2 rounded-lg border-[1.5px] border-l-4 border-l-warning-400 bg-surface p-2.5 shadow-xs transition-colors hover:border-l-warning-400 ${
        isActive
          ? "border-accent-600 ring-2 ring-accent-500/20"
          : "border-line-strong hover:border-line-stronger"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="m-0 flex items-center gap-1.5">
            <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-fg-soft">
              <Clock aria-hidden="true" className="h-3 w-3 text-fg-faint" />
              {view.timeRange}
            </span>
            <span className="tabular-nums text-2xs font-medium text-fg-muted">
              <span className="sr-only">{t.queue.duration}: </span>
              {view.duration}
            </span>
          </p>
          <h3 className="mt-1 truncate text-xs font-semibold text-fg">
            {view.customerName}
          </h3>
          <p className="mt-0.5 flex max-w-full items-center gap-1 truncate text-2xs text-fg-muted">
            <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-fg-faint" />
            <span className="sr-only">{t.queue.area}: </span>
            <span className="truncate">{view.area}</span>
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-warning-200 bg-warning-50 px-1.5 py-0.5 text-3xs font-medium text-warning-800">
          {t.queue.unassignedBadge}
        </span>
      </div>

      <div className="flex items-center justify-end gap-1.5 border-t border-line-faint pt-1.5">
        <button
          type="button"
          title={t.queue.cancelTitle}
          onClick={() => onRequestCancel(shift)}
          className="rounded-md border border-transparent px-2 py-1 text-2xs font-medium text-fg-muted transition-colors hover:border-danger-200 hover:bg-danger-50 hover:text-danger-700"
        >
          {t.queue.cancel}
        </button>
        <button
          type="button"
          onClick={() => onAssign(shift)}
          className="rounded-md bg-teal-600 px-2.5 py-1 text-2xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700"
        >
          {t.queue.assign}
        </button>
      </div>
    </li>
  );
}

interface UnassignedShiftGridProps {
  shifts: readonly Shift[];
  /** Id of the Shift currently open in the Assignment Drawer, highlighted. */
  activeShiftId?: string | null;
  /** Opens the Assignment Drawer for the Shift. */
  onAssign: (shift: Shift) => void;
  onRequestCancel: (shift: Shift) => void;
}

/** Compact responsive grid (up to 4 columns) of Unassigned Shift cards. */
export function UnassignedShiftGrid({
  shifts,
  activeShiftId = null,
  onAssign,
  onRequestCancel,
}: UnassignedShiftGridProps) {
  const t = useMessages();
  return (
    <ul aria-label={t.queue.unassignedList} className={GRID}>
      {shifts.map((shift) => (
        <UnassignedShiftCard
          key={shift.id}
          shift={shift}
          isActive={shift.id === activeShiftId}
          onAssign={onAssign}
          onRequestCancel={onRequestCancel}
        />
      ))}
    </ul>
  );
}

function CancelledShiftCard({ shift }: { shift: Shift }) {
  const t = useMessages();
  const view = useShiftDisplay(shift);

  return (
    <li
      aria-label={view.label}
      className="flex items-center justify-between gap-2.5 rounded-lg border border-line bg-surface-muted/80 px-3 py-2 text-fg-muted"
    >
      <div className="min-w-0">
        <p className="m-0 flex items-center gap-1.5">
          <span className="tabular-nums text-2xs font-semibold text-fg-tertiary">
            {view.timeRange}
          </span>
          <span className="tabular-nums text-2xs text-fg-faint">
            <span className="sr-only">{t.queue.duration}: </span>
            {view.duration}
          </span>
        </p>
        <h3 className="mt-0.5 truncate text-xs font-medium text-fg-secondary line-through decoration-fg-faint">
          {view.customerName}
        </h3>
        <p className="m-0 flex max-w-full items-center gap-1 truncate text-2xs text-fg-muted">
          <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-fg-faint" />
          <span className="sr-only">{t.queue.area}: </span>
          <span className="truncate">{view.area}</span>
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-danger-200 bg-danger-50 px-2 py-0.5 text-3xs font-medium text-danger-700">
        <Ban aria-hidden="true" className="h-2.5 w-2.5" />
        {t.queue.cancelledBadge}
      </span>
    </li>
  );
}

/** Read-only grid of Cancelled Shifts (terminal until Reset Demo). */
export function CancelledShiftGrid({ shifts }: { shifts: readonly Shift[] }) {
  const t = useMessages();
  return (
    <ul aria-label={t.queue.cancelledList} className={GRID}>
      {shifts.map((shift) => (
        <CancelledShiftCard key={shift.id} shift={shift} />
      ))}
    </ul>
  );
}
