import { useId, useState } from "react";
import { ChevronDown, ChevronRight, MapPin } from "lucide-react";
import type { CandidateEvaluation } from "../../data";
import { useMessages } from "../../i18n/useMessages";

/** Collapsed-by-default, muted list of ineligible Cleaners with their reasons. */
export function UnavailableCandidates({
  candidates,
}: {
  candidates: readonly CandidateEvaluation[];
}) {
  const t = useMessages();
  const listId = useId();
  const [expanded, setExpanded] = useState(false);

  if (candidates.length === 0) {
    return null;
  }

  const Chevron = expanded ? ChevronDown : ChevronRight;

  return (
    <section className="border-t border-line pt-4">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg-secondary"
      >
        <span className="tabular-nums">
          {t.drawer.unavailableToggle(candidates.length)}
        </span>
        <Chevron aria-hidden="true" className="h-4 w-4 text-fg-faint" />
      </button>

      {expanded && (
        <ul
          id={listId}
          aria-label={t.drawer.unavailableList}
          className="m-0 mt-2 list-none space-y-2 p-0"
        >
          {candidates.map((candidate) => (
            <li
              key={candidate.cleaner.id}
              aria-label={candidate.cleaner.name}
              className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface-muted/80 px-3.5 py-2.5 text-xs"
            >
              <div className="min-w-0">
                <p className="m-0 truncate font-medium text-fg-secondary">
                  {candidate.cleaner.name}
                </p>
                <p className="m-0 mt-0.5 flex items-center gap-1 text-2xs text-fg-faint">
                  <MapPin aria-hidden="true" className="h-3 w-3" />
                  <span className="sr-only">{t.drawer.homeArea}: </span>
                  {candidate.cleaner.homeArea}
                </p>
              </div>
              {candidate.unavailableReason && (
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-2xs font-medium ${
                    candidate.unavailableReason === "absent"
                      ? "border-danger-200 bg-danger-50 text-danger-700"
                      : "border-line bg-surface text-fg-tertiary"
                  }`}
                >
                  {t.drawer.unavailableReason[candidate.unavailableReason]}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
