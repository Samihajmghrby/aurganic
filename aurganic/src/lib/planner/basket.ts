import type { Extra, Food, PlanStyle, Recipe, StockItem, SupportNeed, Template, WeekPicks } from "./types";
import { portionsFor } from "./portions";

export interface WeekNeed {
  foodId: string;
  amount: number;
  meals: number;
}

export interface WeekTotals {
  foods: WeekNeed[];
  /** Vegetable id -> number of meals that use it. */
  vegetables: Record<string, number>;
}

/** Adds up every food and vegetable the member's week needs. */
export function weekTotals(
  week: WeekPicks,
  template: Template,
  units: Record<string, number[]>,
  recipes: Record<string, Recipe>,
  foods: Record<string, Food>,
): WeekTotals {
  const byFood = new Map<string, WeekNeed>();
  const vegetables: Record<string, number> = {};
  for (const day of week) {
    for (const slot of template.slots) {
      const recipe = recipes[day[slot.id]];
      if (!recipe) continue;
      for (const item of portionsFor(recipe, slot, units[slot.id], foods)) {
        const need = byFood.get(item.foodId) ?? { foodId: item.foodId, amount: 0, meals: 0 };
        need.amount += item.amount;
        need.meals += 1;
        byFood.set(item.foodId, need);
      }
      for (const v of recipe.veg) vegetables[v] = (vegetables[v] ?? 0) + 1;
    }
  }
  return { foods: [...byFood.values()].sort((a, b) => b.meals - a.meals), vegetables };
}

export interface BasketLine {
  foodId: string;
  stock: StockItem;
  quantity: number;
  meals: number;
  included: boolean;
  lineTotal: number;
}

export interface BasketOptions {
  /** Food ids the member unticked ("I have this at home"). */
  removed: Set<string>;
  /** Extra ids the member added. */
  extras: Set<string>;
  style: PlanStyle;
  templateId: string;
  weeklyDelivery: boolean;
  weeklyDiscount: number;
  freeDeliveryThreshold: number;
  /** Member discount as a fraction (0.1 = 10% off every product). */
  memberRate?: number;
  /** Whether this shopper gets the member discount. */
  isMember?: boolean;
  /** Food ids currently out of stock in the store. */
  outOfStock?: Set<string>;
}

export interface Basket {
  lines: BasketLine[];
  /** Foods the store doesn't sell (or is out of): the fresh list. */
  fresh: WeekNeed[];
  extras: Extra[];
  planTotal: number;
  extrasTotal: number;
  /** Member discount taken off this basket (0 for non-members). */
  memberSaving: number;
  /** What a non-member would save by being a member (0 for members). */
  missedMemberSaving: number;
  /** Weekly-delivery saving, on plan items after the member discount. */
  discount: number;
  total: number;
  itemCount: number;
  toFreeDelivery: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** A product's price for a member: the public price less the member discount, to the cent. */
export function memberPrice(price: number, rate: number): number {
  return round2(price * (1 - Math.min(0.9, Math.max(0, rate))));
}

/** Whole packs only: enough packs to cover the week, at least one. */
export function packsNeeded(amount: number, covers: number): number {
  return Math.max(1, Math.ceil(amount / covers - 1e-9));
}

/** Approved, offered in this plan, and allowed by the plan style. */
export function extraAllowed(x: Extra, style: PlanStyle, templateId: string): boolean {
  return x.approved && (style === "flexible" || !x.isFood) && (!x.templates?.length || x.templates.includes(templateId));
}

export function visibleExtras(
  extras: Extra[],
  style: PlanStyle,
  support: SupportNeed[],
  templateId: string,
): (Extra & { matches: SupportNeed[] })[] {
  return extras
    .filter((x) => extraAllowed(x, style, templateId))
    .map((x) => ({ ...x, matches: x.support.filter((s) => support.includes(s)) }))
    .sort((a, b) => Number(b.matches.length > 0) - Number(a.matches.length > 0));
}

export function buildBasket(
  totals: WeekTotals,
  stock: Record<string, StockItem>,
  allExtras: Extra[],
  opts: BasketOptions,
): Basket {
  const out = opts.outOfStock ?? new Set<string>();
  const lines: BasketLine[] = [];
  const fresh: WeekNeed[] = [];
  for (const need of totals.foods) {
    const item = stock[need.foodId];
    if (!item || out.has(need.foodId)) {
      fresh.push(need);
      continue;
    }
    const quantity = packsNeeded(need.amount, item.covers);
    const included = !opts.removed.has(need.foodId);
    lines.push({ foodId: need.foodId, stock: item, quantity, meals: need.meals, included, lineTotal: quantity * item.price });
  }
  const extras = allExtras.filter((x) => opts.extras.has(x.id) && extraAllowed(x, opts.style, opts.templateId));
  const planTotal = lines.filter((l) => l.included).reduce((sum, l) => sum + l.lineTotal, 0);
  const extrasTotal = extras.reduce((sum, x) => sum + x.price, 0);
  const rate = Math.min(0.9, Math.max(0, opts.memberRate ?? 0));
  const memberShare = opts.isMember ? rate : 0;
  const memberSaving = round2((planTotal + extrasTotal) * memberShare);
  const missedMemberSaving = opts.isMember ? 0 : round2((planTotal + extrasTotal) * rate);
  const discount = opts.weeklyDelivery ? round2(planTotal * (1 - memberShare) * opts.weeklyDiscount) : 0;
  const total = round2(planTotal + extrasTotal - memberSaving - discount);
  const itemCount = lines.filter((l) => l.included).reduce((n, l) => n + l.quantity, 0) + extras.length;
  return {
    lines,
    fresh,
    extras,
    planTotal,
    extrasTotal,
    memberSaving,
    missedMemberSaving,
    discount,
    total,
    itemCount,
    toFreeDelivery: Math.max(0, opts.freeDeliveryThreshold - total),
  };
}
