import type { Recipe, WeekPicks } from "./types";

/**
 * Builds a week that keeps cost low while staying varied: for each slot,
 * the cheapest recipes (with a known cost) rotate across the days, never the
 * same one two days running when there are two or more. Recipes without a cost
 * are used only when none has one. Portions are untouched (every recipe in a
 * slot already fits that slot's units).
 */
export function budgetWeek(pools: Record<string, Recipe[]>, days = 7, keep = 3): WeekPicks {
  const week: WeekPicks = Array.from({ length: days }, () => ({}));
  for (const [slot, pool] of Object.entries(pools)) {
    const priced = pool.filter((r) => r.costPerServing !== undefined).sort((a, b) => a.costPerServing! - b.costPerServing!);
    const use = (priced.length ? priced : pool).slice(0, Math.max(1, keep));
    if (!use.length) continue;
    for (let d = 0; d < days; d++) week[d][slot] = use[d % use.length].id;
  }
  return week;
}

/** Cost of a week of picks, one serving per pick. Unknown costs are counted in `unknown`. */
export function weekCost(week: WeekPicks, recipes: Record<string, Recipe>): { total: number; unknown: number } {
  let total = 0;
  let unknown = 0;
  for (const day of week) for (const id of Object.values(day)) {
    const c = recipes[id]?.costPerServing;
    if (c === undefined) unknown++;
    else total += c;
  }
  return { total: Math.round(total * 100) / 100, unknown };
}
