import { useId, useRef, type ReactNode } from "react";
import { AlertTriangle, Info, X } from "lucide-react";
import { useMessages } from "../../i18n/useMessages";
import { useModalDialog } from "./useModalDialog";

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
    icon: "bg-accent-50 text-accent-700",
    confirmButton:
      "bg-teal-600 text-white hover:bg-teal-700 focus-visible:outline-teal-600",
  },
  warning: {
    icon: "bg-warning-100 text-warning-700",
    confirmButton:
      "bg-amber-600 text-white hover:bg-amber-700 focus-visible:outline-amber-600",
  },
  danger: {
    icon: "bg-danger-100 text-danger-700",
    confirmButton:
      "bg-rose-600 text-white hover:bg-rose-700 focus-visible:outline-rose-600",
  },
};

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
  const dismissRef = useRef<HTMLButtonElement>(null);
  const styles = TONE_STYLES[tone];
  const Icon = tone === "primary" ? Info : AlertTriangle;
  const { panelRef, panelProps, backdropProps } =
    useModalDialog<HTMLDivElement>({
      onDismiss: onCancel,
      initialFocusRef: dismissRef,
    });

  return (
    <div
      data-testid="confirm-dialog-backdrop"
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/40 p-4 dark:bg-black/60 pb-[20vh]"
      {...backdropProps}
    >
      <div
        ref={panelRef}
        {...panelProps}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="my-auto w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-xl focus:outline-none"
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
              <h2
                id={titleId}
                className="text-base font-semibold text-fg"
              >
                {title}
              </h2>
              <div
                id={descriptionId}
                className="mt-2 flex flex-col gap-3 text-sm leading-relaxed text-fg-tertiary"
              >
                {description}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={t.dialog.close}
            className="rounded-md p-1 text-fg-faint transition-colors hover:bg-surface-strong hover:text-fg-tertiary"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            ref={dismissRef}
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-sm font-medium text-fg-secondary transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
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
