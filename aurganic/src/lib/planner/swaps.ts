import { formatAmount, roundToStep } from "./portions";
import type { Food, Locale, UnitDef, UnitType } from "./types";

export const SWAP_ORDER: UnitType[] = ["S", "P", "F", "Fr", "D"];

export interface SwapGroup {
  unit: UnitType;
  kcal: number;
  /** One portion of each food, e.g. "⅓ cup cooked brown rice", sorted alphabetically. */
  items: { foodId: string; text: string }[];
}

/**
 * The swap list: what one portion of each type looks like, built from the
 * dietitian's foods, so it stays current whenever she adds or edits a food.
 */
export function swapList(foods: Food[], units: Record<UnitType, UnitDef>, locale: Locale): SwapGroup[] {
  const collator = new Intl.Collator(locale === "ar" ? "ar" : "en");
  return SWAP_ORDER.map((unit) => {
    const seen = new Set<string>();
    const items = foods
      .filter((f) => f.unit === unit && f.perUnit > 0)
      .map((f) => ({ foodId: f.id, text: formatAmount(roundToStep(f.perUnit, f.step), f, locale), key: f.name[locale] || f.measure.one[locale] }))
      .filter((i) => !seen.has(i.text) && seen.add(i.text))
      .sort((a, b) => collator.compare(a.key, b.key))
      .map(({ foodId, text }) => ({ foodId, text }));
    return { unit, kcal: units[unit].kcal, items };
  }).filter((g) => g.items.length > 0);
}
