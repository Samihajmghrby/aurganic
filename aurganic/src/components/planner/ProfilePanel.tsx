"use client";

import type { Dispatch, SetStateAction } from "react";
import { CONDITIONS, offeredConditions, offeredSupport, type IndexedContent, type InputError, type Locale, type Sex, type SupportNeed } from "@/lib/planner";
import { tr, type Messages } from "@/i18n/messages";
import { Panel, Segmented } from "./ui";
import { effectiveSex, templateFor, type ProfileForm } from "./state";
import { useContent } from "./content-context";
import { cleanWhatsapp } from "@/lib/members/rows";

const EXAMPLES: { label: string; form: Partial<ProfileForm> }[] = [
  { label: "28 · 160 cm · 72 kg", form: { age: "28", height: "160", weight: "72", activity: 1.375, goal: "lose" } },
  { label: "34 · 170 cm · 95 kg", form: { age: "34", height: "170", weight: "95", activity: 1.55, goal: "lose" } },
  { label: "25 · 158 cm · 58 kg", form: { age: "25", height: "158", weight: "58", activity: 1.375, goal: "maintain" } },
];

const inputClass = "h-[46px] w-full rounded-xl border border-line bg-surface px-3 text-ink tabular-nums";
const labelClass = "text-[13px] font-semibold";

/** The pieces of the profile form. The first-time setup shows them a few at a time; "My plan" shows them all. */
interface FieldsProps {
  form: ProfileForm;
  setForm: Dispatch<SetStateAction<ProfileForm>>;
  t: Messages;
  locale: Locale;
}

/** True when the member can pick support goals: they live in Lebanon and a matching approved product exists. */
export function supportOnOffer(form: ProfileForm, content: IndexedContent): boolean {
  return form.deliveryRegion !== "abroad" && offeredSupport(content, templateFor(form, content), form.style).length > 0;
}

export function FieldErrors({ errors, t }: { errors: InputError[]; t: Messages }) {
  if (errors.length === 0) return null;
  return (
    <p role="alert" className="text-[13px] font-medium text-danger">
      {errors.map((e) => t.errors[e]).join(" ")}
    </p>
  );
}

/** Plan, where the member lives, and (for plans that allow both) sex. */
export function PlanFields({ form, setForm, t, locale }: FieldsProps) {
  const p = t.profile;
  const content = useContent();
  const template = templateFor(form, content);
  const set = (patch: Partial<ProfileForm>) => setForm((f) => ({ ...f, ...patch }));
  return (
    <>
      <ConditionFields form={form} setForm={setForm} t={t} locale={locale} />

      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>{p.region}</span>
        <Segmented
          label={p.region}
          value={form.deliveryRegion}
          onChange={(deliveryRegion) => set({ deliveryRegion })}
          options={[
            { value: "lebanon", label: p.lebanon },
            { value: "abroad", label: p.abroad },
          ]}
        />
        {form.deliveryRegion === "abroad" && <p className="text-xs text-muted">{p.abroadHint}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>{p.sex}</span>
        {template.fixedSex ? (
          <div className="flex min-h-[46px] items-center rounded-xl bg-tint px-3 py-2 text-sm text-muted">{p.womenOnly(tr(template.name, locale))}</div>
        ) : (
          <Segmented<Sex>
            label={p.sex}
            value={form.sex}
            // The pregnancy question is hidden for men, so a tick left from earlier mustn't count.
            onChange={(s) =>
              setForm((f) => ({ ...f, sex: s, safety: s === "male" ? { ...f.safety, pregnantOrBreastfeeding: false } : f.safety }))
            }
            options={[
              { value: "female", label: p.female },
              { value: "male", label: p.male },
            ]}
          />
        )}
      </div>
    </>
  );
}

/** Optional WhatsApp number; only signed-in members, since the team can only reach accounts. */
export function ContactFields({ form, setForm, t }: Omit<FieldsProps, "locale">) {
  const p = t.profile;
  const set = (patch: Partial<ProfileForm>) => setForm((f) => ({ ...f, ...patch }));
  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>{p.whatsapp}</span>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr"
          maxLength={40}
          placeholder={p.whatsappPlaceholder}
          value={form.whatsapp}
          onChange={(e) => set({ whatsapp: e.target.value, ...(e.target.value.trim() ? {} : { whatsappConsent: false }) })}
          aria-invalid={!!form.whatsapp.trim() && !cleanWhatsapp(form.whatsapp)}
          className={`${inputClass} text-start`}
        />
      </label>
      {!!form.whatsapp.trim() && !cleanWhatsapp(form.whatsapp) && <p className="text-xs text-danger">{p.whatsappInvalid}</p>}
      {!!cleanWhatsapp(form.whatsapp) && (
        <label className="flex items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 size-[18px] shrink-0 accent-[var(--accent)]"
            checked={form.whatsappConsent}
            onChange={(e) => set({ whatsappConsent: e.target.checked })}
          />
          <span>{p.whatsappConsent}</span>
        </label>
      )}
      <p className="text-xs text-muted">{p.whatsappHint}</p>
    </div>
  );
}

