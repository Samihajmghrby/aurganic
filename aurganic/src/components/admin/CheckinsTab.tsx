"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PlannerContent } from "@/lib/planner";
import { weekStart } from "@/lib/members/rows";
import { addDays, needsAttention, type StaffCheckin } from "@/lib/members/progress";
import { whatsappLink } from "@/lib/members/consult";
import { inputClass } from "./fields";

const CLOTHES: Record<string, string> = { looser: "Looser", same: "Same", tighter: "Tighter" };
const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

function Score({ label, value }: { label: string; value: number | null }) {
  const low = value !== null && value <= 2;
  return (
    <span className={`rounded-md px-2 py-0.5 text-[13px] tabular-nums ${low ? "bg-[#fbe9ed] font-semibold text-[#8a1f3a]" : "bg-tint"}`}>
      {label} {value ?? "–"}/5
    </span>
  );
}

/** Members' weekly check-ins, for the dietitian team (health information). */
export function CheckinsTab({ supabase, content }: { supabase: SupabaseClient; content: PlannerContent }) {
  const [weeks, setWeeks] = useState(4);
  const [onlyFlagged, setOnlyFlagged] = useState(true);
  const [rows, setRows] = useState<StaffCheckin[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setRows(null);
    setError(null);
    const since = addDays(weekStart(new Date()), -7 * (weeks - 1));
    supabase.rpc("dietitian_checkins", { since }).then(({ data, error: e }) => {
      if (e) setError(/dietitian_checkins|schema cache|weekly_checkins/.test(e.message) ? "setup" : "load");
      else setRows((data as StaffCheckin[]) ?? []);
    });
  }, [supabase, weeks]);
  useEffect(load, [load]);

  const planName = (id: string | null) => (id ? content.templates.find((t) => t.id === id)?.name.en ?? id : "–");
  const shown = (rows ?? []).filter((r) => !onlyFlagged || needsAttention(r));
  const flagged = (rows ?? []).filter(needsAttention).length;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="max-w-xl">
          <h2 className="text-lg font-semibold">Member check-ins</h2>
          <p className="text-[13px] text-muted">
            Weekly check-ins from signed-in members (energy, sleep, cravings: 5 is best). Flagged: any score of 2 or lower, or clothes fitting tighter. Health
            information: only the dietitian team can see this.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Show" className="flex gap-1 rounded-xl bg-tint p-1">
            {[
              [true, `Needs attention${rows ? ` (${flagged})` : ""}`],
              [false, `All${rows ? ` (${rows.length})` : ""}`],
            ].map(([value, label]) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={onlyFlagged === value}
                onClick={() => setOnlyFlagged(value as boolean)}
                className="h-9 rounded-[9px] px-3 text-sm font-semibold text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
              >
                {label}
              </button>
            ))}
          </div>
          <select aria-label="Period" className={`${inputClass} w-auto`} value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
            <option value={1}>This week</option>
            <option value={4}>Last 4 weeks</option>
            <option value={12}>Last 12 weeks</option>
          </select>
        </div>
      </div>

      {error === "setup" && (
        <p className="rounded-2xl border border-line bg-warm p-4 text-sm text-warm-ink">Check-ins need database updates 0005 and 0006 to be run in Supabase first.</p>
      )}
      {error === "load" && <p className="rounded-2xl border border-line bg-surface p-4 text-sm text-danger">Couldn&apos;t load check-ins. Refresh the page to try again.</p>}
      {!rows && !error && <p className="text-sm text-muted">Loading…</p>}
      {rows && shown.length === 0 && (
        <p className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">{onlyFlagged ? "Nobody needs a follow-up in this period." : "No check-ins in this period yet."}</p>
      )}

      <ul className="flex flex-col gap-3">
        {shown.map((r) => (
          <li key={`${r.user_id}-${r.week_start}`} className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <a href={`mailto:${r.email}`} className="font-semibold text-accent hover:underline">
                  {r.email}
                </a>
                {r.whatsapp && whatsappLink(r.whatsapp) && (
                  <a href={whatsappLink(r.whatsapp)!} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-accent hover:underline">
                    WhatsApp {r.whatsapp}
                  </a>
                )}
              </span>
              <span className="text-[13px] text-muted">
                {planName(r.template_id)} · week of {day(r.week_start)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Score label="Energy" value={r.energy} />
              <Score label="Sleep" value={r.sleep} />
              <Score label="Cravings" value={r.cravings} />
              {r.waist_cm !== null && <span className="rounded-md bg-tint px-2 py-0.5 text-[13px] tabular-nums">Waist {Number(r.waist_cm)} cm</span>}
              {r.clothes && (
                <span className={`rounded-md px-2 py-0.5 text-[13px] ${r.clothes === "tighter" ? "bg-[#fbe9ed] font-semibold text-[#8a1f3a]" : "bg-tint"}`}>
                  Clothes: {CLOTHES[r.clothes]}
                </span>
              )}
            </div>
            {r.note && <p className="whitespace-pre-line rounded-xl bg-tint px-3 py-2 text-sm">“{r.note}”</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
