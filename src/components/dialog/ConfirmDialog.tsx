import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AlertTriangle, Info, X } from "lucide-react";
import { useMessages } from "../../i18n/useMessages";

export type ConfirmTone = "primary" | "warning" | "danger";

export interface ConfirmDialogProps {
  title: string;
  /** Body copy; rendered as the dialog's accessible description. */
  description: ReactNode;
  confirmLabel: string;
  /** Label of the dismiss button; defaults to the generic "Cancel". */
  dismissLabel?: string;
  tone: ConfirmTone;
  onConfirm: () => void;
  onCancel: () => void;
}

const TONE_STYLES: Record<
  ConfirmTone,
  { icon: string; confirmButton: string }
> = {
  primary: {
    icon: "bg-teal-50 text-teal-700",
    confirmButton:
      "bg-teal-600 text-white hover:bg-teal-700 focus-visible:outline-teal-600",
  },
  warning: {
    icon: "bg-amber-100 text-amber-700",
    confirmButton:
      "bg-amber-600 text-white hover:bg-amber-700 focus-visible:outline-amber-600",
  },
  danger: {
    icon: "bg-rose-100 text-rose-700",
    confirmButton:
      "bg-rose-600 text-white hover:bg-rose-700 focus-visible:outline-rose-600",
  },
};

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal confirmation guarding high-impact schedule changes.
 *
 * - `role="dialog"` + `aria-modal`, labelled by its title and described by its body.
 * - Escape, the close button, the dismiss button, and a backdrop click all cancel.
 * - Initial focus lands on the least destructive action (dismiss); Tab is
 *   trapped inside the dialog; focus returns to the trigger when it closes.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  dismissLabel,
  tone,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const t = useMessages();
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const dismissRef = useRef<HTMLButtonElement>(null);
  const styles = TONE_STYLES[tone];
  const Icon = tone === "primary" ? Info : AlertTriangle;

  // Captured during the first render, before the page behind the dialog is
  // made inert (which can blur the trigger).
  const [trigger] = useState(() =>
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );

  useEffect(() => {
    dismissRef.current?.focus();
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

  return (
    <div
      data-testid="confirm-dialog-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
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
          <div className="flex min-w-0 items-start gap-3">
            <div
              aria-hidden="true"
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${styles.icon}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold text-slate-900">
                {title}
              </h2>
              <div
                id={descriptionId}
                className="mt-2 space-y-2 text-sm leading-relaxed text-slate-600"
              >
                {description}
              </div>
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

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            ref={dismissRef}
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
          >
            {dismissLabel ?? t.dialog.dismiss}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-lg px-3.5 py-2 text-sm font-semibold shadow-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${styles.confirmButton}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