/** Age, height and weight. */
export function BodyFields({ form, setForm, t }: Omit<FieldsProps, "locale">) {
  const p = t.profile;
  const set = (patch: Partial<ProfileForm>) => setForm((f) => ({ ...f, ...patch }));
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>{p.age}</span>
          <input id="age" className={inputClass} type="number" inputMode="numeric" min={10} max={90} value={form.age} onChange={(e) => set({ age: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={labelClass}>{p.height}</span>
          <input id="height" className={inputClass} type="number" inputMode="numeric" min={130} max={210} value={form.height} onChange={(e) => set({ height: e.target.value })} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>{p.weight}</span>
        <input id="weight" className={inputClass} type="number" inputMode="decimal" min={35} max={250} step={0.5} value={form.weight} onChange={(e) => set({ weight: e.target.value })} />
      </label>
    </>
  );
}

/** Activity level, goal and plan style. */
export function RoutineFields({ form, setForm, t }: Omit<FieldsProps, "locale">) {
  const p = t.profile;
  const content = useContent();
  const set = (patch: Partial<ProfileForm>) => setForm((f) => ({ ...f, ...patch }));
  return (
    <>
      <label className="flex flex-col gap-1.5">
        <span className={labelClass}>{p.activity}</span>
        <select id="activity" className={inputClass} value={form.activity} onChange={(e) => set({ activity: Number(e.target.value) })}>
          {content.rules.activityFactors.map((f, i) => (
            <option key={f} value={f}>
              {p.activities[i]}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>{p.goal}</span>
        <Segmented label={p.goal} value={form.goal} onChange={(goal) => set({ goal })} options={[{ value: "lose", label: p.lose }, { value: "maintain", label: p.maintain }]} />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className={labelClass}>{p.style}</span>
        <Segmented label={p.style} value={form.style} onChange={(style) => set({ style })} options={[{ value: "strict", label: p.strict }, { value: "flexible", label: p.flexible }]} />
        <p className="text-xs text-muted">{p.styleHint}</p>
      </div>
    </>
  );
}

/** Only choices with a matching product; none at all for members outside Lebanon (no products). */
export function SupportFields({ form, setForm, t, locale }: FieldsProps) {
  const p = t.profile;
  const content = useContent();
  if (!supportOnOffer(form, content)) return null;
  const offered = offeredSupport(content, templateFor(form, content), form.style);
  const toggleNeed = (need: SupportNeed, on: boolean) =>
    setForm((f) => ({ ...f, support: on ? [...f.support, need] : f.support.filter((n) => n !== need) }));
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className={`${labelClass} mb-2.5`}>{p.support}</legend>
      {offered.map((o) => (
        <label key={o.id} className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input id={`need-${o.id}`} type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-[var(--accent)]" checked={form.support.includes(o.id)} onChange={(e) => toggleNeed(o.id, e.target.checked)} />
          {tr(o.label, locale)}
        </label>
      ))}
    </fieldset>
  );
}

/** Health conditions: only those that leave a recipe in every meal slot are offered. */
export function ConditionFields({ form, setForm, t, locale }: FieldsProps) {
  const content = useContent();
  const template = templateFor(form, content);
  const offered = offeredConditions(
    template.slots.map((s) => s.id),
    content.recipes.filter((r) => r.templates.includes(template.id)),
    content.foodById,
  );
  const chosen = form.conditions ?? [];
  // Filter conditions (gluten-free, lactose, IBS, gout) wait for the dietitian's food checks: shown, not selectable.
  const soon = (id: string) => ["glutenFree", "lactose", "ibs", "gout"].includes(id) && !offered.some((o) => o.id === id);
  const toggle = (id: string, on: boolean) =>
    setForm((f) => {
      const conditions = on ? [...(f.conditions ?? []).filter((x) => x !== id), id] : (f.conditions ?? []).filter((x) => x !== id);
      // The plan follows the conditions: PCOS uses the PCOS plan, everything else the insulin-resistance plan.
      const want = conditions.includes("pcos") ? "pcos" : "ir";
      const templateId = content.templates.some((tp) => tp.id === want) ? want : f.templateId;
      return { ...f, conditions, templateId };
    });
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className={`${labelClass} mb-1`}>{t.profile.conditions}</legend>
      <p className="text-[13px] text-muted">{t.profile.conditionsHint}</p>
      <div className="grid gap-x-4 gap-y-2.5 sm:grid-cols-2">
        {CONDITIONS.map((c) => (
          <label key={c.id} className={`flex items-start gap-2.5 text-sm ${soon(c.id) ? "opacity-55" : "cursor-pointer"}`}>
            <input id={`cond-${c.id}`} type="checkbox" disabled={soon(c.id)} className="mt-0.5 size-[18px] shrink-0 accent-[var(--accent)]" checked={chosen.includes(c.id)} onChange={(e) => toggle(c.id, e.target.checked)} />
            <span>
              {tr(c.label, locale)} {soon(c.id) && <small className="text-muted">{t.profile.conditionsSoon}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The safety questions. What each answer does is decided in the calculation, not here. */
export function SafetyFields({ form, setForm, t }: Omit<FieldsProps, "locale">) {
  const p = t.profile;
  const content = useContent();
  const sex = effectiveSex(form, templateFor(form, content));
  const setSafety = (key: keyof ProfileForm["safety"], value: boolean) =>
    setForm((f) => ({ ...f, safety: { ...f.safety, [key]: value } }));
  return (
    <fieldset id="safety-questions" className="flex scroll-mt-6 flex-col gap-2.5">
      <legend className={`${labelClass} mb-2.5`}>{p.safety}</legend>
      {(
        [
          ["pregnantOrBreastfeeding", p.pregnant],
          ["glucoseLoweringMeds", p.meds],
          ["eatingDisorder", p.eatingDisorder],
        ] as const
      )
        .filter(([key]) => key !== "pregnantOrBreastfeeding" || sex === "female")
        .map(([key, text]) => (
          <label key={key} className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input id={`safety-${key}`} type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-[var(--accent)]" checked={form.safety[key]} onChange={(e) => setSafety(key, e.target.checked)} />
            {text}
          </label>
        ))}
    </fieldset>
  );
}

/** Test profiles for the team (never shown to members). */
export function ExampleProfiles({ setForm, t }: { setForm: Dispatch<SetStateAction<ProfileForm>>; t: Messages }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={labelClass}>{t.profile.examples}</span>
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            dir="ltr"
            onClick={() =>
              setForm((f) => ({
                ...f,
                ...ex.form,
                safety: { pregnantOrBreastfeeding: false, glucoseLoweringMeds: false, eatingDisorder: false },
              }))
            }
            className="min-h-9 rounded-full border border-line bg-surface px-3 text-[13px] hover:border-accent"
          >
            {ex.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** "My plan": the whole profile on one page, for changing it later. */
export function ProfilePanel({
  form,
  setForm,
  errors,
  signedIn,
  showExamples = false,
  t,
  locale,
}: {
  /** The WhatsApp field only shows for signed-in members, since the team can only reach accounts. */
  signedIn: boolean;
  form: ProfileForm;
  setForm: Dispatch<SetStateAction<ProfileForm>>;
  errors: InputError[];
  /** Test profiles for the team; members never see them. */
  showExamples?: boolean;
  t: Messages;
  locale: Locale;
}) {
  const fields = { form, setForm, t, locale };

  return (
    <Panel className="flex flex-col gap-[18px] p-[22px]">
      <h2 className="text-[22px] font-semibold">{t.profile.title}</h2>

      <PlanFields {...fields} />
      {signedIn && <ContactFields {...fields} />}
      <BodyFields {...fields} />
      <RoutineFields {...fields} />
      <SupportFields {...fields} />
      <SafetyFields {...fields} />
      <FieldErrors errors={errors} t={t} />

      {showExamples && (
        <>
          <div className="h-px bg-line" />
          <ExampleProfiles setForm={setForm} t={t} />
        </>
      )}
    </Panel>
  );
}
