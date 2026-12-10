"use client";

import { useState } from "react";
import {
  VARIETY_THRESHOLD,
  formatAmount,
  isFavourite,
  portionsFor,
  timesPicked,
  type Favourites,
  type Locale,
  type PlanTargets,
  type Recipe,
  type Slot,
  type Template,
  type UnitDef,
  type UnitType,
  type WeekPicks,
} from "@/lib/planner";
import { useContent } from "./content-context";
import { RecipePhoto } from "./RecipePhoto";
import { formatKcal, tr, type Messages } from "@/i18n/messages";
import { cookedKey } from "@/lib/members/progress";
import { Chip, Dot, LockIcon, Panel, PlayIcon } from "./ui";

function slotKcal(slot: Slot, counts: number[], units: Record<UnitType, UnitDef>): number {
  return slot.units.reduce((sum, u, i) => sum + counts[i] * units[u].kcal, 0);
}

/** Standard exchange-list grams per portion (carbs, protein, fat). Estimates, labelled as such. */
const MACROS: Record<string, [number, number, number]> = { S: [15, 3, 1], P: [0, 7, 3], F: [0, 0, 5], Fr: [15, 0, 0], D: [12, 8, 3] };
function slotMacros(slot: { units: string[] }, counts: number[]): [number, number, number] {
  return slot.units.reduce<[number, number, number]>((m, u, i) => {
    const g = MACROS[u] ?? [0, 0, 0];
    return [m[0] + counts[i] * g[0], m[1] + counts[i] * g[1], m[2] + counts[i] * g[2]];
  }, [0, 0, 0]);
}

