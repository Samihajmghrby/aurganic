import type { Goal, Profile, RuleSet, SafetyGate, Template, UnitDef, UnitType } from "./types";
import { UNITS } from "./data/units";

export type InputError = "age" | "height" | "weight" | "activity";
export type ConsultReason = "underAge" | "pregnancy" | "medication" | "eatingDisorder";
export type PlanNote = "bmiTooLowForLoss" | "heldAtMinimum" | "aboveMaxLevel";

/** All switches off: the default the dietitian chose on 2026-12-10. */
export const GATE_OFF: SafetyGate = { underAge: false, pregnancy: false, medication: false, eatingDisorder: false };
export const GATE_ON: SafetyGate = { underAge: true, pregnancy: true, medication: true, eatingDisorder: true };

export interface PlanTargets {
  status: "ok";
  sex: Profile["sex"];
  bmr: number;
  tdee: number;
  bmi: number;
  goal: Goal;
  targetKcal: number;
  level: number;
  /** Slot id -> unit counts for this level. */
  units: Record<string, number[]>;
  /** Total units of each type per day. */
  daily: Record<UnitType, number>;
  /** Calories the plan level actually provides, vegetables included. */
  planKcal: number;
  notes: PlanNote[];
}

export type CalculationResult =
  | { status: "invalid"; errors: InputError[] }
  | { status: "consult"; reasons: ConsultReason[] }
  | PlanTargets;

/** Resting energy, Mifflin-St Jeor. */
export function mifflinStJeor(sex: Profile["sex"], weightKg: number, heightCm: number, age: number): number {
  return 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
}

export function nearestLevel(levels: number[], target: number): number {
  return levels.reduce((best, l) => (Math.abs(l - target) < Math.abs(best - target) ? l : best));
}

export function levelKcal(template: Template, level: number, units: Record<UnitType, UnitDef> = UNITS): number {
  const counts = template.levels[level];
  let total = template.vegKcal;
  for (const slot of template.slots) {
    slot.units.forEach((u, i) => {
      total += counts[slot.id][i] * units[u].kcal;
    });
  }
  return total;
}

export function calculate(
  profile: Profile,
  template: Template,
  rules: RuleSet,
  unitDefs: Record<UnitType, UnitDef> = UNITS,
): CalculationResult {
  const errors: InputError[] = [];
  if (!(profile.age >= 10 && profile.age <= 90)) errors.push("age");
  if (!(profile.heightCm >= 130 && profile.heightCm <= 210)) errors.push("height");
  if (!(profile.weightKg >= 35 && profile.weightKg <= 250)) errors.push("weight");
  if (!rules.activityFactors.includes(profile.activity)) errors.push("activity");
  if (errors.length) return { status: "invalid", errors };

  const sex = template.fixedSex ?? profile.sex;
  const gate = rules.safetyGate ?? GATE_OFF;
  const reasons: ConsultReason[] = [];
  if (gate.underAge && profile.age < rules.minAge) reasons.push("underAge");
  if (gate.pregnancy && sex === "female" && profile.safety.pregnantOrBreastfeeding) reasons.push("pregnancy");
  if (gate.medication && profile.safety.glucoseLoweringMeds) reasons.push("medication");
  if (gate.eatingDisorder && profile.safety.eatingDisorder) reasons.push("eatingDisorder");
  if (reasons.length) return { status: "consult", reasons };

  const bmr = mifflinStJeor(sex, profile.weightKg, profile.heightCm, profile.age);
  const tdee = bmr * profile.activity;
  const bmi = profile.weightKg / (profile.heightCm / 100) ** 2;
  const notes: PlanNote[] = [];

  let goal = profile.goal;
  if (goal === "lose" && bmi < rules.minBmiForLoss) {
    goal = "maintain";
    notes.push("bmiTooLowForLoss");
  }
  let targetKcal = goal === "lose" ? tdee - rules.deficitKcal : tdee;
  if (targetKcal < rules.minimumKcal[sex]) {
    targetKcal = rules.minimumKcal[sex];
    notes.push("heldAtMinimum");
  }
  const levels = Object.keys(template.levels).map(Number);
  if (targetKcal > Math.max(...levels) + 100) notes.push("aboveMaxLevel");

  const level = nearestLevel(levels, targetKcal);
  const units = template.levels[level];
  const daily: Record<UnitType, number> = { S: 0, P: 0, F: 0, Fr: 0, D: 0 };
  for (const slot of template.slots) {
    slot.units.forEach((u, i) => {
      daily[u] += units[slot.id][i];
    });
  }

  return {
    status: "ok",
    sex,
    bmr,
    tdee,
    bmi,
    goal,
    targetKcal,
    level,
    units,
    daily,
    planKcal: levelKcal(template, level, unitDefs),
    notes,
  };
}
