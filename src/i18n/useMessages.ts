import { en, type Messages } from "./en";

/**
 * Returns the active UI dictionary. English only for now; the localization
 * ticket replaces this with a context-backed EN/FI lookup without changing
 * call sites.
 */
export function useMessages(): Messages {
  return en;
}
