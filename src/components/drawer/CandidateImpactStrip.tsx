import { useId, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronRight, Info } from "lucide-react";
import type {
  CandidateImpactSummary,
  ImpactSeverity,
  ShiftImpactItem,
} from "../../data";
import type { Messages } from "../../i18n/en";
import { useFormat, useMessages } from "../../i18n/useMessages";
import type { Formatter } from "../../lib/format";

const SEVERITY_STYLES: Record<
  ImpactSeverity,
  { container: string; icon: string; toggle: string; divider: string; dot: string; after: string }
> = {
  critical: {
    container: "border-danger-200 bg-danger-50 text-danger-800",
    icon: "text-danger-600",
    toggle: "text-danger-800 hover:bg-danger-100/80",
    divider: "border-danger-200/80",
    dot: "bg-danger-500",
    after: "text-danger-800",
  },
  warning: {
    container: "border-warning-200 bg-warning-50 text-warning-900",
    icon: "text-warning-700",
    toggle: "text-warning-900 hover:bg-warning-100/80",
    divider: "border-warning-200/80",
    dot: "bg-warning-500",
    after: "text-warning-900",
  },
  caution: {
    container: "border-caution-200 bg-caution-50 text-caution-900",
    icon: "text-caution-700",
    toggle: "text-caution-900 hover:bg-caution-100/80",
    divider: "border-caution-200/80",
    dot: "bg-caution-500",
    after: "text-caution-900",
  },
};

interface ImpactCopy {
  headline: string;
  before: string;
  after: string;
}

/** Builds localized copy for one affected Shift from structured impact data. */
function describeImpact(
  item: ShiftImpactItem,
  t: Messages,
  f: Formatter,
): ImpactCopy {
  const { headline, value } = t.impact;
  const shift = t.impact.shiftLabel(
    f.timeRange(item.shift.startTime, item.shift.endTime),
    item.customer?.name ?? t.timeline.unknownCustomer,
  );

  switch (item.kind) {
    case "no_candidates":
      return {
        headline: headline.noCandidates(shift),
        before: value.availableCleaners(item.availableBefore),
        after: value.availableCleaners(item.availableAfter),
      };
    case "forces_overtime":
      return {
        headline: headline.forcesOvertime(shift),
        before: value.nonOvertimeCleaners(item.nonOvertimeBefore),
        after: value.overtimeOnly(item.overtimeOnlyAfter),
      };
    case "increases_overtime":
      return {
        headline: headline.increasesOvertime(f.hours(item.addedOvertimeHours), shift),
        before: value.cleanerOvertime(
          item.before.cleanerName,
          f.hours(item.before.overtimeHours),
        ),
        after: value.cleanerOvertime(
          item.after.cleanerName,
          f.hours(item.after.overtimeHours),
        ),
      };
    case "loses_familiar":
      if (item.scope === "non_overtime") {
        return {
          headline: headline.familiarNeedsOvertime(item.before.cleanerName, shift),
          before: value.familiarCleanerNoOvertime(
            item.before.cleanerName,
            item.before.previousVisitsCount,
          ),
          after: item.after
            ? value.familiarCleanerNoOvertime(
                item.after.cleanerName,
                item.after.previousVisitsCount,
              )
            : value.noNonOvertimeFamiliarLeft,
        };
      }
      return {
        headline: item.after
          ? headline.losesBestFamiliar(shift)
          : headline.noFamiliarLeft(shift),
        before: value.familiarCleaner(
          item.before.cleanerName,
          item.before.previousVisitsCount,
        ),
        after: item.after
          ? value.familiarCleaner(item.after.cleanerName, item.after.previousVisitsCount)
          : value.noFamiliarLeft,
      };
  }
}

export interface CandidateImpactStripProps {
  cleanerName: string;
  impact: CandidateImpactSummary;
}

/**
 * Compact 1-line downstream impact warning for a candidate Cleaner, colored by
 * the worst severity, with an expandable per-Shift `Before → After` list.
 * Renders nothing when the candidate degrades no other Unassigned Shift.
 */
export function CandidateImpactStrip({ cleanerName, impact }: CandidateImpactStripProps) {
  const t = useMessages();
  const f = useFormat();
  const detailsId = useId();
  const [expanded, setExpanded] = useState(false);

  if (impact.impacts.length === 0 || impact.worstSeverity === null) {
    return null;
  }

  const severity = impact.worstSeverity;
  const styles = SEVERITY_STYLES[severity];
  const Icon = severity === "caution" ? Info : AlertTriangle;
  const extra = impact.impacts.length - 1;
  const headline = describeImpact(impact.impacts[0], t, f).headline;
  const fullHeadline = extra > 0 ? `${headline} ${t.impact.moreShifts(extra)}` : headline;

  return (
    <div
      role="group"
      aria-label={t.impact.label(cleanerName)}
      className={`mt-2.5 rounded-lg border px-3 py-2 text-xs ${styles.container}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 flex min-w-0 items-center gap-1.5">
          <Icon aria-hidden="true" className={`h-3.5 w-3.5 shrink-0 ${styles.icon}`} />
          <span className="sr-only">{t.impact.severity[severity]}: </span>
          <span className="tabular-nums truncate font-medium" title={fullHeadline}>
            {fullHeadline}
          </span>
        </p>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={detailsId}
          onClick={() => setExpanded((value) => !value)}
          className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-2xs font-semibold transition-colors ${styles.toggle}`}
        >
          {expanded ? t.impact.hide : t.impact.details}
          {expanded ? (
            <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {expanded && (
        <ul
          id={detailsId}
          aria-label={t.impact.affectedShifts}
          className={`m-0 mt-2 list-none space-y-1.5 border-t p-0 pt-2 ${styles.divider}`}
        >
          {impact.impacts.map((item) => {
            const copy = describeImpact(item, t, f);
            const itemStyles = SEVERITY_STYLES[item.severity];
            return (
              <li
                key={item.shift.id}
                className="rounded-md bg-surface/80 px-2.5 py-1.5 text-2xs text-fg-secondary"
              >
                <p className="m-0 flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${itemStyles.dot}`}
                  />
                  <span className="sr-only">{t.impact.severity[item.severity]}: </span>
                  <span className="tabular-nums font-semibold text-fg">
                    {t.impact.shiftDetails(
                      f.timeRange(item.shift.startTime, item.shift.endTime),
                      item.customer?.name ?? t.timeline.unknownCustomer,
                      item.customer?.area ?? t.timeline.unknownArea,
                    )}
                  </span>
                </p>
                <p className="m-0 mt-0.5 pl-3 text-fg-tertiary">{copy.headline}</p>
                <p className="m-0 mt-0.5 pl-3 tabular-nums text-fg-tertiary">
                  <span>
                    {t.impact.before}: {copy.before}
                  </span>
                  <span className="text-fg-faint"> → </span>
                  <span className={`font-medium ${itemStyles.after}`}>
                    {t.impact.after}: {copy.after}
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
