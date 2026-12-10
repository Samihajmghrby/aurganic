import type { Extra, Locale, PlanStyle, SupportNeed } from "@/lib/planner";
import type { Messages } from "@/i18n/messages";
import { ExtraCard } from "./ExtraCard";

/**
 * Approved products for the member's plan, in a sideways-scrolling row. Used under the meals and in the basket.
 * Members who chose "Just my plan" don't see food and drink products; a quiet line says so and shows them with one tap.
 */
export function ExtrasRail({
  rail,
  added,
  onToggle,
  style,
  hiddenIdeas = 0,
  onShowIdeas,
  t,
  locale,
}: {
  rail: (Extra & { matches: SupportNeed[] })[];
  /** Ids of products already in the basket. */
  added: string[];
  onToggle: (id: string) => void;
  style: PlanStyle;
  /** How many food and drink products "Just my plan" is hiding from this member. */
  hiddenIdeas?: number;
  onShowIdeas?: () => void;
  t: Messages;
  locale: Locale;
}) {
  const note =
    style === "strict" && hiddenIdeas > 0 && onShowIdeas ? (
      <p className="text-[13px] text-muted">
        {t.extras.ideasHidden}{" "}
        <button type="button" onClick={onShowIdeas} className="min-h-8 font-semibold text-accent underline underline-offset-2">
          {t.extras.showIdeas}
        </button>
      </p>
    ) : null;

  if (rail.length === 0) return note && <div className="rounded-2xl bg-tint px-5 py-3">{note}</div>;
  return (
    <section aria-labelledby="extras-title" className="overflow-hidden rounded-2xl border border-line bg-surface py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5">
        <h2 id="extras-title" className="text-[19px] font-semibold">
          {t.extras.title}
        </h2>
        <span className="text-[13px] text-muted">{style === "strict" ? t.extras.subStrict : t.extras.subFlexible}</span>
      </div>
      <div className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 scroll-px-5">
        {rail.map((x) => (
          <ExtraCard
            key={x.id}
            extra={x}
            matches={x.matches}
            added={added.includes(x.id)}
            onToggle={() => onToggle(x.id)}
            t={t}
            locale={locale}
            className="w-[200px] shrink-0 snap-start sm:w-[212px]"
          />
        ))}
      </div>
      {note && <div className="mt-1 px-5">{note}</div>}
    </section>
  );
}
