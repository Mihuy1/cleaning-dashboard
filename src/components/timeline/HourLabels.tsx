import { useFormat } from "../../i18n/useMessages";
import { axisPercent, type TimelineAxis } from "./timelineAxis";

interface HourLabelsProps {
  axis: TimelineAxis;
  label?: string;
  className?: string;
}

/**
 * Hour tick labels positioned along the axis. When `label` is omitted the
 * labels are decorative (aria-hidden), e.g. the per-row copy shown on narrow
 * viewports.
 */
export function HourLabels({ axis, label, className = "" }: HourLabelsProps) {
  const f = useFormat();
  const lastIndex = axis.hours.length - 1;
  return (
    <ol
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`relative m-0 list-none p-0 ${className}`}
    >
      {axis.hours.map((hour, index) => (
        <li
          key={hour}
          style={{ left: `${axisPercent(axis, hour * 60)}%` }}
          className="absolute top-0 bottom-0 flex items-center"
        >
          <span aria-hidden="true" className="h-2 self-end border-l border-slate-300" />
          <span
            className={`tabular-nums text-[11px] font-medium text-slate-500 ${
              index === 0
                ? "translate-x-1.5"
                : index === lastIndex
                  ? "-translate-x-[calc(100%+6px)]"
                  : "-translate-x-1/2"
            }`}
          >
            {f.hourLabel(hour)}
          </span>
        </li>
      ))}
    </ol>
  );
}
