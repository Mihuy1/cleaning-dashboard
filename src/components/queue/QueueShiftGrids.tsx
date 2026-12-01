import { Ban, Clock, MapPin } from "lucide-react";
import { getShiftDurationHours, type Shift } from "../../data";
import { findCustomer } from "../../app/selectors";
import { formatHours, formatTimeRange } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";

const GRID = "m-0 grid list-none grid-cols-1 gap-2.5 p-0 sm:grid-cols-2 lg:grid-cols-4";

function useShiftDisplay(shift: Shift) {
  const t = useMessages();
  const customer = findCustomer(shift.customerId);
  const customerName = customer?.name ?? t.timeline.unknownCustomer;
  const timeRange = formatTimeRange(shift.startTime, shift.endTime);
  return {
    customerName,
    area: customer?.area ?? t.timeline.unknownArea,
    timeRange,
    duration: formatHours(getShiftDurationHours(shift)),
    label: `${timeRange}, ${customerName}`,
  };
}

interface UnassignedShiftCardProps {
  shift: Shift;
  /** True while this Shift is open in the Assignment Drawer. */
  isActive?: boolean;
  onAssign?: (shift: Shift) => void;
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
      className={`flex flex-col justify-between gap-2 rounded-lg border-[1.5px] border-l-4 border-l-amber-400 bg-white p-2.5 shadow-xs transition-colors hover:border-l-amber-400 ${
        isActive
          ? "border-teal-600 ring-2 ring-teal-500/20"
          : "border-slate-300 hover:border-slate-400"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="m-0 flex items-center gap-1.5">
            <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
              <Clock aria-hidden="true" className="h-3 w-3 text-slate-400" />
              {view.timeRange}
            </span>
            <span className="tabular-nums text-[11px] font-medium text-slate-500">
              <span className="sr-only">{t.queue.duration}: </span>
              {view.duration}
            </span>
          </p>
          <h3 className="mt-1 truncate text-xs font-semibold text-slate-900">
            {view.customerName}
          </h3>
          <p className="mt-0.5 flex max-w-full items-center gap-1 truncate text-[11px] text-slate-500">
            <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-slate-400" />
            <span className="sr-only">{t.queue.area}: </span>
            <span className="truncate">{view.area}</span>
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
          {t.queue.unassignedBadge}
        </span>
      </div>

      <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-1.5">
        <button
          type="button"
          title={t.queue.cancelTitle}
          onClick={() => onRequestCancel(shift)}
          className="rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          {t.queue.cancel}
        </button>
        <button
          type="button"
          disabled={!onAssign}
          onClick={() => onAssign?.(shift)}
          className="rounded-md bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs transition-colors enabled:hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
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
  /** Opens the Assignment Drawer; the Assign button is disabled until provided. */
  onAssign?: (shift: Shift) => void;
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
      className="flex items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-slate-500"
    >
      <div className="min-w-0">
        <p className="m-0 flex items-center gap-1.5">
          <span className="tabular-nums text-[11px] font-semibold text-slate-600">
            {view.timeRange}
          </span>
          <span className="tabular-nums text-[11px] text-slate-400">
            <span className="sr-only">{t.queue.duration}: </span>
            {view.duration}
          </span>
        </p>
        <h3 className="mt-0.5 truncate text-xs font-medium text-slate-700 line-through decoration-slate-400">
          {view.customerName}
        </h3>
        <p className="m-0 flex max-w-full items-center gap-1 truncate text-[11px] text-slate-500">
          <MapPin aria-hidden="true" className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="sr-only">{t.queue.area}: </span>
          <span className="truncate">{view.area}</span>
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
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
