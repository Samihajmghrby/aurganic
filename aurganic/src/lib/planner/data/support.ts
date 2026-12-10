import type { SupportOption } from "../types";

const o = (id: string, en: string, ar: string, shortEn: string, shortAr: string): SupportOption => ({
  id,
  label: { en, ar },
  short: { en: shortEn, ar: shortAr },
});

/**
 * "What else would you like support with?" Goals, never diseases. A choice is
 * shown to a member only when an approved product matches it for their plan.
 * Draft list for dietitian review; she edits it in Admin → Settings.
 */
export const SUPPORT_OPTIONS: SupportOption[] = [
  o("energy", "Low energy", "طاقة منخفضة", "low energy", "الطاقة المنخفضة"),
  o("cravings", "Sugar cravings", "الرغبة الشديدة بالسكريات", "sugar cravings", "الرغبة بالسكريات"),
  o("hunger", "Hungry between meals", "الجوع بين الوجبات", "hunger between meals", "الجوع بين الوجبات"),
  o("sleep", "Trouble sleeping", "صعوبة في النوم", "better sleep", "النوم"),
  o("stress", "Stress", "التوتر", "stress", "التوتر"),
  o("bloating", "Bloating or digestion", "الانتفاخ أو الهضم", "digestion", "الهضم"),
  o("recovery", "Workout recovery", "التعافي بعد التمرين", "workout recovery", "التعافي بعد التمرين"),
  o("skin", "Breakouts or oily skin", "حبوب أو بشرة دهنية", "breakouts", "الحبوب"),
  o("hair", "Hair thinning", "تساقط الشعر", "hair thinning", "تساقط الشعر"),
  o("cycles", "Irregular cycles", "دورة غير منتظمة", "irregular cycles", "الدورة غير المنتظمة"),
];
