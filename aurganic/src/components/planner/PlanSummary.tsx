import type { Locale, PlanTargets, Template, UnitType } from "@/lib/planner";
import { useContent } from "./content-context";
import { formatKcal, tr, type Messages } from "@/i18n/messages";
import { Chip, Dot, Eyebrow, Panel, PlayIcon } from "./ui";
import type { ProfileForm } from "./state";

const ORDER: UnitType[] = ["S", "P", "F", "Fr", "D"];

export function PlanSummary({
  plan,
  template,
  form,
  showIntro = true,
  t,
  locale,
}: {
  plan: PlanTargets;
  template: Template;
  form: ProfileForm;
  /** The "Your plan is ready" line and the highlights: shown once at the reveal, not on "My plan". */
  showIntro?: boolean;
  t: Messages;
  locale: Locale;
}) {
  const s = t.summary;
  const { units } = useContent();
  const highlights = (template.highlights ?? []).map((h) => tr(h, locale)).filter(Boolean);
  return (
    <Panel className="flex flex-col gap-4 p-[22px]">
      <div className="flex flex-col gap-2.5 border-b border-line pb-4">
        {showIntro && <Eyebrow>{t.reveal.eyebrow}</Eyebrow>}
        <h2 className="font-display text-[22px] font-semibold leading-tight sm:text-[26px]">
          {t.reveal.headline(tr(template.name, locale), formatKcal(plan.level), template.slots.length)}
        </h2>
        {showIntro && highlights.length > 0 && (
          <ul className="flex flex-col gap-1.5">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-2.5">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-accent">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        )}
        {template.welcomeVideoUrl && (
          <a
            href={template.welcomeVideoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-line px-3.5 py-2 font-semibold hover:border-accent"
          >
            <PlayIcon />
            {t.reveal.watch}
          </a>
        )}
      </div>
      <div className="flex flex-wrap gap-x-9 gap-y-3">
        {[
          [s.dailyTarget, `${formatKcal(plan.targetKcal)} ${s.kcal}`],
          [s.planLevel, formatKcal(plan.level)],
          [s.planGives, `≈ ${formatKcal(plan.planKcal)} ${s.kcal}`],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</span>
            <b className="font-display text-[26px] font-semibold tabular-nums sm:text-[30px]">{value}</b>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {ORDER.map((u) => (
          <Chip key={u}>
            <Dot unit={u} />
            {plan.daily[u]} {tr(units[u].name, locale)}
          </Chip>
        ))}
        <Chip>{s.vegUnlimited}</Chip>
      </div>
      {plan.notes.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {plan.notes.map((n) => (
            <p key={n} className="rounded-xl bg-warm px-3 py-2.5 text-sm text-warm-ink">
              {t.notes[n]}
            </p>
          ))}
        </div>
      )}
      <details className="text-sm text-muted">
        <summary className="cursor-pointer font-semibold text-ink">{s.how}</summary>
        <div className="mt-2 flex flex-col gap-2 tabular-nums">
          <p>{s.bmr(plan.sex, Number(form.weight), Number(form.height), Number(form.age), formatKcal(plan.bmr))}</p>
          <p>{s.tdee(formatKcal(plan.bmr), form.activity, formatKcal(plan.tdee))}</p>
          <p>
            {plan.goal === "lose"
              ? s.lose(formatKcal(plan.tdee), formatKcal(plan.targetKcal), formatKcal(plan.level))
              : s.maintain(formatKcal(plan.targetKcal), formatKcal(plan.level))}
          </p>
          <p>
            {s.units(units.S.kcal, units.P.kcal, units.F.kcal, units.Fr.kcal, units.D.kcal)} {s.bmi(plan.bmi.toFixed(1))}
          </p>
        </div>
      </details>
    </Panel>
  );
}
