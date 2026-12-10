"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/planner";
import { formatKcal, tr, type Messages } from "@/i18n/messages";
import {
  OUTSIDE_KCAL_MAX,
  OUTSIDE_KCAL_MIN,
  OUTSIDE_NAME_MAX,
  OUTSIDE_QTY_MAX,
  dayEntries,
  dayOutsideKcal,
  entryCustom,
  entryFromFood,
  type OutsideEntry,
} from "@/lib/members/outside";
import { useContent } from "./content-context";
import { GhostButton, Panel } from "./ui";

const OTHER = "__other";
const field = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink";

function newEntryId(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 46656).toString(36)}`;
}

/**
 * A quiet, optional place to note food eaten outside the plan. It shows the day's total and nothing
 * more: no calories per food, no target to compare with, no warning, and no change to the plan.
 */
export function OutsidePanel({
  day,
  entries,
  planKcal,
  onAdd,
  onRemove,
  staffPreview = false,
  t,
  locale,
}: {
  day: number;
  /** This week's entries, every day. */
  entries: OutsideEntry[];
  /** Calories of the day's meals in the plan. */
  planKcal: number;
  onAdd: (entry: OutsideEntry) => void;
  onRemove: (id: string) => void;
  /** Shown to staff before the dietitian switches the feature on. */
  staffPreview?: boolean;
  t: Messages;
  locale: Locale;
}) {
  const { outside } = useContent();
  const o = t.outside;
  const ids = useId();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(outside.foods[0]?.id ?? OTHER);
  const [qty, setQty] = useState(1);
  const [name, setName] = useState("");
  const [kcal, setKcal] = useState("");
  const [tried, setTried] = useState(false);

  const foodById = useMemo(() => Object.fromEntries(outside.foods.map((f) => [f.id, f])), [outside.foods]);
  const today = dayEntries(entries, day);
  const outsideKcal = dayOutsideKcal(entries, day);
  const other = choice === OTHER || !foodById[choice];
  const kcalBad = tried && other && entryCustom("", kcal, day, "x") === null;

  const reset = () => {
    setOpen(false);
    setTried(false);
    setQty(1);
    setName("");
    setKcal("");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    const entry = other ? entryCustom(name, kcal, day, newEntryId()) : entryFromFood(foodById[choice], qty, day, newEntryId());
    if (!entry) return;
    onAdd(entry);
    reset();
  };

  const label = (e: OutsideEntry) => {
    const food = e.foodId ? foodById[e.foodId] : undefined;
    return food ? tr(food.name, locale) : e.name || o.other;
  };
  const detail = (e: OutsideEntry) => {
    const food = e.foodId ? foodById[e.foodId] : undefined;
    return food ? `${e.qty > 1 ? `${e.qty} × ` : ""}${tr(food.serving, locale)}` : "";
  };

  return (
    <Panel className="fade-in flex flex-col gap-3 p-5">
      {staffPreview && <span className="self-start rounded-md bg-warm px-2.5 py-0.5 text-xs font-semibold text-warm-ink">{o.staffPreview}</span>}
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
        <h3 className="text-[19px] font-semibold">{o.title}</h3>
        {!open && <GhostButton onClick={() => setOpen(true)}>{o.add}</GhostButton>}
      </div>
      <p className="text-sm text-muted">{o.intro}</p>

      {open && (
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl bg-tint p-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${ids}-what`} className="text-[13px] font-semibold">
              {o.what}
            </label>
            <select id={`${ids}-what`} value={other ? OTHER : choice} onChange={(e) => setChoice(e.target.value)} className={field}>
              {outside.foods.map((f) => (
                <option key={f.id} value={f.id}>
                  {tr(f.name, locale)} ({tr(f.serving, locale)})
                </option>
              ))}
              <option value={OTHER}>{o.somethingElse}</option>
            </select>
          </div>

          {other ? (
            <>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${ids}-name`} className="text-[13px] font-semibold">
                  {o.nameLabel}
                </label>
                <input id={`${ids}-name`} value={name} maxLength={OUTSIDE_NAME_MAX} onChange={(e) => setName(e.target.value)} className={field} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${ids}-kcal`} className="text-[13px] font-semibold">
                  {o.kcalLabel}
                </label>
                <input
                  id={`${ids}-kcal`}
                  inputMode="numeric"
                  value={kcal}
                  onChange={(e) => setKcal(e.target.value)}
                  aria-invalid={kcalBad}
                  aria-describedby={`${ids}-kcal-hint`}
                  className={`${field} tabular-nums sm:max-w-[200px]`}
                />
                <span id={`${ids}-kcal-hint`} className={`text-[13px] ${kcalBad ? "text-warm-ink" : "text-muted"}`}>
                  {kcalBad ? o.kcalError(formatKcal(OUTSIDE_KCAL_MIN), formatKcal(OUTSIDE_KCAL_MAX)) : o.kcalHint}
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${ids}-qty`} className="text-[13px] font-semibold">
                {o.howMany}
              </label>
              <select id={`${ids}-qty`} value={qty} onChange={(e) => setQty(Number(e.target.value))} className={`${field} sm:max-w-[200px]`}>
                {Array.from({ length: OUTSIDE_QTY_MAX }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="h-12 rounded-xl bg-accent px-5 font-semibold text-accent-ink hover:opacity-90">
              {o.save}
            </button>
            <GhostButton onClick={reset}>{o.cancel}</GhostButton>
          </div>
        </form>
      )}

      {today.length > 0 && (
        <>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line">
            {today.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{label(e)}</span>
                  {detail(e) && <span className="truncate text-[13px] text-muted">{detail(e)}</span>}
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(e.id)}
                  aria-label={o.remove(label(e))}
                  className="h-10 shrink-0 rounded-lg px-2 text-sm font-semibold text-accent hover:underline"
                >
                  {o.removeShort}
                </button>
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm tabular-nums">
            <dt className="text-muted">{o.planned}</dt>
            <dd className="text-end">
              ≈ {formatKcal(planKcal)} {t.summary.kcal}
            </dd>
            <dt className="text-muted">{o.outsideTotal}</dt>
            <dd className="text-end">
              ≈ {formatKcal(outsideKcal)} {t.summary.kcal}
            </dd>
            <dt className="font-semibold">{o.dayTotal(t.days[day])}</dt>
            <dd className="text-end font-semibold">
              ≈ {formatKcal(planKcal + outsideKcal)} {t.summary.kcal}
            </dd>
          </dl>
          <p className="text-[13px] text-muted">{o.note}</p>
        </>
      )}
    </Panel>
  );
}
