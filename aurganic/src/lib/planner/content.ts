/**
 * Everything the dietitian team edits, as one publishable document.
 * The planner reads the published version from the database; the seed below
 * (built from src/lib/planner/data) is used until something is published.
 */
import type { Extra, Food, OutsideSettings, PlanStyle, Recipe, RuleSet, StockItem, SupportOption, Template, Text, UnitDef, UnitType } from "./types";
import { SUPPORT_OPTIONS } from "./data/support";
import { OUTSIDE_SETTINGS } from "./data/outside";
import { extraAllowed } from "./basket";
import { DEFAULT_RULES, UNITS } from "./data/units";
import { TEMPLATE_LIST } from "./data/templates";
import { FOODS } from "./data/foods";
import { RECIPE_LIST, TAGS, VEGETABLES } from "./data/recipes";
import { EXTRAS, STOCK } from "./data/shop";
import { levelKcal } from "./calculate";
import { recipesBySlot } from "./week";

export interface PlannerContent {
  units: Record<UnitType, UnitDef>;
  rules: RuleSet;
  templates: Template[];
  foods: Food[];
  recipes: Recipe[];
  vegetables: Record<string, Text>;
  tags: Record<string, Text>;
  stock: StockItem[];
  extras: Extra[];
  /** Membership settings. Missing in content published before this existed. */
  access?: Access;
  /** "Support with" choices. Missing in content published before this existed (the built-in list is used). */
  supportOptions?: SupportOption[];
  /** "Eaten outside the plan" log. Missing in content published before this existed (off, with the starter list). */
  outside?: OutsideSettings;
}

/**
 * The built-in data shares some objects between items (both plans use the same
 * level table; foods share measures). A JSON copy gives every item its own
 * objects, so editing one plan or food can never change another.
 */
export const DEFAULT_ACCESS: Required<Access> = { lockFullWeek: false, memberDiscountPct: 10 };

/** The member discount as a fraction (0.1 for 10%). */
export const memberRate = (c: Pick<PlannerContent, "access">) => (c.access?.memberDiscountPct ?? DEFAULT_ACCESS.memberDiscountPct) / 100;

export const SEED_CONTENT: PlannerContent = JSON.parse(
  JSON.stringify({
    units: UNITS,
    rules: DEFAULT_RULES,
    templates: TEMPLATE_LIST,
    foods: Object.values(FOODS),
    recipes: RECIPE_LIST,
    vegetables: VEGETABLES,
    tags: TAGS,
    stock: Object.values(STOCK),
    extras: EXTRAS,
    access: DEFAULT_ACCESS,
    supportOptions: SUPPORT_OPTIONS,
    outside: OUTSIDE_SETTINGS,
  }),
);

/** Membership settings. */
export interface Access {
  /** Free visitors see Monday only. Off until membership billing exists. */
  lockFullWeek: boolean;
  /** Members' discount on every product, in percent (decided 2026-11-08: 10%). */
  memberDiscountPct?: number;
}

/**
 * Fills in settings added after a version was published, so older content keeps working.
 * Content from before support choices were editable also gets the built-in choices added
 * to its plans and the built-in product links (matched by id, never removing anything).
 * Once the dietitian publishes again, her own choices are saved and used as they are.
 */
export function withDefaults(c: PlannerContent): PlannerContent {
  const access = { ...DEFAULT_ACCESS, ...(c.access ?? {}) };
  // Content published before "eaten outside the plan" existed gets it switched off, with the starter list to review.
  const outside: OutsideSettings = c.outside
    ? { ...c.outside, foods: Array.isArray(c.outside.foods) ? c.outside.foods : [] }
    : structuredClone(OUTSIDE_SETTINGS);
  if (c.supportOptions) return { ...c, access, outside };
  const union = (a: string[], b: string[] = []) => [...a, ...b.filter((x) => !a.includes(x))];
  const seedTemplates = new Map(SEED_CONTENT.templates.map((t) => [t.id, t]));
  const seedExtras = new Map(SEED_CONTENT.extras.map((x) => [x.id, x]));
  return {
    ...c,
    access,
    outside,
    supportOptions: structuredClone(SUPPORT_OPTIONS),
    templates: c.templates.map((t) => ({ ...t, supportNeeds: union(t.supportNeeds, seedTemplates.get(t.id)?.supportNeeds) })),
    extras: c.extras.map((x) => ({ ...x, support: union(x.support, seedExtras.get(x.id)?.support) })),
  };
}

