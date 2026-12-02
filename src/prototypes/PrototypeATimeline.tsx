import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  Plus,
  RotateCcw,
  Star,
  UserCheck,
  UserMinus,
  UserX,
  X,
} from "lucide-react";
import {
  evaluateAllCandidates,
  getCleanerDailyHours,
  getCleanerWeeklyHours,
  getCustomerById,
  getRankedAvailableCandidates,
  getShiftDurationHours,
  parseTimeToMinutes,
  type CandidateEvaluation,
  type Cleaner,
  type Shift,
} from "../data";
import {
  evaluateCandidateImpact,
  type CandidateImpactSummary,
  type ImpactSeverity,
} from "./impact";
import {
  formatHours,
  formatOvertimeReason,
  formatUnavailableReason,
  getFamiliarVisitsCount,
  sortShiftsByStartTime,
  type PrototypeProps,
} from "./types";

const DEFAULT_START_HOUR = 7;
const DEFAULT_END_HOUR = 19;

type QueueTab = "unassigned" | "cancelled";

const IMPACT_SEVERITY_STYLES: Record<
  ImpactSeverity,
  {
    container: string;
    icon: string;
    toggle: string;
    divider: string;
    dot: string;
    afterText: string;
  }
> = {
  critical: {
    container: "bg-rose-50 border-rose-200 text-rose-800",
    icon: "text-rose-600",
    toggle: "text-rose-800 hover:bg-rose-100/80",
    divider: "border-rose-200/80",
    dot: "bg-rose-500",
    afterText: "text-rose-800",
  },
  warning: {
    container: "bg-amber-50 border-amber-200 text-amber-900",
    icon: "text-amber-700",
    toggle: "text-amber-900 hover:bg-amber-100/80",
    divider: "border-amber-200/80",
    dot: "bg-amber-500",
    afterText: "text-amber-900",
  },
  caution: {
    container: "bg-yellow-50 border-yellow-200 text-yellow-900",
    icon: "text-yellow-700",
    toggle: "text-yellow-900 hover:bg-yellow-100/80",
    divider: "border-yellow-200/80",
    dot: "bg-yellow-500",
    afterText: "text-yellow-900",
  },
};

interface CandidateImpactNoticeProps {
  impact: CandidateImpactSummary;
  isExpanded: boolean;
  onToggle: () => void;
}

