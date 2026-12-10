"use client";

import { useState, type FormEvent } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConsultReason, Locale, Sex } from "@/lib/planner";
import { buildConsultRequest, type ConsultFieldError } from "@/lib/members/consult";
import type { Messages } from "@/i18n/messages";
import type { ProfileForm } from "./state";
import { Eyebrow, Panel, PrimaryButton } from "./ui";

const inputClass = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink";

export function ConsultPanel({
  reasons,
  supabase,
  userEmail,
  form,
  sex,
  templateId,
  locale,
  t,
  onChangeAnswers,
}: {
  reasons: ConsultReason[];
  supabase: SupabaseClient | null;
  userEmail: string | null;
  form: ProfileForm;
  sex: Sex;
  templateId: string;
  locale: Locale;
  t: Messages;
  /** Opens the page where the answers can be changed; the safety questions are then scrolled into view. */
  onChangeAnswers?: () => void;
}) {
  const c = t.consult;
  const f = c.form;
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState(form.whatsapp);
  const [email, setEmail] = useState(userEmail ?? "");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<ConsultFieldError[]>([]);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const result = buildConsultRequest({ name, phone, email, message, consent }, { form, sex, locale, templateId, reasons });
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors([]);
    setState("sending");
    const { error } = await supabase.from("consultation_requests").insert(result.row);
    setState(error ? "failed" : "sent");
  };

  const err = (k: ConsultFieldError) => errors.includes(k);

  return (
    <Panel className="flex flex-col gap-3 border-danger p-6 sm:p-7">
      <Eyebrow>{c.eyebrow}</Eyebrow>
      <h2 className="text-2xl font-semibold">{c.title}</h2>
      <p>{c.intro}</p>
      <ul className="list-disc ps-5">
        {reasons.map((r) => (
          <li key={r}>{c.reasons[r]}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          onChangeAnswers?.();
          // When the answers are on another page, give it a moment to appear before scrolling to them.
          setTimeout(
            () => {
              const box = document.getElementById("safety-questions");
              box?.scrollIntoView({ behavior: "smooth", block: "start" });
              box?.querySelector<HTMLInputElement>("input:checked")?.focus({ preventScroll: true });
            },
            onChangeAnswers ? 80 : 0,
          );
        }}
        className="min-h-11 self-start text-sm font-semibold text-accent underline underline-offset-2"
      >
        {c.changeAnswers}
      </button>

      {state === "sent" ? (
        <div role="status" className="rounded-xl bg-tint p-4">
          <b className="block font-display text-lg">{f.sentTitle}</b>
          <span className="text-sm">{f.sentText}</span>
        </div>
      ) : !open ? (
        <PrimaryButton className="self-start" onClick={() => setOpen(true)}>
          {c.book}
        </PrimaryButton>
      ) : !supabase ? (
        <p className="rounded-xl bg-warm p-3 text-sm text-warm-ink">{f.unavailable}</p>
      ) : (
        <form onSubmit={submit} noValidate className="fade-in mt-1 flex flex-col gap-3.5 border-t border-line pt-4">
          <p className="text-sm text-muted">{f.intro}</p>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{f.name}</span>
            <input id="consult-name" autoComplete="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={err("name")} />
            {err("name") && <span className="text-[13px] text-danger">{f.errors.name}</span>}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{f.phone}</span>
            <input
              id="consult-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              className={inputClass}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-invalid={err("phone")}
            />
            <span className="text-xs text-muted">{f.phoneHint}</span>
            {err("phone") && <span className="text-[13px] text-danger">{f.errors.phone}</span>}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{f.email}</span>
            <input id="consult-email" type="email" autoComplete="email" dir="ltr" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={err("email")} />
            {err("email") && <span className="text-[13px] text-danger">{f.errors.email}</span>}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{f.message}</span>
            <textarea id="consult-message" maxLength={2000} className="min-h-24 w-full rounded-xl border border-line bg-surface p-3 text-base text-ink" value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input id="consult-consent" type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>{f.consent}</span>
          </label>
          {err("consent") && <span className="text-[13px] text-danger">{f.errors.consent}</span>}
          {reasons.includes("underAge") && <p className="text-[13px] text-muted">{f.minorNote}</p>}
          {state === "failed" && (
            <p role="alert" className="text-sm font-medium text-danger">
              {f.failed}
            </p>
          )}
          <button type="submit" disabled={state === "sending"} className="h-12 self-start rounded-xl bg-accent px-6 font-semibold text-accent-ink disabled:opacity-60">
            {state === "sending" ? f.sending : f.send}
          </button>
        </form>
      )}
    </Panel>
  );
}
