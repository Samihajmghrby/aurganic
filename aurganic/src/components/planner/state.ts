"use client";

import { useEffect, useState } from "react";
import {
  recipesBySlot,
  sanitizeFavourites,
  type Favourites,
  type IndexedContent,
  type Locale,
  type Profile,
  type Recipe,
  type Sex,
  type SupportNeed,
  type Template,
  type WeekPicks,
} from "@/lib/planner";
import type { MemberForm } from "@/lib/members/rows";
import type { Checkin } from "@/lib/members/progress";
import { sanitizeOutside, type OutsideEntry } from "@/lib/members/outside";
import { setupDoneFromSaved } from "@/lib/members/setup";

export type ProfileForm = MemberForm;

export interface PlannerState {
  locale: Locale;
  form: ProfileForm;
  /**
   * False until the member finishes the first-time setup. State saved before the setup existed
   * counts as done, and so does an account that already has a saved profile.
   */
  setupDone: boolean;
  /** May not fit the current plan (after a plan switch or recipe changes); the app then starts a fresh week. */
  week: WeekPicks;
  /** Options the member likes per meal slot ("My favourites"); no entry = every option. Kept on this device. */
  favourites: Favourites;
  day: number;
  view: "week" | "basket" | "swaps" | "progress";
  /** "day:slot" keys of meals the member marked as made, for the week starting `cookedWeek`. */
  cooked: string[];
  cookedWeek: string;
  /** Food eaten outside the plan, for the week starting `outsideWeek` (only used when the dietitian switches the feature on). */
  outside: OutsideEntry[];
  outsideWeek: string;
  showWeightTrend: boolean;
  /** Weekly check-ins (latest 12 weeks), kept on the device and in the account. */
  checkins: Checkin[];
  /** YYYY-MM-DD the member started (account creation, or first visit on this device). */
  memberSince: string;
  extras: string[];
  removed: string[];
  weeklyDelivery: boolean;
}

/** The member's chosen plan, or the first published plan if it no longer exists. */
export function templateFor(form: ProfileForm, content: IndexedContent): Template {
  // The plan follows the conditions ticked: PCOS uses the PCOS plan, anything else the insulin-resistance plan.
  if (form.conditions) {
    const want = form.conditions.includes("pcos") ? "pcos" : "ir";
    if (content.templateById[want]) return content.templateById[want];
  }
  return content.templateById[form.templateId] ?? content.templates[0];
}

const bySlotCache = new WeakMap<Recipe[], Map<string, Record<string, Recipe[]>>>();
export function bySlotFor(template: Template, recipes: Recipe[]): Record<string, Recipe[]> {
  let perTemplate = bySlotCache.get(recipes);
  if (!perTemplate) {
    perTemplate = new Map();
    bySlotCache.set(recipes, perTemplate);
  }
  let bySlot = perTemplate.get(template.id);
  if (!bySlot) {
    bySlot = recipesBySlot(template, recipes);
    perTemplate.set(template.id, bySlot);
  }
  return bySlot;
}

/** True when every day and slot points at a recipe this plan offers. */
export function weekFits(week: unknown, template: Template, bySlot: Record<string, Recipe[]>): week is WeekPicks {
  return (
    Array.isArray(week) &&
    week.length === 7 &&
    week.every((day) => template.slots.every((s) => bySlot[s.id]?.some((r) => r.id === (day as Record<string, string>)?.[s.id])))
  );
}

export const INITIAL_STATE: PlannerState = {
  locale: "en",
  setupDone: false,
  form: {
    templateId: "pcos",
    deliveryRegion: "lebanon",
    sex: "female",
    // Blank on purpose: the setup asks for the member's own numbers instead of showing someone else's.
    age: "",
    height: "",
    weight: "",
    activity: 1.375,
    goal: "lose",
    style: "flexible",
    support: [],
    safety: { pregnantOrBreastfeeding: false, glucoseLoweringMeds: false, eatingDisorder: false },
    conditions: [],
    whatsapp: "",
    whatsappConsent: false,
  },
  week: [],
  favourites: {},
  day: 0,
  view: "week",
  cooked: [],
  cookedWeek: "",
  outside: [],
  outsideWeek: "",
  showWeightTrend: false,
  checkins: [],
  memberSince: "",
  extras: [],
  removed: [],
  weeklyDelivery: false,
};

/** The sex the plan uses: fixed by the plan, or the member's choice. */
export function effectiveSex(form: ProfileForm, template: Template): Sex {
  return template.fixedSex ?? form.sex;
}

/** Only the support choices this plan offers count. */
export function activeSupport(form: ProfileForm, template: Template): SupportNeed[] {
  return form.support.filter((n) => template.supportNeeds.includes(n));
}

export function toProfile(form: ProfileForm, template: Template): Profile {
  return {
    sex: effectiveSex(form, template),
    age: Number(form.age || NaN),
    heightCm: Number(form.height || NaN),
    weightKg: Number(form.weight || NaN),
    activity: form.activity,
    goal: form.goal,
    style: form.style,
    support: activeSupport(form, template),
    safety: form.safety,
  };
}

const KEY = "meal-planner-state-v1";

export function localDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Planner state, kept on this device (and in the member's account when signed in).
 * Storage can be unavailable (private mode); the planner still works.
 */
export function usePlannerState() {
  const [state, setState] = useState<PlannerState>(INITIAL_STATE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved && typeof saved === "object") {
        setState((s) => ({
          ...s,
          ...saved,
          setupDone: setupDoneFromSaved(saved),
          form: { ...s.form, ...saved.form, safety: { ...s.form.safety, ...saved.form?.safety } },
          week: Array.isArray(saved.week) ? saved.week : s.week,
          favourites: sanitizeFavourites(saved.favourites),
          cooked: Array.isArray(saved.cooked) ? saved.cooked : s.cooked,
          outside: sanitizeOutside(saved.outside),
          checkins: Array.isArray(saved.checkins) ? saved.checkins : s.checkins,
        }));
      }
    } catch {
      /* start fresh */
    }
    // First visit on this device; an account's creation date replaces this on sign-in.
    setState((s) => (s.memberSince ? s : { ...s, memberSince: localDate(new Date()) }));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable */
    }
  }, [state, loaded]);

  useEffect(() => {
    document.documentElement.lang = state.locale;
    document.documentElement.dir = state.locale === "ar" ? "rtl" : "ltr";
  }, [state.locale]);

  return [state, setState, loaded] as const;
}
