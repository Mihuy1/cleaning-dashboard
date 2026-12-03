import { Info, X } from "lucide-react";
import { useMessages } from "../../i18n/useMessages";

interface DemoTipBannerProps {
  onDismiss: () => void;
}

/** Subtle one-line tip pointing evaluators at the crafted absence scenario. */
export function DemoTipBanner({ onDismiss }: DemoTipBannerProps) {
  const t = useMessages();
  return (
    <aside
      aria-label={t.demoTip.label}
      className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-accent-200/80 bg-accent-50/50 px-3 py-1.5 text-xs text-fg-secondary"
    >
      <div className="flex items-center gap-2">
        <Info aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-accent-600" />
        <p className="m-0">{t.demoTip.text}</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t.demoTip.dismiss}
        className="rounded p-0.5 text-fg-muted transition-colors hover:bg-accent-100/70 hover:text-fg-soft"
      >
        <X aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </aside>
  );
}
