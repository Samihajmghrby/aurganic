/**
 * Progress beyond the scale: weekly check-ins, meals marked as made, and the
 * "first week" window. Pure functions so they can be tested without a database.
 */
import { weekStart } from "./rows";

export type Clothes = "looser" | "same" | "tighter";
export type Rating = 1 | 2 | 3 | 4 | 5;

/** One check-in per week. Ratings: 5 is best (more energy, better sleep, cravings under control). */
export interface Checkin {
  weekStart: string;
  energy: Rating | null;
  sleep: Rating | null;
  cravings: Rating | null;
  waistCm: number | null;
  clothes: Clothes | null;
  note: string;
}

export interface CheckinRow {
  user_id: string;
  week_start: string;
  energy: number | null;
  sleep: number | null;
  cravings: number | null;
  waist_cm: number | null;
  clothes: Clothes | null;
  note: string | null;
}

export const RATINGS: Rating[] = [1, 2, 3, 4, 5];
export const CHECKIN_METRICS = ["energy", "sleep", "cravings"] as const;
export type CheckinMetric = (typeof CHECKIN_METRICS)[number];

export function emptyCheckin(start: string): Checkin {
  return { weekStart: start, energy: null, sleep: null, cravings: null, waistCm: null, clothes: null, note: "" };
}

export function hasAnswers(c: Checkin): boolean {
  return c.energy !== null || c.sleep !== null || c.cravings !== null || c.waistCm !== null || c.clothes !== null || c.note.trim() !== "";
}

const rating = (n: unknown): Rating | null => (typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 5 ? (n as Rating) : null);
/** Waist in cm, if plausible (the database rejects anything else). */
export function waistValue(v: unknown): number | null {
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 40 && n <= 200 ? Math.round(n * 10) / 10 : null;
}

export function toCheckinRow(userId: string, c: Checkin): CheckinRow {
  return {
    user_id: userId,
    week_start: c.weekStart,
    energy: c.energy,
    sleep: c.sleep,
    cravings: c.cravings,
    waist_cm: waistValue(c.waistCm),
    clothes: c.clothes,
    note: c.note.trim() ? c.note.trim().slice(0, 500) : null,
  };
}

export function fromCheckinRow(row: CheckinRow): Checkin {
  return {
    weekStart: row.week_start,
    energy: rating(row.energy),
    sleep: rating(row.sleep),
    cravings: rating(row.cravings),
    waistCm: row.waist_cm === null ? null : waistValue(Number(row.waist_cm)),
    clothes: row.clothes === "looser" || row.clothes === "same" || row.clothes === "tighter" ? row.clothes : null,
    note: row.note ?? "",
  };
}

/** Adds or replaces the check-in for its week; keeps the latest 12 weeks, oldest first. */
export function mergeCheckins(list: Checkin[], incoming: Checkin[]): Checkin[] {
  const byWeek = new Map(list.map((c) => [c.weekStart, c]));
  for (const c of incoming) byWeek.set(c.weekStart, c);
  return [...byWeek.values()].sort((a, b) => a.weekStart.localeCompare(b.weekStart)).slice(-12);
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The last `n` week starts up to this week, oldest first, with each week's check-in or null. */
export function lastWeeks(checkins: Checkin[], today: Date, n = 8): { weekStart: string; checkin: Checkin | null }[] {
  const current = weekStart(today);
  const byWeek = new Map(checkins.map((c) => [c.weekStart, c]));
  return Array.from({ length: n }, (_, i) => {
    const start = addDays(current, -7 * (n - 1 - i));
    return { weekStart: start, checkin: byWeek.get(start) ?? null };
  });
}

/** Meals marked as made are keyed by day (0 = Monday) and meal slot. */
export const cookedKey = (day: number, slotId: string) => `${day}:${slotId}`;

/** The meals marked as made this week; marks from an earlier week no longer count. */
export function cookedThisWeek(cooked: string[], cookedWeek: string, today: Date): string[] {
  return cookedWeek === weekStart(today) ? cooked : [];
}

export function toggleCooked(cooked: string[], cookedWeek: string, key: string, today: Date): { cooked: string[]; cookedWeek: string } {
  const current = cookedThisWeek(cooked, cookedWeek, today);
  return {
    cooked: current.includes(key) ? current.filter((k) => k !== key) : [...current, key],
    cookedWeek: weekStart(today),
  };
}

/** True during a member's first 14 days, so the week summary can say "Your first week". */
export function inFirstWeeks(memberSince: string, today: Date, days = 14): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(memberSince)) return true;
  const [y, m, d] = memberSince.split("-").map(Number);
  const start = new Date(y, m - 1, d);
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return (now.getTime() - start.getTime()) / 86_400_000 < days;
}

/** A check-in as the dietitian team sees it (from `dietitian_checkins`). */
export interface StaffCheckin extends Omit<CheckinRow, "note"> {
  email: string;
  /** Only when the member agreed to WhatsApp messages (migration 0007). */
  whatsapp?: string | null;
  template_id: string | null;
  note: string | null;
  updated_at: string;
}

/** Worth a follow-up: any score of 2 or lower, or clothes fitting tighter. */
export function needsAttention(c: Pick<CheckinRow, "energy" | "sleep" | "cravings" | "clothes">): boolean {
  return [c.energy, c.sleep, c.cravings].some((v) => v !== null && v <= 2) || c.clothes === "tighter";
}
