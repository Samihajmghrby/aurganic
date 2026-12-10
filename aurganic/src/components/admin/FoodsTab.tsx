"use client";

import { useEffect, useState } from "react";
import { formatAmount, roundToStep, type Food, type UnitType } from "@/lib/planner";
import { BiText, Check, DeleteButton, IssueList, ListEditor, NumberInput, SelectInput, newId } from "./fields";
import type { TabProps } from "./RecipesTab";

const UNIT_ORDER: UnitType[] = ["S", "P", "F", "Fr", "D"];

export function FoodsTab({ content, mutate, issues, focusId }: TabProps) {
  const [selected, setSelected] = useState<string | null>(content.foods[0]?.id ?? null);
  useEffect(() => {
    if (focusId && content.foods.some((f) => f.id === focusId)) setSelected(focusId);
  }, [focusId, content.foods]);

  const usedIn = (id: string) => content.recipes.filter((r) => r.foods.includes(id)).length;
  const food = content.foods.find((f) => f.id === selected) ?? null;

  const items = [...content.foods]
    .sort((a, b) => UNIT_ORDER.indexOf(a.unit) - UNIT_ORDER.indexOf(b.unit))
    .map((f) => {
      const own = issues.filter((i) => i.area === "foods" && i.id === f.id);
      return {
        id: f.id,
        label: f.name.en || f.measure.one.en,
        sub: `${content.units[f.unit]?.name.en ?? f.unit} · in ${usedIn(f.id)} recipe${usedIn(f.id) === 1 ? "" : "s"}`,
        flag: own.some((i) => i.level === "error") ? ("error" as const) : own.length ? ("warning" as const) : undefined,
      };
    });

  const update = (fn: (f: Food) => void) =>
    mutate((c) => {
      const f = c.foods.find((x) => x.id === selected);
      if (f) fn(f);
    });

  const add = () => {
    const id = newId("f");
    mutate((c) => {
      c.foods.unshift({
        id,
        unit: "S",
        name: { en: "new food", ar: "" },
        perUnit: 1,
        measure: { one: { en: "cup", ar: "كوب" }, many: { en: "cups", ar: "أكواب" } },
        step: 0.25,
      });
    });
    setSelected(id);
  };

  const used = food ? usedIn(food.id) : 0;
  const linked = food ? content.stock.some((s) => s.foodId === food.id) : false;

  return (
    <ListEditor items={items} selectedId={food?.id ?? null} onSelect={setSelected} onAdd={add} addLabel="New food" empty="Choose a food to edit, or add a new one.">
      {food && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">{food.name.en || food.measure.one.en}</h2>
            <DeleteButton
              label="Delete"
              blockedReason={
                used ? `Used in ${used} recipe${used === 1 ? "" : "s"}. Change those recipes first.` : linked ? "Linked to a shop item. Remove that first." : undefined
              }
              onConfirm={() => {
                mutate((c) => {
                  c.foods = c.foods.filter((f) => f.id !== food.id);
                });
                setSelected(null);
              }}
            />
          </div>
          <IssueList issues={issues.filter((i) => i.area === "foods" && i.id === food.id)} />
          <BiText label="Name" value={food.name} onChange={(v) => update((f) => void (f.name = v))} hint="Leave empty when the measure already says it, as with eggs or a small apple." />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectInput
              label="Portion unit"
              value={food.unit}
              options={UNIT_ORDER.map((u) => ({ value: u, label: content.units[u].name.en }))}
              onChange={(v) => update((f) => void (f.unit = v as UnitType))}
              hint={used ? "Changing this can break recipes that use it." : undefined}
            />
            <NumberInput label="Amount in one portion" step={0.05} min={0} value={food.perUnit} onChange={(v) => update((f) => void (f.perUnit = v))} hint="In the measure below, e.g. 0.5 (cup) or 30 (g)." />
            <NumberInput label="Round amounts to" step={0.05} min={0} value={food.step} onChange={(v) => update((f) => void (f.step = v))} hint="e.g. 0.25 for quarter cups, 5 for grams." />
          </div>
          <BiText label="Measure, one" value={food.measure.one} onChange={(v) => update((f) => void (f.measure.one = v))} />
          <BiText label="Measure, more than one" value={food.measure.many} onChange={(v) => update((f) => void (f.measure.many = v))} />
          <Check label="Measured in grams" checked={!!food.measure.grams} onChange={(v) => update((f) => void (f.measure.grams = v))} hint="Grams are shown as whole numbers, never fractions." />
          {food.perUnit > 0 && food.step > 0 && (
            <p className="text-[13px] text-muted">
              Preview: 1 portion = {formatAmount(roundToStep(food.perUnit, food.step), food, "en")} · 3 portions ={" "}
              {formatAmount(roundToStep(3 * food.perUnit, food.step), food, "en")}
            </p>
          )}
        </>
      )}
    </ListEditor>
  );
}
