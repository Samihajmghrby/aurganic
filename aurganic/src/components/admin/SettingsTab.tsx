"use client";

import { GATE_OFF } from "@/lib/planner";

import { offeredSupport, type OutsideSettings, type PlannerContent, type Text, type UnitType } from "@/lib/planner";
import { BiText, Check, Chips, DeleteButton, IssueList, NumberInput, SmallButton, newId } from "./fields";
import type { TabProps } from "./RecipesTab";

const UNIT_ORDER: UnitType[] = ["S", "P", "F", "Fr", "D"];

function Vocabulary({
  title,
  hint,
  entries,
  usedBy,
  onChange,
  onAdd,
  onDelete,
}: {
  title: string;
  hint: string;
  entries: [string, Text][];
  usedBy: (id: string) => number;
  onChange: (id: string, v: Text) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-[13px] text-muted">{hint}</p>
        </div>
        <SmallButton tone="primary" onClick={onAdd}>
          Add
        </SmallButton>
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {entries.map(([id, text]) => {
          const n = usedBy(id);
          return (
            <li key={id} className="flex flex-wrap items-end gap-3 py-3">
              <div className="min-w-0 flex-[1_1_320px]">
                <BiText label={text.en || "New"} value={text} onChange={(v) => onChange(id, v)} />
              </div>
              <div className="pb-1">
                <DeleteButton label="Delete" blockedReason={n ? `Used in ${n} recipe${n === 1 ? "" : "s"}` : undefined} onConfirm={() => onDelete(id)} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SupportChoices({ content, mutate, issues }: Pick<TabProps, "content" | "mutate" | "issues">) {
  const options = content.supportOptions ?? [];
  const update = (id: string, fn: (o: NonNullable<PlannerContent["supportOptions"]>[number]) => void) =>
    mutate((c) => {
      const o = c.supportOptions?.find((x) => x.id === id);
      if (o) fn(o);
    });
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="max-w-2xl">
          <h2 className="text-lg font-semibold">Support choices</h2>
          <p className="text-[13px] text-muted">
            The “What else would you like support with?” list in the profile. Word them as goals, not diseases (“Trouble sleeping”, not a diagnosis). Members see a choice
            only when their plan offers it and an approved product is linked to it under Extras.
          </p>
        </div>
        <SmallButton
          tone="primary"
          onClick={() =>
            mutate((c) => {
              c.supportOptions = [...(c.supportOptions ?? []), { id: newId("need"), label: { en: "", ar: "" }, short: { en: "", ar: "" } }];
            })
          }
        >
          Add
        </SmallButton>
      </div>
      <IssueList issues={issues.filter((i) => i.area === "support")} />
      <ul className="flex flex-col divide-y divide-line">
        {options.map((o) => {
          const products = content.extras.filter((x) => x.support.includes(o.id));
          const seenIn = content.templates.filter((t) => offeredSupport(content, t, "flexible").some((x) => x.id === o.id));
          return (
            <li key={o.id} className="flex flex-col gap-3 py-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <b>{o.label.en || "New choice"}</b>
                <DeleteButton
                  label="Delete"
                  onConfirm={() =>
                    mutate((c) => {
                      c.supportOptions = (c.supportOptions ?? []).filter((x) => x.id !== o.id);
                      for (const t of c.templates) t.supportNeeds = t.supportNeeds.filter((n) => n !== o.id);
                      for (const x of c.extras) x.support = x.support.filter((n) => n !== o.id);
                    })
                  }
                />
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <BiText label="In the profile" value={o.label} onChange={(v) => update(o.id, (x) => void (x.label = v))} />
                <BiText label="On product cards (“For …”)" value={o.short} onChange={(v) => update(o.id, (x) => void (x.short = v))} />
              </div>
              <Chips
                label="Offered in"
                options={content.templates.map((t) => ({ value: t.id, label: t.name.en }))}
                selected={content.templates.filter((t) => t.supportNeeds.includes(o.id)).map((t) => t.id)}
                onChange={(ids) =>
                  mutate((c) => {
                    for (const t of c.templates) {
                      const has = t.supportNeeds.includes(o.id);
                      if (ids.includes(t.id) && !has) t.supportNeeds.push(o.id);
                      if (!ids.includes(t.id) && has) t.supportNeeds = t.supportNeeds.filter((n) => n !== o.id);
                    }
                  })
                }
              />
              <p className={`text-[13px] ${seenIn.length ? "text-muted" : "text-warm-ink"}`}>
                {products.length ? `Linked products: ${products.map((x) => x.name.en).join(", ")}.` : "No products linked yet (link them under Extras)."}{" "}
                {seenIn.length ? `Members see it in: ${seenIn.map((t) => t.name.en).join(", ")}.` : "Hidden from members for now."}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** The optional "Eaten outside the plan" log: the switch, and the common foods members can pick from. */
function OutsideLog({ content, mutate, issues }: Pick<TabProps, "content" | "mutate" | "issues">) {
  const out: OutsideSettings = content.outside ?? { enabled: false, reviewed: false, foods: [] };
  const set = (fn: (o: OutsideSettings) => void) =>
    mutate((c) => {
      c.outside = c.outside ?? { enabled: false, reviewed: false, foods: [] };
      fn(c.outside);
    });
  const update = (id: string, fn: (f: OutsideSettings["foods"][number]) => void) =>
    set((o) => {
      const f = o.foods.find((x) => x.id === id);
      if (f) fn(f);
    });
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="max-w-2xl">
          <h2 className="text-lg font-semibold">Eaten outside the plan</h2>
          <p className="text-[13px] text-muted">
            An optional, quiet log on the week view: members note food that wasn&apos;t in their plan, pick it from this list or type a rough calorie number, and see the
            day&apos;s total. It is information only: it never changes portions, targets or the basket, and shows no warnings. Members never see calories per food, only the day&apos;s
            total. Their entries are private to the member (the dietitian team cannot see them).
          </p>
        </div>
        <SmallButton
          tone="primary"
          onClick={() =>
            set((o) => {
              o.foods = [{ id: newId("out"), name: { en: "", ar: "" }, serving: { en: "", ar: "" }, kcal: 100 }, ...o.foods];
            })
          }
        >
          Add food
        </SmallButton>
      </div>
      <IssueList issues={issues.filter((i) => i.area === "outside")} />
      <div className="flex flex-col gap-2">
        <Check
          label="Switch on for members"
          checked={out.enabled}
          onChange={(v) => set((o) => void (o.enabled = v))}
          hint="Off until you are happy with the list. Members see it on the week view straight after you publish. Until then, signed-in staff see it labelled “Staff preview”, so you can try it first."
        />
        <Check
          label="I have checked the calorie values in this list"
          checked={out.reviewed}
          onChange={(v) => set((o) => void (o.reviewed = v))}
          hint="The starter list is a draft with rough numbers. Correct anything you disagree with, then tick this."
        />
      </div>
      <ul className="flex flex-col divide-y divide-line">
        {out.foods.map((f) => (
          <li key={f.id} className="flex flex-col gap-3 py-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <b>{f.name.en || "New food"}</b>
              <DeleteButton label="Delete" onConfirm={() => set((o) => void (o.foods = o.foods.filter((x) => x.id !== f.id)))} />
            </div>
            <div className="grid gap-3 lg:grid-cols-[1fr_1fr_160px]">
              <BiText label="Name" value={f.name} onChange={(v) => update(f.id, (x) => void (x.name = v))} />
              <BiText label="One serving is" value={f.serving} onChange={(v) => update(f.id, (x) => void (x.serving = v))} hint="e.g. 1 slice, 1 medium" />
              <NumberInput label="Calories per serving" step={10} min={1} value={f.kcal} onChange={(v) => update(f.id, (x) => void (x.kcal = v))} />
            </div>
          </li>
        ))}
        {out.foods.length === 0 && <li className="py-3 text-sm text-muted">No foods yet. Members can still add “something else” with a rough calorie number.</li>}
      </ul>
    </section>
  );
}

export function SettingsTab({ content, mutate, issues }: TabProps) {
  const r = content.rules;
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
        <div>
          <h2 className="text-lg font-semibold">Membership</h2>
          <p className="text-[13px] text-muted">Leave this off until membership billing is connected; with it on, nobody can unlock the full week yet. Staff always see every day.</p>
        </div>
        <Check
          label="Free visitors see Monday only; the other days are locked"
          checked={!!content.access?.lockFullWeek}
          onChange={(v) => mutate((c) => void (c.access = { ...(c.access ?? { lockFullWeek: false }), lockFullWeek: v }))}
        />
        <div className="max-w-sm">
          <NumberInput
            label="Member discount on every product (%)"
            step={1}
            min={0}
            value={content.access?.memberDiscountPct ?? 10}
            onChange={(v) => mutate((c) => void (c.access = { ...(c.access ?? { lockFullWeek: false }), memberDiscountPct: v }))}
            hint="Members see it in their basket; everyone else sees what they would save. Until membership billing exists, anyone with an account counts as a member."
          />
        </div>
      </section>

      <SupportChoices content={content} mutate={mutate} issues={issues} />

      <OutsideLog content={content} mutate={mutate} issues={issues} />

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <h2 className="text-lg font-semibold">Calculation rules</h2>
          <p className="text-[13px] text-muted">These apply to every plan. Members see the result straight away after publishing.</p>
        </div>
        <IssueList issues={issues.filter((i) => i.area === "rules")} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NumberInput label="Weight-loss deficit (kcal a day)" step={50} min={0} value={r.deficitKcal} onChange={(v) => mutate((c) => void (c.rules.deficitKcal = v))} />
          <NumberInput label="Minimum daily kcal, women" step={50} min={0} value={r.minimumKcal.female} onChange={(v) => mutate((c) => void (c.rules.minimumKcal.female = v))} />
          <NumberInput label="Minimum daily kcal, men" step={50} min={0} value={r.minimumKcal.male} onChange={(v) => mutate((c) => void (c.rules.minimumKcal.male = v))} />
          <NumberInput
            label="No weight loss below BMI"
            step={0.5}
            min={0}
            value={r.minBmiForLoss}
            onChange={(v) => mutate((c) => void (c.rules.minBmiForLoss = v))}
            hint="Below this, the plan switches to maintenance."
          />
          <NumberInput label="Minimum age for an automatic plan" step={1} min={0} value={r.minAge} onChange={(v) => mutate((c) => void (c.rules.minAge = v))} hint="Only used when the under-18 switch below is on." />
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Send to a consultation instead of a plan</h3>
          <p className="text-[13px] text-muted">All off = every member gets an automated plan (decided 10 Dec 2026). Tick a box to stop the plan for that answer again.</p>
          {(
            [
              ["underAge", "Under the minimum age"],
              ["pregnancy", "Pregnant or breastfeeding"],
              ["medication", "Takes insulin or other glucose-lowering medication"],
              ["eatingDisorder", "Past or current eating disorder"],
            ] as const
          ).map(([key, label]) => (
            <Check
              key={key}
              label={label}
              checked={!!r.safetyGate?.[key]}
              onChange={(v) =>
                mutate((c) => {
                  c.rules.safetyGate = { ...(c.rules.safetyGate ?? GATE_OFF), [key]: v };
                })
              }
            />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <h2 className="text-lg font-semibold">Portion units</h2>
          <p className="text-[13px] text-muted">Calories in one portion of each type. Changing these changes what every calorie level adds up to; check the totals under Plans.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {UNIT_ORDER.map((u) => (
            <NumberInput key={u} label={`${content.units[u].name.en} (kcal)`} step={5} min={0} value={content.units[u].kcal} onChange={(v) => mutate((c) => void (c.units[u].kcal = v))} />
          ))}
        </div>
      </section>

      <IssueList issues={issues.filter((i) => i.area === "vocabulary")} />
      <Vocabulary
        title="Vegetables"
        hint="Free vegetables that recipes can list."
        entries={Object.entries(content.vegetables)}
        usedBy={(id) => content.recipes.filter((x) => x.veg.includes(id)).length}
        onChange={(id, v) => mutate((c) => void (c.vegetables[id] = v))}
        onAdd={() => mutate((c) => void (c.vegetables = { [newId("v")]: { en: "", ar: "" }, ...c.vegetables }))}
        onDelete={(id) => mutate((c) => void delete c.vegetables[id])}
      />
      <Vocabulary
        title="Tags"
        hint="Short labels shown on recipes, such as High fiber."
        entries={Object.entries(content.tags)}
        usedBy={(id) => content.recipes.filter((x) => x.tags.includes(id)).length}
        onChange={(id, v) => mutate((c) => void (c.tags[id] = v))}
        onAdd={() => mutate((c) => void (c.tags = { [newId("t")]: { en: "", ar: "" }, ...c.tags }))}
        onDelete={(id) => mutate((c) => void delete c.tags[id])}
      />
    </div>
  );
}
