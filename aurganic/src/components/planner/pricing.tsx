"use client";

import { createContext, useContext } from "react";
import { memberPrice } from "@/lib/planner";
import { formatMoney, type Messages } from "@/i18n/messages";
import { BRAND } from "@/config/brand";

interface Pricing {
  /** Member discount as a fraction (0.1 = 10%). */
  rate: number;
  member: boolean;
  /** Opens "create an account"; absent when accounts aren't available. */
  onJoin?: () => void;
}

const PricingContext = createContext<Pricing>({ rate: 0, member: false });
export const PricingProvider = PricingContext.Provider;
export const usePricing = () => useContext(PricingContext);

const money = (n: number) => formatMoney(n, BRAND.shop.currency);

/**
 * A product price. Members see the public price crossed out and their price;
 * everyone else sees the public price and, underneath, what members pay.
 */
export function Price({ amount, t, align = "end", dim = false }: { amount: number; t: Messages; align?: "start" | "end"; dim?: boolean }) {
  const { rate, member } = usePricing();
  const box = `inline-flex flex-col whitespace-nowrap tabular-nums leading-tight ${align === "end" ? "items-end" : "items-start"} ${dim ? "opacity-50" : ""}`;
  if (!rate || amount <= 0) return <span className={`${box} font-semibold`}>{money(amount)}</span>;
  const yours = money(memberPrice(amount, rate));
  if (member)
    return (
      <span className={box}>
        <s className="text-xs text-muted">
          <span className="sr-only">{t.member.publicPrice} </span>
          {money(amount)}
        </s>
        <span className="font-semibold">
          <span className="sr-only">{t.member.yourPrice} </span>
          {yours}
        </span>
      </span>
    );
  return (
    <span className={box}>
      <span className="font-semibold">{money(amount)}</span>
      <span className="text-xs font-semibold text-accent">{t.member.membersPay(yours)}</span>
    </span>
  );
}

/** For non-members: how much this basket would cost less as a member, with a way to join. */
export function MemberTeaser({ saving, t }: { saving: number; t: Messages }) {
  const { rate, member, onJoin } = usePricing();
  if (member || !rate || saving <= 0) return null;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-accent bg-tint p-3.5 text-sm">
      <p>
        <b>{t.member.teaserTitle(money(saving))}</b> {t.member.teaserText(Math.round(rate * 100))}
      </p>
      {onJoin && (
        <button type="button" onClick={onJoin} className="h-10 w-fit rounded-xl bg-accent px-4 font-semibold text-accent-ink">
          {t.member.join}
        </button>
      )}
    </div>
  );
}
