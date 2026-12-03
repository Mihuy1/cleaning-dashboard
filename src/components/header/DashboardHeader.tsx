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
  /** Opens the New Shift modal. */
  onNewShift: () => void;
  /** Opens the Reset Demo confirmation. */
  onResetDemo: () => void;
  /** Makes the Unassigned / Cancelled KPI pills jump to that queue tab. */
  onSelectQueueTab: (tab: QueueTab) => void;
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
  const muted = "border-line bg-surface-muted text-fg-tertiary";

  return (
    <header className="rounded-xl border border-line bg-surface px-4 py-3 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight text-fg">
            {t.header.title}
          </h1>
          <ul
            aria-label={t.header.statusLabel}
            className="m-0 flex list-none flex-wrap items-center gap-1.5 p-0"
          >
            <StatusPill className="border-success-200 bg-success-50 text-success-800">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success-500" />
              {t.header.activeCleaners(counts.activeCleaners, counts.totalCleaners)}
            </StatusPill>
            <StatusPill className="border-accent-200 bg-accent-50 text-accent-800">
              {t.header.assignedShifts(counts.assignedShifts)}
            </StatusPill>
            <StatusPill
              onClick={() => onSelectQueueTab("unassigned")}
              className={
                counts.unassignedShifts > 0
                  ? "border-warning-300 bg-warning-50 text-warning-800"
                  : muted
              }
            >
              {t.header.unassignedShifts(counts.unassignedShifts)}
            </StatusPill>
            <StatusPill
              onClick={() => onSelectQueueTab("cancelled")}
              className={
                counts.cancelledShifts > 0
                  ? "border-danger-200 bg-danger-50 text-danger-700"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              <Plus aria-hidden="true" className="h-3.5 w-3.5" />
              {t.header.newShift}
            </button>
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-fg-tertiary transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-fg"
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
