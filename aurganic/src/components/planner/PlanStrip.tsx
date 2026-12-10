import type { Locale, PlanTargets, Template } from "@/lib/planner";
import { formatKcal, tr, type Messages } from "@/i18n/messages";
import { GhostButton, Panel } from "./ui";

/**
 * One calm line that says which plan the member is on, with a way to change it.
 * The full summary and "how this was calculated" live on the My plan page.
 */
export function PlanStrip({
  plan,
  template,
  onEdit,
  t,
  locale,
}: {
  plan: PlanTargets;
  template: Template;
  onEdit: () => void;
  t: Messages;
  locale: Locale;
}) {
  return (
    <section aria-label={t.myPlan.title} className="flex flex-col gap-2">
      <Panel className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <div className="flex min-w-0 flex-col">
          <b className="font-display text-[17px] font-semibold leading-snug">{t.myPlan.headline(tr(template.name, locale), formatKcal(plan.level))}</b>
          <span className="text-[13px] text-muted">{t.myPlan.meals(template.slots.length)}</span>
        </div>
        <GhostButton onClick={onEdit}>{t.myPlan.open}</GhostButton>
      </Panel>
      {plan.notes.map((n) => (
        <p key={n} className="rounded-xl bg-warm px-3 py-2.5 text-sm text-warm-ink">
          {t.notes[n]}
        </p>
      ))}
    </section>
  );
}
