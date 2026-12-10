/**
 * Conversions between the planner's in-app state and database rows.
 * Pure functions so they can be tested without a database.
 */
import type { Goal, Locale, PlanStyle, Profile, Sex, SupportNeed, WeekPicks } from "@/lib/planner";
import type { OutsideEntry } from "./outside";

export type DeliveryRegion = "lebanon" | "abroad";

export interface MemberForm {
  templateId: string;
  /** Products are delivered in Lebanon only; elsewhere the planner gives a shopping list instead of a basket. */
  deliveryRegion: DeliveryRegion;
  sex: Sex;
  age: string;
  height: string;
  weight: string;
  activity: number;
  goal: Goal;
  style: PlanStyle;
  support: SupportNeed[];
  safety: Profile["safety"];
  /** Conditions the member chose (see `CONDITIONS`). */
  conditions?: string[];
  /** Optional WhatsApp number; the team may only use it when `whatsappConsent` is on. */
  whatsapp: string;
  whatsappConsent: boolean;
}

export interface ProfileRow {
  user_id: string;
  locale: Locale;
  template_id: string;
  delivery_region: DeliveryRegion;
  sex: Sex;
  age: number | null;
  height_cm: number | null;
  weight_kg: number | null;
  activity: number;
  goal: Goal;
  style: PlanStyle;
  support: SupportNeed[];
  safety: Profile["safety"];
  /** Added by migration 0010. */
  conditions?: string[];
  /** Added by migration 0007. */
  whatsapp?: string | null;
  whatsapp_consent?: boolean;
}

/** A WhatsApp number worth storing (6+ digits, at most 40 characters), else null. */
export function cleanWhatsapp(value: string): string | null {
  const v = value.trim();
  return v.replace(/\D/g, "").length >= 6 && v.length <= 40 ? v : null;
}

export interface WeekPlanRow {
  user_id: string;
  week_start: string;
  template_id: string;
  picks: WeekPicks;
  extras: string[];
  removed: string[];
  weekly_delivery: boolean;
  /** Meals marked as made ("day:slot"). Added by migration 0005. */
  cooked?: string[];
  /** Food eaten outside the plan. Added by migration 0008. */
  outside?: OutsideEntry[];
}

/** A number inside [min, max], else null (the database rejects out-of-range values). */
function inRange(value: string, min: number, max: number): number | null {
  const n = Number(value);
  return value.trim() !== "" && Number.isFinite(n) && n >= min && n <= max ? n : null;
}

export function toProfileRow(userId: string, locale: Locale, form: MemberForm): ProfileRow {
  return {
    user_id: userId,
    locale,
    template_id: form.templateId,
    delivery_region: form.deliveryRegion,
    sex: form.sex,
    age: inRange(form.age, 10, 90),
    height_cm: inRange(form.height, 130, 210),
    weight_kg: inRange(form.weight, 35, 250),
    activity: form.activity,
    goal: form.goal,
    style: form.style,
    support: form.support,
    safety: form.safety,
    conditions: form.conditions ?? [],
    whatsapp: cleanWhatsapp(form.whatsapp),
    whatsapp_consent: form.whatsappConsent && cleanWhatsapp(form.whatsapp) !== null,
  };
}

export function fromProfileRow(row: ProfileRow, fallback: MemberForm): { locale: Locale; form: MemberForm } {
  const str = (n: number | null, prev: string) => (n === null || n === undefined ? prev : String(Number(n)));
  return {
    locale: row.locale === "ar" ? "ar" : "en",
    form: {
      templateId: row.template_id ?? fallback.templateId,
      deliveryRegion: row.delivery_region === "abroad" ? "abroad" : row.delivery_region === "lebanon" ? "lebanon" : fallback.deliveryRegion,
      sex: row.sex ?? fallback.sex,
      age: str(row.age, fallback.age),
      height: str(row.height_cm, fallback.height),
      weight: str(row.weight_kg, fallback.weight),
      activity: Number(row.activity ?? fallback.activity),
      goal: row.goal ?? fallback.goal,
      style: row.style ?? fallback.style,
      support: row.support ?? fallback.support,
      safety: { ...fallback.safety, ...(row.safety ?? {}) },
      conditions: row.conditions ?? fallback.conditions ?? [],
      whatsapp: row.whatsapp === undefined ? fallback.whatsapp : row.whatsapp ?? "",
      whatsappConsent: row.whatsapp_consent === undefined ? fallback.whatsappConsent : !!row.whatsapp_consent,
    },
  };
}

/** Monday of the week containing `date`, as YYYY-MM-DD in local time. */
export function weekStart(date: Date): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toWeekPlanRow(
  userId: string,
  start: string,
  plan: { templateId: string; week: WeekPicks; extras: string[]; removed: string[]; weeklyDelivery: boolean; cooked?: string[]; outside?: OutsideEntry[] },
): WeekPlanRow {
  return {
    user_id: userId,
    week_start: start,
    template_id: plan.templateId,
    picks: plan.week,
    extras: plan.extras,
    removed: plan.removed,
    weekly_delivery: plan.weeklyDelivery,
    cooked: plan.cooked ?? [],
    outside: plan.outside ?? [],
  };
}
