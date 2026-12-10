import type { Recipe, Template, WeekPicks } from "./types";

/**
 * The options a member likes for each meal slot (slot id → recipe ids).
 * A slot with no entry means "no preference": every option is in play.
 * Pure functions, so the screen only has to call them.
 */
export type Favourites = Record<string, string[]>;

/** The week and favourites after the member changes their favourites. */
export interface FavouritesUpdate {
  week: WeekPicks;
  favourites: Favourites;
}

/** Saved state can be old or edited by hand: keep only slot → list of recipe ids. */
export function sanitizeFavourites(raw: unknown): Favourites {
  const out: Favourites = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [slot, ids] of Object.entries(raw)) {
    if (!Array.isArray(ids)) continue;
    const clean = [...new Set(ids.filter((id): id is string => typeof id === "string"))];
    if (clean.length > 0) out[slot] = clean;
  }
  return out;
}

/**
 * The options in play for a slot, in the plan's order: the member's favourites that still exist,
 * or every option when there are none (or a favourite was deleted and none is left).
 */
export function poolFor(slotId: string, options: Recipe[], favourites: Favourites | undefined): Recipe[] {
  const liked = favourites?.[slotId];
  if (!liked || liked.length === 0) return options;
  const kept = options.filter((r) => liked.includes(r.id));
  return kept.length > 0 ? kept : options;
}

/**
 * Which option a slot uses on a given day: each slot walks through its pool, one step a day.
 * With two or more options, two days in a row never use the same one.
 */
export function rotationPick(pool: Recipe[], slotIndex: number, day: number): Recipe {
  return pool[(day + slotIndex * 2) % pool.length];
}

/**
 * Apply the member's ticks (`selection`: slot id → recipe ids they want).
 * Only slots whose ticks changed are rewritten, so a day-by-day choice in a slot the member
 * didn't touch is kept. A slot with nothing ticked is left alone (the screen asks for at least one).
 * Ticking every option again clears the favourites for that slot.
 */
export function applyFavourites(
  week: WeekPicks,
  template: Template,
  bySlot: Record<string, Recipe[]>,
  current: Favourites,
  selection: Record<string, string[]>,
): FavouritesUpdate {
  const favourites: Favourites = { ...current };
  let next = week.map((day) => ({ ...day }));
  template.slots.forEach((slot, index) => {
    const options = bySlot[slot.id] ?? [];
    const wanted = options.filter((r) => selection[slot.id]?.includes(r.id));
    if (wanted.length === 0) return;
    const before = poolFor(slot.id, options, current).map((r) => r.id);
    if (before.length === wanted.length && before.every((id, i) => id === wanted[i].id)) return;
    if (wanted.length === options.length) delete favourites[slot.id];
    else favourites[slot.id] = wanted.map((r) => r.id);
    next = next.map((day, d) => ({ ...day, [slot.id]: rotationPick(wanted, index, d).id }));
  });
  return { week: next, favourites };
}

/** True when the member chose this option on purpose, so repeating it isn't worth a "try something else" nudge. */
export function isFavourite(favourites: Favourites | undefined, slotId: string, recipeId: string): boolean {
  return !!favourites?.[slotId]?.includes(recipeId);
}
