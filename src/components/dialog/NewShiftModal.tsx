import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Plus, X } from "lucide-react";
import {
  CUSTOMERS,
  isValidTimeString,
  parseTimeToMinutes,
  type CreateShiftInput,
} from "../../data";
import { useLocale } from "../../i18n/useMessages";

export interface NewShiftModalProps {
  /** Called with validated input; the caller creates the Shift and closes the modal. */
  onSubmit: (input: CreateShiftInput) => void;
  onCancel: () => void;
}

type TimeError = "startInvalid" | "endInvalid" | "endNotAfterStart";

const DEFAULT_START_TIME = "13:00";
const DEFAULT_END_TIME = "15:00";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const FIELD_CLASS =
  "mt-1.5 w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-2 focus:outline-offset-0 focus:outline-teal-600";

/** Validates a Shift's time window: strict `HH:MM` and `startTime < endTime`. */
function validateTimes(startTime: string, endTime: string): TimeError | null {
  if (!isValidTimeString(startTime)) {
    return "startInvalid";
  }
  if (!isValidTimeString(endTime)) {
    return "endInvalid";
  }
  if (parseTimeToMinutes(startTime) >= parseTimeToMinutes(endTime)) {
    return "endNotAfterStart";
  }
  return null;
}

/**
 * Compact modal for creating an Unassigned Shift for an existing Customer.
 * Follows the same accessibility conventions as `ConfirmDialog`: labelled
 * `role="dialog"`, Escape / backdrop / Cancel dismiss without side effects,
 * Tab trapped inside, and focus returned to the trigger on close.
 */
export function NewShiftModal({ onSubmit, onCancel }: NewShiftModalProps) {
  const { messages: t, format: f, clockFormat } = useLocale();
  const titleId = useId();
  const hintId = useId();
  const descriptionId = useId();
  const errorId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const customerRef = useRef<HTMLSelectElement>(null);
  const backdropPressed = useRef(false);

  const [customerId, setCustomerId] = useState<string>(CUSTOMERS[0]?.id ?? "");
  const [startTime, setStartTime] = useState(DEFAULT_START_TIME);
  const [endTime, setEndTime] = useState(DEFAULT_END_TIME);
  const [error, setError] = useState<TimeError | null>(null);

  // Captured during the first render, before the page behind the modal is
  // made inert (which can blur the trigger).
  const [trigger] = useState(() =>
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );

  useEffect(() => {
    customerRef.current?.focus();
    return () => {
      if (trigger?.isConnected) {
        trigger.focus();
      }
    };
  }, [trigger]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onCancel();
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateTimes(startTime, endTime);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onSubmit({ customerId, startTime: startTime.trim(), endTime: endTime.trim() });
  };

  // Once an error is showing, re-validate as the supervisor corrects it.
  const changeStart = (next: string) => {
    setStartTime(next);
    if (error) {
      setError(validateTimes(next, endTime));
    }
  };
  const changeEnd = (next: string) => {
    setEndTime(next);
    if (error) {
      setError(validateTimes(startTime, next));
    }
  };

  const startInvalid = error === "startInvalid";
  const endInvalid = error === "endInvalid" || error === "endNotAfterStart";
  // Times are always typed in 24-hour HH:MM; in 12h mode a hint explains that.
  const showHint = clockFormat === "12h";
  const describedBy = (invalid: boolean) =>
    [invalid ? errorId : null, showHint ? hintId : null]
      .filter(Boolean)
      .join(" ") || undefined;
  const fieldClass = (invalid: boolean) =>
    `${FIELD_CLASS} ${invalid ? "border-rose-400" : "border-slate-300"}`;

  return (
    <div
      data-testid="new-shift-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      onMouseDown={(event) => {
        backdropPressed.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Only a press that started and ended on the backdrop dismisses, so a
        // text-selection drag released outside the panel does not. Dismissing
        // on click (not mousedown) also lets focus return to the trigger
        // after the browser's own mousedown focus change.
        if (backdropPressed.current && event.target === event.currentTarget) {
          onCancel();
        }
        backdropPressed.current = false;
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl focus:outline-none"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700"
            >
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <h2 id={titleId} className="text-base font-semibold text-slate-900">
                {t.newShift.title}
              </h2>
              <p id={descriptionId} className="text-xs text-slate-500">
                {t.newShift.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.dialog.close}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          <div>
            <label
              htmlFor={`${titleId}-customer`}
              className="block text-xs font-medium text-slate-700"
            >
              {t.newShift.customer}
            </label>
            <select
              ref={customerRef}
              id={`${titleId}-customer`}
              value={customerId}
              onChange={(event) => setCustomerId(event.target.value)}
              className={fieldClass(false)}
            >
              {CUSTOMERS.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {t.newShift.customerOption(customer.name, customer.area)}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`${titleId}-start`}
                className="block text-xs font-medium text-slate-700"
              >
                {t.newShift.startTime}
              </label>
              <input
                id={`${titleId}-start`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={t.newShift.timePlaceholder}
                value={startTime}
                aria-invalid={startInvalid}
                aria-describedby={describedBy(startInvalid)}
                onChange={(event) => changeStart(event.target.value)}
                className={`tabular-nums ${fieldClass(startInvalid)}`}
              />
            </div>
            <div>
              <label
                htmlFor={`${titleId}-end`}
                className="block text-xs font-medium text-slate-700"
              >
                {t.newShift.endTime}
              </label>
              <input
                id={`${titleId}-end`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={t.newShift.timePlaceholder}
                value={endTime}
                aria-invalid={endInvalid}
                aria-describedby={describedBy(endInvalid)}
                onChange={(event) => changeEnd(event.target.value)}
                className={`tabular-nums ${fieldClass(endInvalid)}`}
              />
            </div>
          </div>

          {showHint && (
            <p id={hintId} className="-mt-2 text-[11px] text-slate-500">
              {t.newShift.timeHint(DEFAULT_START_TIME, f.time(DEFAULT_START_TIME))}
            </p>
          )}

          {error && (
            <p
              id={errorId}
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {t.newShift.errors[error]}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              {t.dialog.dismiss}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
            >
              {t.newShift.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
