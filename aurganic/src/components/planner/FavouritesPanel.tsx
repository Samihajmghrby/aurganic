"use client";

import { useEffect, useRef, useState } from "react";
import { poolFor, type Favourites, type Locale, type Recipe, type Template } from "@/lib/planner";
import { tr, type Messages } from "@/i18n/messages";
import { GhostButton, Panel } from "./ui";

/**
 * "My favourites": tick the options you like for each meal, and the week is planned from only those.
 * One screen instead of choosing day by day. Slots the member leaves alone keep the week as it is.
 */
export function FavouritesPanel({
  template,
  bySlot,
  favourites,
  onApply,
  onCancel,
  t,
  locale,
}: {
  template: Template;
  bySlot: Record<string, Recipe[]>;
  favourites: Favourites;
  /** slot id → the recipe ids ticked. */
  onApply: (selection: Record<string, string[]>) => void;
  onCancel: () => void;
  t: Messages;
  locale: Locale;
}) {
  const [selection, setSelection] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(template.slots.map((s) => [s.id, poolFor(s.id, bySlot[s.id], favourites).map((r) => r.id)])),
  );
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const toggle = (slotId: string, recipeId: string) =>
    setSelection((s) => {
      const has = s[slotId].includes(recipeId);
      return { ...s, [slotId]: has ? s[slotId].filter((id) => id !== recipeId) : [...s[slotId], recipeId] };
    });
  const setAll = (slotId: string, all: boolean) => setSelection((s) => ({ ...s, [slotId]: all ? bySlot[slotId].map((r) => r.id) : [] }));
  const incomplete = template.slots.some((s) => selection[s.id].length === 0);

  return (
    <Panel className="fade-in mx-auto flex w-full flex-col gap-6 p-5 sm:p-7">
      <div className="flex flex-col gap-1.5">
        <h2 ref={heading} tabIndex={-1} className="font-display text-[24px] font-semibold leading-tight outline-none focus-visible:outline-none">
          {t.favourites.title}
        </h2>
        <p className="text-muted">{t.favourites.intro}</p>
      </div>

      {template.slots.map((slot) => {
        const options = bySlot[slot.id];
        const picked = selection[slot.id];
        const all = picked.length === options.length;
        const titleId = `fav-${slot.id}`;
        return (
          <div key={slot.id} role="group" aria-labelledby={titleId} className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 id={titleId} className="text-[17px] font-semibold">
                {tr(slot.name, locale)}
              </h3>
              <span className="flex items-baseline gap-3 text-[13px] text-muted">
                <span className="tabular-nums">{t.favourites.selected(picked.length, options.length)}</span>
                <button type="button" onClick={() => setAll(slot.id, !all)} className="min-h-8 font-semibold text-accent underline underline-offset-2">
                  {all ? t.favourites.clearAll : t.favourites.selectAll}
                </button>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {options.map((r) => {
                const on = picked.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(slot.id, r.id)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-start font-medium text-ink hover:border-accent aria-pressed:border-accent aria-pressed:bg-tint aria-pressed:text-accent"
                  >
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                      {on ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <circle cx="12" cy="12" r="8" />}
                    </svg>
                    {tr(r.name, locale)}
                  </button>
                );
              })}
            </div>
            {picked.length === 0 && (
              <p role="alert" className="rounded-xl bg-warm px-3 py-2 text-[13px] text-warm-ink">
                {t.favourites.needOne}
              </p>
            )}
          </div>
        );
      })}

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={incomplete}
            onClick={() => onApply(selection)}
            className="h-12 min-w-[160px] rounded-xl bg-accent px-5 font-semibold text-accent-ink hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {t.favourites.apply}
          </button>
          <GhostButton onClick={onCancel}>{t.favourites.cancel}</GhostButton>
        </div>
        <p className="text-[13px] text-muted">{t.favourites.note}</p>
      </div>
    </Panel>
  );
}
