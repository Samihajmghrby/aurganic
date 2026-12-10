import type { DataStatus, Food, NutrientId, Recipe } from "./types";

export interface RecipeNutrition {
  perServing: Partial<Record<NutrientId, number>>;
  /** Lowest status among the ingredients: a recipe is only "verified" when every ingredient is. */
  status: DataStatus;
  /** Ingredient food ids with no nutrition data (the totals leave them out). */
  missing: string[];
}

const RANK: DataStatus[] = ["draft", "calculated", "verified", "labTested"];
const lowest = (a: DataStatus, b: DataStatus) => (RANK.indexOf(a) <= RANK.indexOf(b) ? a : b);

/**
 * Nutrients per serving from gram ingredients and per-100 g values.
 * Returns null for exchange-only recipes (no gram ingredients or servings).
 * Never invents values: a food without data is listed in `missing` and the
 * result can be at most "draft".
 */
export function recipeNutrition(recipe: Recipe, foods: Record<string, Food>): RecipeNutrition | null {
  if (!recipe.ingredients?.length || !recipe.servings || recipe.servings <= 0) return null;
  const total: Partial<Record<NutrientId, number>> = {};
  const missing: string[] = [];
  let status: DataStatus = "labTested";
  for (const ing of recipe.ingredients) {
    const n = foods[ing.foodId]?.nutrition;
    if (!n) {
      missing.push(ing.foodId);
      status = "draft";
      continue;
    }
    status = lowest(status, n.status);
    for (const [k, v] of Object.entries(n.per100g) as [NutrientId, number][]) {
      total[k] = (total[k] ?? 0) + (v * ing.grams) / 100;
    }
  }
  const perServing: Partial<Record<NutrientId, number>> = {};
  for (const [k, v] of Object.entries(total) as [NutrientId, number][]) {
    perServing[k] = Math.round((v / recipe.servings) * 10) / 10;
  }
  return { perServing, status, missing };
}

/** Members only ever see verified (or lab-tested) numbers. */
export const showToMembers = (n: RecipeNutrition | null) => !!n && (n.status === "verified" || n.status === "labTested");