/**
 * The support choices a member of this plan can tick: offered by the plan, and
 * matched by at least one approved product they can see. Choices with nothing
 * to recommend stay hidden, so nobody ticks a box and gets nothing.
 */
export function offeredSupport(c: Pick<PlannerContent, "supportOptions" | "extras">, template: Template, style: PlanStyle): SupportOption[] {
  const options = c.supportOptions ?? SUPPORT_OPTIONS;
  return options.filter(
    (o) => template.supportNeeds.includes(o.id) && c.extras.some((x) => x.support.includes(o.id) && extraAllowed(x, style, template.id)),
  );
}

export interface IndexedContent extends PlannerContent {
  foodById: Record<string, Food>;
  recipeById: Record<string, Recipe>;
  templateById: Record<string, Template>;
  stockByFood: Record<string, StockItem>;
  supportOptions: SupportOption[];
  supportById: Record<string, SupportOption>;
  outside: OutsideSettings;
}

const byKey = <T>(items: T[], key: (x: T) => string): Record<string, T> => Object.fromEntries(items.map((x) => [key(x), x]));

export function indexContent(content: PlannerContent): IndexedContent {
  const c = withDefaults(content);
  const supportOptions = c.supportOptions!;
  return {
    ...c,
    outside: c.outside!,
    supportOptions,
    supportById: byKey(supportOptions, (o) => o.id),
    foodById: byKey(c.foods, (f) => f.id),
    recipeById: byKey(c.recipes, (r) => r.id),
    templateById: byKey(c.templates, (t) => t.id),
    stockByFood: byKey(c.stock, (s) => s.foodId),
  };
}

/** A minimal shape check for content read from the database. */
export function looksLikeContent(value: unknown): value is PlannerContent {
  const c = value as PlannerContent;
  return (
    !!c &&
    typeof c === "object" &&
    Array.isArray(c.templates) &&
    Array.isArray(c.foods) &&
    Array.isArray(c.recipes) &&
    Array.isArray(c.stock) &&
    Array.isArray(c.extras) &&
    !!c.units &&
    !!c.rules
  );
}

export type ContentArea = "recipes" | "foods" | "plans" | "rules" | "shop" | "extras" | "vocabulary" | "support" | "outside";

export interface ContentIssue {
  level: "error" | "warning";
  area: ContentArea;
  id?: string;
  message: string;
}

const UNIT_TYPES: UnitType[] = ["S", "P", "F", "Fr", "D"];

function duplicates(ids: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const id of ids) (seen.has(id) ? dup : seen).add(id);
  return [...dup];
}

/**
 * Checks content before it can be published. Errors block publishing because
 * they would break members' plans; warnings are shown but allowed.
 */
