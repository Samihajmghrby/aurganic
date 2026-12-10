/**
 * "Eaten outside the plan": a quiet, optional log of food that wasn't in the plan.
 * Information only: nothing here changes a member's portions, targets or basket.
 * Pure functions so they can be tested without a screen or a database.
 */
import type { OutsideFood, Template, UnitDef, UnitType } from "@/lib/planner";
import { weekStart } from "./rows";

export const OUTSIDE_KCAL_MIN = 1;
export const OUTSIDE_KCAL_MAX = 3000;
export const OUTSIDE_QTY_MAX = 10;
export const OUTSIDE_NAME_MAX = 40;
/** Per week, so a stuck button can't fill a member's account. */
export const OUTSIDE_MAX_ENTRIES = 200;

/** One thing eaten outside the plan. `kcal` is the total for the whole entry, fixed when it was added. */
export interface OutsideEntry {
  id: string;
  /** 0 = Monday. */
  day: number;
  /** The dietitian's list item, or null for "something else". */
  foodId: string | null;
  /** What the member typed, or the English name of the list item when it was added. */
  name: string;
  /** How many servings (1 for "something else"). */
  qty: number;
  kcal: number;
}

/** A rough calorie number worth keeping (whole, within range), else null. */
export function roughKcal(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.trim().replace(",", ".")) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  const r = Math.round(n);
  return r >= OUTSIDE_KCAL_MIN && r <= OUTSIDE_KCAL_MAX ? r : null;
}

export function entryFromFood(food: OutsideFood, qty: number, day: number, id: string): OutsideEntry | null {
  const q = Math.round(qty);
  if (!(q >= 1 && q <= OUTSIDE_QTY_MAX) || !(food.kcal >= OUTSIDE_KCAL_MIN)) return null;
  const kcal = Math.min(OUTSIDE_KCAL_MAX, Math.round(food.kcal * q));
  return { id, day, foodId: food.id, name: food.name.en, qty: q, kcal };
}

export function entryCustom(name: string, kcal: unknown, day: number, id: string): OutsideEntry | null {
  const k = roughKcal(kcal);
  if (k === null) return null;
  return { id, day, foodId: null, name: name.trim().slice(0, OUTSIDE_NAME_MAX), qty: 1, kcal: k };
}

/** Entries read from storage or the database, with anything malformed dropped. */
export function sanitizeOutside(value: unknown): OutsideEntry[] {
  if (!Array.isArray(value)) return [];
  const out: OutsideEntry[] = [];
  for (const raw of value) {
    const e = raw as Partial<OutsideEntry> | null;
    if (!e || typeof e !== "object") continue;
    const kcal = roughKcal(e.kcal);
    if (typeof e.id !== "string" || !e.id || kcal === null) continue;
    if (!(Number.isInteger(e.day) && (e.day as number) >= 0 && (e.day as number) <= 6)) continue;
    const qty = Number.isInteger(e.qty) && (e.qty as number) >= 1 && (e.qty as number) <= OUTSIDE_QTY_MAX ? (e.qty as number) : 1;
    out.push({
      id: e.id,
      day: e.day as number,
      foodId: typeof e.foodId === "string" && e.foodId ? e.foodId : null,
      name: typeof e.name === "string" ? e.name.slice(0, OUTSIDE_NAME_MAX) : "",
      qty,
      kcal,
    });
    if (out.length >= OUTSIDE_MAX_ENTRIES) break;
  }
  return out;
}

/** This week's entries; entries from an earlier week no longer count. */
export function outsideThisWeek(entries: OutsideEntry[], entriesWeek: string, today: Date): OutsideEntry[] {
  return entriesWeek === weekStart(today) ? entries : [];
}

export function addOutside(
  entries: OutsideEntry[],
  entriesWeek: string,
  entry: OutsideEntry,
  today: Date,
): { outside: OutsideEntry[]; outsideWeek: string } {
  const current = outsideThisWeek(entries, entriesWeek, today);
  return { outside: [...current, entry].slice(-OUTSIDE_MAX_ENTRIES), outsideWeek: weekStart(today) };
}

export function removeOutside(entries: OutsideEntry[], entriesWeek: string, id: string, today: Date): { outside: OutsideEntry[]; outsideWeek: string } {
  return { outside: outsideThisWeek(entries, entriesWeek, today).filter((e) => e.id !== id), outsideWeek: weekStart(today) };
}

export const dayEntries = (entries: OutsideEntry[], day: number) => entries.filter((e) => e.day === day);

export const dayOutsideKcal = (entries: OutsideEntry[], day: number): number => dayEntries(entries, day).reduce((sum, e) => sum + e.kcal, 0);

/** Calories of the day's meals in the plan (the slots; free vegetables are not counted). */
export function dayPlanKcal(template: Template, counts: Record<string, number[]>, units: Record<UnitType, UnitDef>): number {
  return template.slots.reduce((sum, slot) => sum + slot.units.reduce((s, u, i) => s + (counts[slot.id]?.[i] ?? 0) * units[u].kcal, 0), 0);
}

/**
 * Who sees the box: everyone once the dietitian switches it on; before that, signed-in staff only
 * (labelled "Staff preview"), so the team can try it without members seeing it.
 */
export function outsideAccess(enabled: boolean, isStaff: boolean): "on" | "staff" | "off" {
  return enabled ? "on" : isStaff ? "staff" : "off";
}
