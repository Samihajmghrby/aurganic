import type { Slot, Template } from "../types";

/**
 * Condition templates. Every recipe in a slot uses the slot's unit types, so
 * any choice keeps the member on target. Levels give units per slot, in the
 * slot's unit order. All values are drafts for dietitian sign-off.
 */

const FIVE_SLOTS: Slot[] = [
  { id: "b", name: { en: "Breakfast", ar: "الفطور" }, units: ["S", "P", "F"] },
  { id: "s1", name: { en: "Morning snack", ar: "وجبة خفيفة صباحية" }, units: ["Fr", "D"] },
  { id: "l", name: { en: "Lunch", ar: "الغداء" }, units: ["S", "P", "F"] },
  { id: "s2", name: { en: "Afternoon snack", ar: "وجبة خفيفة بعد الظهر" }, units: ["S", "F"] },
  { id: "d", name: { en: "Dinner", ar: "العشاء" }, units: ["S", "P", "F"] },
];

const LEVELS_1200_2400: Template["levels"] = {
  1200: { b: [1, 2, 1], s1: [1, 1], l: [2, 3, 1], s2: [1, 1], d: [1, 2, 1] },
  1400: { b: [2, 2, 1], s1: [1, 1], l: [2, 3, 2], s2: [1, 1], d: [1, 3, 1] },
  1600: { b: [2, 2, 2], s1: [1, 1], l: [3, 3, 2], s2: [1, 2], d: [1, 3, 2] },
  1800: { b: [2, 3, 2], s1: [1, 1], l: [3, 4, 2], s2: [1, 2], d: [2, 3, 2] },
  2000: { b: [3, 3, 2], s1: [1, 1], l: [3, 4, 3], s2: [1, 2], d: [2, 4, 2] },
  2200: { b: [3, 3, 3], s1: [2, 1], l: [3, 4, 3], s2: [2, 2], d: [2, 4, 3] },
  2400: { b: [3, 4, 3], s1: [2, 1], l: [4, 5, 3], s2: [2, 2], d: [2, 4, 3] },
};

export const PCOS: Template = {
  id: "pcos",
  name: { en: "PCOS", ar: "تكيّس المبايض" },
  fixedSex: "female",
  supportNeeds: ["energy", "cravings", "hunger", "sleep", "stress", "bloating", "recovery", "skin", "hair", "cycles"],
  // Draft wording for the dietitian to approve.
  highlights: [
    { en: "Every meal pairs slow carbs with protein for steadier energy", ar: "كل وجبة تجمع النشويات البطيئة مع البروتين لطاقة أكثر ثباتاً" },
    { en: "Portions sized for your body, not a one-size diet", ar: "حصص محسوبة لجسمك، لا حمية واحدة للجميع" },
    { en: "Lebanese dishes you already love, balanced for PCOS", ar: "أطباق لبنانية مألوفة، متوازنة لتكيّس المبايض" },
  ],
  vegKcal: 75,
  slots: FIVE_SLOTS,
  levels: LEVELS_1200_2400,
};

/** For women and men, so it needs higher levels for larger male targets. */
export const INSULIN_RESISTANCE: Template = {
  id: "ir",
  name: { en: "Insulin resistance", ar: "مقاومة الإنسولين" },
  supportNeeds: ["energy", "cravings", "hunger", "sleep", "stress", "bloating", "recovery", "skin", "hair"],
  // Draft wording for the dietitian to approve.
  highlights: [
    { en: "Carbs spread evenly through the day to avoid big spikes", ar: "النشويات موزعة على اليوم لتجنّب الارتفاعات الكبيرة" },
    { en: "Portions sized for your body, not a one-size diet", ar: "حصص محسوبة لجسمك، لا حمية واحدة للجميع" },
    { en: "Familiar Lebanese dishes, balanced for steady blood sugar", ar: "أطباق لبنانية مألوفة، متوازنة لسكر أكثر استقراراً" },
  ],
  vegKcal: 75,
  slots: FIVE_SLOTS,
  levels: {
    ...LEVELS_1200_2400,
    2600: { b: [3, 4, 3], s1: [2, 1], l: [4, 5, 3], s2: [2, 2], d: [4, 5, 3] },
    2800: { b: [3, 5, 3], s1: [2, 1], l: [5, 5, 3], s2: [2, 3], d: [4, 5, 3] },
  },
};

/** In the order members see them. */
export const TEMPLATE_LIST: Template[] = [PCOS, INSULIN_RESISTANCE];
export const TEMPLATES: Record<string, Template> = Object.fromEntries(TEMPLATE_LIST.map((t) => [t.id, t]));
