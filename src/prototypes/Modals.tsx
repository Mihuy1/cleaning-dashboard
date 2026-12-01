import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { AlertTriangle, Plus, X } from "lucide-react";
import {
  CUSTOMERS,
  isValidTimeString,
  parseTimeToMinutes,
  type CreateShiftInput,
} from "../data";

export interface ConfirmDialogProps {
  title: string;
  description: ReactNode;
  confirmLabel: string;
  tone: "danger" | "warning" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
  cancelLabel?: string;
}

const TONE_STYLES: Record<
  ConfirmDialogProps["tone"],
  {
    iconBg: string;
    iconColor: string;
    confirmButton: string;
  }
> = {
  danger: {
    iconBg: "bg-red-100",
    iconColor: "text-red-700",
    confirmButton:
      "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
  },
  warning: {
    iconBg: "bg-amber-100",
    iconColor: "text-amber-700",
    confirmButton:
      "bg-amber-600 text-white hover:bg-amber-700 focus-visible:outline-amber-600",
  },
  primary: {
    iconBg: "bg-slate-100",
    iconColor: "text-slate-700",
    confirmButton:
      "bg-slate-900 text-white hover:bg-slate-800 focus-visible:outline-slate-900",
  },
};

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  tone,
  onConfirm,
  onCancel,
  cancelLabel = "Cancel",
}: ConfirmDialogProps) {
  const titleId = useId();
  const styles = TONE_STYLES[tone];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${styles.iconBg} ${styles.iconColor}`}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id={titleId}
                className="text-base font-semibold text-slate-900"
              >
                {title}
              </h2>
              <div className="mt-2 text-sm leading-relaxed text-slate-600">
                {description}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${styles.confirmButton}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface NewShiftModalProps {
  onSubmit: (input: CreateShiftInput) => void;
  onCancel: () => void;
}

export function NewShiftModal({ onSubmit, onCancel }: NewShiftModalProps) {
  const titleId = useId();
  const customerFieldId = useId();
  const startFieldId = useId();
  const endFieldId = useId();

  const [customerId, setCustomerId] = useState<string>(
    CUSTOMERS[0]?.id ?? "",
  );
  const [startTime, setStartTime] = useState<string>("13:00");
  const [endTime, setEndTime] = useState<string>("15:00");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  const validateTimes = (nextStart: string, nextEnd: string): string | null => {
    if (!isValidTimeString(nextStart)) {
      return "Enter a valid start time in 24-hour HH:MM format.";
    }
    if (!isValidTimeString(nextEnd)) {
      return "Enter a valid end time in 24-hour HH:MM format.";
    }
    if (parseTimeToMinutes(nextStart) >= parseTimeToMinutes(nextEnd)) {
      return "Shift end time must be later than start time.";
    }
    return null;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customerId) {
      setError("Select a Customer for this Shift.");
      return;
    }
    const validationError = validateTimes(startTime, endTime);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    onSubmit({
      customerId,
      startTime,
      endTime,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
              <Plus className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id={titleId}
                className="text-base font-semibold text-slate-900"
              >
                New Shift
              </h2>
              <p className="text-xs text-slate-500">
                Creates an Unassigned Shift for today.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor={customerFieldId}
              className="block text-xs font-medium text-slate-700"
            >
              Customer
            </label>
            <select
              id={customerFieldId}
              value={customerId}
              onChange={(event) => {
                setCustomerId(event.target.value);
                if (error) setError(null);
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
            >
              {CUSTOMERS.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} — {customer.area}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={startFieldId}
                className="block text-xs font-medium text-slate-700"
              >
                Start time
              </label>
              <input
                id={startFieldId}
                type="time"
                value={startTime}
                onChange={(event) => {
                  const nextStart = event.target.value;
                  setStartTime(nextStart);
                  if (error) {
                    setError(validateTimes(nextStart, endTime));
                  }
                }}
                className="tabular-nums mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor={endFieldId}
                className="block text-xs font-medium text-slate-700"
              >
                End time
              </label>
              <input
                id={endFieldId}
                type="time"
                value={endTime}
                onChange={(event) => {
                  const nextEnd = event.target.value;
                  setEndTime(nextEnd);
                  if (error) {
                    setError(validateTimes(startTime, nextEnd));
                  }
                }}
                className="tabular-nums mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
            >
              Create Shift
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
