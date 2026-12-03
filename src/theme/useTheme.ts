import { useContext } from "react";
import { ThemeContext, type ThemeContextValue } from "./context";

/** Theme preference, resolved theme and setter (header controls). */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
