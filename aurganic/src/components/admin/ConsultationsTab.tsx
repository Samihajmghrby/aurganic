"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConsultReason, PlannerContent } from "@/lib/planner";
import { whatsappLink, type ConsultRequestRecord, type ConsultStatus } from "@/lib/members/consult";
import { SmallButton, inputClass } from "./fields";

const STATUS: { id: ConsultStatus; label: string; tone: string }[] = [
  { id: "new", label: "New", tone: "bg-[#fbe9ed] text-[#8a1f3a]" },
  { id: "contacted", label: "Contacted", tone: "bg-warm text-warm-ink" },
  { id: "booked", label: "Booked", tone: "bg-tint text-accent" },
  { id: "closed", label: "Closed", tone: "bg-[#eceeed] text-muted" },
];

const REASON: Record<ConsultReason, string> = {
  underAge: "Under 18",
  pregnancy: "Pregnant, fertility treatment or breastfeeding",
  medication: "Insulin or non-metformin diabetes medication",
  eatingDisorder: "Eating disorder history",
};

const date = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

/** Count of new requests, for the section label. */
export function useNewConsultCount(supabase: SupabaseClient, enabled: boolean): [number | null, () => void] {
  const [count, setCount] = useState<number | null>(null);
  const refresh = useCallback(() => {
    if (!enabled) return;
    supabase
      .from("consultation_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "new")
      .then(({ count: n }) => setCount(n ?? 0));
  }, [supabase, enabled]);
  useEffect(refresh, [refresh]);
  return [count, refresh];
}

export function ConsultationsTab({ supabase, content, onChanged }: { supabase: SupabaseClient; content: PlannerContent; onChanged: () => void }) {
  const [filter, setFilter] = useState<ConsultStatus | "all">("new");
  const [rows, setRows] = useState<ConsultRequestRecord[] | null>(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setRows(null);
    setError(false);
    let q = supabase.from("consultation_requests").select("*").order("created_at", { ascending: false }).limit(200);
    if (filter !== "all") q = q.eq("status", filter);
    q.then(({ data, error: e }) => {
      if (e) setError(true);
      else setRows((data as ConsultRequestRecord[]) ?? []);
    });
  }, [supabase, filter]);
  useEffect(load, [load]);

  const planName = (id: string) => content.templates.find((t) => t.id === id)?.name.en ?? id;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <div>
          <h2 className="text-lg font-semibold">Consultation requests</h2>
          <p className="text-[13px] text-muted">Members the planner couldn&apos;t safely plan for. They agreed to be contacted. This list contains health information, so only the dietitian team can see it.</p>
        </div>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-1 rounded-xl bg-tint p-1">
          {[...STATUS, { id: "all" as const, label: "All", tone: "" }].map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={filter === s.id}
              onClick={() => setFilter(s.id)}
              className="h-9 rounded-[9px] px-3 text-sm font-semibold text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-danger">The requests couldn&apos;t be loaded. Reload the page to try again.</p>}
      {rows === null && !error && <p className="text-sm text-muted">Loading…</p>}
      {rows?.length === 0 && <p className="rounded-2xl border border-line bg-surface p-5 text-sm text-muted">No {filter === "all" ? "" : `${STATUS.find((s) => s.id === filter)?.label.toLowerCase()} `}requests.</p>}
      {rows?.map((r) => (
        <RequestCard
          key={r.id}
          request={r}
          planName={planName(r.template_id)}
          supabase={supabase}
          onSaved={(updated) => {
            setRows((list) => (list ? (filter === "all" || updated.status === filter ? list.map((x) => (x.id === updated.id ? updated : x)) : list.filter((x) => x.id !== updated.id)) : list));
            onChanged();
          }}
        />
      ))}
    </section>
  );
}

function RequestCard({
  request: r,
  planName,
  supabase,
  onSaved,
}: {
  request: ConsultRequestRecord;
  planName: string;
  supabase: SupabaseClient;
  onSaved: (r: ConsultRequestRecord) => void;
}) {
  const [status, setStatus] = useState<ConsultStatus>(r.status);
  const [note, setNote] = useState(r.staff_note ?? "");
  const [saving, setSaving] = useState<"idle" | "saving" | "error">("idle");
  const changed = status !== r.status || note !== (r.staff_note ?? "");
  const wa = whatsappLink(r.phone);
  const tone = STATUS.find((s) => s.id === r.status)?.tone ?? "";
  const p = r.profile;

  const save = async () => {
    setSaving("saving");
    const { data: auth } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("consultation_requests")
      .update({ status, staff_note: note.trim() || null, updated_by: auth.user?.id ?? null })
      .eq("id", r.id)
      .select("*")
      .single();
    if (error || !data) {
      setSaving("error");
      return;
    }
    setSaving("idle");
    onSaved(data as ConsultRequestRecord);
  };

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{r.name}</h3>
          <p className="text-[13px] text-muted">
            {date(r.created_at)} · {planName} plan · wrote in {r.locale === "ar" ? "Arabic" : "English"}
          </p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{STATUS.find((s) => s.id === r.status)?.label}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Contact</span>
          <span dir="ltr" className="select-all font-semibold tabular-nums">
            {r.phone}
          </span>
          {r.email && (
            <span dir="ltr" className="select-all text-sm">
              {r.email}
            </span>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noreferrer" className="text-sm font-semibold text-accent underline-offset-2 hover:underline">
              Open in WhatsApp
            </a>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Why the planner stopped</span>
          <ul className="list-disc ps-5 text-sm">
            {r.reasons.map((x) => (
              <li key={x}>{REASON[x] ?? x}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">Their answers</span>
          <span className="text-sm tabular-nums">
            {p.sex === "male" ? "Male" : "Female"}, {p.age || "?"} y, {p.heightCm || "?"} cm, {p.weightKg || "?"} kg
          </span>
          <span className="text-sm">Goal: {p.goal === "maintain" ? "maintain weight" : "lose weight"}</span>
        </div>
      </div>

      {r.message && (
        <div className="rounded-xl bg-tint p-3 text-sm" dir="auto">
          {r.message}
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3 border-t border-line pt-4">
        <label className="flex flex-col gap-1">
          <span className="text-[13px] font-semibold">Status</span>
          <select className={`${inputClass} w-40`} value={status} onChange={(e) => setStatus(e.target.value as ConsultStatus)}>
            {STATUS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-[1_1_280px] flex-col gap-1">
          <span className="text-[13px] font-semibold">Team note</span>
          <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Called Tuesday, booked for the 14th" />
        </label>
        <SmallButton tone="primary" disabled={!changed || saving === "saving"} onClick={save}>
          {saving === "saving" ? "Saving…" : "Save"}
        </SmallButton>
      </div>
      {saving === "error" && <p className="text-[13px] text-danger">Couldn&apos;t save. Try again.</p>}
      {r.updated_at !== r.created_at && r.status !== "new" && <p className="text-xs text-muted">Last updated {date(r.updated_at)}</p>}
    </article>
  );
}
