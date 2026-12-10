"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  applyFavourites,
  buildBasket,
  extraAllowed,
  memberRate,
  offeredSupport,
  calculate,
  defaultWeek,
  shuffleWeek,
  visibleExtras,
  weekTotals, filterRecipes, offeredConditions } from "@/lib/planner";
import { MESSAGES, formatMoney, tr } from "@/i18n/messages";
import { BRAND } from "@/config/brand";
import { activeSupport, bySlotFor, effectiveSex, templateFor, toProfile, usePlannerState, weekFits, type ProfileForm } from "./state";
import { ConsultPanel } from "./ConsultPanel";
import { useContent } from "./content-context";
import { ProfilePanel, supportOnOffer } from "./ProfilePanel";
import { PlanSummary } from "./PlanSummary";
import { PlanStrip } from "./PlanStrip";
import { SetupFlow } from "./SetupFlow";
import { FavouritesPanel } from "./FavouritesPanel";
import { ExtrasRail } from "./ExtrasRail";
import { DayTabs, UnlockPanel, WeekMeals } from "./WeekView";
import { OutsidePanel } from "./OutsidePanel";
import { ProgressView } from "./ProgressView";
import { SwapsView } from "./SwapsView";
import { PricingProvider } from "./pricing";
import { cookedThisWeek, inFirstWeeks, mergeCheckins, toggleCooked } from "@/lib/members/progress";
import { addOutside, dayPlanKcal, outsideAccess, outsideThisWeek, removeOutside, type OutsideEntry } from "@/lib/members/outside";
import { landingDay } from "@/lib/members/setup";
import { BasketView } from "./BasketView";
import { GhostButton, PrimaryButton } from "./ui";
import { useAccount, useCloudSync, type CloudConfig } from "./cloud";
import { AccountControls, AccountDialog } from "./Account";

