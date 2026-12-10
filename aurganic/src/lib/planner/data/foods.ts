import type { Food, Measure, UnitType } from "../types";

const m = (en: [string, string], ar: [string, string], grams = false): Measure => ({
  one: { en: en[0], ar: ar[0] },
  many: { en: en[1], ar: ar[1] },
  grams,
});

const CUP = m(["cup", "cups"], ["كوب", "أكواب"]);
const TBSP = m(["tbsp", "tbsp"], ["ملعقة كبيرة", "ملاعق كبيرة"]);
const TSP = m(["tsp", "tsp"], ["ملعقة صغيرة", "ملاعق صغيرة"]);
const G = m(["g", "g"], ["غ", "غ"], true);

const f = (
  id: string,
  unit: UnitType,
  en: string,
  ar: string,
  perUnit: number,
  measure: Measure,
  step: number,
): Food => ({ id, unit, name: { en, ar }, perUnit, measure, step });

/** Household measure per portion unit. Draft values for dietitian review. */
const LIST: Food[] = [
  f("wwBread", "S", "whole-wheat bread", "خبز القمح الكامل", 1, m(["slice", "slices"], ["شريحة", "شرائح"]), 0.5),
  f("arabic", "S", "whole-wheat Arabic bread", "خبز عربي من القمح الكامل", 0.25, m(["loaf", "loaves"], ["رغيف", "أرغفة"]), 0.25),
  f("oats", "S", "rolled oats (dry)", "شوفان (غير مطبوخ)", 3, TBSP, 1),
  f("foul", "S", "cooked fava beans (foul)", "فول مدمس مطبوخ", 0.5, CUP, 0.25),
  f("tortilla", "S", "", "", 1, m(["small whole-wheat tortilla", "small whole-wheat tortillas"], ["رغيف تورتيلا صغير من القمح الكامل", "أرغفة تورتيلا صغيرة من القمح الكامل"]), 0.5),
  f("freekeh", "S", "cooked freekeh", "فريكة مطبوخة", 0.5, CUP, 0.25),
  f("bulgur", "S", "cooked bulgur", "برغل مطبوخ", 0.5, CUP, 0.25),
  f("brownRice", "S", "cooked brown rice", "أرز بني مطبوخ", 1 / 3, CUP, 1 / 3),
  f("quinoa", "S", "cooked quinoa", "كينوا مطبوخة", 1 / 3, CUP, 1 / 3),
  f("wwPasta", "S", "cooked whole-wheat pasta", "معكرونة القمح الكامل مطبوخة", 1 / 3, CUP, 1 / 3),
  f("sweetPot", "S", "baked sweet potato", "بطاطا حلوة مشوية", 100, G, 10),
  f("whiteBeans", "S", "cooked white beans", "فاصوليا بيضاء مطبوخة", 0.5, CUP, 0.25),
  f("hummus", "S", "hummus", "حمص بطحينة", 3, TBSP, 1),
  f("roastedChick", "S", "roasted chickpeas", "حمص محمّص", 3, TBSP, 1),
  f("popcorn", "S", "air-popped popcorn", "فشار بدون زيت", 3, CUP, 0.5),
  f("crackers", "S", "whole-grain crackers", "بسكويت مالح من الحبوب الكاملة", 15, G, 5),
  f("chicken", "P", "grilled chicken breast", "صدر دجاج مشوي", 30, G, 5),
  f("egg", "P", "", "", 1, m(["egg", "eggs"], ["بيضة", "بيضات"]), 1),
  f("greekYog", "P", "low-fat Greek yogurt", "لبن يوناني قليل الدسم", 1 / 3, CUP, 1 / 3),
  f("cottage", "P", "low-fat cottage cheese", "جبنة كوتاج قليلة الدسم", 0.25, CUP, 0.25),
  f("tuna", "P", "tuna in water, drained", "تونة بالماء مصفّاة", 0.25, CUP, 0.25),
  f("whiteFish", "P", "white fish (e.g. sea bream)", "سمك أبيض", 30, G, 5),
  f("leanBeef", "P", "lean minced beef", "لحم بقر مفروم قليل الدهن", 30, G, 5),
  f("salmon", "P", "salmon fillet", "فيليه سلمون", 30, G, 5),
  f("shrimp", "P", "cooked shrimp", "قريدس مطبوخ", 30, G, 5),
  f("mincedChicken", "P", "minced chicken", "دجاج مفروم", 30, G, 5),
  f("oil", "F", "olive oil", "زيت زيتون", 1, TSP, 0.5),
  f("labneh", "F", "labneh", "لبنة", 2, TBSP, 1),
  f("walnuts", "F", "", "", 4, m(["walnut half", "walnut halves"], ["نصف جوزة", "أنصاف جوز"]), 1),
  f("almonds", "F", "", "", 6, m(["almond", "almonds"], ["حبة لوز", "حبات لوز"]), 1),
  f("avocado", "F", "mashed avocado", "أفوكادو مهروس", 2, TBSP, 1),
  f("tahini", "F", "tahini", "طحينة", 0.5, TBSP, 0.5),
  f("pumpkin", "F", "pumpkin seeds", "بزر اليقطين", 1, TBSP, 0.5),
  f("apple", "Fr", "", "", 1, m(["small apple", "small apples"], ["تفاحة صغيرة", "تفاحات صغيرة"]), 0.5),
  f("berries", "Fr", "mixed berries", "توت مشكّل", 0.75, CUP, 0.25),
  f("pear", "Fr", "", "", 1, m(["small pear", "small pears"], ["إجاصة صغيرة", "إجاصات صغيرة"]), 0.5),
  f("orange", "Fr", "", "", 1, m(["small orange", "small oranges"], ["برتقالة صغيرة", "برتقالات صغيرة"]), 0.5),
  f("pom", "Fr", "pomegranate seeds", "حب الرمان", 0.5, CUP, 0.25),
  f("figs", "Fr", "", "", 2, m(["small fresh fig", "small fresh figs"], ["تينة طازجة صغيرة", "تينات طازجة صغيرة"]), 1),
  f("ayran", "D", "ayran (laban drink)", "عيران", 1, CUP, 0.25),
  f("yogurt", "D", "plain low-fat yogurt", "لبن قليل الدسم", 2 / 3, CUP, 1 / 3),
  f("milk", "D", "low-fat milk", "حليب قليل الدسم", 1, CUP, 0.25),
];

export const FOODS: Record<string, Food> = Object.fromEntries(LIST.map((x) => [x.id, x]));
