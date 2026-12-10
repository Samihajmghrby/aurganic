import type { OutsideFood, OutsideSettings } from "../types";

const f = (id: string, en: string, ar: string, servingEn: string, servingAr: string, kcal: number): OutsideFood => ({
  id,
  name: { en, ar },
  serving: { en: servingEn, ar: servingAr },
  kcal,
});

/**
 * Common foods members eat outside their plan, with ROUGH calories for one serving.
 * DRAFT: every number is an approximation written by Claude, not checked by the dietitian.
 * She corrects the list in Admin → Settings → Eaten outside the plan before switching it on.
 */
export const OUTSIDE_FOODS: OutsideFood[] = [
  f("manoushe-zaatar", "Manoushe with za'atar", "منقوشة زعتر", "1 medium", "منقوشة متوسطة", 350),
  f("manoushe-cheese", "Manoushe with cheese", "منقوشة جبنة", "1 medium", "منقوشة متوسطة", 450),
  f("falafel-sandwich", "Falafel sandwich", "ساندويش فلافل", "1 sandwich", "ساندويش واحد", 450),
  f("shawarma-sandwich", "Shawarma sandwich", "ساندويش شاورما", "1 sandwich", "ساندويش واحد", 500),
  f("burger", "Burger", "برغر", "1 burger", "ساندويش واحد", 550),
  f("pizza", "Pizza", "بيتزا", "1 slice", "شريحة واحدة", 280),
  f("fries", "French fries", "بطاطا مقلية", "1 medium portion", "حصة متوسطة", 350),
  f("hummus", "Hummus", "حمص", "3 tablespoons", "3 ملاعق كبيرة", 100),
  f("fatteh", "Fatteh", "فتّة", "1 medium bowl", "صحن متوسط", 450),
  f("kibbeh", "Fried kibbeh", "كبّة مقلية", "1 piece", "حبة واحدة", 170),
  f("sambousek", "Sambousek", "سمبوسك", "1 piece", "حبة واحدة", 110),
  f("fatayer", "Spinach fatayer", "فطيرة سبانخ", "1 piece", "حبة واحدة", 180),
  f("croissant", "Croissant", "كرواسان", "1 plain", "حبة سادة", 260),
  f("knefeh", "Knefeh", "كنافة", "1 medium portion", "حصة متوسطة", 420),
  f("baklava", "Baklava", "بقلاوة", "1 piece", "قطعة واحدة", 180),
  f("maamoul", "Ma'amoul", "معمول", "1 piece", "حبة واحدة", 130),
  f("cake", "Cake", "كاتو", "1 slice", "قطعة واحدة", 350),
  f("ice-cream", "Ice cream", "بوظة", "1 scoop", "كرة واحدة", 140),
  f("chocolate", "Chocolate", "شوكولاتة", "4 squares", "4 مربعات", 140),
  f("chips", "Chips", "شيبس", "1 small bag", "كيس صغير", 160),
  f("nuts", "Nuts", "مكسرات", "1 handful (30 g)", "حفنة (30 غ)", 180),
  f("soft-drink", "Soft drink", "مشروب غازي", "1 can (330 ml)", "علبة (330 مل)", 140),
  f("juice", "Fruit juice", "عصير فواكه", "1 glass (250 ml)", "كوب (250 مل)", 110),
  f("coffee-milk-sugar", "Coffee with milk and sugar", "قهوة بالحليب والسكر", "1 cup", "كوب واحد", 120),
];

/** Off, and unchecked, until the dietitian reviews the list and switches it on. */
export const OUTSIDE_SETTINGS: OutsideSettings = { enabled: false, reviewed: false, foods: OUTSIDE_FOODS };
