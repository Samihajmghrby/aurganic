import type { Extra, StockItem } from "../types";

/**
 * Items AURGANIC stocks, linked to planner foods. Example prices and pack
 * sizes until the Shopify catalogue exists; then prices come from Shopify.
 * `covers` = how much of the food's recipe measure one pack provides.
 */
const STOCK_LIST: StockItem[] = [
  { foodId: "oats", name: { en: "Rolled Oats", ar: "شوفان" }, pack: { en: "500 g bag", ar: "كيس 500 غ" }, covers: 100, price: 4.5 },
  { foodId: "freekeh", name: { en: "Smoked Freekeh", ar: "فريكة مدخّنة" }, pack: { en: "500 g bag", ar: "كيس 500 غ" }, covers: 8, price: 5 },
  { foodId: "bulgur", name: { en: "Coarse Bulgur", ar: "برغل خشن" }, pack: { en: "1 kg bag", ar: "كيس 1 كغ" }, covers: 16, price: 3.5 },
  { foodId: "quinoa", name: { en: "White Quinoa", ar: "كينوا بيضاء" }, pack: { en: "500 g bag", ar: "كيس 500 غ" }, covers: 9, price: 7 },
  { foodId: "tahini", name: { en: "Pure Tahini", ar: "طحينة صافية" }, pack: { en: "450 g jar", ar: "مرطبان 450 غ" }, covers: 30, price: 6 },
  { foodId: "almonds", name: { en: "Raw Almonds", ar: "لوز نيء" }, pack: { en: "250 g pack", ar: "علبة 250 غ" }, covers: 200, price: 6.5 },
  { foodId: "walnuts", name: { en: "Walnut Halves", ar: "أنصاف جوز" }, pack: { en: "250 g pack", ar: "علبة 250 غ" }, covers: 125, price: 7.5 },
  { foodId: "pumpkin", name: { en: "Pumpkin Seeds", ar: "بزر يقطين" }, pack: { en: "200 g pack", ar: "علبة 200 غ" }, covers: 22, price: 5 },
  { foodId: "roastedChick", name: { en: "Roasted Chickpeas", ar: "حمص محمّص" }, pack: { en: "200 g pack", ar: "علبة 200 غ" }, covers: 22, price: 4 },
  { foodId: "oil", name: { en: "Extra Virgin Olive Oil", ar: "زيت زيتون بكر ممتاز" }, pack: { en: "750 ml bottle", ar: "قنينة 750 مل" }, covers: 150, price: 13 },
  { foodId: "crackers", name: { en: "Whole-Grain Crackers", ar: "بسكويت الحبوب الكاملة" }, pack: { en: "200 g box", ar: "علبة 200 غ" }, covers: 200, price: 4 },
  { foodId: "popcorn", name: { en: "Popcorn Kernels", ar: "حبوب فشار" }, pack: { en: "500 g bag", ar: "كيس 500 غ" }, covers: 60, price: 3 },
];

export const STOCK: Record<string, StockItem> = Object.fromEntries(STOCK_LIST.map((x) => [x.foodId, x]));

const x = (
  id: string,
  categoryEn: string,
  categoryAr: string,
  isFood: boolean,
  nameEn: string,
  nameAr: string,
  noteEn: string,
  price: number,
  support: Extra["support"],
  templates?: string[],
): Extra => ({
  templates,
  id,
  category: { en: categoryEn, ar: categoryAr },
  isFood,
  name: { en: nameEn, ar: nameAr },
  note: { en: noteEn, ar: "" },
  price,
  support,
  approved: true,
});

/** Approved extras for the rail. Example products, for dietitian sign-off. */
export const EXTRAS: Extra[] = [
  x("protein", "AURGANIC", "AURGANIC", true, "AURGANIC Daily Protein", "بروتين AURGANIC اليومي", "Her own formula. Mix into oats or ayran.", 32, ["cravings", "energy", "hunger", "recovery"]),
  x("scale", "Kitchen", "المطبخ", false, "Digital kitchen scale", "ميزان مطبخ رقمي", "Weigh your portions to the gram.", 15, []),
  x("inositol", "Supplement", "مكمّل غذائي", false, "Myo-inositol blend", "مزيج ميو-إينوزيتول", "Widely used in PCOS care. Ask your doctor first if you take medication.", 28, ["cycles", "cravings"], ["pcos"]),
  x("spearmint", "Tea", "شاي", true, "Spearmint tea, 20 bags", "شاي النعناع البستاني، 20 كيس", "A caffeine-free favorite in PCOS routines.", 5, ["skin", "hair"], ["pcos"]),
  x("serum", "Skin care", "العناية بالبشرة", false, "Niacinamide serum", "سيروم النياسيناميد", "Lightweight daily care for oily, blemish-prone skin.", 16, ["skin"], ["pcos"]),
  x("vitd", "Supplement", "مكمّل غذائي", false, "Vitamin D3", "فيتامين D3", "Best taken after a blood test shows you need it.", 12, ["energy"]),
  x("choc", "Snack", "سناك", true, "85% dark chocolate", "شوكولا داكنة 85%", "Two squares as an occasional treat.", 4, ["cravings"]),
  x("scalp", "Hair care", "العناية بالشعر", false, "Scalp care serum", "سيروم لفروة الرأس", "A nourishing routine for thinning-prone hair.", 22, ["hair"], ["pcos"]),
  x("omega", "Supplement", "مكمّل غذائي", false, "Omega-3 fish oil", "زيت السمك أوميغا 3", "For weeks without oily fish.", 18, ["skin", "energy"]),
  x("chia", "Pantry", "المؤونة", true, "Chia seeds, 250 g", "بذور الشيا، 250 غ", "Stir into oats or yogurt for extra fiber.", 5, ["cravings", "hunger", "bloating"]),
  x("cleanser", "Skin care", "العناية بالبشرة", false, "Gentle salicylic cleanser", "غسول لطيف بحمض الساليسيليك", "Daily cleanser for breakout-prone skin.", 14, ["skin"], ["pcos"]),
  x("zaatar", "Pantry", "المؤونة", true, "Za'atar & sumac duo", "زعتر وسمّاق", "Big flavor, almost no calories.", 6, []),
];
