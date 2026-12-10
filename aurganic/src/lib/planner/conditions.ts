import type { Food, FoodFlags, Level3, NutrientId, Recipe, Text } from "./types";
import { recipeNutrition } from "./nutrition";

/**
 * Health conditions a member can choose. Approved 2026-12-10: every condition
 * gets an automated plan (no consultation step). The limits below are DRAFTS
 * for the dietitian to confirm; they only reorder or filter approved recipes,
 * never change portions.
 */
export interface ConditionRule {
  id: string;
  label: Text;
  /** Recipe must have every one of these food flags confirmed. */
  requireFlags?: Array<"glutenFree" | "lactoseFree" | "lowFodmap" | "lowPurine">;
  /** Per-serving limits, applied only when the recipe's nutrition is known. */
  maxPerServing?: Partial<Record<NutrientId, number>>;
  /** Tags a recipe must not have (e.g. "fried"). */
  excludeTags?: string[];
}

export const CONDITIONS: ConditionRule[] = [
  { id: "weight", label: { en: "Weight management", ar: "إدارة الوزن" } },
  { id: "pcos", label: { en: "PCOS", ar: "تكيّس المبايض" } },
  { id: "insulinResistance", label: { en: "Insulin resistance", ar: "مقاومة الإنسولين" }, maxPerServing: { addedSugar: 5 } },
  { id: "prediabetes", label: { en: "Prediabetes", ar: "ما قبل السكري" }, maxPerServing: { addedSugar: 5 } },
  { id: "t2d", label: { en: "Type 2 diabetes", ar: "السكري من النوع الثاني" }, maxPerServing: { addedSugar: 5, carb: 60 } },
  { id: "hypertension", label: { en: "High blood pressure", ar: "ارتفاع ضغط الدم" }, maxPerServing: { sodium: 600 } },
  { id: "cholesterol", label: { en: "High cholesterol", ar: "ارتفاع الكوليسترول" }, maxPerServing: { satFat: 5 }, excludeTags: ["fried"] },
  { id: "fattyLiver", label: { en: "Fatty liver", ar: "الكبد الدهني" }, maxPerServing: { addedSugar: 5, satFat: 6 }, excludeTags: ["fried"] },
  { id: "glutenFree", label: { en: "Celiac / gluten-free", ar: "السيلياك / خالٍ من الغلوتين" }, requireFlags: ["glutenFree"] },
  { id: "lactose", label: { en: "Lactose intolerance", ar: "عدم تحمّل اللاكتوز" }, requireFlags: ["lactoseFree"] },
  { id: "ibs", label: { en: "IBS (low FODMAP)", ar: "القولون العصبي (قليل الفودماب)" }, requireFlags: ["lowFodmap"] },
  { id: "gout", label: { en: "Gout / high uric acid", ar: "النقرس / ارتفاع حمض اليوريك" }, requireFlags: ["lowPurine"] },
];

/**
 * Conditions a member can choose on a plan: only those that still leave at least one
 * recipe in every meal slot (no dead ends). Filter-type conditions (gluten-free, lactose,
 * IBS, gout) appear once the dietitian has confirmed the food flags they need.
 */
export function offeredConditions(slotIds: string[], recipes: Recipe[], foods: Record<string, Food>, rules = CONDITIONS): ConditionRule[] {
  return rules.filter((c) => slotIds.every((s) => recipes.some((r) => r.slot === s && recipeFits(r, [c.id], foods, rules).fits)));
}

export const CONDITION_IDS = CONDITIONS.map((c) => c.id);

const isLow = (l?: Level3) => l === "low";

/** true / false when the flag is confirmed, undefined when the data isn't there yet. */
function flagOk(flags: FoodFlags | undefined, need: NonNullable<ConditionRule["requireFlags"]>[number]): boolean | undefined {
  if (!flags) return undefined;
  switch (need) {
    case "glutenFree": return flags.glutenFree;
    case "lactoseFree": return flags.lactose === undefined ? undefined : flags.lactose === "none" || flags.lactose === "low";
    case "lowFodmap": return flags.fodmap === undefined ? undefined : isLow(flags.fodmap);
    case "lowPurine": return flags.purine === undefined ? undefined : flags.purine !== "high";
  }
}

export type FitReason =
  | { kind: "flag"; flag: string; foodId: string; unknown: boolean }
  | { kind: "limit"; nutrient: NutrientId; value: number; max: number }
  | { kind: "tag"; tag: string };

export interface ConditionFit {
  fits: boolean;
  reasons: FitReason[];
}

/** Food ids a recipe uses: gram ingredients when present, otherwise its exchange foods. */
const recipeFoodIds = (r: Recipe) => (r.ingredients?.length ? r.ingredients.map((i) => i.foodId) : r.foods);

/**
 * Does a recipe suit the member's conditions? Flags that are unknown count as
 * NOT suitable (a gluten-free member must never get a recipe nobody checked).
 * Nutrient limits apply only when the recipe's nutrition can be calculated.
 */
export function recipeFits(recipe: Recipe, conditionIds: string[], foods: Record<string, Food>, rules = CONDITIONS): ConditionFit {
  const reasons: FitReason[] = [];
  const active = rules.filter((c) => conditionIds.includes(c.id));
  const nutrition = active.some((c) => c.maxPerServing) ? recipeNutrition(recipe, foods) : null;
  for (const c of active) {
    for (const need of c.requireFlags ?? []) {
      for (const id of recipeFoodIds(recipe)) {
        const ok = flagOk(foods[id]?.flags, need);
        if (ok !== true) reasons.push({ kind: "flag", flag: need, foodId: id, unknown: ok === undefined });
      }
    }
    for (const tag of c.excludeTags ?? []) if (recipe.tags.includes(tag)) reasons.push({ kind: "tag", tag });
    if (nutrition) {
      for (const [n, max] of Object.entries(c.maxPerServing ?? {}) as [NutrientId, number][]) {
        const v = nutrition.perServing[n];
        if (v !== undefined && v > max) reasons.push({ kind: "limit", nutrient: n, value: v, max });
      }
    }
  }
  return { fits: reasons.length === 0, reasons };
}

/** Keep only recipes that suit the conditions. */
export function filterRecipes(recipes: Recipe[], conditionIds: string[] | undefined, foods: Record<string, Food>): Recipe[] {
  if (!conditionIds?.length) return recipes;
  return recipes.filter((r) => recipeFits(r, conditionIds, foods).fits);
}

/** Recipe-free slots after filtering, so the admin can see which conditions still lack data. */
export function emptySlots(recipes: Recipe[], slotIds: string[], conditionIds: string[], foods: Record<string, Food>): string[] {
  const kept = filterRecipes(recipes, conditionIds, foods);
  return slotIds.filter((s) => !kept.some((r) => r.slot === s));
}