function CandidateImpactNotice({
  impact,
  isExpanded,
  onToggle,
}: CandidateImpactNoticeProps) {
  if (impact.impacts.length === 0) {
    return null;
  }

  const severity: ImpactSeverity = impact.worstSeverity ?? "caution";
  const styles = IMPACT_SEVERITY_STYLES[severity];
  const ImpactIcon = severity === "caution" ? Info : AlertTriangle;

  return (
    <div
      className={`mt-2.5 rounded-lg border px-3 py-2 text-xs ${styles.container}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <ImpactIcon className={`h-3.5 w-3.5 shrink-0 ${styles.icon}`} />
          <span className="truncate font-medium" title={impact.headline ?? undefined}>
            {impact.headline}
          </span>
        </div>
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={onToggle}
          className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-semibold transition-colors ${styles.toggle}`}
        >
          <span>{isExpanded ? "Hide" : "Details"}</span>
          {isExpanded ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {isExpanded && (
        <ul className={`mt-2 space-y-1.5 border-t pt-2 ${styles.divider}`}>
          {impact.impacts.map((item) => {
            const itemStyles = IMPACT_SEVERITY_STYLES[item.severity];
            return (
              <li
                key={item.shift.id}
                className="rounded-md bg-white/80 px-2.5 py-1.5 text-[11px] text-slate-700"
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${itemStyles.dot}`}
                  />
                  <span className="tabular-nums font-semibold text-slate-900">
                    {item.shift.startTime}–{item.shift.endTime} ·{" "}
                    {item.customerName} ({item.customerArea})
                  </span>
                </div>
                <p className="mt-0.5 pl-3 text-slate-600">
                  <span>Before: {item.beforeLabel}</span>
                  <span className="text-slate-400"> → </span>
                  <span className={`font-medium ${itemStyles.afterText}`}>
                    After: {item.afterLabel}
                  </span>
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

interface TimelineAxis {
  startHour: number;
  endHour: number;
  startMinutes: number;
  endMinutes: number;
  totalMinutes: number;
  hours: number[];
}

function computeTimelineAxis(shifts: readonly Shift[]): TimelineAxis {
  let minHour = DEFAULT_START_HOUR;
  let maxHour = DEFAULT_END_HOUR;

  for (const shift of shifts) {
    if (shift.status === "cancelled") {
      continue;
    }
    const startMinutes = parseTimeToMinutes(shift.startTime);
    const endMinutes = parseTimeToMinutes(shift.endTime);
    minHour = Math.min(minHour, Math.floor(startMinutes / 60));
    maxHour = Math.max(maxHour, Math.ceil(endMinutes / 60));
  }

  const startHour = Math.max(0, minHour);
  const endHour = Math.min(24, Math.max(startHour + 1, maxHour));
  const startMinutes = startHour * 60;
  const endMinutes = endHour * 60;
  const totalMinutes = endMinutes - startMinutes;

  const hours: number[] = [];
  for (let hour = startHour; hour <= endHour; hour += 1) {
    hours.push(hour);
  }

  return {
    startHour,
    endHour,
    startMinutes,
    endMinutes,
    totalMinutes,
    hours,
  };
}

function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function PrototypeATimeline({
  state,
  showDemoTip,
  onDismissDemoTip,
  onRequestMarkAbsent,
  onRequestMarkActive,
  onRequestUnassignShift,
  onRequestCancelShift,
  onAssignShift,
  onOpenNewShiftModal,
  onRequestResetDemo,
}: PrototypeProps) {
  const [selectedAssignedShiftId, setSelectedAssignedShiftId] = useState<
    string | null
  >(null);
  const [assignDrawerShiftId, setAssignDrawerShiftId] = useState<string | null>(
    null,
  );
  const [activeQueueTab, setActiveQueueTab] = useState<QueueTab>("unassigned");
  const [showUnavailable, setShowUnavailable] = useState<boolean>(false);
  const [expandedImpactKeys, setExpandedImpactKeys] = useState<
    Record<string, boolean>
  >({});
  const queueSectionRef = useRef<HTMLElement | null>(null);
  const drawerHeadingId = useId();

  const activeCleanersCount = state.cleaners.filter(
    (cleaner) => cleaner.status === "active",
  ).length;

  const assignedShifts = useMemo(
    () =>
      sortShiftsByStartTime(
        state.shifts.filter((shift) => shift.status === "assigned"),
      ),
    [state.shifts],
  );

  const unassignedShifts = useMemo(
    () =>
      sortShiftsByStartTime(
        state.shifts.filter((shift) => shift.status === "unassigned"),
      ),
    [state.shifts],
  );

  const cancelledShifts = useMemo(
    () =>
      sortShiftsByStartTime(
        state.shifts.filter((shift) => shift.status === "cancelled"),
      ),
    [state.shifts],
  );

  const timelineAxis = useMemo(
    () => computeTimelineAxis(state.shifts),
    [state.shifts],
  );

  const selectedAssignedShift = useMemo(
    () =>
      selectedAssignedShiftId
        ? assignedShifts.find((s) => s.id === selectedAssignedShiftId) ?? null
        : null,
    [assignedShifts, selectedAssignedShiftId],
  );

  const activeAssignShift = useMemo(
    () =>
      assignDrawerShiftId
        ? unassignedShifts.find((s) => s.id === assignDrawerShiftId) ?? null
        : null,
    [unassignedShifts, assignDrawerShiftId],
  );

  const drawerCandidates = useMemo(() => {
    if (!activeAssignShift) {
      return {
        available: [] as CandidateEvaluation[],
        unavailable: [] as CandidateEvaluation[],
      };
    }
    const available = getRankedAvailableCandidates(
      activeAssignShift,
      state.cleaners,
      state.shifts,
    );
    const unavailable = evaluateAllCandidates(
      activeAssignShift,
      state.cleaners,
      state.shifts,
    ).filter((candidate) => !candidate.isAvailable);

    return { available, unavailable };
  }, [activeAssignShift, state.cleaners, state.shifts]);

  const drawerCandidateImpacts = useMemo(() => {
    const map = new Map<string, CandidateImpactSummary>();
    if (!activeAssignShift) {
      return map;
    }
    for (const candidate of drawerCandidates.available) {
      map.set(
        candidate.cleaner.id,
        evaluateCandidateImpact(state, activeAssignShift, candidate.cleaner.id),
      );
    }
    return map;
  }, [activeAssignShift, drawerCandidates.available, state]);

  const toggleImpactDetails = (impactKey: string) => {
    setExpandedImpactKeys((prev) => ({
      ...prev,
      [impactKey]: !prev[impactKey],
    }));
  };

  useEffect(() => {
    if (!activeAssignShift) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") {
        return;
      }
      if (document.querySelectorAll('[role="dialog"]').length > 1) {
        return;
      }
      setAssignDrawerShiftId(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeAssignShift]);

  const openAssignDrawer = (shift: Shift) => {
    setAssignDrawerShiftId(shift.id);
    setShowUnavailable(false);
  };

  const jumpToQueueTab = (tab: QueueTab) => {
    setActiveQueueTab(tab);
    queueSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  };

  const renderShiftBlock = (shift: Shift, cleaner: Cleaner) => {
    const customer = getCustomerById(shift.customerId);
    const startMinutes = parseTimeToMinutes(shift.startTime);
    const endMinutes = parseTimeToMinutes(shift.endTime);
    const leftPct =
      ((startMinutes - timelineAxis.startMinutes) / timelineAxis.totalMinutes) *
      100;
    const widthPct =
      ((endMinutes - startMinutes) / timelineAxis.totalMinutes) * 100;
    const durationHours = getShiftDurationHours(shift);
    const familiarCount = getFamiliarVisitsCount(shift.customerId, cleaner.id);
    const isSelected = selectedAssignedShift?.id === shift.id;

    return (
      <div
        key={shift.id}
        style={{
          left: `${leftPct}%`,
          width: `${widthPct}%`,
        }}
        className="group absolute inset-y-1.5 px-0.5"
      >
        <div
          role="button"
          tabIndex={0}
          aria-pressed={isSelected}
          aria-label={`${shift.startTime} to ${shift.endTime}, ${customer?.name ?? "Customer"}, ${customer?.area ?? ""}`}
          onClick={() =>
            setSelectedAssignedShiftId((current) =>
              current === shift.id ? null : shift.id,
            )
          }
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setSelectedAssignedShiftId((current) =>
                current === shift.id ? null : shift.id,
              );
            }
          }}
          className={`relative flex h-full w-full cursor-pointer flex-col justify-between overflow-hidden rounded-lg border-[1.5px] bg-white px-2 py-1 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 ${
            isSelected
              ? "border-teal-600 shadow-sm ring-2 ring-teal-500/20"
              : "border-slate-300 shadow-xs hover:border-slate-400 hover:shadow-sm"
          }`}
        >
          <div className="flex items-center justify-between gap-1 leading-tight">
            <span
              className={`tabular-nums truncate text-[11px] font-semibold ${
                isSelected ? "text-teal-700" : "text-slate-700"
              }`}
            >
              {shift.startTime}–{shift.endTime}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {familiarCount > 0 && (
                <span
                  title={`Familiar Cleaner: ${familiarCount} past ${familiarCount === 1 ? "visit" : "visits"}`}
                  className="tabular-nums inline-flex items-center gap-0.5 rounded border border-slate-200 bg-slate-50 px-1 py-0 text-[10px] font-semibold text-slate-700"
                >
                  <Star className="h-2.5 w-2.5 fill-emerald-600 text-emerald-600" />
                  {familiarCount}
                </span>
              )}
              <span className="tabular-nums text-[10px] font-medium text-slate-500">
                {formatHours(durationHours)}
              </span>
            </div>
          </div>

          <div className="min-w-0 leading-tight">
            <p className="truncate text-xs font-semibold leading-tight text-slate-900">
              {customer?.name ?? "Unknown Customer"}
            </p>
            <p className="truncate text-[11px] leading-tight text-slate-500">
              {customer?.area ?? "Unknown Area"}
            </p>
          </div>

          {/* Hover / Focus quick actions */}
          <div className="pointer-events-none absolute right-1 bottom-1 flex items-center gap-1 opacity-0 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100">
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onRequestUnassignShift(shift);
              }}
              title="Unassign Shift"
              className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 shadow-xs hover:border-slate-300 hover:bg-slate-50"
            >
              <UserMinus className="h-2.5 w-2.5" />
              Unassign
            </button>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onRequestCancelShift(shift);
              }}
              title="Cancel Shift"
              className="inline-flex items-center gap-0.5 rounded border border-rose-200 bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-rose-700 shadow-xs hover:bg-rose-50"
            >
              <Ban className="h-2.5 w-2.5" />
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderCleanerMeta = (cleaner: Cleaner) => {
    const isAbsent = cleaner.status === "absent";
    const dailyHours = getCleanerDailyHours(cleaner.id, state.shifts);
    const weeklyHours = getCleanerWeeklyHours(cleaner, state.shifts);
    const dailyOver = dailyHours > cleaner.maxDailyHours;
    const weeklyOver = weeklyHours > cleaner.maxWeeklyHours;
    const dailyPct = clampPercent((dailyHours / cleaner.maxDailyHours) * 100);
    const weeklyPct = clampPercent(
      (weeklyHours / cleaner.maxWeeklyHours) * 100,
    );

    return (
      <div className="flex flex-col justify-between gap-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <h3
            className={`truncate text-[13px] font-semibold leading-tight ${
              isAbsent ? "text-slate-500" : "text-slate-900"
            }`}
          >
            {cleaner.name}
          </h3>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0 text-[10px] leading-4 font-medium ${
              isAbsent
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isAbsent ? "bg-rose-500" : "bg-emerald-500"
              }`}
            />
            {isAbsent ? "Absent" : "Active"}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <div className="flex items-center justify-between text-[10px] leading-none">
              <span className="text-slate-500">Daily</span>
              <span
                className={`tabular-nums font-medium ${
                  dailyOver ? "text-amber-700" : "text-slate-700"
                }`}
              >
                {formatHours(dailyHours)}/{formatHours(cleaner.maxDailyHours)}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${dailyPct}%` }}
                className={`h-full rounded-full transition-all ${
                  dailyOver ? "bg-amber-500" : "bg-teal-600"
                }`}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[10px] leading-none">
              <span className="text-slate-500">Weekly</span>
              <span
                className={`tabular-nums font-medium ${
                  weeklyOver ? "text-amber-700" : "text-slate-700"
                }`}
              >
                {formatHours(weeklyHours)}/{formatHours(cleaner.maxWeeklyHours)}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${weeklyPct}%` }}
                className={`h-full rounded-full transition-all ${
                  weeklyOver ? "bg-amber-500" : "bg-emerald-600"
                }`}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex min-w-0 items-center gap-1 truncate text-[11px] text-slate-500">
            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
            <span className="truncate">{cleaner.homeArea}</span>
          </p>

          {isAbsent ? (
            <button
              type="button"
              onClick={() => onRequestMarkActive(cleaner)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
            >
              <UserCheck className="h-3 w-3" />
              Mark Active
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRequestMarkAbsent(cleaner)}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
            >
              <UserX className="h-3 w-3" />
              Mark Absent
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderTimelineTrack = (cleaner: Cleaner) => {
    const isAbsent = cleaner.status === "absent";
    const cleanerShifts = assignedShifts.filter(
      (shift) => shift.cleanerId === cleaner.id,
    );

    return (
      <div
        className={`relative min-h-[80px] w-full ${
          isAbsent ? "bg-rose-50/30" : "bg-white"
        }`}
      >
        {/* Vertical hourly gridlines */}
        {timelineAxis.hours.map((hour) => {
          const leftPct =
            ((hour * 60 - timelineAxis.startMinutes) /
              timelineAxis.totalMinutes) *
            100;
          return (
            <div
              key={hour}
              style={{ left: `${leftPct}%` }}
              className="pointer-events-none absolute top-0 bottom-0 border-l border-slate-100"
            />
          );
        })}

        {isAbsent ? (
          <div className="flex h-full min-h-[80px] items-center justify-center px-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/80 bg-rose-50/80 px-2.5 py-0.5 text-xs font-medium text-rose-700">
              <UserX className="h-3.5 w-3.5" />
              Marked Absent — Shifts moved to Unassigned
            </span>
          </div>
        ) : cleanerShifts.length === 0 ? (
          <div className="flex h-full min-h-[80px] items-center justify-center px-4">
            <span className="text-xs text-slate-400">
              No Shifts assigned today
            </span>
          </div>
        ) : (
          cleanerShifts.map((shift) => renderShiftBlock(shift, cleaner))
        )}
      </div>
    );
  };

  const selectedShiftCustomer = selectedAssignedShift
    ? getCustomerById(selectedAssignedShift.customerId)
    : undefined;
  const selectedShiftCleaner = selectedAssignedShift?.cleanerId
    ? state.cleaners.find((c) => c.id === selectedAssignedShift.cleanerId)
    : undefined;
  const selectedShiftFamiliarCount =
    selectedAssignedShift && selectedShiftCleaner
      ? getFamiliarVisitsCount(
          selectedAssignedShift.customerId,
          selectedShiftCleaner.id,
        )
      : 0;

  const activeAssignCustomer = activeAssignShift
    ? getCustomerById(activeAssignShift.customerId)
    : undefined;

  const hasActiveQueueItems =
    activeQueueTab === "unassigned"
      ? unassignedShifts.length > 0
      : cancelledShifts.length > 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-[1560px] space-y-3 px-4 py-4 sm:px-6 lg:px-8">
        {/* Top Header Bar */}
        <header className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">
                Daily Schedule
              </h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  {activeCleanersCount}/{state.cleaners.length} Active Cleaners
                </span>
                <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">
                  {assignedShifts.length} Assigned{" "}
                  {assignedShifts.length === 1 ? "Shift" : "Shifts"}
                </span>
                <button
                  type="button"
                  onClick={() => jumpToQueueTab("unassigned")}
                  className={`tabular-nums inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    unassignedShifts.length > 0
                      ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {unassignedShifts.length} Unassigned{" "}
                  {unassignedShifts.length === 1 ? "Shift" : "Shifts"}
                </button>
                <button
                  type="button"
                  onClick={() => jumpToQueueTab("cancelled")}
                  className={`tabular-nums inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${
                    cancelledShifts.length > 0
                      ? "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cancelledShifts.length} Cancelled{" "}
                  {cancelledShifts.length === 1 ? "Shift" : "Shifts"}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenNewShiftModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
              >
                <Plus className="h-3.5 w-3.5" />
                New Shift
              </button>
              <button
                type="button"
                onClick={onRequestResetDemo}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Demo
              </button>
            </div>
          </div>

          {showDemoTip && (
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-teal-200/80 bg-teal-50/50 px-3 py-1.5 text-xs text-slate-700">
              <div className="flex items-center gap-2">
                <Info className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                <span>
                  Demo tip: Try marking Aino Korhonen absent to see Familiar
                  Cleaner ranking, Overtime warnings, and zero-replacement
                  handling.
                </span>
              </div>
              <button
                type="button"
                onClick={onDismissDemoTip}
                aria-label="Dismiss demo tip"
                className="rounded p-0.5 text-slate-500 transition-colors hover:bg-teal-100/70 hover:text-slate-800"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </header>

        {/* Top Queue Panel (Unassigned & Cancelled Shifts) */}
        <section
          ref={queueSectionRef}
          aria-label="Shift queue"
          className="rounded-xl border border-slate-200 bg-white shadow-xs"
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-2 px-4 py-2 ${
              hasActiveQueueItems ? "border-b border-slate-200" : ""
            }`}
          >
            <div
              role="tablist"
              aria-label="Shift queue tabs"
              className="flex items-center gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeQueueTab === "unassigned"}
                onClick={() => setActiveQueueTab("unassigned")}
                className={`tabular-nums inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeQueueTab === "unassigned"
                    ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span>Unassigned Shifts ({unassignedShifts.length})</span>
                {unassignedShifts.length > 0 && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeQueueTab === "cancelled"}
                onClick={() => setActiveQueueTab("cancelled")}
                className={`tabular-nums inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  activeQueueTab === "cancelled"
                    ? "bg-rose-50 text-rose-800 ring-1 ring-rose-200"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span>Cancelled Shifts ({cancelledShifts.length})</span>
              </button>
            </div>

            {activeQueueTab === "unassigned" ? (
              unassignedShifts.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  All Shifts covered
                </span>
              ) : (
                <p className="text-xs text-slate-500">
                  Select <strong className="font-medium text-slate-700">Assign</strong>{" "}
                  to rank available Cleaners by Familiar Cleaner history and travel buffer.
                </p>
              )
            ) : cancelledShifts.length === 0 ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <Ban className="h-3.5 w-3.5 text-slate-400" />
                No cancelled Shifts · Terminal until Reset Demo
              </span>
            ) : (
              <p className="text-xs text-slate-500">
                Cancellation is terminal until Reset Demo.
              </p>
            )}
          </div>

          {hasActiveQueueItems && (
            <div className="p-3">
              {activeQueueTab === "unassigned" ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {unassignedShifts.map((shift) => {
                    const customer = getCustomerById(shift.customerId);
                    const durationHours = getShiftDurationHours(shift);
                    const isDrawerTarget = activeAssignShift?.id === shift.id;

                    return (
                      <div
                        key={shift.id}
                        className={`flex flex-col justify-between gap-2 rounded-lg border border-l-4 border-l-amber-400 bg-white p-2.5 shadow-xs transition-all ${
                          isDrawerTarget
                            ? "border-teal-600 ring-2 ring-teal-500/20"
                            : "border-slate-300 hover:border-slate-400"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="tabular-nums inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
                                <Clock className="h-3 w-3 text-slate-400" />
                                {shift.startTime}–{shift.endTime}
                              </span>
                              <span className="tabular-nums text-[11px] font-medium text-slate-500">
                                ({formatHours(durationHours)})
                              </span>
                            </div>
                            <h3 className="mt-1 truncate text-xs font-semibold text-slate-900">
                              {customer?.name ?? "Unknown Customer"}
                            </h3>
                            <p className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[11px] text-slate-500">
                              <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                              <span className="truncate">
                                {customer?.area ?? "Unknown Area"}
                              </span>
                            </p>
                          </div>

                          <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                            Unassigned
                          </span>
                        </div>

                        <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-1.5">
                          <button
                            type="button"
                            onClick={() => onRequestCancelShift(shift)}
                            className="rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => openAssignDrawer(shift)}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs transition-colors ${
                              isDrawerTarget
                                ? "bg-teal-700"
                                : "bg-teal-600 hover:bg-teal-700"
                            }`}
                          >
                            {isDrawerTarget ? "Assigning..." : "Assign"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {cancelledShifts.map((shift) => {
                    const customer = getCustomerById(shift.customerId);
                    const durationHours = getShiftDurationHours(shift);

                    return (
                      <div
                        key={shift.id}
                        className="flex items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2 text-slate-500"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="tabular-nums text-[11px] font-semibold text-slate-600">
                              {shift.startTime}–{shift.endTime}
                            </span>
                            <span className="tabular-nums text-[11px] text-slate-400">
                              ({formatHours(durationHours)})
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs font-medium text-slate-700 line-through decoration-slate-400">
                            {customer?.name ?? "Unknown Customer"}
                          </p>
                          <p className="inline-flex max-w-full items-center gap-1 truncate text-[11px] text-slate-500">
                            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                            <span className="truncate">
                              {customer?.area ?? "Unknown Area"}
                            </span>
                          </p>
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                          <Ban className="h-2.5 w-2.5" />
                          Cancelled
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Main Workspace: Timeline Grid Card */}
        <section
          aria-label="Cleaner timeline schedule"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
        >
          {/* Desktop Timeline Grid (>= 1024px) */}
          <div className="hidden overflow-x-auto lg:block">
            <div className="min-w-[960px]">
              {/* Axis Header Row */}
              <div className="grid grid-cols-[252px_1fr] border-b border-slate-200 bg-slate-50/80">
                <div className="sticky left-0 z-10 flex items-center justify-between border-r border-slate-200 bg-slate-50 px-3 py-1.5">
                  <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    Cleaners ({state.cleaners.length})
                  </span>
                  <span className="tabular-nums text-[11px] font-medium text-slate-400">
                    {formatHourLabel(timelineAxis.startHour)}–
                    {formatHourLabel(timelineAxis.endHour)}
                  </span>
                </div>
                <div className="relative h-8 bg-slate-50/80">
                  {timelineAxis.hours.map((hour, index) => {
                    const leftPct =
                      ((hour * 60 - timelineAxis.startMinutes) /
                        timelineAxis.totalMinutes) *
                      100;
                    const isFirst = index === 0;
                    const isLast = index === timelineAxis.hours.length - 1;

                    return (
                      <div
                        key={hour}
                        style={{ left: `${leftPct}%` }}
                        className="absolute top-0 bottom-0 flex items-center"
                      >
                        <div className="h-2 self-end border-l border-slate-300" />
                        <span
                          className={`tabular-nums text-[11px] font-medium text-slate-500 ${
                            isFirst
                              ? "translate-x-1.5"
                              : isLast
                                ? "-translate-x-[calc(100%+6px)]"
                                : "-translate-x-1/2"
                          }`}
                        >
                          {formatHourLabel(hour)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Cleaner Rows */}
              <div className="divide-y divide-slate-200">
                {state.cleaners.map((cleaner) => {
                  const isAbsent = cleaner.status === "absent";
                  return (
                    <div
                      key={cleaner.id}
                      className={`grid grid-cols-[252px_1fr] ${
                        isAbsent ? "bg-rose-50/30" : "bg-white"
                      }`}
                    >
                      <div
                        className={`sticky left-0 z-10 border-r border-slate-200 p-2.5 ${
                          isAbsent ? "bg-rose-50/40" : "bg-white"
                        }`}
                      >
                        {renderCleanerMeta(cleaner)}
                      </div>
                      {renderTimelineTrack(cleaner)}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Stacked Responsive Timeline (< 1024px) */}
          <div className="divide-y divide-slate-200 lg:hidden">
            {state.cleaners.map((cleaner) => {
              const isAbsent = cleaner.status === "absent";
              return (
                <div
                  key={cleaner.id}
                  className={isAbsent ? "bg-rose-50/30" : "bg-white"}
                >
                  <div className="border-b border-slate-100 p-2.5">
                    {renderCleanerMeta(cleaner)}
                  </div>
                  <div className="overflow-x-auto">
                    <div className="min-w-[680px]">
                      <div className="relative h-7 border-b border-slate-100 bg-slate-50/70">
                        {timelineAxis.hours.map((hour, index) => {
                          const leftPct =
                            ((hour * 60 - timelineAxis.startMinutes) /
                              timelineAxis.totalMinutes) *
                            100;
                          const isFirst = index === 0;
                          const isLast =
                            index === timelineAxis.hours.length - 1;
                          return (
                            <span
                              key={hour}
                              style={{ left: `${leftPct}%` }}
                              className={`tabular-nums absolute top-1.5 text-[10px] font-medium text-slate-400 ${
                                isFirst
                                  ? "translate-x-1.5"
                                  : isLast
                                    ? "-translate-x-[calc(100%+6px)]"
                                    : "-translate-x-1/2"
                              }`}
                            >
                              {formatHourLabel(hour)}
                            </span>
                          );
                        })}
                      </div>
                      {renderTimelineTrack(cleaner)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Assigned Shift Detail Footer Strip */}
          {selectedAssignedShift && (
            <div
              role="region"
              aria-label="Selected Shift details"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-teal-200 bg-teal-50/40 px-4 py-2.5"
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  Selected Shift
                </span>
                <span className="tabular-nums font-semibold text-slate-900">
                  {selectedAssignedShift.startTime}–
                  {selectedAssignedShift.endTime} (
                  {formatHours(getShiftDurationHours(selectedAssignedShift))})
                </span>
                <span className="font-semibold text-slate-900">
                  {selectedShiftCustomer?.name ?? "Unknown Customer"}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {selectedShiftCustomer?.area ?? "Unknown Area"}
                </span>
                {selectedShiftCleaner && (
                  <span className="text-slate-600">
                    Cleaner:{" "}
                    <strong className="font-semibold text-slate-900">
                      {selectedShiftCleaner.name}
                    </strong>
                  </span>
                )}
                {selectedShiftFamiliarCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                    <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                    Familiar Cleaner ({selectedShiftFamiliarCount} past{" "}
                    {selectedShiftFamiliarCount === 1 ? "visit" : "visits"})
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRequestUnassignShift(selectedAssignedShift)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <UserMinus className="h-3.5 w-3.5" />
                  Unassign
                </button>
                <button
                  type="button"
                  onClick={() => onRequestCancelShift(selectedAssignedShift)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Cancel Shift
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAssignedShiftId(null)}
                  aria-label="Close Shift details"
                  className="rounded-lg p-1 text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Slide-Over Assignment Drawer */}
      {activeAssignShift && (
        <div
          className="fixed inset-0 z-[45] flex justify-end bg-slate-950/20"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setAssignDrawerShiftId(null);
            }
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby={drawerHeadingId}
            className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold tracking-wide text-teal-700 uppercase">
                  Assign Shift
                </p>
                <h2
                  id={drawerHeadingId}
                  className="mt-0.5 text-lg font-semibold text-slate-900"
                >
                  {activeAssignCustomer?.name ?? "Unknown Customer"}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {activeAssignCustomer?.area ?? "Unknown Area"}
                  </span>
                  <span className="tabular-nums inline-flex items-center gap-1 font-medium text-slate-800">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    {activeAssignShift.startTime}–{activeAssignShift.endTime}
                  </span>
                  <span className="tabular-nums rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                    {formatHours(getShiftDurationHours(activeAssignShift))}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAssignDrawerShiftId(null)}
                aria-label="Close assignment drawer"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Available Cleaners ({drawerCandidates.available.length})
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Ranked by Familiar Cleaner &amp; fit
                  </span>
                </div>

                {drawerCandidates.available.length === 0 ? (
                  <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50/70 p-5 text-center">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-700">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <h4 className="mt-3 text-sm font-semibold text-slate-900">
                      No available Cleaner found
                    </h4>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      No active Cleaner can take this Shift without a time
                      overlap or travel buffer conflict.
                    </p>
                    <button
                      type="button"
                      onClick={() => onRequestCancelShift(activeAssignShift)}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-rose-700"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Cancel Shift
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-3">
                    {drawerCandidates.available.map((candidate, index) => {
                      const rank = index + 1;
                      const isFamiliar = candidate.previousVisitsCount > 0;
                      const currentDaily = candidate.scheduledDailyHours;
                      const currentWeekly = getCleanerWeeklyHours(
                        candidate.cleaner,
                        state.shifts,
                      );
                      const dailyOver =
                        candidate.projectedDailyHours >
                        candidate.cleaner.maxDailyHours;
                      const weeklyOver =
                        candidate.projectedWeeklyHours >
                        candidate.cleaner.maxWeeklyHours;
                      const impact = drawerCandidateImpacts.get(
                        candidate.cleaner.id,
                      );
                      const impactKey = `${activeAssignShift.id}:${candidate.cleaner.id}`;

                      return (
                        <div
                          key={candidate.cleaner.id}
                          className={`rounded-xl border p-4 transition-colors ${
                            candidate.isOvertime
                              ? "border-amber-300 bg-amber-50/50"
                              : "border-slate-200 bg-white hover:border-teal-300"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="tabular-nums inline-flex h-5 items-center rounded bg-slate-900 px-1.5 text-[11px] font-semibold text-white">
                                  #{rank}
                                </span>
                                <span className="text-sm font-semibold text-slate-900">
                                  {candidate.cleaner.name}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                                  <MapPin className="h-3 w-3 text-slate-400" />
                                  {candidate.cleaner.homeArea}
                                </span>
                              </div>

                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {isFamiliar ? (
                                  <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                                    <Star className="h-3 w-3 fill-emerald-600 text-emerald-600" />
                                    {candidate.previousVisitsCount} past{" "}
                                    {candidate.previousVisitsCount === 1
                                      ? "visit"
                                      : "visits"}
                                  </span>
                                ) : (
                                  <span className="tabular-nums inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                    New / 0 past visits
                                  </span>
                                )}

                                <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                  <Clock className="h-3 w-3 text-slate-400" />
                                  {candidate.travelMinutes} min travel
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                onAssignShift(activeAssignShift, candidate)
                              }
                              className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors ${
                                candidate.isOvertime
                                  ? "bg-amber-600 text-white hover:bg-amber-700"
                                  : "bg-teal-600 text-white hover:bg-teal-700"
                              }`}
                            >
                              Assign
                            </button>
                          </div>

                          <div className="tabular-nums mt-3 grid grid-cols-1 gap-2 border-t border-slate-200/70 pt-2.5 text-xs sm:grid-cols-2">
                            <div className="rounded-md bg-slate-50 px-2.5 py-1.5 text-slate-600">
                              <span className="text-slate-500">Today: </span>
                              <span className="text-slate-700">
                                {formatHours(currentDaily)}
                              </span>
                              <span className="text-slate-400"> → </span>
                              <span
                                className={
                                  dailyOver
                                    ? "text-amber-700 font-semibold"
                                    : "font-semibold text-slate-800"
                                }
                              >
                                {formatHours(candidate.projectedDailyHours)}
                              </span>
                              <span className="text-slate-500">
                                {" "}
                                / {formatHours(candidate.cleaner.maxDailyHours)}
                              </span>
                            </div>
                            <div className="rounded-md bg-slate-50 px-2.5 py-1.5 text-slate-600">
                              <span className="text-slate-500">Week: </span>
                              <span className="text-slate-700">
                                {formatHours(currentWeekly)}
                              </span>
                              <span className="text-slate-400"> → </span>
                              <span
                                className={
                                  weeklyOver
                                    ? "text-amber-700 font-semibold"
                                    : "font-semibold text-slate-800"
                                }
                              >
                                {formatHours(candidate.projectedWeeklyHours)}
                              </span>
                              <span className="text-slate-500">
                                {" "}
                                / {formatHours(candidate.cleaner.maxWeeklyHours)}
                              </span>
                            </div>
                          </div>

                          {candidate.isOvertime && (
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-100/70 px-3 py-1.5 text-xs text-amber-900">
                              <span className="inline-flex items-center gap-1.5 font-semibold">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
                                {formatOvertimeReason(candidate.overtimeReason)}
                              </span>
                              <span className="text-[11px] font-medium text-amber-800">
                                Cleaner consent required
                              </span>
                            </div>
                          )}

                          {impact && (
                            <CandidateImpactNotice
                              impact={impact}
                              isExpanded={Boolean(expandedImpactKeys[impactKey])}
                              onToggle={() => toggleImpactDetails(impactKey)}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Collapsible Unavailable Cleaners Section */}
              {drawerCandidates.unavailable.length > 0 && (
                <div className="border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    aria-expanded={showUnavailable}
                    onClick={() => setShowUnavailable((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
                  >
                    <span className="tabular-nums">
                      Unavailable ({drawerCandidates.unavailable.length})
                    </span>
                    {showUnavailable ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                  </button>

                  {showUnavailable && (
                    <div className="mt-2 space-y-2">
                      {drawerCandidates.unavailable.map((candidate) => (
                        <div
                          key={candidate.cleaner.id}
                          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-700">
                              {candidate.cleaner.name}
                            </p>
                            <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <MapPin className="h-3 w-3" />
                              {candidate.cleaner.homeArea}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                              candidate.unavailableReason === "absent"
                                ? "border-rose-200 bg-rose-50 text-rose-700"
                                : "border-slate-200 bg-white text-slate-600"
                            }`}
                          >
                            {formatUnavailableReason(
                              candidate.unavailableReason,
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
