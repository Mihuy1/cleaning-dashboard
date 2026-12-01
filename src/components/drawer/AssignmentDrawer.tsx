import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AlertTriangle, Ban, Clock, MapPin, X } from "lucide-react";
import {
  getCleanerWeeklyHours,
  getShiftDurationHours,
  type CandidateEvaluation,
  type DashboardState,
  type Shift,
} from "../../data";
import { findCustomer, getAssignmentCandidates } from "../../app/selectors";
import { formatHours, formatTimeRange } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";
import { CandidateCard } from "./CandidateCard";
import { UnavailableCandidates } from "./UnavailableCandidates";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface AssignmentDrawerProps {
  /** The Unassigned Shift being staffed. */
  shift: Shift;
  state: DashboardState;
  /** True while a confirmation dialog is stacked on top of the drawer. */
  inert?: boolean;
  onClose: () => void;
  /** Called with the chosen candidate; the caller decides on Overtime confirmation. */
  onAssign: (candidate: CandidateEvaluation) => void;
  onRequestCancel: (shift: Shift) => void;
  /**
   * Extension point: extra content rendered at the bottom of each available
   * candidate row (e.g. the downstream impact strip).
   */
  renderCandidateDetails?: (candidate: CandidateEvaluation) => ReactNode;
}

/**
 * Non-blurred right-hand slide-over that ranks replacement Cleaners for an
 * Unassigned Shift. Escape, the close button, and a backdrop click close it;
 * focus is trapped inside and returns to the trigger when it closes.
 */
export function AssignmentDrawer({
  shift,
  state,
  inert = false,
  onClose,
  onAssign,
  onRequestCancel,
  renderCandidateDetails,
}: AssignmentDrawerProps) {
  const t = useMessages();
  const eyebrowId = useId();
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Captured during the first render, before the page behind is made inert.
  const [trigger] = useState(() =>
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );

  useEffect(() => {
    closeRef.current?.focus();
    return () => {
      if (trigger?.isConnected) {
        trigger.focus();
      }
    };
  }, [trigger]);

  const customer = findCustomer(shift.customerId);
  const { available, unavailable } = getAssignmentCandidates(state, shift);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !panelRef.current) {
      return;
    }
    const focusable = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
    );
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      inert={inert}
      data-testid="assignment-drawer-backdrop"
      className="fixed inset-0 z-40 flex justify-end bg-slate-950/20"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${eyebrowId} ${titleId}`}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl focus:outline-none"
      >
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">
            <p
              id={eyebrowId}
              className="m-0 text-[11px] font-semibold tracking-wide text-teal-700 uppercase"
            >
              {t.drawer.eyebrow}
            </p>
            <h2 id={titleId} className="mt-0.5 text-lg font-semibold text-slate-900">
              {customer?.name ?? t.timeline.unknownCustomer}
            </h2>
            <dl
              aria-label={t.drawer.shiftSummary}
              className="m-0 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600"
            >
              <div className="inline-flex items-center gap-1">
                <dt className="sr-only">{t.drawer.area}</dt>
                <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
                <dd className="m-0">{customer?.area ?? t.timeline.unknownArea}</dd>
              </div>
              <div className="inline-flex items-center gap-1">
                <dt className="sr-only">{t.drawer.time}</dt>
                <Clock aria-hidden="true" className="h-3.5 w-3.5 text-slate-400" />
                <dd className="m-0 tabular-nums font-medium text-slate-800">
                  {formatTimeRange(shift.startTime, shift.endTime)}
                </dd>
              </div>
              <div>
                <dt className="sr-only">{t.drawer.duration}</dt>
                <dd className="m-0 tabular-nums rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                  {formatHours(getShiftDurationHours(shift))}
                </dd>
              </div>
            </dl>
          </div>

          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={t.drawer.close}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                {t.drawer.availableHeading(available.length)}
              </h3>
              <span className="text-[11px] text-slate-400">
                {t.drawer.rankingHint}
              </span>
            </div>

            {available.length === 0 ? (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50/70 p-5 text-center">
                <div
                  aria-hidden="true"
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-700"
                >
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <h4 className="mt-3 text-sm font-semibold text-slate-900">
                  {t.drawer.noneAvailableTitle}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {t.drawer.noneAvailableBody}
                </p>
                <button
                  type="button"
                  onClick={() => onRequestCancel(shift)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-rose-700"
                >
                  <Ban aria-hidden="true" className="h-3.5 w-3.5" />
                  {t.drawer.cancelShift}
                </button>
              </div>
            ) : (
              <ol
                aria-label={t.drawer.availableList}
                className="m-0 mt-3 list-none space-y-3 p-0"
              >
                {available.map((candidate, index) => (
                  <CandidateCard
                    key={candidate.cleaner.id}
                    candidate={candidate}
                    rank={index + 1}
                    currentWeeklyHours={getCleanerWeeklyHours(
                      candidate.cleaner,
                      state.shifts,
                    )}
                    onAssign={onAssign}
                  >
                    {renderCandidateDetails?.(candidate)}
                  </CandidateCard>
                ))}
              </ol>
            )}
          </section>

          <UnavailableCandidates candidates={unavailable} />
        </div>
      </aside>
    </div>
  );
}
