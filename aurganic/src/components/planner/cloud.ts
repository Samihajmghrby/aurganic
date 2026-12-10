"use client";

import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { fromProfileRow, toProfileRow, toWeekPlanRow, weekStart, type ProfileRow, type WeekPlanRow } from "@/lib/members/rows";
import { outsideThisWeek, sanitizeOutside } from "@/lib/members/outside";
import { addDays, cookedThisWeek, fromCheckinRow, hasAnswers, mergeCheckins, toCheckinRow, type CheckinRow } from "@/lib/members/progress";
import type { PlannerState } from "./state";

/** Public connection settings, read on the server from Vercel's environment. */
export interface CloudConfig {
  url: string;
  key: string;
}

export type SaveStatus = "idle" | "loading" | "saving" | "saved" | "error";
export type AuthError = "invalid" | "exists" | "weak" | "generic";
export type SocialProvider = "google" | "apple";

let client: SupabaseClient | null = null;
function getClient(config: CloudConfig): SupabaseClient {
  if (!client) client = createClient(config.url, config.key, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

function authError(error: { code?: string; message?: string }): AuthError {
  const code = error.code ?? "";
  if (code === "invalid_credentials" || /invalid login/i.test(error.message ?? "")) return "invalid";
  if (code === "user_already_exists" || code === "email_exists" || /already registered/i.test(error.message ?? "")) return "exists";
  if (code === "weak_password") return "weak";
  return "generic";
}

/** Account state: who is signed in, plus sign in / create / sign out. */
export function useAccount(config: CloudConfig | null) {
  const supabase = useMemo(() => (config ? getClient(config) : null), [config]);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!config);
  const [providers, setProviders] = useState<SocialProvider[]>([]);
  const [isStaff, setIsStaff] = useState(false);

  // Staff (admin, dietitian) always see the full week, even when days are locked.
  useEffect(() => {
    if (!supabase || !user) {
      setIsStaff(false);
      return;
    }
    supabase.rpc("is_staff").then(({ data }) => setIsStaff(data === true));
  }, [supabase, user]);

  // Show a social button only once that provider is switched on in Supabase.
  useEffect(() => {
    if (!config) return;
    fetch(`${config.url}/auth/v1/settings`, { headers: { apikey: config.key } })
      .then((r) => (r.ok ? r.json() : null))
      .then((settings: { external?: Record<string, boolean> } | null) => {
        const on = settings?.external ?? {};
        setProviders((["google", "apple"] as const).filter((p) => on[p]));
      })
      .catch(() => setProviders([]));
  }, [config]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  const signIn = async (email: string, password: string): Promise<AuthError | null> => {
    if (!supabase) return "generic";
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? authError(error) : null;
  };

  const signUp = async (email: string, password: string): Promise<AuthError | null> => {
    if (!supabase) return "generic";
    if (password.length < 8) return "weak";
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return authError(error);
    // With email confirmation on, Supabase returns no session and hides existing accounts.
    if (!data.session) return data.user?.identities?.length === 0 ? "exists" : "generic";
    return null;
  };

  const signInWith = async (provider: SocialProvider): Promise<AuthError | null> => {
    if (!supabase) return "generic";
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/planner` },
    });
    return error ? "generic" : null;
  };

  const signOut = async () => {
    await supabase?.auth.signOut();
  };

  return { enabled: !!supabase, supabase, user, ready, providers, isStaff, signIn, signUp, signInWith, signOut };
}

/**
 * Loads the member's profile and this week's plan when they sign in, and saves
 * changes back (debounced). A first sign-in uploads what is on the device.
 */
export function useCloudSync(
  supabase: SupabaseClient | null,
  user: User | null,
  state: PlannerState,
  setState: Dispatch<SetStateAction<PlannerState>>,
  localLoaded: boolean,
): { status: SaveStatus; hydrated: boolean } {
  const [status, setStatus] = useState<SaveStatus>("idle");
  // True once the signed-in member's saved profile and week have been read (or reading failed).
  const [hydrated, setHydrated] = useState(false);
  const hydratedFor = useRef<string | null>(null);
  const lastWeight = useRef<string | null>(null);
  const lastCheckin = useRef<string>("");
  // week_plans columns the database doesn't have yet (until the migration is run); not retried on every save.
  const missingPlanColumns = useRef(new Set<string>());
  const stateRef = useRef(state);
  stateRef.current = state;

  // Load on sign-in.
  useEffect(() => {
    if (!supabase || !user || !localLoaded) {
      hydratedFor.current = null;
      setHydrated(false);
      setStatus("idle");
      return;
    }
    setHydrated(false);
    let cancelled = false;
    setStatus("loading");
    const start = weekStart(new Date());
    (async () => {
      const [profileRes, planRes, checkinRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle<ProfileRow & { created_at?: string }>(),
        supabase.from("week_plans").select("*").eq("user_id", user.id).eq("week_start", start).maybeSingle<WeekPlanRow>(),
        // Fails harmlessly until migration 0005 creates the table.
        supabase.from("weekly_checkins").select("*").eq("user_id", user.id).gte("week_start", addDays(start, -7 * 11)).returns<CheckinRow[]>(),
      ]);
      if (cancelled) return;
      if (profileRes.error || planRes.error) {
        setStatus("error");
        setHydrated(true);
        return;
      }
      const profile = profileRes.data;
      const plan = planRes.data;
      const cloudCheckins = checkinRes.error ? [] : (checkinRes.data ?? []).map(fromCheckinRow);
      const current = cloudCheckins.find((c) => c.weekStart === start);
      lastCheckin.current = current ? JSON.stringify(current) : "";
      if (cloudCheckins.length) setState((s) => ({ ...s, checkins: mergeCheckins(s.checkins, cloudCheckins) }));
      if (profile) {
        setState((s) => {
          const { locale, form } = fromProfileRow(profile, s.form);
          // A saved profile means this member already did the setup, on this or another device.
          const next: PlannerState = { ...s, locale, form, setupDone: true };
          if (profile.created_at) next.memberSince = profile.created_at.slice(0, 10);
          // The app checks the week against the current recipes before using it.
          if (plan && Array.isArray(plan.picks)) {
            next.week = plan.picks;
            next.extras = plan.extras ?? [];
            next.removed = plan.removed ?? [];
            next.weeklyDelivery = !!plan.weekly_delivery;
            if (Array.isArray(plan.cooked)) {
              next.cooked = plan.cooked;
              next.cookedWeek = start;
            }
            // Before migration 0008 the column is missing: keep what is on the device.
            if (Array.isArray(plan.outside)) {
              next.outside = sanitizeOutside(plan.outside);
              next.outsideWeek = start;
            }
          }
          return next;
        });
        lastWeight.current = profile.weight_kg === null ? null : String(Number(profile.weight_kg));
      }
      hydratedFor.current = user.id;
      // A new account has no rows yet: saving the device's state happens on the next effect run
      // (once the setup is finished; nothing is saved before that).
      setStatus(profile ? "saved" : "idle");
      setHydrated(true);
      if (!profile) setState((s) => ({ ...s }));
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, user, localLoaded, setState]);

  // Save on change.
  useEffect(() => {
    if (!supabase || !user || hydratedFor.current !== user.id) return;
    // Nothing is stored in the account until the member has finished the setup.
    if (!state.setupDone) return;
    setStatus("saving");
    const timer = setTimeout(async () => {
      const s = stateRef.current;
      const start = weekStart(new Date());
      const profileRow = toProfileRow(user.id, s.locale, s.form);
      const planRow = toWeekPlanRow(user.id, start, {
        templateId: s.form.templateId,
        week: s.week,
        extras: s.extras,
        removed: s.removed,
        weeklyDelivery: s.weeklyDelivery,
        cooked: cookedThisWeek(s.cooked, s.cookedWeek, new Date()),
        outside: outsideThisWeek(s.outside, s.outsideWeek, new Date()),
      });
      // Columns added by later migrations (0004 delivery_region, 0007 whatsapp) are left out
      // when the database doesn't have them yet, rather than failing the whole save.
      const saveProfile = async () => {
        const row: Record<string, unknown> = { ...profileRow };
        let res = await supabase.from("profiles").upsert(row);
        for (let i = 0; i < 3 && res.error; i++) {
          const missing = ["delivery_region", "whatsapp_consent", "whatsapp", "conditions"].filter((c) => c in row && res.error!.message.includes(c));
          if (!missing.length) break;
          for (const c of missing) delete row[c];
          if (missing.includes("whatsapp")) delete row.whatsapp_consent;
          if (missing.includes("whatsapp_consent")) delete row.whatsapp;
          res = await supabase.from("profiles").upsert(row);
        }
        return res;
      };
      // Until migrations 0005 (cooked) and 0008 (outside) add their columns, save the plan without them.
      const savePlan = async () => {
        const row: Record<string, unknown> = { ...planRow };
        for (const c of missingPlanColumns.current) delete row[c];
        let res = await supabase.from("week_plans").upsert(row);
        for (let i = 0; i < 2 && res.error; i++) {
          const missing = ["cooked", "outside"].filter((c) => c in row && res.error!.message.includes(c));
          if (!missing.length) break;
          for (const c of missing) {
            delete row[c];
            missingPlanColumns.current.add(c);
          }
          res = await supabase.from("week_plans").upsert(row);
        }
        return res;
      };
      const writes: PromiseLike<{ error: { message: string } | null }>[] = [saveProfile(), savePlan()];
      const checkin = s.checkins.find((c) => c.weekStart === start);
      const checkinJson = checkin && hasAnswers(checkin) ? JSON.stringify(checkin) : "";
      if (checkin && checkinJson && checkinJson !== lastCheckin.current) {
        // Until migration 0005 creates the table, check-ins stay on the device only.
        writes.push(
          (async () => {
            const res = await supabase.from("weekly_checkins").upsert(toCheckinRow(user.id, checkin));
            return { error: res.error && !/weekly_checkins|schema cache/.test(res.error.message) ? res.error : null };
          })(),
        );
      }
      const weight = profileRow.weight_kg === null ? null : String(profileRow.weight_kg);
      if (weight !== null && weight !== lastWeight.current) {
        writes.push(
          supabase
            .from("weight_log")
            .upsert({ user_id: user.id, weight_kg: profileRow.weight_kg, recorded_on: todayIso() }, { onConflict: "user_id,recorded_on" }),
        );
      }
      const results = await Promise.all(writes);
      if (results.some((r) => r.error)) {
        setStatus("error");
        return;
      }
      lastWeight.current = weight;
      if (checkinJson) lastCheckin.current = checkinJson;
      setStatus("saved");
    }, 800);
    return () => clearTimeout(timer);
  }, [supabase, user, state]);

  return { status, hydrated };
}

function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
