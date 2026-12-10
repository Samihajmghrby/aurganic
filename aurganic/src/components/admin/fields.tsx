"use client";

import { useId, useState, type ReactNode } from "react";
import type { ContentIssue, Text } from "@/lib/planner";

export const inputClass = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink";

export function Field({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold">
        {label}
      </label>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  );
}

export function TextInput({ label, value, onChange, hint, dir }: { label: string; value: string; onChange: (v: string) => void; hint?: string; dir?: "ltr" | "rtl" }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <input id={id} className={inputClass} dir={dir} value={value} onChange={(e) => onChange(e.target.value)} />
    </Field>
  );
}

export function NumberInput({
  label,
  value,
  onChange,
  hint,
  step = 1,
  min,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
  step?: number;
  min?: number;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        className={`${inputClass} tabular-nums`}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
      />
    </Field>
  );
}

/** An English + Arabic pair. Arabic may be left empty; English is then shown. */
export function BiText({ label, value, onChange, multiline, hint }: { label: string; value: Text; onChange: (v: Text) => void; multiline?: boolean; hint?: string }) {
  const id = useId();
  const cls = multiline ? "min-h-20 w-full rounded-lg border border-line bg-surface p-3 text-sm text-ink" : inputClass;
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-[13px] font-semibold">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">English</span>
          {multiline ? (
            <textarea id={`${id}-en`} className={cls} dir="ltr" value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} />
          ) : (
            <input id={`${id}-en`} className={cls} dir="ltr" value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} />
          )}
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">العربية</span>
          {multiline ? (
            <textarea id={`${id}-ar`} lang="ar" className={cls} dir="rtl" value={value.ar} onChange={(e) => onChange({ ...value, ar: e.target.value })} />
          ) : (
            <input id={`${id}-ar`} lang="ar" className={cls} dir="rtl" value={value.ar} onChange={(e) => onChange({ ...value, ar: e.target.value })} />
          )}
        </label>
      </div>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </fieldset>
  );
}

export function SelectInput({
  label,
  value,
  onChange,
  options,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  hint?: string;
}) {
  const id = useId();
  return (
    <Field label={label} hint={hint} htmlFor={id}>
      <select id={id} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Multi-select shown as toggle chips. */
export function Chips({
  label,
  options,
  selected,
  onChange,
  hint,
}: {
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  onChange: (v: string[]) => void;
  hint?: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1 text-[13px] font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = selected.includes(o.value);
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
              className="min-h-9 rounded-full border border-line bg-surface px-3 text-[13px] aria-pressed:border-accent aria-pressed:bg-tint aria-pressed:font-semibold aria-pressed:text-accent"
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </fieldset>
  );
}

export function Check({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-0.5">
      <label htmlFor={id} className="flex cursor-pointer items-center gap-2.5 text-sm">
        <input id={id} type="checkbox" className="size-[18px] accent-[var(--accent)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        {label}
      </label>
      {hint && <span className="ps-7 text-xs text-muted">{hint}</span>}
    </div>
  );
}

export function SmallButton({ children, onClick, tone = "plain", disabled }: { children: ReactNode; onClick: () => void; tone?: "plain" | "primary" | "danger"; disabled?: boolean }) {
  const tones = {
    plain: "border border-line bg-surface text-ink hover:border-accent",
    primary: "bg-accent text-accent-ink hover:opacity-90",
    danger: "border border-danger bg-surface text-danger",
  };
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`h-10 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold disabled:opacity-50 ${tones[tone]}`}>
      {children}
    </button>
  );
}

/** Two-step delete so a single misclick can't remove anything. */
export function DeleteButton({ label, onConfirm, blockedReason }: { label: string; onConfirm: () => void; blockedReason?: string }) {
  const [armed, setArmed] = useState(false);
  if (blockedReason) return <p className="text-xs text-muted">{blockedReason}</p>;
  return armed ? (
    <div className="flex flex-wrap items-center gap-2">
      <SmallButton tone="danger" onClick={onConfirm}>
        Yes, delete
      </SmallButton>
      <SmallButton onClick={() => setArmed(false)}>Keep it</SmallButton>
    </div>
  ) : (
    <SmallButton tone="danger" onClick={() => setArmed(true)}>
      {label}
    </SmallButton>
  );
}

export function IssueList({ issues }: { issues: ContentIssue[] }) {
  if (!issues.length) return null;
  return (
    <ul className="flex flex-col gap-1.5">
      {issues.map((i, n) => (
        <li key={n} className={`rounded-lg px-3 py-2 text-[13px] ${i.level === "error" ? "bg-[#fbe9ed] text-[#8a1f3a]" : "bg-warm text-warm-ink"}`}>
          <b>{i.level === "error" ? "Must fix: " : "Check: "}</b>
          {i.message}
        </li>
      ))}
    </ul>
  );
}

export interface ListItem {
  id: string;
  label: string;
  sub?: string;
  flag?: "error" | "warning";
}

/** A searchable list on the left and the selected item's editor on the right. */
export function ListEditor({
  items,
  selectedId,
  onSelect,
  onAdd,
  addLabel,
  filters,
  empty,
  children,
}: {
  items: ListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd?: () => void;
  addLabel?: string;
  filters?: ReactNode;
  empty: string;
  children: ReactNode;
}) {
  const [q, setQ] = useState("");
  const shown = items.filter((i) => (i.label + " " + (i.sub ?? "")).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="flex flex-wrap items-start gap-5">
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3 lg:max-w-[340px]">
        <div className="flex gap-2">
          <input aria-label="Search" placeholder="Search" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} />
          {onAdd && (
            <SmallButton tone="primary" onClick={onAdd}>
              {addLabel ?? "Add"}
            </SmallButton>
          )}
        </div>
        {filters}
        <ul className="flex max-h-[60vh] flex-col overflow-y-auto">
          {shown.map((i) => (
            <li key={i.id}>
              <button
                type="button"
                aria-current={i.id === selectedId ? "true" : undefined}
                onClick={() => onSelect(i.id)}
                className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-start text-sm hover:bg-tint aria-[current=true]:bg-tint aria-[current=true]:font-semibold"
              >
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{i.label}</span>
                  {i.sub && <span className="truncate text-xs font-normal text-muted">{i.sub}</span>}
                </span>
                {i.flag && (
                  <span
                    title={i.flag === "error" ? "Must fix" : "Check"}
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ${i.flag === "error" ? "bg-danger" : "bg-[#d18a1a]"}`}
                  />
                )}
              </button>
            </li>
          ))}
          {shown.length === 0 && <li className="px-2.5 py-3 text-sm text-muted">Nothing matches.</li>}
        </ul>
      </div>
      <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
        {selectedId ? children : <p className="text-sm text-muted">{empty}</p>}
      </div>
    </div>
  );
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

