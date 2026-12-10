"use client";

import { useMemo, useState } from "react";
import { swapList, type Locale, type PlanTargets } from "@/lib/planner";
import { tr, type Messages } from "@/i18n/messages";
import { useContent } from "./content-context";
import { Dot, Panel } from "./ui";

/** What one portion of each type looks like, for eating out, family meals or a missing ingredient. */
export function SwapsView({ plan, t, locale }: { plan: PlanTargets; t: Messages; locale: Locale }) {
  const s = t.swaps;
  const { foods, units, vegetables } = useContent();
  const [query, setQuery] = useState("");
  const groups = useMemo(() => swapList(foods, units, locale), [foods, units, locale]);
  const q = query.trim().toLowerCase();
  const shown = groups
    .map((g) => ({ ...g, items: q ? g.items.filter((i) => i.text.toLowerCase().includes(q)) : g.items }))
    .filter((g) => g.items.length > 0);
  const veg = Object.values(vegetables)
    .map((v) => tr(v, locale))
    .filter((v) => !q || v.toLowerCase().includes(q));

  return (
    <div className="flex flex-col gap-3.5">
      <Panel className="flex flex-col gap-3 p-5">
        <div>
          <h3 className="text-[19px] font-semibold">{s.title}</h3>
          <p className="text-sm text-muted">{s.intro}</p>
        </div>
        <input
          type="search"
          aria-label={s.search}
          placeholder={s.search}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-12 w-full rounded-xl border border-line bg-surface px-3 text-base"
        />
      </Panel>

      {shown.map((g) => (
        <Panel key={g.unit} className="flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h3 className="flex items-center gap-2 text-[17px] font-semibold">
              <Dot unit={g.unit} />
              {s.onePortion(tr(units[g.unit].name, locale))}
            </h3>
            <span className="text-[13px] tabular-nums text-muted">
              ≈ {g.kcal} {t.summary.kcal} · {s.perDay(plan.daily[g.unit])}
            </span>
          </div>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2">
            {g.items.map((i) => (
              <li key={i.foodId} className="rounded-xl border border-line px-3 py-2.5 tabular-nums">
                {i.text}
              </li>
            ))}
          </ul>
        </Panel>
      ))}

      {veg.length > 0 && (
        <Panel className="flex flex-col gap-2 p-5">
          <h3 className="text-[17px] font-semibold">{s.vegTitle}</h3>
          <p className="text-sm text-muted">{s.vegText}</p>
          <p>{veg.join(locale === "ar" ? "، " : ", ")}</p>
        </Panel>
      )}

      {q && shown.length === 0 && veg.length === 0 && <p className="text-sm text-muted">{s.none}</p>}
    </div>
  );
}
