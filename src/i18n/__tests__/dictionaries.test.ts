import { describe, expect, it } from "vitest";
import { en } from "../en";
import { fi } from "../fi";

type Tree = { [key: string]: unknown };

/** Key paths with a leaf kind marker, e.g. `header.title:string`. */
function shape(tree: Tree, prefix = ""): string[] {
  return Object.entries(tree).flatMap(([key, value]) => {
    const path = `${prefix}${key}`;
    if (typeof value === "object" && value !== null) {
      return shape(value as Tree, `${path}.`);
    }
    return [`${path}:${typeof value}`];
  });
}

/**
 * Every rendered string keyed by path: plain leaves plus message functions
 * called with numeric (1 and 2) and string arguments.
 */
function renderedCopy(tree: Tree, prefix = ""): [string, string][] {
  return Object.entries(tree).flatMap(([key, value]): [string, string][] => {
    const path = `${prefix}${key}`;
    if (typeof value === "string") {
      return [[path, value]];
    }
    if (typeof value === "function") {
      const fn = value as (...args: unknown[]) => string;
      const call = (arg: unknown) => {
        try {
          return fn(...Array.from({ length: fn.length }, () => arg));
        } catch {
          return null;
        }
      };
      return [1, 2, "X"].flatMap((arg, i): [string, string][] => {
        const text = call(arg);
        return text === null ? [] : [[`${path}#${i}`, text]];
      });
    }
    if (typeof value === "object" && value !== null) {
      return renderedCopy(value as Tree, `${path}.`);
    }
    return [];
  });
}

const allText = (tree: Tree) =>
  renderedCopy(tree)
    .map(([, text]) => text)
    .join("\n");

describe("i18n dictionaries", () => {
  it("EN and FI have identical key structure and leaf kinds", () => {
    expect(shape(fi).sort()).toEqual(shape(en).sort());
  });

  it("EN and FI message functions take the same number of arguments", () => {
    const arity = (tree: Tree, prefix = ""): string[] =>
      Object.entries(tree).flatMap(([key, value]) =>
        typeof value === "function"
          ? [`${prefix}${key}/${value.length}`]
          : typeof value === "object" && value !== null
            ? arity(value as Tree, `${prefix}${key}.`)
            : [],
      );
    expect(arity(fi).sort()).toEqual(arity(en).sort());
  });

  it("every FI string is non-empty and translated (only shared tokens match EN)", () => {
    const enCopy = new Map(renderedCopy(en));
    const identical = renderedCopy(fi)
      .filter(([path, text]) => {
        expect(text.trim(), path).not.toBe("");
        return enCopy.get(path) === text;
      })
      .map(([path]) => path.replace(/#\d$/, ""));
    expect([...new Set(identical)].sort()).toEqual(
      [
        "drawer.rank",
        "drawer.travelMinutes",
        "impact.shiftDetails",
        "impact.shiftLabel",
        "newShift.customerOption",
        "preferences.clock.12h",
        "preferences.clock.24h",
      ].sort(),
    );
  });

  it("FI copy keeps the glossary vocabulary and avoids the Finnish equivalents of avoided terms", () => {
    const copy = allText(fi);
    expect(copy).not.toMatch(
      /työntekijä|henkilökun|henkilöstö|asiakkuu|klient|kotitalou|keikka|keikat|varaus|ajanvara|piiri|vyöhyke|postinumero|siivousvuoro|lisätun/i,
    );
    for (const term of [
      "Siivooja",
      "siivooja",
      "Asiakas",
      "vuoro",
      "asiakaskäynti",
      "Alue",
      "Tuttu siivooja",
      "ylityö",
    ]) {
      expect(copy).toContain(term);
    }
  });

  it("EN copy avoids non-glossary vocabulary", () => {
    expect(allText(en)).not.toMatch(
      /\b(employee|worker|staff|client|household|account|job|appointment|booking|cleaning shift|zone|district|postal area|location|extra hours?|regular cleaner|preferred cleaner|past shift|visit log|history entry)s?\b/i,
    );
  });
});
