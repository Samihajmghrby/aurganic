import type { ReactNode } from "react";
import type { UnitType } from "@/lib/planner";

export const UNIT_DOT: Record<UnitType, string> = {
  S: "bg-u-s",
  P: "bg-u-p",
  F: "bg-u-f",
  Fr: "bg-u-fr",
  D: "bg-u-d",
};

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface ${className}`}>{children}</div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="text-xs font-semibold uppercase tracking-wider text-accent">{children}</div>;
}

export function Dot({ unit }: { unit: UnitType }) {
  return <i aria-hidden="true" className={`inline-block size-2 shrink-0 rounded-full ${UNIT_DOT[unit]}`} />;
}

export function PlayIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" className="shrink-0 text-accent rtl:-scale-x-100">
      <circle cx="12" cy="12" r="11" fill="currentColor" opacity="0.14" />
      <path d="M10 8.2v7.6l6-3.8z" fill="currentColor" />
    </svg>
  );
}

export function LockIcon({ size = 14 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="shrink-0">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-tint px-2.5 py-1 text-[13px] tabular-nums">{children}</span>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-1.5 rounded-xl bg-tint p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="h-10 rounded-[9px] font-semibold text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function PrimaryButton({ children, onClick, className = "" }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-12 rounded-xl bg-accent px-5 font-semibold text-accent-ink hover:opacity-90 ${className}`}
    >
      {children}
    </button>
  );
}

export function GhostButton({ children, onClick, ...rest }: { children: ReactNode; onClick?: () => void; "aria-label"?: string; id?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-10 rounded-xl border border-line bg-surface px-3.5 font-semibold text-ink hover:border-accent"
      {...rest}
    >
      {children}
    </button>
  );
}
