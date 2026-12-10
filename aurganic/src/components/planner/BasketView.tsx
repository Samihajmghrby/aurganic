"use client";

import { useState } from "react";
import {
  shoppingAmount,
  roundToStep,
  type Basket,
  type Extra,
  type Locale,
  type PlanStyle,
  type SupportNeed,
  type UnitType,
  type WeekTotals,
} from "@/lib/planner";
import { formatMoney, tr, type Messages } from "@/i18n/messages";
import { BRAND } from "@/config/brand";
import { Eyebrow, GhostButton, Panel, PrimaryButton } from "./ui";
import { ExtrasRail } from "./ExtrasRail";
import { MemberTeaser, Price, usePricing } from "./pricing";
import { useContent } from "./content-context";

const GROUPS: UnitType[] = ["S", "P", "F", "Fr", "D"];
const money = (n: number) => formatMoney(n, BRAND.shop.currency);

export function BasketView({
  basket,
  totals,
  rail,
  style,
  hiddenIdeas,
  onShowIdeas,
  addedExtras,
  weeklyDelivery,
  onToggleLine,
  onToggleExtra,
  onWeeklyDelivery,
  deliverable,
  t,
  locale,
}: {
  basket: Basket;
  totals: WeekTotals;
  /** Approved products for this member's plan (see `visibleExtras`). */
  rail: (Extra & { matches: SupportNeed[] })[];
  style: PlanStyle;
  /** Food and drink products hidden by "Just my plan", and how to show them again. */
  hiddenIdeas: number;
  onShowIdeas: () => void;
  addedExtras: string[];
  weeklyDelivery: boolean;
  onToggleLine: (foodId: string, included: boolean) => void;
  onToggleExtra: (id: string) => void;
  onWeeklyDelivery: (on: boolean) => void;
  /** False outside Lebanon: no basket, only the full shopping list. */
  deliverable: boolean;
  t: Messages;
  locale: Locale;
}) {
  const b = t.basket;
  const pricing = usePricing();
  const { foodById: FOODS, vegetables: VEGETABLES } = useContent();
  const [copyMsg, setCopyMsg] = useState("");
  const [fallbackText, setFallbackText] = useState("");
  const [checkoutNote, setCheckoutNote] = useState(false);

  const pct = Math.min(100, Math.round((basket.total / BRAND.shop.freeDeliveryThreshold) * 100));

  const freshLines = basket.fresh.map((need) => shoppingAmount(roundToStep(need.amount, FOODS[need.foodId].step), FOODS[need.foodId], locale));
  const vegNames = Object.keys(totals.vegetables).sort((a, b) => totals.vegetables[b] - totals.vegetables[a]);

  const copyFresh = () => {
    const text = [b.freshHeader, ...freshLines.map((l) => `- ${l}`), "", b.vegGroup, ...vegNames.map((v) => `- ${tr(VEGETABLES[v], locale)}`)].join("\n");
    const fallback = () => {
      setFallbackText(text);
      setCopyMsg(b.copyFallback);
    };
    try {
      navigator.clipboard.writeText(text).then(() => setCopyMsg(b.copied), fallback);
    } catch {
      fallback();
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {deliverable && (
      <>
      <Panel className="fade-in flex flex-col gap-3.5 p-[22px]">
        <div>
          <Eyebrow>{b.eyebrow}</Eyebrow>
          <h2 className="text-2xl font-semibold">{b.title}</h2>
          <p className="mt-1 text-sm text-muted">{b.intro}</p>
        </div>
        <div className="flex flex-col gap-2 text-sm">
          <span>{basket.toFreeDelivery > 0 ? b.toFree(money(basket.toFreeDelivery)) : <b>{b.freeUnlocked}</b>}</span>
          <div role="img" aria-label={b.progress(pct)} className="h-2 overflow-hidden rounded-full bg-tint">
            <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <h3 className="text-[17px] font-semibold">{b.fromPlan}</h3>
        <div className="flex flex-col">
          {basket.lines.map((line) => (
            <label key={line.foodId} className="flex cursor-pointer items-center gap-3 border-b border-line py-3 last:border-b-0">
              <input
                id={`line-${line.foodId}`}
                type="checkbox"
                className="size-5 shrink-0 accent-[var(--accent)]"
                checked={line.included}
                onChange={(e) => onToggleLine(line.foodId, e.target.checked)}
              />
              <span aria-hidden="true" className="size-11 shrink-0 rounded-xl bg-tint" />
              <span className={`flex min-w-0 flex-1 flex-col ${line.included ? "" : "opacity-50"}`}>
                <span>
                  {line.quantity > 1 ? `${line.quantity} × ` : ""}
                  {BRAND.name[locale]} {tr(line.stock.name, locale)}
                  {locale === "ar" ? "، " : ", "}
                  {tr(line.stock.pack, locale)}
                </span>
                <small className="text-[13px] text-muted">{b.usedIn(line.meals)}</small>
              </span>
              <Price amount={line.lineTotal} t={t} dim={!line.included} />
            </label>
          ))}
        </div>

        {basket.extras.length > 0 && (
          <>
            <h3 className="text-[17px] font-semibold">{b.extrasAdded}</h3>
            <div className="flex flex-col">
              {basket.extras.map((x) => (
                <div key={x.id} className="flex items-center gap-3 border-b border-line py-3 last:border-b-0">
                  <span aria-hidden="true" className="size-11 shrink-0 rounded-xl bg-tint" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span>{tr(x.name, locale)}</span>
                    <small className="text-[13px] text-muted">{tr(x.category, locale)}</small>
                  </span>
                  <Price amount={x.price} t={t} />
                  <GhostButton onClick={() => onToggleExtra(x.id)} aria-label={t.extras.removeLabel(tr(x.name, locale))}>
                    {b.remove}
                  </GhostButton>
                </div>
              ))}
            </div>
          </>
        )}
      </Panel>

      <ExtrasRail rail={rail} added={addedExtras} onToggle={onToggleExtra} style={style} hiddenIdeas={hiddenIdeas} onShowIdeas={onShowIdeas} t={t} locale={locale} />

      <Panel className="flex flex-col gap-3.5 p-[22px]">
        <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-warm p-3.5 text-sm text-warm-ink">
          <input
            id="weekly-delivery"
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-[var(--accent)]"
            checked={weeklyDelivery}
            onChange={(e) => onWeeklyDelivery(e.target.checked)}
          />
          <span>
            <b>{b.weekly}</b> {b.weeklyHint}
          </span>
        </label>
        <dl className="flex flex-col gap-2 tabular-nums">
          <div className="flex justify-between gap-3">
            <dt>{b.planItems}</dt>
            <dd>{money(basket.planTotal)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>{b.extras}</dt>
            <dd>{money(basket.extrasTotal)}</dd>
          </div>
          {basket.memberSaving > 0 && (
            <div className="flex justify-between gap-3 font-semibold text-accent">
              <dt>{t.member.discountRow(Math.round(pricing.rate * 100))}</dt>
              <dd>−{money(basket.memberSaving)}</dd>
            </div>
          )}
          {basket.discount > 0 && (
            <div className="flex justify-between gap-3">
              <dt>{b.saving}</dt>
              <dd>−{money(basket.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between gap-3">
            <dt>{b.delivery}</dt>
            <dd>{basket.toFreeDelivery > 0 ? b.atCheckout : b.free}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-line pt-2 font-display text-[22px] font-semibold">
            <dt>{b.total}</dt>
            <dd>{money(basket.total)}</dd>
          </div>
        </dl>
        <MemberTeaser saving={basket.missedMemberSaving} t={t} />
        <PrimaryButton className="w-full" onClick={() => setCheckoutNote(true)}>
          {b.checkout(money(basket.total))}
        </PrimaryButton>
        {checkoutNote && <p className="text-[13px] text-muted">{b.checkoutSoon}</p>}
      </Panel>
      </>
      )}

      <Panel className="fade-in flex flex-col gap-3.5 p-[22px]">
        <div>
          <Eyebrow>{deliverable ? b.freshEyebrow : b.abroadEyebrow}</Eyebrow>
          <h3 className="text-[17px] font-semibold">{deliverable ? b.freshTitle : b.abroadTitle}</h3>
          <p className="text-[13px] text-muted">{deliverable ? b.freshHint : b.abroadHint}</p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-x-6">
          {GROUPS.map((g) => {
            const rows = basket.fresh.filter((n) => FOODS[n.foodId].unit === g);
            if (!rows.length) return null;
            return (
              <div key={g}>
                <h4 className="mb-1 mt-2 text-[15px] font-semibold">{t.unitGroups[g]}</h4>
                <ul>
                  {rows.map((n) => (
                    <li key={n.foodId} className="flex justify-between gap-3 border-b border-line py-2 text-sm tabular-nums">
                      <span>{shoppingAmount(roundToStep(n.amount, FOODS[n.foodId].step), FOODS[n.foodId], locale)}</span>
                      <span className="whitespace-nowrap text-muted">{b.meals(n.meals)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <div>
            <h4 className="mb-1 mt-2 text-[15px] font-semibold">{b.vegGroup}</h4>
            <ul>
              {vegNames.map((v) => (
                <li key={v} className="flex justify-between gap-3 border-b border-line py-2 text-sm">
                  <span>{tr(VEGETABLES[v], locale)}</span>
                  <span className="whitespace-nowrap text-muted">{b.meals(totals.vegetables[v])}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <GhostButton onClick={copyFresh}>{b.copy}</GhostButton>
          <span aria-live="polite" className="text-[13px] text-muted">
            {copyMsg}
          </span>
        </div>
        {fallbackText && (
          <textarea
            id="fresh-list"
            readOnly
            aria-label={b.freshTitle}
            value={fallbackText}
            onFocus={(e) => e.currentTarget.select()}
            className="min-h-36 w-full rounded-xl border border-line p-2.5 text-[13px]"
          />
        )}
      </Panel>
    </div>
  );
}