export function PlannerApp({ cloud }: { cloud: CloudConfig | null }) {
  const [state, setState, localLoaded] = usePlannerState();
  const account = useAccount(cloud);
  const { status: saveStatus, hydrated } = useCloudSync(account.supabase, account.user, state, setState, localLoaded);
  const [accountOpen, setAccountOpen] = useState<false | "signIn" | "create">(false);
  // Which page is open once the member is set up: their week, the plan reveal (shown once, right after setup), or "My plan".
  const [screen, setScreen] = useState<"main" | "reveal" | "profile">("main");
  // Kept here, not in the setup component, so signing in half way through doesn't send the member back to step 1.
  const [setupStep, setSetupStep] = useState(0);
  // "My favourites" replaces the meals while the member ticks what they like.
  const [editingFavourites, setEditingFavourites] = useState(false);
  const closeAccount = useCallback(() => setAccountOpen(false), []);
  const content = useContent();
  const { locale, form, day, view } = state;
  const t = MESSAGES[locale];
  const template = templateFor(form, content);
  const allBySlot = bySlotFor(template, content.recipes);
  // Recipes that suit the member's conditions; a slot never ends empty (only offered conditions count).
  const bySlot = useMemo(() => {
    const offered = new Set(offeredConditions(template.slots.map((s) => s.id), content.recipes.filter((r) => r.templates.includes(template.id)), content.foodById).map((c) => c.id));
    const active = (form.conditions ?? []).filter((id) => offered.has(id));
    if (!active.length) return allBySlot;
    return Object.fromEntries(Object.entries(allBySlot).map(([k, rs]) => [k, filterRecipes(rs, active, content.foodById)]));
  }, [allBySlot, form.conditions, template, content]);
  // Only choices still offered (a matching product exists) count, and none outside Lebanon.
  const support = useMemo(() => {
    if (form.deliveryRegion === "abroad") return [];
    const offered = new Set(offeredSupport(content, template, form.style).map((o) => o.id));
    return activeSupport(form, template).filter((id) => offered.has(id));
  }, [form, template, content]);
  // A saved week that doesn't fit this plan (plan switched, or recipes changed) starts fresh.
  const week = useMemo(
    () => (weekFits(state.week, template, bySlot) ? state.week : defaultWeek(template, bySlot, state.favourites)),
    [state.week, state.favourites, template, bySlot],
  );

  const result = useMemo(
    () => calculate(toProfile(form, template), template, content.rules, content.units),
    [form, template, content.rules, content.units],
  );
  const plan = result.status === "ok" ? result : null;

  // With membership locking on, free visitors plan Monday only; staff always see every day.
  const locked = !!content.access?.lockFullWeek && !account.isStaff;
  const totals = useMemo(
    () => (plan ? weekTotals(locked ? week.slice(0, 1) : week, template, plan.units, content.recipeById, content.foodById) : null),
    [plan, week, locked, template, content.recipeById, content.foodById],
  );
  const now = new Date();
  const cooked = cookedThisWeek(state.cooked, state.cookedWeek, now);
  const outsideEntries = outsideThisWeek(state.outside, state.outsideWeek, now);
  const mealCount = template.slots.length * (locked ? 1 : 7);
  // Member discount. Until membership billing exists, anyone signed in to an account
  // counts as a member; later this becomes "has an active membership".
  const rate = memberRate(content);
  const isMember = !!account.user;
  const pricing = useMemo(
    () => ({ rate, member: isMember, onJoin: account.enabled ? () => setAccountOpen("create" as const) : undefined }),
    [rate, isMember, account.enabled],
  );
  const basket = useMemo(
    () =>
      totals
        ? buildBasket(totals, form.deliveryRegion === "abroad" ? {} : content.stockByFood, content.extras, {
            removed: new Set(state.removed),
            extras: new Set(form.deliveryRegion === "abroad" ? [] : state.extras),
            style: form.style,
            templateId: template.id,
            weeklyDelivery: state.weeklyDelivery,
            weeklyDiscount: BRAND.shop.weeklyDeliveryDiscount,
            freeDeliveryThreshold: BRAND.shop.freeDeliveryThreshold,
            memberRate: rate,
            isMember,
          })
        : null,
    [totals, content.stockByFood, content.extras, state.removed, state.extras, state.weeklyDelivery, form.style, form.deliveryRegion, template.id, rate, isMember],
  );
  // Products are delivered in Lebanon only. Elsewhere: no basket or product extras, just a full shopping list.
  const deliverable = form.deliveryRegion !== "abroad";
  const rail = deliverable ? visibleExtras(content.extras, form.style, support, template.id) : [];
  // Food and drink products that "Just my plan" hides from this member, and the one-tap way to show them.
  const hiddenIdeas =
    deliverable && form.style === "strict"
      ? content.extras.filter((x) => extraAllowed(x, "flexible", template.id) && !extraAllowed(x, "strict", template.id)).length
      : 0;
  const showIdeas = () => setForm((f) => ({ ...f, style: "flexible" }));
  const listCount = basket ? basket.fresh.length + (totals ? Object.keys(totals.vegetables).length : 0) : 0;

  const setForm = (update: ProfileForm | ((f: ProfileForm) => ProfileForm)) =>
    setState((s) => ({ ...s, form: typeof update === "function" ? update(s.form) : update }));
  const toggleExtra = (id: string) =>
    setState((s) => ({ ...s, extras: s.extras.includes(id) ? s.extras.filter((x) => x !== id) : [...s.extras, id] }));
  const pick = (slotId: string, recipeId: string) =>
    setState((s) => ({ ...s, week: week.map((d, i) => (i === s.day ? { ...d, [slotId]: recipeId } : d)) }));
  const applyFavs = (selection: Record<string, string[]>) => {
    setState((s) => ({ ...s, ...applyFavourites(week, template, bySlot, s.favourites, selection) }));
    closeFavourites();
  };
  const openFavourites = () => {
    setEditingFavourites(true);
    window.scrollTo({ top: 0 });
  };
  const closeFavourites = () => {
    setEditingFavourites(false);
    window.scrollTo({ top: 0 });
    // Back to the button that opened it, once the week is on screen again.
    requestAnimationFrame(() => document.getElementById("favourites-open")?.focus({ preventScroll: true }));
  };
  const addOutsideEntry = (entry: OutsideEntry) => setState((s) => ({ ...s, ...addOutside(s.outside, s.outsideWeek, entry, new Date()) }));
  const removeOutsideEntry = (id: string) => setState((s) => ({ ...s, ...removeOutside(s.outside, s.outsideWeek, id, new Date()) }));
  const money = (n: number) => formatMoney(n, BRAND.shop.currency);
  const toggleMade = (key: string) => setState((s) => ({ ...s, ...toggleCooked(s.cooked, s.cookedWeek, key, new Date()) }));
  const views = ["week", "basket", "swaps", "progress"] as const;
  const viewLabel = (v: (typeof views)[number]) =>
    v === "week" ? t.tabs.week : v === "progress" ? t.tabs.progress : v === "swaps" ? t.tabs.swaps : deliverable ? t.tabs.basket(basket?.itemCount ?? 0) : t.tabs.list;

  // Wait for what is saved on this device and in the account before choosing a page, so a returning
  // member never sees the setup flash by.
  const waiting = !localLoaded || (account.enabled && !account.ready) || (!!account.user && !state.setupDone && !hydrated);
  // A returning member opens on today's meals.
  const landed = useRef(false);
  useEffect(() => {
    if (waiting || landed.current) return;
    landed.current = true;
    setState((s) => ({ ...s, day: landingDay(new Date(), locked), view: "week" }));
  }, [waiting, locked, setState]);

  // A saved profile that is incomplete (cleared on another device, say) goes to "My plan" to be completed.
  const page = !state.setupDone ? "setup" : result.status === "invalid" ? "profile" : screen === "reveal" && !plan ? "main" : screen;
  const hasSupport = supportOnOffer(form, content);
  const finishSetup = () => {
    if (result.status === "invalid") {
      setSetupStep(1);
      return;
    }
    setState((s) => ({ ...s, setupDone: true }));
    setScreen(result.status === "ok" ? "reveal" : "main");
  };
  const openProfile = () => {
    setScreen("profile");
    window.scrollTo({ top: 0 });
  };
  const closeProfile = () => {
    setScreen("main");
    window.scrollTo({ top: 0 });
  };

  const consult =
    result.status === "consult" ? (
      <ConsultPanel
        key={result.reasons.join()}
        reasons={result.reasons}
        supabase={account.supabase}
        userEmail={account.user?.email ?? null}
        form={form}
        sex={effectiveSex(form, template)}
        templateId={template.id}
        locale={locale}
        t={t}
        onChangeAnswers={page === "profile" ? undefined : openProfile}
      />
    ) : null;

  return (
    <PricingProvider value={pricing}>
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:py-4">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <Link href="/" className="font-display text-[22px] font-bold text-accent">aurganic</Link>
            <span className="hidden text-base text-muted sm:inline">{page === "setup" || waiting ? t.appTitle : `${t.appTitle} · ${tr(template.name, locale)}`}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AccountControls
              enabled={account.enabled}
              ready={account.ready}
              user={account.user}
              status={saveStatus}
              onSignOut={account.signOut}
              onOpen={() => setAccountOpen("signIn")}
              t={t}
            />
            <GhostButton onClick={() => setState((s) => ({ ...s, locale: s.locale === "en" ? "ar" : "en" }))}>
              <span lang={locale === "en" ? "ar" : "en"}>{t.switchLanguage}</span>
            </GhostButton>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1040px] px-4 py-6 sm:py-8">
        {waiting ? (
          <p role="status" className="py-16 text-center text-muted">
            {t.setup.loading}
          </p>
        ) : account.enabled && !account.user ? (
          <section className="mx-auto flex max-w-[520px] flex-col items-start gap-4 py-10">
            <h1 className="font-display text-[28px] font-bold leading-tight">{t.gate.title}</h1>
            <p className="text-muted">{t.gate.body}</p>
            <div className="flex flex-wrap gap-3">
              <PrimaryButton onClick={() => setAccountOpen("create")}>{t.gate.create}</PrimaryButton>
              <GhostButton onClick={() => setAccountOpen("signIn")}>{t.gate.signIn}</GhostButton>
            </div>
          </section>
        ) : page === "setup" ? (
          <SetupFlow
            form={form}
            setForm={setForm}
            errors={result.status === "invalid" ? result.errors : []}
            hasSupport={hasSupport}
            step={setupStep}
            setStep={setSetupStep}
            onFinish={finishSetup}
            showExamples={account.isStaff}
            t={t}
            locale={locale}
          />
        ) : page === "reveal" && plan ? (
          <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4">
            <PlanSummary plan={plan} template={template} form={form} t={t} locale={locale} />
            <PrimaryButton className="self-start" onClick={closeProfile}>
              {t.setup.seeWeek}
            </PrimaryButton>
          </div>
        ) : page === "profile" ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="font-display text-[26px] font-semibold">{t.myPlan.title}</h1>
              {result.status === "invalid" ? (
                <span className="text-sm text-muted">{t.myPlan.fixFirst}</span>
              ) : (
                <GhostButton onClick={closeProfile}>{t.myPlan.back}</GhostButton>
              )}
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)] lg:items-start">
              <aside aria-label={t.profile.title}>
                <ProfilePanel
                  signedIn={!!account.user}
                  form={form}
                  setForm={setForm}
                  errors={result.status === "invalid" ? result.errors : []}
                  showExamples={account.isStaff}
                  t={t}
                  locale={locale}
                />
              </aside>
              <div className="flex min-w-0 flex-col gap-4">
                {consult}
                {plan && <PlanSummary plan={plan} template={template} form={form} showIntro={false} t={t} locale={locale} />}
                <p className="text-sm text-muted">{t.myPlan.liveNote}</p>
                {result.status !== "invalid" && (
                  // The button at the top is enough on a wide screen; on a phone the form is long, so repeat it at the end.
                  <PrimaryButton className="self-start lg:hidden" onClick={closeProfile}>
                    {t.myPlan.back}
                  </PrimaryButton>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4">
            {consult}

            {plan && basket && totals && (
              <>
                <PlanStrip plan={plan} template={template} onEdit={openProfile} t={t} locale={locale} />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div role="group" aria-label={t.tabs.week} className="grid w-full grid-cols-4 gap-1 rounded-xl bg-tint p-1 sm:inline-grid sm:w-auto">
                    {views.map((v) => (
                      <button
                        key={v}
                        type="button"
                        aria-pressed={view === v}
                        onClick={() => {
                          setEditingFavourites(false);
                          setState((s) => ({ ...s, view: v }));
                        }}
                        className="min-h-10 rounded-[9px] px-1.5 py-1 text-[13px] font-semibold leading-tight text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm sm:px-4 sm:text-base"
                      >
                        {viewLabel(v)}
                      </button>
                    ))}
                  </div>
                  {view !== "progress" && view !== "swaps" && !editingFavourites && (
                    <div className="flex flex-wrap gap-2">
                      {view === "week" && (
                        <GhostButton id="favourites-open" onClick={openFavourites}>
                          {t.favourites.open}
                        </GhostButton>
                      )}
                      <GhostButton onClick={() => setState((s) => ({ ...s, week: shuffleWeek(template, bySlot, Math.random, s.favourites) }))}>
                        {t.tabs.shuffle}
                      </GhostButton>
                    </div>
                  )}
                </div>

                {view === "week" && editingFavourites ? (
                  <FavouritesPanel
                    template={template}
                    bySlot={bySlot}
                    favourites={state.favourites}
                    onApply={applyFavs}
                    onCancel={closeFavourites}
                    t={t}
                    locale={locale}
                  />
                ) : view === "week" ? (
                  <div className="flex flex-col gap-3.5">
                    <DayTabs day={day} locked={locked} onChange={(d) => setState((s) => ({ ...s, day: d }))} t={t} />
                    <h2 className="sr-only">{t.days[day]}</h2>
                    {locked && day > 0 ? (
                      <UnlockPanel t={t} />
                    ) : (
                      <WeekMeals
                        template={template}
                        bySlot={bySlot}
                        plan={plan}
                        week={week}
                        day={day}
                        favourites={state.favourites}
                        onPick={pick}
                        cooked={cooked}
                        onToggleMade={toggleMade}
                        t={t}
                        locale={locale}
                      />
                    )}
                    {/* Members see it once the dietitian switches it on (Admin → Settings → Eaten outside the plan); staff can try it before. */}
                    {outsideAccess(content.outside.enabled, account.isStaff) !== "off" && !(locked && day > 0) && (
                      <OutsidePanel
                        key={day}
                        day={day}
                        entries={outsideEntries}
                        planKcal={dayPlanKcal(template, plan.units, content.units)}
                        onAdd={addOutsideEntry}
                        onRemove={removeOutsideEntry}
                        staffPreview={!content.outside.enabled}
                        t={t}
                        locale={locale}
                      />
                    )}
                    {deliverable && (
                      <ExtrasRail rail={rail} added={state.extras} onToggle={toggleExtra} style={form.style} hiddenIdeas={hiddenIdeas} onShowIdeas={showIdeas} t={t} locale={locale} />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-tint px-5 py-4">
                      <p>{deliverable ? t.ready(basket.itemCount, money(basket.total)) : t.readyAbroad(listCount)}</p>
                      <PrimaryButton onClick={() => setState((s) => ({ ...s, view: "basket" }))}>{deliverable ? t.reviewBasket : t.seeList}</PrimaryButton>
                    </div>
                  </div>
                ) : view === "swaps" ? (
                  <SwapsView plan={plan} t={t} locale={locale} />
                ) : view === "progress" ? (
                  <ProgressView
                    checkins={state.checkins}
                    onCheckin={(c) => setState((s) => ({ ...s, checkins: mergeCheckins(s.checkins, [c]) }))}
                    madeCount={cooked.filter((k) => !locked || k.startsWith("0:")).length}
                    mealCount={mealCount}
                    firstWeek={inFirstWeeks(state.memberSince, now)}
                    showWeightTrend={state.showWeightTrend}
                    onWeightTrend={(on) => setState((s) => ({ ...s, showWeightTrend: on }))}
                    supabase={account.supabase}
                    user={account.user}
                    t={t}
                    locale={locale}
                  />
                ) : (
                  <BasketView
                    deliverable={deliverable}
                    basket={basket}
                    totals={totals}
                    rail={rail}
                    style={form.style}
                    hiddenIdeas={hiddenIdeas}
                    onShowIdeas={showIdeas}
                    addedExtras={state.extras}
                    weeklyDelivery={state.weeklyDelivery}
                    onToggleLine={(foodId, included) =>
                      setState((s) => ({
                        ...s,
                        removed: included ? s.removed.filter((r) => r !== foodId) : [...s.removed, foodId],
                      }))
                    }
                    onToggleExtra={toggleExtra}
                    onWeeklyDelivery={(on) => setState((s) => ({ ...s, weeklyDelivery: on }))}
                    t={t}
                    locale={locale}
                  />
                )}
              </>
            )}
          </div>
        )}
      </main>

      <footer className="mx-auto max-w-[1040px] px-4 pb-10 text-[13px] text-muted">{t.footer}</footer>
      {accountOpen && <AccountDialog
          initialMode={accountOpen}
          onClose={closeAccount}
          signIn={account.signIn}
          signUp={account.signUp}
          signInWith={account.signInWith}
          providers={account.providers}
          t={t}
        />}
    </>
    </PricingProvider>
  );
}
