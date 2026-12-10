"use client";

import { useEffect, useState } from "react";
import type { Extra, StockItem } from "@/lib/planner";
import { BiText, Check, Chips, DeleteButton, IssueList, ListEditor, NumberInput, SelectInput, newId } from "./fields";
import type { TabProps } from "./RecipesTab";

const foodName = (c: TabProps["content"], id: string) => {
  const f = c.foods.find((x) => x.id === id);
  return f ? f.name.en || f.measure.one.en : id;
};

export function StockTab({ content, mutate, issues, focusId }: TabProps) {
  const [selected, setSelected] = useState<string | null>(content.stock[0]?.foodId ?? null);
  useEffect(() => {
    if (focusId && content.stock.some((s) => s.foodId === focusId)) setSelected(focusId);
  }, [focusId, content.stock]);

  const item = content.stock.find((s) => s.foodId === selected) ?? null;
  const unlinked = content.foods.filter((f) => !content.stock.some((s) => s.foodId === f.id));
  const items = content.stock.map((s) => {
    const own = issues.filter((i) => i.area === "shop" && i.id === s.foodId);
    return {
      id: s.foodId,
      label: s.name.en,
      sub: `${s.pack.en} · $${s.price} · for ${foodName(content, s.foodId)}`,
      flag: own.some((i) => i.level === "error") ? ("error" as const) : own.length ? ("warning" as const) : undefined,
    };
  });

  const update = (fn: (s: StockItem) => void) =>
    mutate((c) => {
      const s = c.stock.find((x) => x.foodId === selected);
      if (s) fn(s);
    });

  const add = () => {
    const food = unlinked[0];
    if (!food) return;
    mutate((c) => {
      c.stock.unshift({ foodId: food.id, name: { en: food.name.en || food.measure.one.en, ar: food.name.ar }, pack: { en: "", ar: "" }, covers: 1, price: 0 });
    });
    setSelected(food.id);
  };

  const measure = item ? content.foods.find((f) => f.id === item.foodId)?.measure.many.en ?? "" : "";

  return (
    <ListEditor
      items={items}
      selectedId={item?.foodId ?? null}
      onSelect={setSelected}
      onAdd={unlinked.length ? add : undefined}
      addLabel="New item"
      empty="Items we sell that recipes use. Members get these added to their basket automatically."
    >
      {item && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">{item.name.en}</h2>
            <DeleteButton
              label="Remove from shop"
              onConfirm={() => {
                mutate((c) => {
                  c.stock = c.stock.filter((s) => s.foodId !== item.foodId);
                });
                setSelected(null);
              }}
            />
          </div>
          <IssueList issues={issues.filter((i) => i.area === "shop" && i.id === item.foodId)} />
          <SelectInput
            label="Recipe food it supplies"
            value={item.foodId}
            options={[item.foodId, ...unlinked.map((f) => f.id)].map((id) => ({ value: id, label: foodName(content, id) }))}
            onChange={(v) => {
              update((s) => void (s.foodId = v));
              setSelected(v);
            }}
          />
          <BiText label="Product name" value={item.name} onChange={(v) => update((s) => void (s.name = v))} />
          <BiText label="Pack size" value={item.pack} onChange={(v) => update((s) => void (s.pack = v))} hint="As shown to members, e.g. 500 g bag." />
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberInput
              label="One pack covers"
              step={0.5}
              min={0}
              value={item.covers}
              onChange={(v) => update((s) => void (s.covers = v))}
              hint={`In the recipe measure${measure ? ` (${measure})` : ""}. Used to work out how many packs a week needs.`}
            />
            <NumberInput label="Price (USD)" step={0.5} min={0} value={item.price} onChange={(v) => update((s) => void (s.price = v))} hint="Comes from Shopify once the store is connected." />
          </div>
        </>
      )}
    </ListEditor>
  );
}

export function ExtrasTab({ content, mutate, issues, focusId }: TabProps) {
  const [selected, setSelected] = useState<string | null>(content.extras[0]?.id ?? null);
  useEffect(() => {
    if (focusId && content.extras.some((x) => x.id === focusId)) setSelected(focusId);
  }, [focusId, content.extras]);

  const extra = content.extras.find((x) => x.id === selected) ?? null;
  const items = content.extras.map((x) => {
    const own = issues.filter((i) => i.area === "extras" && i.id === x.id);
    return {
      id: x.id,
      label: x.name.en,
      sub: `${x.category.en} · $${x.price}${x.approved ? "" : " · not approved"}`,
      flag: own.some((i) => i.level === "error") ? ("error" as const) : own.length ? ("warning" as const) : undefined,
    };
  });

  const update = (fn: (x: Extra) => void) =>
    mutate((c) => {
      const x = c.extras.find((e) => e.id === selected);
      if (x) fn(x);
    });

  const add = () => {
    const id = newId("x");
    mutate((c) => {
      c.extras.unshift({ id, category: { en: "Supplement", ar: "مكمّل غذائي" }, isFood: false, name: { en: "New product", ar: "" }, note: { en: "", ar: "" }, price: 0, support: [], approved: false });
    });
    setSelected(id);
  };

  return (
    <ListEditor items={items} selectedId={extra?.id ?? null} onSelect={setSelected} onAdd={add} addLabel="New extra" empty="Products shown in the extras rail and the basket's routine section.">
      {extra && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">{extra.name.en}</h2>
            <DeleteButton
              label="Delete"
              onConfirm={() => {
                mutate((c) => {
                  c.extras = c.extras.filter((x) => x.id !== extra.id);
                });
                setSelected(null);
              }}
            />
          </div>
          <IssueList issues={issues.filter((i) => i.area === "extras" && i.id === extra.id)} />
          <Check label="Approved by the dietitian" checked={extra.approved} onChange={(v) => update((x) => void (x.approved = v))} hint="Members only see approved products." />
          <BiText label="Product name" value={extra.name} onChange={(v) => update((x) => void (x.name = v))} />
          <BiText label="Category" value={extra.category} onChange={(v) => update((x) => void (x.category = v))} />
          <BiText
            label="Note shown to members"
            multiline
            value={extra.note}
            onChange={(v) => update((x) => void (x.note = v))}
            hint="Say what it is for, not what it treats. Add 'Ask your doctor first if you take medication' for supplements."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <NumberInput label="Price (USD)" step={0.5} min={0} value={extra.price} onChange={(v) => update((x) => void (x.price = v))} />
          </div>
          <Check label="Food or drink" checked={extra.isFood} onChange={(v) => update((x) => void (x.isFood = v))} hint={'Food and drink are hidden from members who choose "Just my plan" (no snack and pantry ideas).'} />
          <Chips
            label="Shown first to members who want help with"
            options={(content.supportOptions ?? []).map((o) => ({ value: o.id, label: o.label.en || "(no name)" }))}
            selected={extra.support}
            onChange={(v) => update((x) => void (x.support = v as Extra["support"]))}
          />
          <Chips
            label="Only in these plans"
            hint="Leave all off to show it in every plan."
            options={content.templates.map((t) => ({ value: t.id, label: t.name.en }))}
            selected={extra.templates ?? []}
            onChange={(v) => update((x) => void (x.templates = v))}
          />
        </>
      )}
    </ListEditor>
  );
}
