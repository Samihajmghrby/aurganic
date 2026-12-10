"use client";

import { useEffect, useMemo, useState } from "react";
import { formatAmount, indexContent, portionsFor, type ContentIssue, type Food, type PlannerContent, type Recipe, type Slot, type UnitType } from "@/lib/planner";
import { BiText, Chips, DeleteButton, IssueList, ListEditor, SelectInput, SmallButton, TextInput, inputClass, newId } from "./fields";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PhotoField } from "./PhotoField";

export interface TabProps {
  content: PlannerContent;
  mutate: (fn: (c: PlannerContent) => void) => void;
  issues: ContentIssue[];
  focusId: string | null;
}

const foodLabel = (f: Food) => f.name.en || f.measure.one.en;

/** Meal slots across all plans, by id (plans share the same slots today). */
export function allSlots(c: PlannerContent): Slot[] {
  const seen = new Map<string, Slot>();
  for (const t of c.templates) for (const s of t.slots) if (!seen.has(s.id)) seen.set(s.id, s);
  return [...seen.values()];
}

/** One food per unit type of the slot, keeping the recipe's current choices where they still fit. */
function foodsForSlot(slot: Slot, current: string[], foods: Food[]): string[] {
  const byId = new Map(foods.map((f) => [f.id, f]));
  return slot.units.map((u: UnitType) => current.find((id) => byId.get(id)?.unit === u) ?? foods.find((f) => f.unit === u)?.id ?? "");
}

