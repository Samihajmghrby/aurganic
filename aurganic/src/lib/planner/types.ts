/**
 * Core planner types. Everything the dietitian can change (units, foods,
 * recipes, plan levels, rules) is plain data, so it can move into the
 * database and admin panel without changing the logic that uses it.
 */

export type Locale = "en" | "ar";
export type Text = Record<Locale, string>;

/** Portion unit codes: starch, protein, fat, fruit, dairy. */
export type UnitType = "S" | "P" | "F" | "Fr" | "D";

export interface UnitDef {
  code: UnitType;
  name: Text;
  kcal: number;
}

export type Sex = "female" | "male";
export type Goal = "lose" | "maintain";
export type PlanStyle = "strict" | "flexible";
/** Id of a support choice; the choices themselves are content (`SupportOption`). */
export type SupportNeed = string;

/** A "support with" choice in the profile, matched to extras that list its id. */
export interface SupportOption {
  id: string;
  /** Shown in the profile, e.g. "Trouble sleeping". */
  label: Text;
  /** Shown on product cards, e.g. "For better sleep". */
  short: Text;
}

export interface Profile {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  /** Activity factor, one of RuleSet.activityFactors values. */
  activity: number;
  goal: Goal;
  style: PlanStyle;
  support: SupportNeed[];
  safety: {
    pregnantOrBreastfeeding: boolean;
    glucoseLoweringMeds: boolean;
    eatingDisorder: boolean;
  };
  /** Condition ids the member chose (see `CONDITIONS`). Missing = none. */
  conditions?: string[];
}

export interface RuleSet {
  deficitKcal: number;
  /** Lowest daily target the planner will set, per sex. */
  minimumKcal: Record<Sex, number>;
  /** Below this BMI, weight loss is switched to maintenance. */
  minBmiForLoss: number;
  minAge: number;
  activityFactors: number[];
  /**
   * Which safety answers stop the plan and send the member to a consultation.
   * Missing = all off (decided by the dietitian on 2026-12-10: every member gets an automated plan).
   * Each switch can be turned back on in Admin → Settings → Calculation rules.
   */
  safetyGate?: SafetyGate;
}

export interface SafetyGate {
  underAge: boolean;
  pregnancy: boolean;
  medication: boolean;
  eatingDisorder: boolean;
}

/** A household measure, singular and plural, in both languages. */
export interface Measure {
  one: Text;
  many: Text;
  /** Grams are shown as numbers, never fractions. */
  grams?: boolean;
}

export interface Food {
  id: string;
  unit: UnitType;
  name: Text;
  /** Amount of `measure` that equals one portion unit. */
  perUnit: number;
  measure: Measure;
  /** Amounts are rounded to multiples of this. */
  step: number;
  /** How many grams one portion unit weighs (as eaten). Needed to turn recipe grams into nutrients. */
  gramsPerUnit?: number;
  /** Nutrients per 100 g, with where each number came from. Missing = not entered yet. */
  nutrition?: FoodNutrition;
  /** Diet flags, each confirmed by the dietitian. Missing flag = unknown (filters treat unknown as not safe). */
  flags?: FoodFlags;
}

export type NutrientId =
  | "kcal" | "protein" | "carb" | "fibre" | "sugar" | "addedSugar"
  | "fat" | "satFat" | "sodium" | "potassium";

export type DataStatus = "draft" | "calculated" | "verified" | "labTested";

export interface FoodNutrition {
  /** Value per 100 g (kcal, g, or mg for sodium and potassium). */
  per100g: Partial<Record<NutrientId, number>>;
  /** Id of a row in `PlannerContent.sources`. */
  sourceId: string;
  status: DataStatus;
  verifiedBy?: string;
  verifiedAt?: string;
}

export type Level3 = "low" | "medium" | "high";

export interface FoodFlags {
  glutenFree?: boolean;
  lactose?: "none" | Level3;
  fodmap?: Level3;
  purine?: Level3;
  /** Allergen ids (e.g. "milk", "egg", "sesame", "tree-nuts", "gluten", "fish"). */
  allergens?: string[];
}

export interface DataSource {
  id: string;
  name: string;
  version?: string;
  url?: string;
  licence?: string;
}

/** One ingredient of a recipe, in grams. */
export interface Ingredient {
  foodId: string;
  grams: number;
  state: "raw" | "cooked";
}

export interface Slot {
  id: string;
  name: Text;
  units: UnitType[];
}

export interface Template {
  id: string;
  name: Text;
  /** Set when the condition applies to one sex only (PCOS: female). */
  fixedSex?: Sex;
  /** The "support with" choices offered for this plan. */
  supportNeeds: SupportNeed[];
  /** Up to three short lines shown when a member's plan is revealed. */
  highlights?: Text[];
  /** Link to the dietitian's welcome video for this plan (Instagram, YouTube…). */
  welcomeVideoUrl?: string;
  slots: Slot[];
  /** Plan level (kcal) -> slot id -> unit counts, in the slot's unit order. */
  levels: Record<number, Record<string, number[]>>;
  /** Calories counted for unlimited non-starchy vegetables per day. */
  vegKcal: number;
}

export interface Recipe {
  id: string;
  slot: string;
  templates: string[];
  name: Text;
  foods: string[];
  /** Ids into the VEGETABLES dictionary. */
  veg: string[];
  /** Ids into the TAGS dictionary. */
  tags: string[];
  /** An empty Arabic string means "not translated yet"; English is shown. */
  method: Text;
  /** Link to a short video of the dietitian cooking it. */
  videoUrl?: string;
  /** Link to a photo of the finished dish, shown beside the meal. Square works best; nothing is shown without one. */
  photoUrl?: string;
  /** Ingredients in grams, for nutrient calculation (cookbook recipes). Missing = exchange-only recipe. */
  ingredients?: Ingredient[];
  /** How many servings the ingredients make. */
  servings?: number;
  /** Rough cost of one serving, in USD. */
  costPerServing?: number;
  /** Where the recipe came from, e.g. "Healthy Lebanese Cookbook p. 57". */
  reference?: string;
}

export interface StockItem {
  foodId: string;
  /** Shopify product variant id, filled in when the store exists. */
  shopifyVariantId?: string;
  name: Text;
  pack: Text;
  /** How much of the food's measure one pack covers. */
  covers: number;
  price: number;
}

export interface Extra {
  id: string;
  shopifyProductId?: string;
  category: Text;
  isFood: boolean;
  name: Text;
  note: Text;
  price: number;
  support: SupportNeed[];
  approved: boolean;
  /** Plans this extra is offered in. Empty or missing = every plan. */
  templates?: string[];
}

/** A food members often eat outside their plan (a manoushe, a soft drink). */
export interface OutsideFood {
  id: string;
  name: Text;
  /** What one serving is, e.g. "1 medium piece". */
  serving: Text;
  /** Rough calories in one serving. Members never see this number per food; only the day's total. */
  kcal: number;
}

/**
 * "Eaten outside the plan": an optional, quiet log for food that wasn't in the plan.
 * Off until the dietitian switches it on; information only, nothing in the plan changes.
 */
export interface OutsideSettings {
  enabled: boolean;
  /** The dietitian has checked the calorie values in the list. */
  reviewed: boolean;
  foods: OutsideFood[];
}

/** Day index 0-6 -> slot id -> recipe id. */
export type WeekPicks = Record<string, string>[];
