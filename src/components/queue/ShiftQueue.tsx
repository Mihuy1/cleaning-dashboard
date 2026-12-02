import { useId, type ReactNode, type Ref } from "react";
import { Ban, CheckCircle2 } from "lucide-react";
import type { Shift } from "../../data";
import { useMessages } from "../../i18n/useMessages";

export type QueueTab = "unassigned" | "cancelled";

interface ShiftQueueProps {
  activeTab: QueueTab;
  onTabChange: (tab: QueueTab) => void;
  unassignedShifts: readonly Shift[];
  cancelledShifts: readonly Shift[];
  /**
   * Body rendered as the tab panel when the active tab has Shifts (the
   * Unassigned / Cancelled card grids); when omitted the queue stays a
   * single line.
   */
  renderTabContent?: (tab: QueueTab) => ReactNode;
  /** Lets the header KPI pills scroll the queue into view. */
  ref?: Ref<HTMLElement>;
}

/**
 * Tabbed Unassigned / Cancelled Shifts queue above the timeline. Collapses to
 * a single line when the active tab is empty.
 */
export function ShiftQueue({
  activeTab,
  onTabChange,
  unassignedShifts,
  cancelledShifts,
  renderTabContent,
  ref,
}: ShiftQueueProps) {
  const t = useMessages();
  const idPrefix = useId();
  const tabId = (tab: QueueTab) => `${idPrefix}-tab-${tab}`;
  const panelId = `${idPrefix}-panel`;
  const activeCount =
    activeTab === "unassigned" ? unassignedShifts.length : cancelledShifts.length;
  const body = activeCount > 0 ? renderTabContent?.(activeTab) : null;

  const tabClass = (tab: QueueTab) =>
    `tabular-nums inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
      activeTab === tab
        ? tab === "unassigned"
          ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
          : "bg-rose-50 text-rose-800 ring-1 ring-rose-200"
        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
    }`;

  let summary: ReactNode;
  if (activeTab === "unassigned") {
    summary =
      unassignedShifts.length === 0 ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600" />
          {t.queue.allCovered}
        </span>
      ) : (
        <p className="m-0 text-xs text-slate-500">{t.queue.unassignedHint}</p>
      );
  } else {
    summary =
      cancelledShifts.length === 0 ? (
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
          <Ban aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
          {t.queue.noCancelled}
        </span>
      ) : (
        <p className="m-0 text-xs text-slate-500">{t.queue.cancelledHint}</p>
      );
  }

  return (
    <section
      ref={ref}
      aria-label={t.queue.label}
      className="rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 ${
          body ? "border-b border-slate-200" : ""
        }`}
      >
        <div
          role="tablist"
          aria-label={t.queue.tabsLabel}
          className="flex items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            id={tabId("unassigned")}
            aria-selected={activeTab === "unassigned"}
            aria-controls={body && activeTab === "unassigned" ? panelId : undefined}
            onClick={() => onTabChange("unassigned")}
            className={tabClass("unassigned")}
          >
            {t.queue.unassignedTab(unassignedShifts.length)}
            {unassignedShifts.length > 0 && (
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            )}
          </button>
          <button
            type="button"
            role="tab"
            id={tabId("cancelled")}
            aria-selected={activeTab === "cancelled"}
            aria-controls={body && activeTab === "cancelled" ? panelId : undefined}
            onClick={() => onTabChange("cancelled")}
            className={tabClass("cancelled")}
          >
            {t.queue.cancelledTab(cancelledShifts.length)}
          </button>
        </div>
        {summary}
      </div>

      {body && (
        <div
          role="tabpanel"
          id={panelId}
          aria-labelledby={tabId(activeTab)}
          className="p-3"
        >
          {body}
        </div>
      )}
    </section>
  );
}
