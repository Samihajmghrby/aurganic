import type { Recipe } from "./types";

export interface RankSignals {
  /** Recipe id -> times the member marked "I made this". */
  made?: Record<string, number>;
  /** Recipe ids the member ticked as favourites. */
  favourites?: string[];
  /** Recipe id -> times it appears in the current week. */
  inWeek?: Record<string, number>;
  /** Optional budget preference: 0 = ignore cost, 1 = cost matters a lot. */
  budgetWeight?: number;
}

/**
 * Orders already-approved recipes for one slot. Simple and explainable on
 * purpose (no historical data needed): favourites first, then what the member
 * actually cooks, then variety, then cost. It never adds or changes recipes.
 */
export function rankRecipes(recipes: Recipe[], s: RankSignals = {}): Recipe[] {
  const costs = recipes.map((r) => r.costPerServing).filter((c): c is number => c !== undefined);
  const maxCost = costs.length ? Math.max(...costs) : 0;
  const score = (r: Recipe) => {
    let v = 0;
    if (s.favourites?.includes(r.id)) v += 10;
    v += Math.min(s.made?.[r.id] ?? 0, 5);
    v -= 2 * (s.inWeek?.[r.id] ?? 0);
    if (s.budgetWeight && maxCost > 0 && r.costPerServing !== undefined) v -= 4 * s.budgetWeight * (r.costPerServing / maxCost);
    return v;
  };
  return recipes
    .map((r, i) => ({ r, i, v: score(r) }))
    .sort((a, b) => b.v - a.v || a.i - b.i)
    .map((x) => x.r);
}
