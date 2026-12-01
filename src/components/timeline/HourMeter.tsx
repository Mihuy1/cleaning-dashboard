import { formatHours } from "../../lib/format";
import { useMessages } from "../../i18n/useMessages";

interface HourMeterProps {
  /** Accessible group name, e.g. "Daily hours". */
  label: string;
  /** Short visible caption, e.g. "Daily". */
  caption: string;
  worked: number;
  cap: number;
  /** Bar colour while within the cap. */
  barClassName: string;
}

/** `worked / cap` readout with a progress bar that turns amber over the cap. */
export function HourMeter({
  label,
  caption,
  worked,
  cap,
  barClassName,
}: HourMeterProps) {
  const t = useMessages();
  const isOverCap = worked > cap;
  const percent = cap > 0 ? Math.max(0, Math.min(100, (worked / cap) * 100)) : 100;

  return (
    <div role="group" aria-label={label}>
      <div className="flex items-center justify-between text-[10px] leading-none">
        <span className="text-slate-500">{caption}</span>
        <span
          className={`tabular-nums font-medium ${
            isOverCap ? "text-amber-700" : "text-slate-700"
          }`}
        >
          {formatHours(worked)} / {formatHours(cap)}
          {isOverCap && <span className="sr-only"> ({t.timeline.overCap})</span>}
        </span>
      </div>
      <div
        aria-hidden="true"
        className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-100"
      >
        <div
          style={{ width: `${percent}%` }}
          className={`h-full rounded-full transition-all ${
            isOverCap ? "bg-amber-500" : barClassName
          }`}
        />
      </div>
    </div>
  );
}