export function RecipesTab({ content, mutate, issues, focusId, supabase }: TabProps & { supabase: SupabaseClient }) {
  const slots = allSlots(content);
  const [selected, setSelected] = useState<string | null>(content.recipes[0]?.id ?? null);
  const [plan, setPlan] = useState("all");
  const [slotFilter, setSlotFilter] = useState("all");
  useEffect(() => {
    if (focusId && content.recipes.some((r) => r.id === focusId)) setSelected(focusId);
  }, [focusId, content.recipes]);

  const recipe = content.recipes.find((r) => r.id === selected) ?? null;
  const slot = recipe ? slots.find((s) => s.id === recipe.slot) ?? slots[0] : null;
  const ix = useMemo(() => indexContent(content), [content]);

  const items = content.recipes
    .filter((r) => (plan === "all" || r.templates.includes(plan)) && (slotFilter === "all" || r.slot === slotFilter))
    .map((r) => {
      const own = issues.filter((i) => i.area === "recipes" && i.id === r.id);
      return {
        id: r.id,
        label: r.name.en || "(no name)",
        sub: `${slots.find((s) => s.id === r.slot)?.name.en ?? r.slot} · ${r.templates.map((t) => ix.templateById[t]?.name.en ?? t).join(", ") || "no plan"}`,
        flag: own.some((i) => i.level === "error") ? ("error" as const) : own.length ? ("warning" as const) : undefined,
      };
    });

  const update = (fn: (r: Recipe) => void) =>
    mutate((c) => {
      const r = c.recipes.find((x) => x.id === selected);
      if (r) fn(r);
    });
  // By recipe id, not "the selected one": an upload that finishes after the team has opened another recipe must still land on its own.
  const setPhoto = (id: string, url: string | undefined) =>
    mutate((c) => {
      const r = c.recipes.find((x) => x.id === id);
      if (!r) return;
      if (url) r.photoUrl = url;
      else delete r.photoUrl;
    });

  const add = () => {
    const id = newId("r");
    const s = slots[0];
    mutate((c) => {
      c.recipes.unshift({
        id,
        slot: s.id,
        templates: c.templates.map((t) => t.id),
        name: { en: "New recipe", ar: "" },
        foods: foodsForSlot(s, [], c.foods),
        veg: [],
        tags: [],
        method: { en: "", ar: "" },
      });
    });
    setSelected(id);
  };

  // Show portions at a mid-range level of the recipe's first plan.
  const previewTemplate = recipe ? ix.templateById[recipe.templates[0]] : undefined;
  const previewLevel = previewTemplate ? (previewTemplate.levels[1600] ? 1600 : Number(Object.keys(previewTemplate.levels)[0])) : 0;
  let preview: string[] = [];
  if (recipe && previewTemplate && slot) {
    try {
      preview = portionsFor(recipe, slot, previewTemplate.levels[previewLevel][slot.id], ix.foodById).map((p) => formatAmount(p.amount, ix.foodById[p.foodId], "en"));
    } catch {
      preview = [];
    }
  }

  return (
    <ListEditor
      items={items}
      selectedId={recipe?.id ?? null}
      onSelect={setSelected}
      onAdd={add}
      addLabel="New recipe"
      empty="Choose a recipe to edit, or add a new one."
      filters={
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Filter by plan" className={inputClass} value={plan} onChange={(e) => setPlan(e.target.value)}>
            <option value="all">All plans</option>
            {content.templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name.en}
              </option>
            ))}
          </select>
          <select aria-label="Filter by meal" className={inputClass} value={slotFilter} onChange={(e) => setSlotFilter(e.target.value)}>
            <option value="all">All meals</option>
            {slots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name.en}
              </option>
            ))}
          </select>
        </div>
      }
    >
      {recipe && slot && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">{recipe.name.en || "New recipe"}</h2>
            <div className="flex flex-wrap gap-2">
              <SmallButton
                onClick={() => {
                  const id = newId("r");
                  mutate((c) => {
                    const i = c.recipes.findIndex((r) => r.id === recipe.id);
                    c.recipes.splice(i + 1, 0, { ...structuredClone(recipe), id, name: { en: `${recipe.name.en} (copy)`, ar: recipe.name.ar } });
                  });
                  setSelected(id);
                }}
              >
                Duplicate
              </SmallButton>
              <DeleteButton
                label="Delete"
                onConfirm={() => {
                  mutate((c) => {
                    c.recipes = c.recipes.filter((r) => r.id !== recipe.id);
                  });
                  setSelected(null);
                }}
              />
            </div>
          </div>
          <IssueList issues={issues.filter((i) => i.area === "recipes" && i.id === recipe.id)} />
          <BiText label="Name" value={recipe.name} onChange={(v) => update((r) => void (r.name = v))} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectInput
              label="Meal"
              value={recipe.slot}
              options={slots.map((s) => ({ value: s.id, label: s.name.en }))}
              onChange={(v) =>
                update((r) => {
                  const s = slots.find((x) => x.id === v)!;
                  r.slot = v;
                  r.foods = foodsForSlot(s, r.foods, content.foods);
                })
              }
            />
          </div>
          <Chips
            label="Plans"
            hint="Members of these plans can pick this recipe."
            options={content.templates.map((t) => ({ value: t.id, label: t.name.en }))}
            selected={recipe.templates}
            onChange={(v) => update((r) => void (r.templates = v))}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-[13px] font-semibold">Foods (one for each portion unit of the meal)</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {slot.units.map((u, i) => (
                <SelectInput
                  key={u}
                  label={content.units[u].name.en}
                  value={recipe.foods[i] ?? ""}
                  options={content.foods.filter((f) => f.unit === u).map((f) => ({ value: f.id, label: foodLabel(f) }))}
                  onChange={(v) =>
                    update((r) => {
                      const next = foodsForSlot(slot, r.foods, content.foods);
                      next[i] = v;
                      r.foods = next;
                    })
                  }
                />
              ))}
            </div>
            {preview.length > 0 && (
              <p className="text-[13px] text-muted">
                At the {previewLevel.toLocaleString("en-US")} kcal level of {previewTemplate?.name.en}: {preview.join(" · ")}
              </p>
            )}
          </fieldset>
          <Chips
            label="Free vegetables"
            options={Object.entries(content.vegetables).map(([id, t]) => ({ value: id, label: t.en }))}
            selected={recipe.veg}
            onChange={(v) => update((r) => void (r.veg = v))}
            hint="Add new vegetables under Settings."
          />
          <Chips
            label="Tags"
            options={Object.entries(content.tags).map(([id, t]) => ({ value: id, label: t.en }))}
            selected={recipe.tags}
            onChange={(v) => update((r) => void (r.tags = v))}
          />
          <BiText label="Method" multiline value={recipe.method} onChange={(v) => update((r) => void (r.method = v))} />
          <PhotoField key={recipe.id} recipeId={recipe.id} value={recipe.photoUrl} onChange={setPhoto} supabase={supabase} />
          <TextInput
            label="Cooking video link (optional)"
            dir="ltr"
            value={recipe.videoUrl ?? ""}
            onChange={(v) => update((r) => (v.trim() ? (r.videoUrl = v.trim()) : delete r.videoUrl))}
            hint="Members see a “Watch how to make it” link. Must start with https://"
          />
        </>
      )}
    </ListEditor>
  );
}
