"use client";

import { useEffect, useState } from "react";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Locale } from "@/lib/planner";
import { weekStart } from "@/lib/members/rows";
import {
  CHECKIN_METRICS,
  RATINGS,
  addDays,
  emptyCheckin,
  lastWeeks,
  waistValue,
  type Checkin,
  type Clothes,
} from "@/lib/members/progress";
import type { Messages } from "@/i18n/messages";
import { Panel } from "./ui";

const CLOTHES: Clothes[] = ["looser", "same", "tighter"];
const CLOTHES_DOT: Record<Clothes, string> = { looser: "bg-accent", same: "bg-muted", tighter: "bg-warm-ink" };

function shortDate(iso: string, locale: Locale): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-LB" : "en-GB", { day: "numeric", month: "short" }).format(new Date(y, m - 1, d));
}

/** Weight entries over the last 8 weeks; only fetched when the member turns the trend on. */
function useWeights(supabase: SupabaseClient | null, user: User | null, on: boolean) {
  const [weights, setWeights] = useState<{ recorded_on: string; weight_kg: number }[] | null>(null);
  useEffect(() => {
    if (!on || !supabase || !user) return;
    const from = addDays(weekStart(new Date()), -7 * 7);
    supabase
      .from("weight_log")
      .select("recorded_on, weight_kg")
      .eq("user_id", user.id)
      .gte("recorded_on", from)
      .order("recorded_on")
      .then(({ data }) => setWeights((data ?? []).map((r) => ({ recorded_on: r.recorded_on, weight_kg: Number(r.weight_kg) }))));
  }, [supabase, user, on]);
  return weights;
}

