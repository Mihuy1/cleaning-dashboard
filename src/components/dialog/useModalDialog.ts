import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type RefObject,
} from "react";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalDialogOptions {
  /** Called on Escape and on a backdrop click. */
  onDismiss: () => void;
  /** Element focused when the dialog opens. */
  initialFocusRef: RefObject<HTMLElement | null>;
}

/**
 * Shared modal behavior for the confirmation dialog, the New Shift modal,
 * and the Assignment Drawer:
 *
 * - moves focus to `initialFocusRef` on open and back to the trigger on close
 *   (the trigger is captured during the first render, before the page behind
 *   the dialog is made inert, which can blur it);
 * - Escape dismisses and Tab / Shift+Tab are trapped inside the panel;
 * - a backdrop click dismisses only when the press both started and ended on
 *   the backdrop, so a drag released outside the panel does not, and focus
 *   can return to the trigger after the browser's own mousedown focus change.
 *
 * Spread `panelProps` on the dialog panel (with `ref={panelRef}`) and
 * `backdropProps` on the backdrop wrapping it.
 */
export function useModalDialog<T extends HTMLElement>({
  onDismiss,
  initialFocusRef,
}: ModalDialogOptions) {
  const panelRef = useRef<T>(null);
  const backdropPressed = useRef(false);
  const [trigger] = useState(() =>
    document.activeElement instanceof HTMLElement ? document.activeElement : null,
  );

  useEffect(() => {
    initialFocusRef.current?.focus();
    return () => {
      if (trigger?.isConnected) {
        trigger.focus();
      }
    };
  }, [trigger, initialFocusRef]);

  const onKeyDown = (event: KeyboardEvent<T>) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onDismiss();
      return;
    }
    const panel = panelRef.current;
    if (event.key !== "Tab" || !panel) {
      return;
    }
    const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) {
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const backdropProps = {
    onMouseDown: (event: MouseEvent<HTMLElement>) => {
      backdropPressed.current = event.target === event.currentTarget;
    },
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (backdropPressed.current && event.target === event.currentTarget) {
        onDismiss();
      }
      backdropPressed.current = false;
    },
  };

  return {
    panelRef,
    panelProps: { tabIndex: -1, onKeyDown },
    backdropProps,
  };
}
