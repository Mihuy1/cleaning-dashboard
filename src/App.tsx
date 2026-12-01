import { useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import {
  assignShift,
  cancelShift,
  createShift,
  getCustomerById,
  loadState,
  markCleanerAbsent,
  markCleanerActive,
  resetState,
  saveState,
  unassignShift,
  type CandidateEvaluation,
  type Cleaner,
  type CreateShiftInput,
  type DashboardState,
  type OvertimeReason,
  type Shift,
} from "./data";
import { ConfirmDialog, NewShiftModal } from "./prototypes/Modals";
import { PrototypeATimeline } from "./prototypes/PrototypeATimeline";
import { formatHours, type PrototypeProps } from "./prototypes/types";

type PendingModal =
  | { kind: "markAbsent"; cleaner: Cleaner }
  | { kind: "markActive"; cleaner: Cleaner }
  | { kind: "unassignShift"; shift: Shift }
  | {
      kind: "overtimeAssign";
      shift: Shift;
      evaluation: CandidateEvaluation;
    }
  | { kind: "cancelShift"; shift: Shift }
  | { kind: "resetDemo" };

function formatOvertimeType(reason: OvertimeReason | null): string {
  switch (reason) {
    case "daily":
      return "Daily";
    case "weekly":
      return "Weekly";
    case "both":
      return "Daily & Weekly";
    case null:
      return "Overtime";
  }
}

export function App() {
  const [state, setState] = useState<DashboardState>(() => loadState());
  const [showDemoTip, setShowDemoTip] = useState<boolean>(true);
  const [pendingModal, setPendingModal] = useState<PendingModal | null>(null);
  const [isNewShiftOpen, setIsNewShiftOpen] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const applyTransition = (
    updater: (current: DashboardState) => DashboardState,
  ): boolean => {
    try {
      const nextState = updater(state);
      setState(nextState);
      setErrorBanner(null);
      return true;
    } catch (error) {
      setErrorBanner(
        error instanceof Error
          ? error.message
          : "An unexpected scheduling error occurred.",
      );
      return false;
    }
  };

  const handleAssignShift = (
    shift: Shift,
    evaluation: CandidateEvaluation,
  ) => {
    if (evaluation.isOvertime) {
      setPendingModal({ kind: "overtimeAssign", shift, evaluation });
      return;
    }
    applyTransition((current) =>
      assignShift(current, shift.id, evaluation.cleaner.id),
    );
  };

  const handleCreateShift = (input: CreateShiftInput) => {
    const succeeded = applyTransition((current) => createShift(current, input));
    if (succeeded) {
      setIsNewShiftOpen(false);
    }
  };

  const prototypeProps: PrototypeProps = {
    state,
    showDemoTip,
    onDismissDemoTip: () => setShowDemoTip(false),
    onRequestMarkAbsent: (cleaner) =>
      setPendingModal({ kind: "markAbsent", cleaner }),
    onRequestMarkActive: (cleaner) =>
      setPendingModal({ kind: "markActive", cleaner }),
    onRequestUnassignShift: (shift) =>
      setPendingModal({ kind: "unassignShift", shift }),
    onRequestCancelShift: (shift) =>
      setPendingModal({ kind: "cancelShift", shift }),
    onAssignShift: handleAssignShift,
    onOpenNewShiftModal: () => setIsNewShiftOpen(true),
    onRequestResetDemo: () => setPendingModal({ kind: "resetDemo" }),
  };

  const renderConfirmModal = () => {
    if (!pendingModal) {
      return null;
    }

    switch (pendingModal.kind) {
      case "markAbsent": {
        const { cleaner } = pendingModal;
        const assignedCount = state.shifts.filter(
          (shift) =>
            shift.cleanerId === cleaner.id && shift.status === "assigned",
        ).length;
        const shiftWord = assignedCount === 1 ? "Shift" : "Shifts";
        return (
          <ConfirmDialog
            title={`Mark ${cleaner.name} Absent`}
            tone="warning"
            confirmLabel="Mark Absent"
            description={
              <p>
                Marking <strong>{cleaner.name}</strong> as Absent will move{" "}
                <strong className="tabular-nums">
                  {assignedCount} assigned {shiftWord}
                </strong>{" "}
                to Unassigned Shifts for reassignment.
              </p>
            }
            onConfirm={() => {
              applyTransition((current) =>
                markCleanerAbsent(current, cleaner.id),
              );
              setPendingModal(null);
            }}
            onCancel={() => setPendingModal(null)}
          />
        );
      }

      case "markActive": {
        const { cleaner } = pendingModal;
        return (
          <ConfirmDialog
            title={`Mark ${cleaner.name} Active`}
            tone="primary"
            confirmLabel="Mark Active"
            description={
              <p>
                <strong>{cleaner.name}</strong> will return to Active status and
                be available for assignment. Previously unassigned Shifts remain
                in Unassigned Shifts.
              </p>
            }
            onConfirm={() => {
              applyTransition((current) =>
                markCleanerActive(current, cleaner.id),
              );
              setPendingModal(null);
            }}
            onCancel={() => setPendingModal(null)}
          />
        );
      }

      case "unassignShift": {
        const { shift } = pendingModal;
        const customer = getCustomerById(shift.customerId);
        const currentCleaner = state.cleaners.find(
          (c) => c.id === shift.cleanerId,
        );
        return (
          <ConfirmDialog
            title="Unassign Shift"
            tone="warning"
            confirmLabel="Unassign Shift"
            description={
              <div className="space-y-2">
                <p>
                  Move this Shift back to Unassigned Shifts?
                </p>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="tabular-nums font-semibold text-slate-900">
                    {shift.startTime}–{shift.endTime} ·{" "}
                    {customer?.name ?? shift.customerId}
                  </div>
                  <div className="mt-1">
                    Area: {customer?.area ?? "Unknown"} · Current Cleaner:{" "}
                    {currentCleaner?.name ?? "None"}
                  </div>
                </div>
              </div>
            }
            onConfirm={() => {
              applyTransition((current) => unassignShift(current, shift.id));
              setPendingModal(null);
            }}
            onCancel={() => setPendingModal(null)}
          />
        );
      }

      case "overtimeAssign": {
        const { shift, evaluation } = pendingModal;
        const customer = getCustomerById(shift.customerId);
        const overtimeType = formatOvertimeType(evaluation.overtimeReason);
        return (
          <ConfirmDialog
            title="Confirm Overtime Assignment"
            tone="warning"
            confirmLabel="Confirm Overtime"
            description={
              <div className="space-y-2.5">
                <p>
                  Assigning <strong>{evaluation.cleaner.name}</strong> to this
                  Shift triggers{" "}
                  <strong>{overtimeType} Overtime</strong>.
                </p>
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-slate-800">
                  <div className="tabular-nums font-semibold text-slate-900">
                    {shift.startTime}–{shift.endTime} ·{" "}
                    {customer?.name ?? shift.customerId} (
                    {customer?.area ?? "Unknown"})
                  </div>
                  <div className="tabular-nums mt-1.5 space-y-0.5 text-slate-700">
                    <div>
                      Projected daily hours:{" "}
                      <strong>
                        {formatHours(evaluation.projectedDailyHours)}
                      </strong>{" "}
                      / {formatHours(evaluation.cleaner.maxDailyHours)} cap
                    </div>
                    <div>
                      Projected weekly hours:{" "}
                      <strong>
                        {formatHours(evaluation.projectedWeeklyHours)}
                      </strong>{" "}
                      / {formatHours(evaluation.cleaner.maxWeeklyHours)} cap
                    </div>
                  </div>
                </div>
                <p className="font-medium text-amber-900">
                  Cleaner consent is required before confirming Overtime.
                </p>
              </div>
            }
            onConfirm={() => {
              applyTransition((current) =>
                assignShift(current, shift.id, evaluation.cleaner.id),
              );
              setPendingModal(null);
            }}
            onCancel={() => setPendingModal(null)}
          />
        );
      }

      case "cancelShift": {
        const { shift } = pendingModal;
        const customer = getCustomerById(shift.customerId);
        return (
          <ConfirmDialog
            title="Cancel Shift"
            tone="danger"
            confirmLabel="Cancel Shift"
            description={
              <div className="space-y-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <div className="tabular-nums font-semibold text-slate-900">
                    {shift.startTime}–{shift.endTime} ·{" "}
                    {customer?.name ?? shift.customerId}
                  </div>
                  <div className="mt-1">Area: {customer?.area ?? "Unknown"}</div>
                </div>
                <p>
                  Cancelling a Shift is permanent until{" "}
                  <strong>Reset Demo</strong>.
                </p>
              </div>
            }
            onConfirm={() => {
              applyTransition((current) => cancelShift(current, shift.id));
              setPendingModal(null);
            }}
            onCancel={() => setPendingModal(null)}
          />
        );
      }

      case "resetDemo":
        return (
          <ConfirmDialog
            title="Reset Demo"
            tone="danger"
            confirmLabel="Reset Demo"
            description={
              <p>
                Reset all Cleaners and Shifts back to the initial demo dataset?
                Any changes made in this session will be cleared.
              </p>
            }
            onConfirm={() => {
              const initial = resetState();
              setState(initial);
              setErrorBanner(null);
              setPendingModal(null);
            }}
            onCancel={() => setPendingModal(null)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {errorBanner && (
        <div
          role="alert"
          className="border-b border-red-200 bg-red-50 px-4 py-2 text-xs text-red-800"
        >
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-medium">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Dismiss error"
              className="rounded p-0.5 text-red-600 hover:bg-red-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <main>
        <PrototypeATimeline {...prototypeProps} />
      </main>

      {renderConfirmModal()}

      {isNewShiftOpen && (
        <NewShiftModal
          onSubmit={handleCreateShift}
          onCancel={() => setIsNewShiftOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
