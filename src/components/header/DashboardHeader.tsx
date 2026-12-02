import type { ReactNode } from "react";
import { Plus, RotateCcw } from "lucide-react";
import type { ScheduleCounts } from "../../app/selectors";
import type { QueueTab } from "../queue/ShiftQueue";
import { useMessages } from "../../i18n/useMessages";
import { DemoTipBanner } from "./DemoTipBanner";
import { DisplayPreferences } from "./DisplayPreferences";

interface DashboardHeaderProps {
  counts: ScheduleCounts;
  showDemoTip: boolean;
  onDismissDemoTip: () => void;
  /** Wired by the New Shift ticket; the button stays disabled until then. */
  onNewShift?: () => void;
  /** Opens the Reset Demo confirmation; disabled when omitted. */
  onResetDemo?: () => void;
  /** Makes the Unassigned / Cancelled KPI pills jump to that queue tab. */
  onSelectQueueTab?: (tab: QueueTab) => void;
}

const PILL_BASE =
  "tabular-nums inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium";

function StatusPill({
  className,
  children,
  onClick,
}: {
  className: string;
  children: ReactNode;
  /** When set the pill renders as a button. */
  onClick?: () => void;
}) {
  if (!onClick) {
    return <li className={`${PILL_BASE} ${className}`}>{children}</li>;
  }
  return (
    <li className="inline-flex">
      <button
        type="button"
        onClick={onClick}
        className={`${PILL_BASE} ${className} cursor-pointer transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600`}
      >
        {children}
      </button>
    </li>
  );
}

/** Compact Daily Schedule header: title, live KPI pills, actions, demo tip. */
export function DashboardHeader({
  counts,
  showDemoTip,
  onDismissDemoTip,
  onNewShift,
  onResetDemo,
  onSelectQueueTab,
}: DashboardHeaderProps) {
  const t = useMessages();
  const muted = "border-slate-200 bg-slate-50 text-slate-600";

  return (
    <header className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            {t.header.title}
          </h1>
          <ul
            aria-label={t.header.statusLabel}
            className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0"
          >
            <StatusPill className="border-emerald-200 bg-emerald-50 text-emerald-800">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {t.header.activeCleaners(counts.activeCleaners, counts.totalCleaners)}
            </StatusPill>
            <StatusPill className="border-teal-200 bg-teal-50 text-teal-800">
              {t.header.assignedShifts(counts.assignedShifts)}
            </StatusPill>
            <StatusPill
              onClick={onSelectQueueTab && (() => onSelectQueueTab("unassigned"))}
              className={
                counts.unassignedShifts > 0
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : muted
              }
            >
              {t.header.unassignedShifts(counts.unassignedShifts)}
            </StatusPill>
            <StatusPill
              onClick={onSelectQueueTab && (() => onSelectQueueTab("cancelled"))}
              className={
                counts.cancelledShifts > 0
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : muted
              }
            >
              {t.header.cancelledShifts(counts.cancelledShifts)}
            </StatusPill>
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <DisplayPreferences />
          <div
            role="group"
            aria-label={t.header.actionsLabel}
            className="flex flex-wrap items-center gap-2"
          >
            <button
              type="button"
              onClick={onNewShift}
              disabled={!onNewShift}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors enabled:hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              {t.header.newShift}
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              disabled={!onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors enabled:hover:border-slate-300 enabled:hover:bg-slate-50 enabled:hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
              {t.header.resetDemo}
            </button>
          </div>
        </div>
      </div>

      {showDemoTip && <DemoTipBanner onDismiss={onDismissDemoTip} />}
    </header>
  );
}
