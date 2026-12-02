import { evaluateCandidate, type DashboardState, type Shift } from "../../data";
import { findCustomer, getAssignedShiftsForCleaner } from "../../app/selectors";
import { formatHours, formatTimeRange } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";
import { ConfirmDialog } from "./ConfirmDialog";

/**
 * A schedule change awaiting confirmation. Targets are stored by id and
 * resolved against the current state when rendered, so the dialog always
 * shows live data (e.g. the exact count of Shifts a Mark Absent would move).
 */
export type PendingConfirmation =
  | { kind: "markAbsent"; cleanerId: string }
  | { kind: "markActive"; cleanerId: string }
  | { kind: "unassignShift"; shiftId: string }
  | { kind: "cancelShift"; shiftId: string }
  | { kind: "overtimeAssign"; shiftId: string; cleanerId: string }
  | { kind: "resetDemo" };

interface ScheduleConfirmationProps {
  pending: PendingConfirmation;
  state: DashboardState;
  onConfirm: () => void;
  onCancel: () => void;
}

function ShiftSummary({
  shift,
  state,
}: {
  shift: Shift | undefined;
  state: DashboardState;
}) {
  const t = useMessages();
  if (!shift) {
    return null;
  }
  const customer = findCustomer(shift.customerId);
  const cleaner = shift.cleanerId
    ? state.cleaners.find((c) => c.id === shift.cleanerId)
    : undefined;
  const rows: [string, string][] = [
    [t.dialog.time, formatTimeRange(shift.startTime, shift.endTime)],
    [t.dialog.customer, customer?.name ?? t.timeline.unknownCustomer],
    [t.dialog.area, customer?.area ?? t.timeline.unknownArea],
  ];
  if (cleaner) {
    rows.push([t.dialog.currentCleaner, cleaner.name]);
  }

  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-slate-500">{label}</dt>
          <dd className="m-0 tabular-nums font-semibold text-slate-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Renders the confirmation dialog for a pending schedule change. */
export function ScheduleConfirmation({
  pending,
  state,
  onConfirm,
  onCancel,
}: ScheduleConfirmationProps) {
  const t = useMessages();
  const common = { onConfirm, onCancel };

  switch (pending.kind) {
    case "markAbsent": {
      const cleaner = state.cleaners.find((c) => c.id === pending.cleanerId);
      const name = cleaner?.name ?? "";
      const count = getAssignedShiftsForCleaner(state, pending.cleanerId).length;
      return (
        <ConfirmDialog
          {...common}
          tone="warning"
          title={t.dialog.markAbsent.title(name)}
          confirmLabel={t.dialog.markAbsent.confirm}
          description={<p className="m-0">{t.dialog.markAbsent.body(name, count)}</p>}
        />
      );
    }

    case "markActive": {
      const cleaner = state.cleaners.find((c) => c.id === pending.cleanerId);
      const name = cleaner?.name ?? "";
      return (
        <ConfirmDialog
          {...common}
          tone="primary"
          title={t.dialog.markActive.title(name)}
          confirmLabel={t.dialog.markActive.confirm}
          description={
            <>
              <p className="m-0">{t.dialog.markActive.body(name)}</p>
              <p className="m-0 font-medium text-slate-700">
                {t.dialog.markActive.note}
              </p>
            </>
          }
        />
      );
    }

    case "unassignShift": {
      const shift = state.shifts.find((s) => s.id === pending.shiftId);
      return (
        <ConfirmDialog
          {...common}
          tone="warning"
          title={t.dialog.unassignShift.title}
          confirmLabel={t.dialog.unassignShift.confirm}
          description={
            <>
              <p className="m-0">{t.dialog.unassignShift.body}</p>
              <ShiftSummary shift={shift} state={state} />
            </>
          }
        />
      );
    }

    case "cancelShift": {
      const shift = state.shifts.find((s) => s.id === pending.shiftId);
      return (
        <ConfirmDialog
          {...common}
          tone="danger"
          title={t.dialog.cancelShift.title}
          confirmLabel={t.dialog.cancelShift.confirm}
          dismissLabel={t.dialog.cancelShift.dismiss}
          description={
            <>
              <ShiftSummary shift={shift} state={state} />
              <p className="m-0 font-medium text-rose-700">
                {t.dialog.cancelShift.body}
              </p>
            </>
          }
        />
      );
    }

    case "overtimeAssign": {
      const shift = state.shifts.find((s) => s.id === pending.shiftId);
      const cleaner = state.cleaners.find((c) => c.id === pending.cleanerId);
      if (!shift || !cleaner) {
        return null;
      }
      const evaluation = evaluateCandidate(cleaner, shift, state.shifts);
      const overtimeLabel = evaluation.overtimeReason
        ? t.drawer.overtime[evaluation.overtimeReason]
        : t.timeline.overCap;
      const projections: [string, number, number][] = [
        [
          t.dialog.overtimeAssign.projectedDaily,
          evaluation.projectedDailyHours,
          cleaner.maxDailyHours,
        ],
        [
          t.dialog.overtimeAssign.projectedWeekly,
          evaluation.projectedWeeklyHours,
          cleaner.maxWeeklyHours,
        ],
      ];
      return (
        <ConfirmDialog
          {...common}
          tone="warning"
          title={t.dialog.overtimeAssign.title}
          confirmLabel={t.dialog.overtimeAssign.confirm}
          description={
            <>
              <p className="m-0">
                {t.dialog.overtimeAssign.body(cleaner.name, overtimeLabel)}
              </p>
              <ShiftSummary shift={shift} state={state} />
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs">
                {projections.map(([label, projected, cap]) => (
                  <div key={label} className="contents">
                    <dt className="text-slate-600">{label}</dt>
                    <dd
                      className={`m-0 tabular-nums font-semibold ${
                        projected > cap ? "text-amber-700" : "text-slate-900"
                      }`}
                    >
                      {t.dialog.overtimeAssign.versusCap(
                        formatHours(projected),
                        formatHours(cap),
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="m-0 font-medium text-amber-900">
                {t.dialog.overtimeAssign.consent}
              </p>
            </>
          }
        />
      );
    }

    case "resetDemo":
      return (
        <ConfirmDialog
          {...common}
          tone="danger"
          title={t.dialog.resetDemo.title}
          confirmLabel={t.dialog.resetDemo.confirm}
          description={<p className="m-0">{t.dialog.resetDemo.body}</p>}
        />
      );
  }
}
