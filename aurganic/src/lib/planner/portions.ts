import type { Food, Locale, Recipe, Slot, UnitType } from "./types";

export interface PortionItem {
  foodId: string;
  unit: UnitType;
  /** Amount in the food's own measure, already rounded to its step. */
  amount: number;
}

export function roundToStep(value: number, step: number): number {
  return Math.max(step, Math.round(value / step + 1e-9) * step);
}

/** Scales a recipe's foods to the units its slot gets at this plan level. */
export function portionsFor(
  recipe: Recipe,
  slot: Slot,
  slotUnits: number[],
  foods: Record<string, Food>,
): PortionItem[] {
  return recipe.foods.map((foodId) => {
    const food = foods[foodId];
    if (!food) throw new Error(`Unknown food "${foodId}" in recipe "${recipe.id}"`);
    const index = slot.units.indexOf(food.unit);
    if (index < 0) throw new Error(`Food "${foodId}" (${food.unit}) does not fit slot "${slot.id}"`);
    return { foodId, unit: food.unit, amount: roundToStep(slotUnits[index] * food.perUnit, food.step) };
  });
}

const FRACTIONS: [number, string][] = [
  [0, ""],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
  [1, ""],
];

/** 1.5 -> "1½", 0.333 -> "⅓", 2 -> "2". */
export function toFraction(value: number): string {
  let whole = Math.floor(value + 1e-9);
  const rest = value - whole;
  let best = FRACTIONS[0];
  for (const f of FRACTIONS) if (Math.abs(rest - f[0]) < Math.abs(rest - best[0])) best = f;
  if (best[0] === 1) whole += 1;
  if (best[1] === "") return String(whole);
  return (whole ? String(whole) : "") + best[1];
}

/** "90 g grilled chicken breast", "⅔ cup cooked brown rice", "2 eggs". */
export function formatAmount(amount: number, food: Food, locale: Locale): string {
  const name = food.name[locale];
  if (food.measure.grams) {
    const text = amount >= 1000 ? `${Math.round(amount / 100) / 10} ${locale === "ar" ? "كغ" : "kg"}` : `${Math.round(amount)} ${food.measure.one[locale]}`;
    return name ? `${text} ${name}` : text;
  }
  const word = amount > 1.0001 ? food.measure.many[locale] : food.measure.one[locale];
  return [toFraction(amount), word, name].filter(Boolean).join(" ");
}

// `from`: how many of the smaller measure before switching (6 tsp = 2 tbsp; 8 tbsp = ½ cup).
const SPOON_UP: Record<string, { size: number; from: number; one: Record<Locale, string>; many: Record<Locale, string> }> = {
  tsp: { size: 3, from: 6, one: { en: "tbsp", ar: "ملعقة كبيرة" }, many: { en: "tbsp", ar: "ملاعق كبيرة" } },
  tbsp: { size: 16, from: 8, one: { en: "cup", ar: "كوب" }, many: { en: "cups", ar: "أكواب" } },
};

/**
 * Amounts for a shopping list, where "32 tsp" isn't practical: large spoon
 * amounts move up to tablespoons, then cups (3 tsp = 1 tbsp, 16 tbsp = 1 cup).
 */
export function shoppingAmount(amount: number, food: Food, locale: Locale): string {
  let unit = food.measure.one.en;
  let value = amount;
  let word: string | null = null;
  while (SPOON_UP[unit] && value >= SPOON_UP[unit].from) {
    const next = SPOON_UP[unit];
    value = value / next.size;
    word = value > 1.0001 ? next.many[locale] : next.one[locale];
    unit = next.one.en;
  }
  if (word === null) return formatAmount(amount, food, locale);
  return [toFraction(value), word, food.name[locale]].filter(Boolean).join(" ");
}
