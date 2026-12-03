import { useMemo, useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import {
  getCandidateImpacts,
  getScheduleCounts,
  getShiftsByStatus,
} from "./app/selectors";
import {
  useDashboardState,
  type MutationResult,
} from "./app/useDashboardState";
import { NewShiftModal } from "./components/dialog/NewShiftModal";
import {
  ScheduleConfirmation,
  type PendingConfirmation,
} from "./components/dialog/ScheduleConfirmation";
import { AssignmentDrawer } from "./components/drawer/AssignmentDrawer";
import { CandidateImpactStrip } from "./components/drawer/CandidateImpactStrip";
import { DashboardHeader } from "./components/header/DashboardHeader";
import {
  CancelledShiftGrid,
  UnassignedShiftGrid,
} from "./components/queue/QueueShiftGrids";
import { ShiftQueue, type QueueTab } from "./components/queue/ShiftQueue";
import { Timeline } from "./components/timeline/Timeline";
import type {
  CandidateEvaluation,
  CreateShiftInput,
  Shift,
  StorageLike,
} from "./data";
import { LocaleProvider } from "./i18n/LocaleProvider";
import { useMessages } from "./i18n/useMessages";
import { ThemeProvider } from "./theme/ThemeProvider";

export interface AppProps {
  storage?: StorageLike | null;
}

export function App({ storage }: AppProps) {
  return (
    <ThemeProvider storage={storage}>
      <LocaleProvider storage={storage}>
        <Dashboard storage={storage} />
      </LocaleProvider>
    </ThemeProvider>
  );
}

function Dashboard({ storage }: AppProps) {
  const t = useMessages();
  const { state, actions } = useDashboardState(storage);
  const [showDemoTip, setShowDemoTip] = useState(true);
  const [activeQueueTab, setActiveQueueTab] = useState<QueueTab>("unassigned");
  const [selectedShiftId, setSelectedShiftId] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [newShiftOpen, setNewShiftOpen] = useState(false);
  const [actionFailed, setActionFailed] = useState(false);
  const [assignShiftId, setAssignShiftId] = useState<string | null>(null);
  const queueRef = useRef<HTMLElement>(null);

  const counts = getScheduleCounts(state);
  const unassignedShifts = getShiftsByStatus(state, "unassigned");
  const cancelledShifts = getShiftsByStatus(state, "cancelled");

  // The Assignment Drawer only stays open while its Shift is unassigned.
  const drawerShift =
    unassignedShifts.find((shift) => shift.id === assignShiftId) ?? null;
  if (assignShiftId !== null && drawerShift === null) {
    setAssignShiftId(null);
  }

  // The timeline selection only lives while its Shift stays assigned, so a
  // Shift unassigned by Mark Absent is not re-selected once it is reassigned.
  if (
    selectedShiftId !== null &&
    !state.shifts.some(
      (shift) => shift.id === selectedShiftId && shift.status === "assigned",
    )
  ) {
    setSelectedShiftId(null);
  }

  // 1-step downstream impact per candidate, recomputed only when the schedule
  // or the inspected Shift changes.
  const candidateImpacts = useMemo(
    () => (drawerShift ? getCandidateImpacts(state, drawerShift) : null),
    [state, drawerShift],
  );

  const assignCandidate = (candidate: CandidateEvaluation) => {
    if (!drawerShift) {
      return;
    }
    if (candidate.isOvertime) {
      setPending({
        kind: "overtimeAssign",
        shiftId: drawerShift.id,
        cleanerId: candidate.cleaner.id,
      });
      return;
    }
    setActionFailed(
      !actions.assignShift(drawerShift.id, candidate.cleaner.id).ok,
    );
  };

  const requestUnassign = (shift: Shift) =>
    setPending({ kind: "unassignShift", shiftId: shift.id });
  const requestCancel = (shift: Shift) =>
    setPending({ kind: "cancelShift", shiftId: shift.id });

  const selectQueueTab = (tab: QueueTab) => {
    setActiveQueueTab(tab);
    queueRef.current?.scrollIntoView?.({
      behavior: "smooth",
      block: "nearest",
    });
  };

  const confirmPending = () => {
    if (!pending) {
      return;
    }
    let result: MutationResult = { ok: true };
    switch (pending.kind) {
      case "markAbsent":
        result = actions.markCleanerAbsent(pending.cleanerId);
        break;
      case "markActive":
        result = actions.markCleanerActive(pending.cleanerId);
        break;
      case "unassignShift":
        result = actions.unassignShift(pending.shiftId);
        break;
      case "cancelShift":
        result = actions.cancelShift(pending.shiftId);
        break;
      case "overtimeAssign":
        result = actions.assignShift(pending.shiftId, pending.cleanerId);
        break;
      case "resetDemo":
        actions.resetDemo();
        setSelectedShiftId(null);
        break;
    }
    setActionFailed(!result.ok);
    setPending(null);
  };

  const submitNewShift = (input: CreateShiftInput) => {
    const result = actions.createShift(input);
    setActionFailed(!result.ok);
    if (result.ok) {
      setActiveQueueTab("unassigned");
    }
    setNewShiftOpen(false);
  };

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <main
        inert={pending !== null || newShiftOpen || drawerShift !== null}
        className="mx-auto max-w-390 space-y-3 px-4 py-4 sm:px-6 lg:px-8"
      >
        {actionFailed && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-lg border border-danger-200 bg-danger-50 px-3 py-2 text-xs font-medium text-danger-800"
          >
            <span className="inline-flex items-center gap-2">
              <AlertCircle
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-danger-600"
              />
              {t.errors.actionFailed}
            </span>
            <button
              type="button"
              onClick={() => setActionFailed(false)}
              aria-label={t.errors.dismiss}
              className="rounded p-0.5 text-danger-600 hover:bg-danger-100"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        )}
        <DashboardHeader
          counts={counts}
          showDemoTip={showDemoTip}
          onDismissDemoTip={() => setShowDemoTip(false)}
          onNewShift={() => setNewShiftOpen(true)}
          onResetDemo={() => setPending({ kind: "resetDemo" })}
          onSelectQueueTab={selectQueueTab}
        />
        <ShiftQueue
          ref={queueRef}
          activeTab={activeQueueTab}
          onTabChange={setActiveQueueTab}
          unassignedShifts={unassignedShifts}
          cancelledShifts={cancelledShifts}
          renderTabContent={(tab) =>
            tab === "unassigned" ? (
              <UnassignedShiftGrid
                shifts={unassignedShifts}
                activeShiftId={drawerShift?.id ?? null}
                onAssign={(shift) => setAssignShiftId(shift.id)}
                onRequestCancel={requestCancel}
              />
            ) : (
              <CancelledShiftGrid shifts={cancelledShifts} />
            )
          }
        />
        <Timeline
          state={state}
          onRequestStatusChange={(cleaner) =>
            setPending({
              kind: cleaner.status === "absent" ? "markActive" : "markAbsent",
              cleanerId: cleaner.id,
            })
          }
          selectedShiftId={selectedShiftId}
          onSelectShift={setSelectedShiftId}
          onRequestUnassign={requestUnassign}
          onRequestCancel={requestCancel}
        />
      </main>

      {newShiftOpen && (
        <NewShiftModal
          onSubmit={submitNewShift}
          onCancel={() => setNewShiftOpen(false)}
        />
      )}

      {drawerShift && (
        <AssignmentDrawer
          key={drawerShift.id}
          shift={drawerShift}
          state={state}
          inert={pending !== null}
          onClose={() => setAssignShiftId(null)}
          onAssign={assignCandidate}
          onRequestCancel={requestCancel}
          renderCandidateDetails={(candidate) => {
            const impact = candidateImpacts?.get(candidate.cleaner.id);
            return impact ? (
              <CandidateImpactStrip
                cleanerName={candidate.cleaner.name}
                impact={impact}
              />
            ) : null;
          }}
        />
      )}

      {pending && (
        <ScheduleConfirmation
          pending={pending}
          state={state}
          onConfirm={confirmPending}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}

export default App;
