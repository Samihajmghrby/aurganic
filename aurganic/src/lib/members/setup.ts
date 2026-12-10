/**
 * First-time setup and where a returning member lands.
 * Pure functions so they can be tested without a screen or a database.
 */
import type { InputError } from "../planner";

export type SetupStep = "plan" | "body" | "routine" | "support" | "health";

/**
 * The steps this member goes through. The support step only exists when at least one
 * support choice is on offer (a matching approved product exists, and they live in Lebanon).
 */
export function setupSteps(hasSupport: boolean): SetupStep[] {
  return hasSupport ? ["plan", "body", "routine", "support", "health"] : ["plan", "body", "routine", "health"];
}

/** Which input errors stop a member from leaving a step. Other steps never block. */
const BLOCKING: Partial<Record<SetupStep, InputError[]>> = {
  body: ["age", "height", "weight"],
  routine: ["activity"],
};

export function stepErrors(step: SetupStep, errors: InputError[]): InputError[] {
  const blocking = BLOCKING[step] ?? [];
  return errors.filter((e) => blocking.includes(e));
}

/** Monday = 0 … Sunday = 6, the same numbering as the week view. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

/**
 * The day shown when a member opens the planner: today. While days are locked for free
 * visitors, only Monday is open, so they land there.
 */
export function landingDay(today: Date, locked: boolean): number {
  return locked ? 0 : weekdayIndex(today);
}

/**
 * State saved before the setup flow existed belongs to someone who already used the planner,
 * so they count as set up. A saved `setupDone` is used as it is.
 */
export function setupDoneFromSaved(saved: unknown): boolean {
  if (saved && typeof saved === "object" && "setupDone" in saved && typeof (saved as { setupDone: unknown }).setupDone === "boolean") {
    return (saved as { setupDone: boolean }).setupDone;
  }
  return true;
}