/** With `locked`, only Monday is open; the other days show a lock. */
export function DayTabs({ day, onChange, locked = false, t }: { day: number; onChange: (d: number) => void; locked?: boolean; t: Messages }) {
  return (
    <div role="group" aria-label={t.tabs.week} className="grid grid-cols-7 gap-1.5">
      {t.daysShort.map((label, i) => (
        <button
          key={label}
          type="button"
          aria-pressed={i === day}
          aria-label={locked && i > 0 ? `${t.days[i]} (${t.lock.locked})` : t.days[i]}
          onClick={() => onChange(i)}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl border border-line bg-surface px-0.5 text-[13px] font-medium aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-surface sm:text-[15px] ${locked && i > 0 ? "text-muted" : ""}`}
        >
          {label}
          {locked && i > 0 && <LockIcon size={12} />}
        </button>
      ))}
    </div>
  );
}

export interface MealCardProps {
  slot: Slot;
  bySlot: Record<string, Recipe[]>;
  plan: PlanTargets;
  week: WeekPicks;
  day: number;
  /** The member's favourites; a favourite repeated on purpose gets no "try something else" nudge. */
  favourites: Favourites;
  onPick: (slotId: string, recipeId: string) => void;
  /** Meals marked as made this week ("day:slot"). */
  cooked: string[];
  onToggleMade: (key: string) => void;
  t: Messages;
  locale: Locale;
}

/**
 * One meal, kept short: the recipe with its photo (when it has one), its amounts and the made tick.
 * The method, tags, free vegetables and video sit behind "How to make it".
 * Someone who likes only a few options ticks them once under "My favourites" instead of picking per day.
 */
export function MealCard({ slot, bySlot, plan, week, day, favourites, onPick, cooked, onToggleMade, t, locale }: MealCardProps) {
  const { recipeById, foodById, tags, vegetables, units } = useContent();
  const [open, setOpen] = useState(false);
  const counts = plan.units[slot.id];
  const recipe = recipeById[week[day][slot.id]] ?? bySlot[slot.id][0];
  const items = portionsFor(recipe, slot, counts, foodById);
  const picked = timesPicked(week, slot.id, recipe.id);
  const slotName = tr(slot.name, locale);
  const selectId = `pick-${slot.id}`;
  const madeKey = cookedKey(day, slot.id);
  const made = cooked.includes(madeKey);
  const list = locale === "ar" ? "، " : ", ";

  return (
    <Panel className="fade-in flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1.5">
            <h3 className="text-[19px] font-semibold">{slotName}</h3>
            <span className="text-[13px] tabular-nums text-muted">
              ≈ {formatKcal(slotKcal(slot, counts, units))} {t.summary.kcal}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {slot.units.map((u, i) => (
              <Chip key={u}>
                <Dot unit={u} />
                {counts[i]} {tr(units[u].name, locale)}
              </Chip>
            ))}
          </div>
          {(() => {
            const [c, pr, fa] = slotMacros(slot, counts);
            return (
              <p className="flex flex-wrap gap-x-4 text-[13px] text-muted">
                <span>{t.macros.carb} <b className="text-ink">{c} g</b></span>
                <span>{t.macros.protein} <b className="text-ink">{pr} g</b></span>
                <span>{t.macros.fat} <b className="text-ink">{fa} g</b></span>
              </p>
            );
          })()}
        </div>
        <RecipePhoto key={recipe.id} url={recipe.photoUrl} className="size-[72px] sm:size-20" />
      </div>
      <div>
        <label htmlFor={selectId} className="sr-only">
          {t.meal.choose(slotName)}
        </label>
        <select
          id={selectId}
          value={recipe.id}
          onChange={(e) => onPick(slot.id, e.target.value)}
          className="h-12 w-full rounded-xl border border-line bg-surface px-3 text-base font-semibold text-ink"
        >
          {bySlot[slot.id].map((r) => (
            <option key={r.id} value={r.id}>
              {tr(r.name, locale)}
            </option>
          ))}
        </select>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 tabular-nums">
        {items.map((item) => (
          <li key={item.foodId} className="flex items-baseline gap-2">
            <Dot unit={item.unit} />
            <span>{formatAmount(item.amount, foodById[item.foodId], locale)}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <button
          type="button"
          aria-pressed={made}
          onClick={() => onToggleMade(madeKey)}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 font-semibold text-ink hover:border-accent aria-pressed:border-accent aria-pressed:bg-tint aria-pressed:text-accent"
        >
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            {made ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <circle cx="12" cy="12" r="8" />}
          </svg>
          {made ? t.meal.made : t.meal.markMade}
        </button>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl px-2.5 font-semibold text-accent hover:underline"
        >
          {t.meal.details}
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={open ? "rotate-180" : ""}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </div>
      {open && (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          <p>{tr(recipe.method, locale)}</p>
          {recipe.veg.length > 0 && (
            <p className="text-sm text-muted">
              <b className="font-semibold text-ink">{t.meal.freeVeg}</b> {recipe.veg.map((v) => (vegetables[v] ? tr(vegetables[v], locale) : v)).join(list)}. {t.meal.freeVegTail}
            </p>
          )}
          {recipe.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {recipe.tags.map((tag) => (
                <span key={tag} className="rounded-md bg-tint px-2.5 py-0.5 text-xs font-semibold text-accent">
                  {tags[tag] ? tr(tags[tag], locale) : tag}
                </span>
              ))}
            </div>
          )}
          {recipe.videoUrl && (
            <a
              href={recipe.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 self-start rounded-xl pe-2 font-semibold text-accent hover:underline"
            >
              <PlayIcon />
              {t.meal.watch}
            </a>
          )}
        </div>
      )}
      {picked >= VARIETY_THRESHOLD && !isFavourite(favourites, slot.id, recipe.id) && (
        <p className="rounded-xl bg-warm px-3 py-2 text-[13px] text-warm-ink">{t.meal.variety(picked)}</p>
      )}
    </Panel>
  );
}

export function UnlockPanel({ t }: { t: Messages }) {
  return (
    <Panel className="flex flex-col items-start gap-3 p-6">
      <span className="flex size-11 items-center justify-center rounded-full bg-tint text-accent">
        <LockIcon size={20} />
      </span>
      <h3 className="text-[19px] font-semibold">{t.lock.title}</h3>
      <p>{t.lock.text}</p>
      {/* Becomes the trial sign-up once membership billing is connected. */}
      <button type="button" disabled className="h-12 cursor-not-allowed rounded-xl bg-accent px-5 font-semibold text-accent-ink opacity-60">
        {t.lock.cta}
      </button>
      <p className="text-[13px] text-muted">{t.lock.soon}</p>
    </Panel>
  );
}

export function WeekMeals(props: Omit<MealCardProps, "slot"> & { template: Template }) {
  const { template, ...card } = props;
  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-[13px] text-muted">{props.t.meal.fitNote(tr(template.name, props.locale))}</p>
      {template.slots.map((slot) => (
        <MealCard key={`${props.day}-${slot.id}`} slot={slot} {...card} />
      ))}
    </div>
  );
}
