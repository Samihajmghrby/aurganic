import type { Extra, Locale, SupportNeed } from "@/lib/planner";
import { tr, type Messages } from "@/i18n/messages";
import { Price } from "./pricing";
import { useContent } from "./content-context";

export function ExtraCard({
  extra,
  matches,
  added,
  onToggle,
  t,
  locale,
  className = "",
}: {
  extra: Extra;
  matches: SupportNeed[];
  added: boolean;
  onToggle: () => void;
  t: Messages;
  locale: Locale;
  className?: string;
}) {
  const name = tr(extra.name, locale);
  const { supportById } = useContent();
  return (
    <article
      className={`flex flex-col gap-2 rounded-2xl border bg-surface p-3 ${matches.length ? "border-accent" : "border-line"} ${className}`}
    >
      <div aria-hidden="true" className="flex h-[92px] items-center justify-center rounded-xl bg-tint text-xs text-muted">
        {t.extras.photo}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <span className="rounded-md bg-tint px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
          {tr(extra.category, locale)}
        </span>
        {matches.length > 0 && (
          <span className="rounded-md bg-warm px-2 py-0.5 text-[11px] font-semibold text-warm-ink">
            {t.extras.forNeeds(matches.map((m) => (supportById[m] ? tr(supportById[m].short, locale) : m)).join(t.extras.and))}
          </span>
        )}
      </div>
      <b className="font-display text-base font-semibold leading-snug">{name}</b>
      <p className="flex-1 text-[13px] text-muted">{tr(extra.note, locale)}</p>
      <div className="flex items-center justify-between gap-2">
        <Price amount={extra.price} t={t} align="start" />
        <button
          type="button"
          aria-pressed={added}
          aria-label={added ? t.extras.removeLabel(name) : t.extras.addLabel(name)}
          onClick={onToggle}
          className="h-10 min-w-[76px] rounded-xl border border-accent bg-surface px-3 font-semibold text-accent aria-pressed:bg-accent aria-pressed:text-accent-ink"
        >
          {added ? t.extras.added : t.extras.add}
        </button>
      </div>
    </article>
  );
}
