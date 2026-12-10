"use client";

import { useEffect, useState } from "react";
import { levelKcal, type Template } from "@/lib/planner";
import { BiText, Check, Chips, DeleteButton, IssueList, ListEditor, SmallButton, TextInput, inputClass, newId } from "./fields";
import type { TabProps } from "./RecipesTab";

export function PlansTab({ content, mutate, issues, focusId }: TabProps) {
  const [selected, setSelected] = useState<string | null>(content.templates[0]?.id ?? null);
  const [newLevel, setNewLevel] = useState("");
  useEffect(() => {
    if (focusId && content.templates.some((t) => t.id === focusId)) setSelected(focusId);
  }, [focusId, content.templates]);

  const tpl = content.templates.find((t) => t.id === selected) ?? null;
  const items = content.templates.map((t) => {
    const own = issues.filter((i) => i.area === "plans" && i.id === t.id);
    return {
      id: t.id,
      label: t.name.en,
      sub: `${content.recipes.filter((r) => r.templates.includes(t.id)).length} recipes · ${t.fixedSex === "female" ? "women only" : "women and men"}`,
      flag: own.some((i) => i.level === "error") ? ("error" as const) : own.length ? ("warning" as const) : undefined,
    };
  });

  const update = (fn: (t: Template) => void) =>
    mutate((c) => {
      const t = c.templates.find((x) => x.id === selected);
      if (t) fn(t);
    });

  const duplicate = () => {
    if (!tpl) return;
    const id = newId("plan");
    mutate((c) => {
      c.templates.push({ ...structuredClone(tpl), id, name: { en: `${tpl.name.en} (copy)`, ar: tpl.name.ar } });
      // The new plan starts with the same recipes as the one it was copied from.
      for (const r of c.recipes) if (r.templates.includes(tpl.id)) r.templates.push(id);
    });
    setSelected(id);
  };

  const levels = tpl ? Object.keys(tpl.levels).map(Number).sort((a, b) => a - b) : [];

  const addLevel = () => {
    const kcal = Math.round(Number(newLevel));
    if (!tpl || !(kcal >= 800 && kcal <= 5000) || tpl.levels[kcal]) return;
    const nearest = levels.reduce((best, l) => (Math.abs(l - kcal) < Math.abs(best - kcal) ? l : best), levels[0]);
    update((t) => {
      t.levels[kcal] = structuredClone(t.levels[nearest]);
    });
    setNewLevel("");
  };

  return (
    <ListEditor items={items} selectedId={tpl?.id ?? null} onSelect={setSelected} empty="Choose a plan to edit.">
      {tpl && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-xl font-semibold">{tpl.name.en}</h2>
            <div className="flex flex-wrap gap-2">
              <SmallButton onClick={duplicate}>Duplicate as a new plan</SmallButton>
              <DeleteButton
                label="Delete plan"
                blockedReason={content.templates.length === 1 ? "The last plan can't be deleted." : undefined}
                onConfirm={() => {
                  mutate((c) => {
                    c.templates = c.templates.filter((t) => t.id !== tpl.id);
                    for (const r of c.recipes) r.templates = r.templates.filter((t) => t !== tpl.id);
                    for (const x of c.extras) if (x.templates) x.templates = x.templates.filter((t) => t !== tpl.id);
                  });
                  setSelected(null);
                }}
              />
            </div>
          </div>
          <IssueList issues={issues.filter((i) => i.area === "plans" && i.id === tpl.id)} />
          <BiText label="Plan name" value={tpl.name} onChange={(v) => update((t) => void (t.name = v))} />
          <Check
            label="Women only"
            checked={tpl.fixedSex === "female"}
            onChange={(v) => update((t) => (v ? (t.fixedSex = "female") : delete t.fixedSex))}
            hint="When on, members don't choose their sex and the pregnancy question always shows."
          />
          <Chips
            label="Support choices offered"
            options={(content.supportOptions ?? []).map((o) => ({ value: o.id, label: o.label.en || "(no name)" }))}
            hint="Members only see a choice when an approved product is linked to it. Edit the choices under Settings."
            selected={tpl.supportNeeds}
            onChange={(v) => update((t) => void (t.supportNeeds = v as Template["supportNeeds"]))}
          />

          <div className="flex flex-col gap-3 rounded-xl bg-tint p-4">
            <div>
              <h3 className="text-[15px] font-semibold">Plan reveal</h3>
              <p className="text-[13px] text-muted">Shown to members the moment their plan is ready. Keep each line short and describe what changes, not what it cures.</p>
            </div>
            {[0, 1, 2].map((i) => (
              <BiText
                key={i}
                label={`Highlight ${i + 1}`}
                value={tpl.highlights?.[i] ?? { en: "", ar: "" }}
                onChange={(v) =>
                  update((t) => {
                    const list = [0, 1, 2].map((n) => t.highlights?.[n] ?? { en: "", ar: "" });
                    list[i] = v;
                    t.highlights = list.filter((h) => h.en || h.ar);
                  })
                }
              />
            ))}
            <TextInput
              label="Welcome video link"
              dir="ltr"
              value={tpl.welcomeVideoUrl ?? ""}
              onChange={(v) => update((t) => (v.trim() ? (t.welcomeVideoUrl = v.trim()) : delete t.welcomeVideoUrl))}
              hint="A 30-second video from the dietitian, e.g. an Instagram reel or YouTube link starting with https://"
            />
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="text-[15px] font-semibold">Portions per meal at each calorie level</h3>
            <p className="text-[13px] text-muted">
              Each member gets the level closest to their daily target. The last column shows what the level really adds up to, including{" "}
              {tpl.vegKcal} kcal for vegetables; it turns orange when it is more than 50 kcal away from the level.
            </p>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-[13px] tabular-nums">
                <thead>
                  <tr className="bg-tint">
                    <th rowSpan={2} className="border-b border-line px-2 py-2 text-start">
                      Level
                    </th>
                    {tpl.slots.map((s) => (
                      <th key={s.id} colSpan={s.units.length} className="border-b border-s border-line px-2 py-1.5 text-center">
                        {s.name.en}
                      </th>
                    ))}
                    <th rowSpan={2} className="border-b border-s border-line px-2 py-2 text-end">
                      Total
                    </th>
                    <th rowSpan={2} className="border-b border-line px-1" />
                  </tr>
                  <tr className="bg-tint">
                    {tpl.slots.map((s) =>
                      s.units.map((u, i) => (
                        <th key={`${s.id}-${u}`} className={`border-b border-line px-1 py-1 text-center font-medium text-muted ${i === 0 ? "border-s" : ""}`}>
                          {content.units[u].name.en.slice(0, 3)}
                        </th>
                      )),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {levels.map((level) => {
                    let total = NaN;
                    try {
                      total = levelKcal(tpl, level, content.units);
                    } catch {
                      /* incomplete row */
                    }
                    const off = !(Math.abs(total - level) <= 50);
                    return (
                      <tr key={level}>
                        <th className="border-b border-line px-2 py-1 text-start font-semibold">{level.toLocaleString("en-US")}</th>
                        {tpl.slots.map((s) =>
                          s.units.map((u, i) => (
                            <td key={`${s.id}-${u}`} className={`border-b border-line p-0.5 ${i === 0 ? "border-s" : ""}`}>
                              <input
                                aria-label={`${level} kcal, ${s.name.en}, ${content.units[u].name.en}`}
                                type="number"
                                min={0}
                                step={1}
                                inputMode="numeric"
                                className="h-8 w-11 rounded border border-transparent bg-transparent text-center hover:border-line focus:border-accent"
                                value={tpl.levels[level][s.id]?.[i] ?? ""}
                                onChange={(e) =>
                                  update((t) => {
                                    const row = t.levels[level][s.id] ?? s.units.map(() => 0);
                                    row[i] = e.target.value === "" ? 0 : Math.max(0, Math.round(Number(e.target.value)));
                                    t.levels[level][s.id] = row;
                                  })
                                }
                              />
                            </td>
                          )),
                        )}
                        <td className={`border-b border-s border-line px-2 py-1 text-end font-semibold ${off ? "bg-warm text-warm-ink" : ""}`}>
                          {Number.isFinite(total) ? Math.round(total).toLocaleString("en-US") : "–"}
                        </td>
                        <td className="border-b border-line px-1">
                          <button
                            type="button"
                            aria-label={`Remove the ${level} kcal level`}
                            disabled={levels.length === 1}
                            onClick={() => update((t) => void delete t.levels[level])}
                            className="flex size-8 items-center justify-center rounded text-muted hover:text-danger disabled:opacity-30"
                          >
                            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                              <path d="M6 6l12 12M18 6L6 18" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[13px] font-semibold">Add a level (kcal)</span>
                <input type="number" inputMode="numeric" className={`${inputClass} w-32`} value={newLevel} onChange={(e) => setNewLevel(e.target.value)} placeholder="e.g. 3000" />
              </label>
              <SmallButton onClick={addLevel}>Add level</SmallButton>
              <span className="pb-2 text-xs text-muted">It starts as a copy of the nearest level.</span>
            </div>
            <p className="text-xs text-muted">Meal slots (breakfast, two snacks, lunch, dinner) are the same for every plan for now.</p>
          </div>
        </>
      )}
    </ListEditor>
  );
}
