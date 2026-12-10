"use client";

import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import type { InputError, Locale } from "@/lib/planner";
import type { Messages } from "@/i18n/messages";
import { setupSteps, stepErrors } from "@/lib/members/setup";
import { BodyFields, ExampleProfiles, FieldErrors, PlanFields, RoutineFields, SafetyFields, SupportFields } from "./ProfilePanel";
import type { ProfileForm } from "./state";
import { GhostButton, Panel, PrimaryButton } from "./ui";

/**
 * First-time setup: a few questions at a time, the health questions on their own last step.
 * The answers go straight into the same profile "My plan" edits, so nothing is stored twice.
 */
export function SetupFlow({
  form,
  setForm,
  errors,
  hasSupport,
  step,
  setStep,
  onFinish,
  showExamples,
  t,
  locale,
}: {
  form: ProfileForm;
  setForm: Dispatch<SetStateAction<ProfileForm>>;
  /** Input errors for the whole form right now. */
  errors: InputError[];
  /** Whether the support step applies to this member. */
  hasSupport: boolean;
  /** The step the member is on (kept by the parent so it survives a sign-in in the middle). */
  step: number;
  setStep: (n: number) => void;
  onFinish: () => void;
  /** Test profiles, for the team only. */
  showExamples: boolean;
  t: Messages;
  locale: Locale;
}) {
  const steps = setupSteps(hasSupport);
  const index = Math.min(step, steps.length - 1);
  const current = steps[index];
  const last = index === steps.length - 1;
  const copy = t.setup.steps[current];
  const [tried, setTried] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const shownIndex = useRef(index);

  // Move to the new step's heading (so a phone doesn't stay scrolled down the old step).
  // Not on the first render, so opening the page doesn't steal focus.
  useEffect(() => {
    if (shownIndex.current === index) return;
    shownIndex.current = index;
    heading.current?.focus();
  }, [index]);

  const blocking = stepErrors(current, errors);
  const next = () => {
    if (blocking.length > 0) {
      setTried(true);
      return;
    }
    setTried(false);
    if (last) onFinish();
    else setStep(index + 1);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    next();
  };
  const fields = { form, setForm, t, locale };

  return (
    <Panel className="fade-in mx-auto flex w-full max-w-[560px] flex-col gap-5 p-6 sm:p-8">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3 text-xs font-semibold uppercase tracking-wider text-accent">
          <span>{t.setup.stepOf(index + 1, steps.length)}</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={index + 1}
          aria-label={t.setup.stepOf(index + 1, steps.length)}
          className="h-1.5 overflow-hidden rounded-full bg-tint"
        >
          <span className="block h-full rounded-full bg-accent transition-[width]" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <h1 ref={heading} tabIndex={-1} className="font-display text-[26px] font-semibold leading-tight outline-none focus-visible:outline-none">
          {copy.title}
        </h1>
        <p className="text-muted">{copy.intro}</p>
      </div>

      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        {current === "plan" && <PlanFields {...fields} />}
        {current === "body" && (
          <>
            <BodyFields {...fields} />
            {tried && <FieldErrors errors={blocking} t={t} />}
            {showExamples && <ExampleProfiles setForm={setForm} t={t} />}
          </>
        )}
        {current === "routine" && (
          <>
            <RoutineFields {...fields} />
            {tried && <FieldErrors errors={blocking} t={t} />}
          </>
        )}
        {current === "support" && <SupportFields {...fields} />}
        {current === "health" && <SafetyFields {...fields} />}

        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <PrimaryButton onClick={next} className="min-w-[140px]">
            {last ? t.setup.finish : t.setup.next}
          </PrimaryButton>
          {index > 0 && (
            <GhostButton
              onClick={() => {
                setTried(false);
                setStep(index - 1);
              }}
            >
              {t.setup.back}
            </GhostButton>
          )}
        </div>
      </form>
    </Panel>
  );
}
