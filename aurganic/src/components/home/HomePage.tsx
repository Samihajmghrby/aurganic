"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type L = "en" | "ar";
const T = {
  en: {
    switch: "العربية",
    h: "Your meal plan, sized for you.",
    p: "Calories, portions and a full week of meals in about a minute.",
    cta: "Start my plan",
    plansT: "Plans for",
    how: [["Your details", "Age, height, weight, activity."], ["Your portions", "Calculated for your body."], ["Your week", "Five meals a day, easy to swap."]],
    about: ["Reviewed by Rym Hanna, RDN.", "Clinical dietitian."],
    book: "Book a consultation",
    plans: [
      ["pcos", "PCOS", "Slow carbs with protein, for steadier energy and cycles."],
      ["bp", "Blood pressure", "Lower-salt choices, same portions."],
      ["weight", "Weight management", "A steady deficit you can live with."],
      ["insulin", "Insulin resistance", "Balanced carbs at every meal."],
      ["prediabetes", "Prediabetes", "Lower added sugar, more fibre."],
      ["diabetes", "Type 2 diabetes", "Carbs spread evenly through the day."],
      ["cholesterol", "High cholesterol", "Less saturated fat, more fibre."],
      ["liver", "Fatty liver", "No added sugar, lighter fats."],
      ["gluten", "Gluten-free", "Only foods checked as gluten-free."],
      ["lactose", "Lactose intolerance", "Low-lactose dairy swaps."],
      ["ibs", "IBS", "Gentler, low-FODMAP choices."],
      ["gout", "Gout", "Lower-purine meals."],
    ],
  },
  ar: {
    switch: "English",
    h: "خطتك الغذائية، على قياسك.",
    p: "السعرات والحصص وأسبوع كامل من الوجبات بحوالى دقيقة.",
    cta: "ابدأ خطتي",
    plansT: "خطط لـ",
    how: [["معلوماتك", "العمر، الطول، الوزن، النشاط."], ["حصصك", "محسوبة لجسمك."], ["أسبوعك", "خمس وجبات يومياً، سهلة التبديل."]],
    about: ["بمراجعة ريم حنا، أخصائية تغذية.", "أخصائية تغذية علاجية."],
    book: "احجز استشارة",
    plans: [
      ["pcos", "تكيّس المبايض", "نشويات بطيئة مع بروتين، لطاقة ودورة أكثر انتظاماً."],
      ["bp", "ضغط الدم", "خيارات أقل ملح، بنفس الحصص."],
      ["weight", "إدارة الوزن", "عجز ثابت بتقدر تعيش معه."],
      ["insulin", "مقاومة الإنسولين", "نشويات متوازنة بكل وجبة."],
      ["prediabetes", "ما قبل السكري", "سكر مضاف أقل، ألياف أكثر."],
      ["diabetes", "السكري النوع الثاني", "نشويات موزّعة على النهار."],
      ["cholesterol", "الكوليسترول", "دهون مشبعة أقل، ألياف أكثر."],
      ["liver", "الكبد الدهني", "بلا سكر مضاف، دهون أخف."],
      ["gluten", "خالٍ من الغلوتين", "بس أطعمة متأكدين إنها بلا غلوتين."],
      ["lactose", "عدم تحمّل اللاكتوز", "بدائل ألبان قليلة اللاكتوز."],
      ["ibs", "القولون العصبي", "خيارات ألطف قليلة الفودماب."],
      ["gout", "النقرس", "وجبات أقل بيورين."],
    ],
  },
} as const;

export function HomePage() {
  const [l, setL] = useState<L>("en");
  const t = T[l];
  useEffect(() => {
    document.documentElement.lang = l;
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  }, [l]);
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-3.5">
          <span className="font-display text-[22px] font-bold text-accent">aurganic</span>
          <button type="button" onClick={() => setL(l === "en" ? "ar" : "en")} className="min-h-10 rounded-full border border-line px-4 text-sm">
            <span lang={l === "en" ? "ar" : "en"}>{t.switch}</span>
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-[920px] px-4 pb-16">
        <section className="py-10 text-center">
          <h1 className="mx-auto max-w-[14em] text-balance font-display text-[clamp(34px,6vw,56px)] font-bold leading-[1.08]">{t.h}</h1>
          <p className="mx-auto mb-6 mt-3.5 text-lg text-muted">{t.p}</p>
          <Link href="/planner" className="inline-flex min-h-[50px] items-center rounded-full bg-accent px-7 font-semibold text-accent-ink">
            {t.cta}
          </Link>
        </section>
        <section className="mx-auto mt-14 max-w-[1000px]">
          <h2 className="mb-5 text-center text-2xl font-bold">{t.plansT}</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {t.plans.map(([k, a, b]) => (
              <article key={k} className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/conditions/${k}.webp`} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                <h3 className="px-4 pb-0.5 pt-3.5 text-base font-bold">{a}</h3>
                <p className="px-4 pb-4 text-sm leading-snug text-muted">{b}</p>
              </article>
            ))}
          </div>
        </section>
        <ol className="mx-auto mt-10 grid max-w-[760px] gap-4 sm:grid-cols-3">
          {t.how.map(([a, b], i) => (
            <li key={a} className="grid grid-cols-[32px_1fr] gap-x-3">
              <span className="row-span-2 grid size-8 place-items-center rounded-full bg-[#f7c8a8] text-[15px] font-bold">{i + 1}</span>
              <h3 className="text-base font-bold leading-8">{a}</h3>
              <p className="text-sm text-muted">{b}</p>
            </li>
          ))}
        </ol>
        <section className="mx-auto mt-10 flex max-w-[760px] flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-muted">
            <b className="text-ink">{t.about[0]}</b> {t.about[1]}
          </p>
          <a href="https://wa.me/96176866790" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-full bg-tint px-5 font-semibold">
            {t.book}
          </a>
        </section>
      </main>
    </>
  );
}