export function ProgressView({
  checkins,
  onCheckin,
  madeCount,
  mealCount,
  firstWeek,
  showWeightTrend,
  onWeightTrend,
  supabase,
  user,
  t,
  locale,
}: {
  checkins: Checkin[];
  onCheckin: (c: Checkin) => void;
  madeCount: number;
  mealCount: number;
  firstWeek: boolean;
  showWeightTrend: boolean;
  onWeightTrend: (on: boolean) => void;
  supabase: SupabaseClient | null;
  user: User | null;
  t: Messages;
  locale: Locale;
}) {
  const p = t.progress;
  const today = new Date();
  const start = weekStart(today);
  const current = checkins.find((c) => c.weekStart === start) ?? emptyCheckin(start);
  const set = (patch: Partial<Checkin>) => onCheckin({ ...current, ...patch });
  const weeks = lastWeeks(checkins, today);
  const anyCheckin = weeks.some((w) => w.checkin);
  const weights = useWeights(supabase, user, showWeightTrend);
  const [waistText, setWaistText] = useState(current.waistCm === null ? "" : String(current.waistCm));
  // Pick up a waist value loaded from the account after this screen opened.
  useEffect(() => {
    setWaistText((text) => (waistValue(text) === current.waistCm ? text : current.waistCm === null ? text : String(current.waistCm)));
  }, [current.waistCm]);

  return (
    <div className="flex flex-col gap-3.5">
      <Panel className="flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="text-[19px] font-semibold">{firstWeek ? p.firstWeek : p.thisWeek}</h3>
          <span className="text-[13px] text-muted">{p.weekOf(shortDate(start, locale))}</span>
        </div>
        <p className="font-display text-[26px] font-semibold tabular-nums">{p.made(madeCount, mealCount)}</p>
        <div className="h-2.5 overflow-hidden rounded-full bg-tint" role="presentation">
          <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.min(100, (madeCount / Math.max(1, mealCount)) * 100)}%` }} />
        </div>
        {madeCount === 0 && <p className="text-sm text-muted">{p.madeHint}</p>}
      </Panel>

      <Panel className="flex flex-col gap-4 p-5">
        <div>
          <h3 className="text-[19px] font-semibold">{p.checkinTitle}</h3>
          <p className="text-sm text-muted">{p.checkinIntro}</p>
        </div>
        {CHECKIN_METRICS.map((m) => (
          <div key={m} role="group" aria-label={p.metrics[m]} className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{p.metrics[m]}</span>
            <div className="grid grid-cols-5 gap-1.5">
              {RATINGS.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={current[m] === r}
                  aria-label={`${p.metrics[m]}: ${r} / 5`}
                  onClick={() => set({ [m]: current[m] === r ? null : r })}
                  className="h-11 rounded-xl border border-line bg-surface font-semibold tabular-nums aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-ink"
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-xs text-muted">
              <span>{p.low}</span>
              <span>{p.high}</span>
            </div>
          </div>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{p.waist}</span>
            <input
              type="text"
              inputMode="decimal"
              dir="ltr"
              value={waistText}
              onChange={(e) => {
                setWaistText(e.target.value);
                set({ waistCm: waistValue(e.target.value) });
              }}
              className="h-12 rounded-xl border border-line bg-surface px-3 text-base tabular-nums"
            />
          </label>
          <div role="group" aria-label={p.clothes} className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{p.clothes}</span>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-tint p-1">
              {CLOTHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={current.clothes === c}
                  onClick={() => set({ clothes: current.clothes === c ? null : c })}
                  className="h-10 rounded-[9px] text-sm font-semibold text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
                >
                  {p.clothesOptions[c]}
                </button>
              ))}
            </div>
          </div>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold">{p.note}</span>
          <textarea
            rows={2}
            maxLength={500}
            value={current.note}
            onChange={(e) => set({ note: e.target.value })}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-base"
          />
        </label>
        <p className="text-[13px] text-muted">{user ? p.savedAccount : p.savedDevice}</p>
      </Panel>

      <Panel className="flex flex-col gap-4 p-5">
        <h3 className="text-[19px] font-semibold">{p.trendsTitle}</h3>
        {!anyCheckin ? (
          <p className="text-sm text-muted">{p.trendsEmpty}</p>
        ) : (
          <>
            {CHECKIN_METRICS.map((m) => (
              <div key={m} className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold">{p.metrics[m]}</span>
                <div className="grid h-16 grid-cols-8 items-end gap-1.5">
                  {weeks.map(({ weekStart: w, checkin }) => {
                    const v = checkin?.[m] ?? null;
                    return (
                      <div
                        key={w}
                        title={`${shortDate(w, locale)}: ${v ?? p.noAnswer}`}
                        className={`rounded-md ${v ? "bg-accent" : "h-1 bg-line"}`}
                        style={v ? { height: `${v * 20}%`, opacity: 0.45 + v * 0.11 } : undefined}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">{p.waist.replace(/ \(.*\)$/, "")}</span>
              <div className="grid grid-cols-8 gap-1.5 text-center text-xs tabular-nums">
                {weeks.map(({ weekStart: w, checkin }) => (
                  <span key={w} className={checkin?.waistCm ? "" : "text-muted"}>
                    {checkin?.waistCm ? Math.round(checkin.waistCm) : "–"}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[13px] font-semibold">{p.clothes}</span>
              <div className="grid grid-cols-8 justify-items-center gap-1.5">
                {weeks.map(({ weekStart: w, checkin }) => (
                  <i
                    key={w}
                    title={checkin?.clothes ? p.clothesOptions[checkin.clothes] : p.noAnswer}
                    className={`size-3 rounded-full ${checkin?.clothes ? CLOTHES_DOT[checkin.clothes] : "bg-line"}`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                {CLOTHES.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1.5">
                    <i aria-hidden="true" className={`size-2.5 rounded-full ${CLOTHES_DOT[c]}`} />
                    {p.clothesOptions[c]}
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-8 gap-1.5 border-t border-line pt-2 text-center text-[10px] leading-tight text-muted sm:text-xs">
              {weeks.map(({ weekStart: w }) => (
                <span key={w}>{shortDate(w, locale)}</span>
              ))}
            </div>
          </>
        )}
      </Panel>

      <Panel className="flex flex-col gap-3 p-5">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={showWeightTrend} onChange={(e) => onWeightTrend(e.target.checked)} />
          <span className="flex flex-col">
            <span className="font-semibold">{p.weightToggle}</span>
            <span className="text-[13px] text-muted">{p.weightHint}</span>
          </span>
        </label>
        {showWeightTrend &&
          (!user ? (
            <p className="text-sm text-muted">{p.weightSignIn}</p>
          ) : weights && weights.length === 0 ? (
            <p className="text-sm text-muted">{p.weightEmpty}</p>
          ) : weights ? (
            <ul className="flex flex-wrap gap-2 text-sm tabular-nums">
              {weights.map((w) => (
                <li key={w.recorded_on} className="rounded-full bg-tint px-2.5 py-1">
                  {shortDate(w.recorded_on, locale)} · {w.weight_kg} {p.kg}
                </li>
              ))}
            </ul>
          ) : null)}
      </Panel>
    </div>
  );
}