export function validateContent(c: PlannerContent): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const err = (area: ContentArea, message: string, id?: string) => issues.push({ level: "error", area, id, message });
  const warn = (area: ContentArea, message: string, id?: string) => issues.push({ level: "warning", area, id, message });
  const ix = indexContent(c);

  for (const d of duplicates(c.foods.map((f) => f.id))) err("foods", `Two foods share the id "${d}".`, d);
  for (const d of duplicates(c.recipes.map((r) => r.id))) err("recipes", `Two recipes share the id "${d}".`, d);
  for (const d of duplicates(c.templates.map((t) => t.id))) err("plans", `Two plans share the id "${d}".`, d);
  for (const d of duplicates(c.stock.map((s) => s.foodId))) err("shop", `Two shop items are linked to the same food "${d}".`, d);
  for (const d of duplicates(c.extras.map((x) => x.id))) err("extras", `Two extras share the id "${d}".`, d);

  const pct = c.access?.memberDiscountPct ?? DEFAULT_ACCESS.memberDiscountPct;
  if (!(pct >= 0 && pct <= 50)) err("rules", "The member discount must be between 0% and 50%.");

  // Support choices: every reference must exist; a choice nobody can see is worth knowing about.
  const supportIds = new Set(ix.supportOptions.map((o) => o.id));
  for (const d of duplicates(ix.supportOptions.map((o) => o.id))) err("support", `Two support choices share the id "${d}".`, d);
  for (const o of ix.supportOptions) {
    if (!o.label.en.trim()) err("support", "A support choice has no English wording.", o.id);
    else if (!o.label.ar.trim()) warn("support", `"${o.label.en}" has no Arabic wording yet.`, o.id);
    const plans = c.templates.filter((t) => t.supportNeeds.includes(o.id));
    if (!o.label.en.trim()) continue;
    if (!plans.length) warn("support", `No plan offers "${o.label.en}", so members won't see it.`, o.id);
    else if (!plans.some((t) => offeredSupport(ix, t, "flexible").some((x) => x.id === o.id)))
      warn("support", `Members won't see "${o.label.en}" until an approved product is linked to it (Extras).`, o.id);
  }
  for (const t of c.templates)
    for (const id of t.supportNeeds) if (!supportIds.has(id)) err("plans", `${t.name.en} offers a support choice that no longer exists ("${id}").`, t.id);
  for (const x of c.extras)
    for (const id of x.support) if (!supportIds.has(id)) err("extras", `${x.name.en} is linked to a support choice that no longer exists ("${id}").`, x.id);

  // Eaten outside the plan: bad numbers block publishing; an unchecked or thin list is a warning.
  const out = ix.outside;
  for (const d of duplicates(out.foods.map((x) => x.id))) err("outside", `Two foods in the "outside the plan" list share the id "${d}".`, d);
  for (const x of out.foods) {
    const label = x.name.en.trim() || x.id;
    if (!x.name.en.trim()) err("outside", `A food in the "outside the plan" list has no English name.`, x.id);
    else if (!x.name.ar.trim()) warn("outside", `"${label}" has no Arabic name yet.`, x.id);
    if (!x.serving.en.trim()) warn("outside", `"${label}" has no serving description (e.g. "1 slice").`, x.id);
    else if (!x.serving.ar.trim()) warn("outside", `"${label}" has no Arabic serving description yet.`, x.id);
    if (!(Number.isFinite(x.kcal) && x.kcal >= 1 && x.kcal <= 3000)) err("outside", `"${label}" needs calories between 1 and 3,000 for one serving.`, x.id);
  }
  if (out.enabled && !out.reviewed) warn("outside", `"Eaten outside the plan" is switched on, but the calorie values aren't marked as checked.`);
  if (out.enabled && out.foods.length === 0) warn("outside", `"Eaten outside the plan" is switched on with an empty list, so members can only add "something else".`);

  for (const u of UNIT_TYPES) {
    if (!(c.units[u]?.kcal > 0)) err("rules", `The ${u} portion unit needs a calorie value above 0.`);
  }

  const r = c.rules;
  if (!(r.minimumKcal?.female >= 1000) || !(r.minimumKcal?.male >= 1000)) err("rules", "Minimum calories must be at least 1,000 for both women and men.");
  if (!(r.deficitKcal >= 0 && r.deficitKcal <= 1000)) err("rules", "The weight-loss deficit must be between 0 and 1,000 kcal.");
  if (!(r.minBmiForLoss >= 15 && r.minBmiForLoss <= 25)) err("rules", "The BMI limit for weight loss must be between 15 and 25.");
  if (!(r.minAge >= 16)) err("rules", "The minimum age must be 16 or more.");

  for (const f of c.foods) {
    if (!UNIT_TYPES.includes(f.unit)) err("foods", `"${f.name.en || f.id}" has an unknown portion unit.`, f.id);
    if (!(f.perUnit > 0)) err("foods", `"${f.name.en || f.id}" needs an amount per portion above 0.`, f.id);
    if (!(f.step > 0)) err("foods", `"${f.name.en || f.id}" needs a rounding step above 0.`, f.id);
    if (!f.name.en && !f.measure.one.en) err("foods", `Food "${f.id}" needs an English name or measure.`, f.id);
    if (!f.name.ar && !f.measure.one.ar) warn("foods", `"${f.name.en || f.measure.one.en}" has no Arabic name.`, f.id);
  }

  let missingMethodsAr = 0;
  for (const rec of c.recipes) {
    const label = rec.name.en || rec.id;
    if (!rec.name.en) err("recipes", `Recipe "${rec.id}" needs an English name.`, rec.id);
    if (!rec.name.ar) warn("recipes", `"${label}" has no Arabic name.`, rec.id);
    if (!rec.method.ar && rec.method.en) missingMethodsAr++;
    if (rec.templates.length === 0) warn("recipes", `"${label}" isn't in any plan, so members won't see it.`, rec.id);
    for (const f of rec.foods) if (!ix.foodById[f]) err("recipes", `"${label}" uses a food that no longer exists ("${f}").`, rec.id);
    for (const v of rec.veg) if (!c.vegetables[v]) err("recipes", `"${label}" uses an unknown vegetable ("${v}").`, rec.id);
    for (const t of rec.tags) if (!c.tags[t]) err("recipes", `"${label}" uses an unknown tag ("${t}").`, rec.id);
    for (const tid of rec.templates) {
      const tpl = ix.templateById[tid];
      if (!tpl) {
        err("recipes", `"${label}" is in a plan that doesn't exist ("${tid}").`, rec.id);
        continue;
      }
      const slot = tpl.slots.find((s) => s.id === rec.slot);
      if (!slot) {
        err("recipes", `"${label}" is set to a meal that the ${tpl.name.en} plan doesn't have.`, rec.id);
        continue;
      }
      const types = rec.foods.map((f) => ix.foodById[f]?.unit).filter(Boolean).sort();
      if (types.join() !== [...slot.units].sort().join()) {
        err(
          "recipes",
          `"${label}" must have exactly one food for each of ${slot.units.map((u) => c.units[u]?.name.en ?? u).join(", ")} (${slot.name.en}).`,
          rec.id,
        );
      }
    }
  }
  if (missingMethodsAr) warn("recipes", `${missingMethodsAr} recipe method${missingMethodsAr === 1 ? " has" : "s have"} no Arabic text yet.`);

  for (const tpl of c.templates) {
    const label = tpl.name.en || tpl.id;
    if (!tpl.name.en) err("plans", `Plan "${tpl.id}" needs an English name.`, tpl.id);
    const levels = Object.keys(tpl.levels).map(Number);
    if (levels.length === 0) err("plans", `${label} needs at least one calorie level.`, tpl.id);
    for (const level of levels) {
      let shapeOk = true;
      for (const slot of tpl.slots) {
        const counts = tpl.levels[level]?.[slot.id];
        if (!Array.isArray(counts) || counts.length !== slot.units.length || counts.some((n) => !(Number.isInteger(n) && n >= 0))) {
          err("plans", `${label}, ${level} kcal: ${slot.name.en} needs a whole number for each portion unit.`, tpl.id);
          shapeOk = false;
        }
      }
      if (shapeOk) {
        const kcal = levelKcal(tpl, level, c.units);
        if (Math.abs(kcal - level) > 50) warn("plans", `${label}, ${level} kcal level actually gives ${Math.round(kcal)} kcal.`, tpl.id);
      }
    }
    const bySlot = recipesBySlot(tpl, c.recipes);
    for (const slot of tpl.slots) {
      const n = bySlot[slot.id].length;
      if (n === 0) err("plans", `${label} has no recipes for ${slot.name.en}.`, tpl.id);
      else if (n < 4) warn("plans", `${label} has only ${n} recipe${n === 1 ? "" : "s"} for ${slot.name.en}.`, tpl.id);
    }
  }

  for (const s of c.stock) {
    if (!ix.foodById[s.foodId]) err("shop", `A shop item is linked to a food that no longer exists ("${s.foodId}").`, s.foodId);
    if (!(s.covers > 0)) err("shop", `"${s.name.en}" needs a pack coverage above 0.`, s.foodId);
    if (!(s.price >= 0)) err("shop", `"${s.name.en}" needs a price.`, s.foodId);
  }

  for (const x of c.extras) {
    if (!x.name.en) err("extras", `Extra "${x.id}" needs an English name.`, x.id);
    if (!(x.price >= 0)) err("extras", `"${x.name.en}" needs a price.`, x.id);
    for (const t of x.templates ?? []) if (!ix.templateById[t]) err("extras", `"${x.name.en}" is limited to a plan that doesn't exist ("${t}").`, x.id);
  }

  const badLink = (url?: string) => !!url && !/^https:\/\/\S+$/.test(url.trim());
  for (const tpl of c.templates) {
    if (badLink(tpl.welcomeVideoUrl)) err("plans", `${tpl.name.en}: the welcome video link must start with https://`, tpl.id);
    if ((tpl.highlights?.length ?? 0) > 3) err("plans", `${tpl.name.en}: use at most three highlights.`, tpl.id);
  }
  for (const rec of c.recipes) {
    if (badLink(rec.videoUrl)) err("recipes", `"${rec.name.en || rec.id}": the video link must start with https://`, rec.id);
    if (badLink(rec.photoUrl)) err("recipes", `"${rec.name.en || rec.id}": the photo link must start with https://`, rec.id);
  }

  for (const [id, t] of Object.entries(c.vegetables)) if (!t.en) err("vocabulary", `Vegetable "${id}" needs an English name.`, id);
  for (const [id, t] of Object.entries(c.tags)) if (!t.en) err("vocabulary", `Tag "${id}" needs an English name.`, id);

  return issues;
}
