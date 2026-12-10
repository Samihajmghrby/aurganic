import { poolFor, rotationPick, type Favourites } from "./favourites";
import type { Recipe, Template, WeekPicks } from "./types";

export const DAYS_PER_WEEK = 7;
/** Show a variety prompt when one recipe is picked this often in a week. */
export const VARIETY_THRESHOLD = 3;

export function recipesBySlot(template: Template, recipes: Recipe[]): Record<string, Recipe[]> {
  const out: Record<string, Recipe[]> = {};
  for (const slot of template.slots) {
    out[slot.id] = recipes.filter((r) => r.slot === slot.id && r.templates.includes(template.id));
  }
  return out;
}

/** A varied starting week: each slot rotates through its options (only the member's favourites, if they chose any). */
export function defaultWeek(template: Template, bySlot: Record<string, Recipe[]>, favourites?: Favourites): WeekPicks {
  return Array.from({ length: DAYS_PER_WEEK }, (_, day) => {
    const picks: Record<string, string> = {};
    template.slots.forEach((slot, i) => {
      picks[slot.id] = rotationPick(poolFor(slot.id, bySlot[slot.id], favourites), i, day).id;
    });
    return picks;
  });
}

export function timesPicked(week: WeekPicks, slotId: string, recipeId: string): number {
  return week.filter((day) => day[slotId] === recipeId).length;
}

/** Random week where no slot repeats the previous day's recipe (a slot with one option has to). Uses only the member's favourites, if they chose any. */
export function shuffleWeek(
  template: Template,
  bySlot: Record<string, Recipe[]>,
  random: () => number = Math.random,
  favourites?: Favourites,
): WeekPicks {
  const week: WeekPicks = [];
  for (let day = 0; day < DAYS_PER_WEEK; day++) {
    const picks: Record<string, string> = {};
    for (const slot of template.slots) {
      const options = poolFor(slot.id, bySlot[slot.id], favourites);
      const previous = day > 0 ? week[day - 1][slot.id] : undefined;
      const allowed = options.length > 1 ? options.filter((r) => r.id !== previous) : options;
      picks[slot.id] = allowed[Math.floor(random() * allowed.length)].id;
    }
    week.push(picks);
  }
  return week;
}
