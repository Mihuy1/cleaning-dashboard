import { useContext } from "react";
import type { Formatter } from "../lib/format";
import { LocaleContext, type LocaleContextValue } from "./context";
import type { Messages } from "./en";

/** Returns the active UI dictionary (EN or FI). */
export function useMessages(): Messages {
  return useContext(LocaleContext).messages;
}

/** Display formatters bound to the active locale and clock format. */
export function useFormat(): Formatter {
  return useContext(LocaleContext).format;
}

/** Active locale / clock format and their setters (header controls). */
export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
