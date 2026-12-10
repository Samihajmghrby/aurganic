import type { RuleSet, UnitDef, UnitType } from "../types";

/** Portion units. Calorie values are the dietitian's to set. */
export const UNITS: Record<UnitType, UnitDef> = {
  S: { code: "S", name: { en: "Starch", ar: "نشويات" }, kcal: 80 },
  P: { code: "P", name: { en: "Protein", ar: "بروتين" }, kcal: 55 },
  F: { code: "F", name: { en: "Fat", ar: "دهون" }, kcal: 45 },
  Fr: { code: "Fr", name: { en: "Fruit", ar: "فاكهة" }, kcal: 60 },
  D: { code: "D", name: { en: "Dairy", ar: "ألبان" }, kcal: 100 },
};

export const DEFAULT_RULES: RuleSet = {
  deficitKcal: 500,
  // Draft values for dietitian sign-off.
  minimumKcal: { female: 1200, male: 1500 },
  minBmiForLoss: 18.5,
  minAge: 18,
  activityFactors: [1.2, 1.375, 1.55, 1.725],
};
