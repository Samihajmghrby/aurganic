"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { looksLikeContent, validateContent, withDefaults, type ContentArea, type PlannerContent } from "@/lib/planner";
import { MESSAGES } from "@/i18n/messages";
import { BRAND } from "@/config/brand";
import { useAccount, type CloudConfig } from "@/components/planner/cloud";
import { AccountDialog } from "@/components/planner/Account";
import { DeleteButton, SmallButton, inputClass } from "./fields";
import { RecipesTab } from "./RecipesTab";
import { FoodsTab } from "./FoodsTab";
import { PlansTab } from "./PlansTab";
import { ExtrasTab, StockTab } from "./ShopTabs";
import { SettingsTab } from "./SettingsTab";
import { ConsultationsTab, useNewConsultCount } from "./ConsultationsTab";
import { CheckinsTab } from "./CheckinsTab";

type Tab = "recipes" | "foods" | "plans" | "shop" | "extras" | "settings" | "history";
const TABS: { id: Tab; label: string; areas: ContentArea[] }[] = [
  { id: "recipes", label: "Recipes", areas: ["recipes"] },
  { id: "foods", label: "Foods", areas: ["foods"] },
  { id: "plans", label: "Plans", areas: ["plans"] },
  { id: "shop", label: "Shop items", areas: ["shop"] },
  { id: "extras", label: "Extras", areas: ["extras"] },
  { id: "settings", label: "Settings", areas: ["rules", "vocabulary", "support", "outside"] },
  { id: "history", label: "History", areas: [] },
];
const tabFor = (area: ContentArea): Tab => TABS.find((t) => t.areas.includes(area))?.id ?? "recipes";

const DRAFT_KEY = "admin-draft-v1";
const t = MESSAGES.en;

interface VersionRow {
  version: number;
  note: string | null;
  published_at: string;
  published_by_email: string | null;
}

export function AdminApp({ cloud, initial, initialVersion }: { cloud: CloudConfig | null; initial: PlannerContent; initialVersion: number }) {
  const account = useAccount(cloud);
  const { supabase, user } = account;
  const [role, setRole] = useState<"checking" | "none" | "admin" | "dietitian">("checking");
  const [signInOpen, setSignInOpen] = useState(false);
  const closeSignIn = useCallback(() => setSignInOpen(false), []);

  useEffect(() => {
    if (!supabase || !user) {
      setRole("checking");
      return;
    }
    supabase
      .from("staff")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle<{ role: "admin" | "dietitian" }>()
      .then(({ data }) => setRole(data?.role ?? "none"));
  }, [supabase, user]);

  const shell = (body: React.ReactNode) => (
    <>
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-xl font-bold tracking-[0.08em]">{BRAND.name.en}</span>
            <span className="text-muted">Admin</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[13px]">
            <a href="/planner" target="_blank" rel="noreferrer" className="font-semibold text-accent underline-offset-2 hover:underline">
              Open the planner
            </a>
            {user && (
              <>
                <span dir="ltr" className="max-w-[14rem] truncate text-muted">
                  {user.email}
                </span>
                <SmallButton onClick={account.signOut}>Sign out</SmallButton>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1400px] px-4 py-6">{body}</main>
      {signInOpen && <AccountDialog onClose={closeSignIn} signIn={account.signIn} signUp={account.signUp} signInWith={account.signInWith} providers={account.providers} t={t} />}
    </>
  );

  const notice = (title: string, text: React.ReactNode, action?: React.ReactNode) =>
    shell(
      <div className="mx-auto mt-10 flex max-w-lg flex-col gap-3 rounded-2xl border border-line bg-surface p-6">
        <h1 className="text-xl font-semibold">{title}</h1>
        <div className="text-sm text-muted">{text}</div>
        {action}
      </div>,
    );

  if (!cloud) return notice("The database isn't connected", "Connect Supabase to this project in Vercel, then reload this page.");
  if (!account.ready) return notice("Loading…", "");
  if (!user)
    return notice(
      "Staff sign-in",
      "Sign in with the account you created in the planner. Your account needs admin access first.",
      <SmallButton tone="primary" onClick={() => setSignInOpen(true)}>
        Sign in
      </SmallButton>,
    );
  if (role === "checking") return notice("Checking access…", "");
  if (role === "none")
    return notice(
      "No admin access yet",
      <>
        The account <b dir="ltr">{user.email}</b> isn&apos;t on the staff list. Ask the owner to add it in Supabase (SQL Editor), then reload this page.
      </>,
    );

  return shell(<StaffHome supabase={supabase!} role={role} initial={initial} initialVersion={initialVersion} />);
}

function StaffHome({
  supabase,
  role,
  initial,
  initialVersion,
}: {
  supabase: NonNullable<ReturnType<typeof useAccount>["supabase"]>;
  role: "admin" | "dietitian";
  initial: PlannerContent;
  initialVersion: number;
}) {
  const [section, setSection] = useState<"content" | "consults" | "checkins">("content");
  const canSeeConsults = role === "dietitian";
  const [newCount, refreshCount] = useNewConsultCount(supabase, canSeeConsults);
  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Area" className="inline-flex flex-wrap gap-1 self-start rounded-xl border border-line bg-surface p-1">
        {(
          [
            ["content", "Planner content"],
            ["consults", "Consultation requests"],
            ["checkins", "Member check-ins"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={section === id}
            onClick={() => setSection(id)}
            className="flex h-10 items-center gap-2 rounded-[9px] px-4 text-sm font-semibold text-muted aria-pressed:bg-ink aria-pressed:text-surface"
          >
            {label}
            {id === "consults" && !!newCount && <span className="rounded-full bg-danger px-2 text-[11px] text-white">{newCount} new</span>}
          </button>
        ))}
      </div>
      <div hidden={section !== "content"}>
        <Editor supabase={supabase} initial={initial} initialVersion={initialVersion} />
      </div>
      {section !== "content" &&
        (!canSeeConsults ? (
          <p className="max-w-xl rounded-2xl border border-line bg-surface p-5 text-sm text-muted">
            {section === "consults" ? "Consultation requests" : "Member check-ins"} contain members&apos; health information, so only accounts with the dietitian role can see
            them.
          </p>
        ) : section === "consults" ? (
          <ConsultationsTab supabase={supabase} content={initial} onChanged={refreshCount} />
        ) : (
          <CheckinsTab supabase={supabase} content={initial} />
        ))}
    </div>
  );
}

function Editor({
  supabase,
  initial,
  initialVersion,
}: {
  supabase: NonNullable<ReturnType<typeof useAccount>["supabase"]>;
  initial: PlannerContent;
  initialVersion: number;
}) {
  const [published, setPublished] = useState({ content: initial, version: initialVersion });
  const [draft, setDraft] = useState<PlannerContent>(initial);
  const [tab, setTab] = useState<Tab>("recipes");
  const [focusId, setFocusId] = useState<string | null>(null);
  const [showIssues, setShowIssues] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [draftLoaded, setDraftLoaded] = useState(false);
  /** The live version this draft started from; publishing over a newer one needs confirming. */
  const [baseVersion, setBaseVersion] = useState(initialVersion);
  const [newerLive, setNewerLive] = useState<number | null>(null);

  // Restore unpublished changes kept on this device.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null");
      if (saved && looksLikeContent(saved.content)) {
        setDraft(withDefaults(saved.content));
        const based = typeof saved.basedOn === "number" ? saved.basedOn : initialVersion;
        setBaseVersion(based);
        setMessage(
          based < initialVersion
            ? {
                tone: "error",
                text: `Your unpublished changes on this device were started from version ${based}, but version ${initialVersion} has been published since. Publishing them would undo the newer changes. Check the History tab first.`,
              }
            : { tone: "info", text: "Unpublished changes from your last visit on this device are back." },
        );
      }
    } catch {
      /* none */
    }
    setDraftLoaded(true);
    // Runs once on opening: initialVersion is the live version at page load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(published.content), [draft, published]);

  useEffect(() => {
    if (!draftLoaded) return;
    try {
      if (dirty) localStorage.setItem(DRAFT_KEY, JSON.stringify({ basedOn: baseVersion, content: draft }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* storage unavailable */
    }
  }, [draft, dirty, draftLoaded, baseVersion]);

  const issues = useMemo(() => validateContent(draft), [draft]);
  const errors = issues.filter((i) => i.level === "error");
  const warnings = issues.filter((i) => i.level === "warning");

  const mutate = useCallback((fn: (c: PlannerContent) => void) => {
    setDraft((d) => {
      const c = structuredClone(d);
      fn(c);
      return c;
    });
  }, []);

  const publish = async (force = false) => {
    setBusy(true);
    setMessage(null);
    // Someone else (or another device) may have published since this draft started.
    if (!force) {
      const live = await supabase.from("planner_content").select("version").eq("id", 1).maybeSingle<{ version: number }>();
      const liveVersion = live.data?.version ?? 0;
      if (liveVersion > baseVersion) {
        setBusy(false);
        setNewerLive(liveVersion);
        return;
      }
    }
    setNewerLive(null);
    const { data, error } = await supabase.rpc("publish_content", { new_data: draft, note: note.trim() || null });
    setBusy(false);
    if (error) {
      setMessage({ tone: "error", text: `Not published: ${error.message}` });
      return;
    }
    setPublished({ content: draft, version: Number(data) });
    setBaseVersion(Number(data));
    setNote("");
    setMessage({ tone: "ok", text: `Published as version ${data}. Members see it the next time they open the planner.` });
  };

  const tabProps = { content: draft, mutate, issues, focusId };
  const tabIssueCount = (id: Tab) => errors.filter((e) => TABS.find((x) => x.id === id)?.areas.includes(e.area)).length;

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col">
            <b className="text-[15px]">{dirty ? "You have unpublished changes" : "Everything is published"}</b>
            <span className="text-[13px] text-muted">
              {published.version ? `Live version: ${published.version}` : "Live: the built-in draft content (nothing published yet)"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowIssues((v) => !v)}
              aria-expanded={showIssues}
              className={`h-10 rounded-lg px-3 text-sm font-semibold ${errors.length ? "bg-[#fbe9ed] text-[#8a1f3a]" : "bg-tint text-accent"}`}
            >
              {errors.length ? `${errors.length} to fix` : "No problems"}
              {warnings.length ? ` · ${warnings.length} to check` : ""}
            </button>
            {dirty && <DeleteButton label="Discard changes" onConfirm={() => setDraft(published.content)} />}
          </div>
        </div>
        {dirty && (
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
              <span className="text-[13px] font-semibold">What changed? (optional, for the history)</span>
              <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Added 3 dinner recipes" />
            </label>
            <SmallButton tone="primary" disabled={busy || errors.length > 0} onClick={() => publish()}>
              {busy ? "Publishing…" : "Publish to members"}
            </SmallButton>
          </div>
        )}
        {newerLive !== null && (
          <div role="alert" className="flex flex-col gap-2 rounded-lg bg-[#fbe9ed] px-3 py-2.5 text-[13px] text-[#8a1f3a]">
            <p>
              <b>Not published yet.</b> Version {newerLive} was published after you started editing (from version {baseVersion || "the built-in content"}). Publishing
              now would replace it, including any changes someone else made. Check the History tab, or reload the page to start from the latest version (your
              unpublished changes would be lost).
            </p>
            <div className="flex flex-wrap gap-2">
              <SmallButton onClick={() => setNewerLive(null)}>Cancel</SmallButton>
              <SmallButton tone="primary" onClick={() => publish(true)}>
                Replace version {newerLive} with my changes
              </SmallButton>
            </div>
          </div>
        )}
        {dirty && errors.length > 0 && <p className="text-[13px] text-[#8a1f3a]">Fix the problems marked “to fix” before publishing. They would break members’ plans.</p>}
        {message && (
          <p role="status" className={`rounded-lg px-3 py-2 text-[13px] ${message.tone === "error" ? "bg-[#fbe9ed] text-[#8a1f3a]" : message.tone === "ok" ? "bg-tint text-accent" : "bg-warm text-warm-ink"}`}>
            {message.text}
          </p>
        )}
        {showIssues && (
          <ul className="flex max-h-72 flex-col gap-1.5 overflow-y-auto">
            {[...errors, ...warnings].map((i, n) => (
              <li key={n} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] ${i.level === "error" ? "bg-[#fbe9ed] text-[#8a1f3a]" : "bg-warm text-warm-ink"}`}>
                <span>
                  <b>{i.level === "error" ? "Must fix: " : "Check: "}</b>
                  {i.message}
                </span>
                <button
                  type="button"
                  className="min-h-9 rounded-md px-2 font-semibold underline-offset-2 hover:underline"
                  onClick={() => {
                    setTab(tabFor(i.area));
                    setFocusId(i.id ?? null);
                  }}
                >
                  Go to it
                </button>
              </li>
            ))}
            {issues.length === 0 && <li className="text-[13px] text-muted">Nothing to fix or check.</li>}
          </ul>
        )}
      </section>

      <nav aria-label="Sections" className="flex gap-1 overflow-x-auto rounded-xl bg-tint p-1">
        {TABS.map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={tab === x.id}
            onClick={() => {
              setTab(x.id);
              setFocusId(null);
            }}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-[9px] px-3.5 text-sm font-semibold text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
          >
            {x.label}
            {tabIssueCount(x.id) > 0 && <span className="rounded-full bg-danger px-1.5 text-[11px] text-white">{tabIssueCount(x.id)}</span>}
          </button>
        ))}
      </nav>

      {tab === "recipes" && <RecipesTab {...tabProps} supabase={supabase} />}
      {tab === "foods" && <FoodsTab {...tabProps} />}
      {tab === "plans" && <PlansTab {...tabProps} />}
      {tab === "shop" && <StockTab {...tabProps} />}
      {tab === "extras" && <ExtrasTab {...tabProps} />}
      {tab === "settings" && <SettingsTab {...tabProps} />}
      {tab === "history" && (
        <HistoryTab
          supabase={supabase}
          onLoad={(content, version) => {
            setDraft(content);
            setTab("recipes");
            setMessage({ tone: "info", text: `Version ${version} is loaded into the editor. Publish to make it live again.` });
          }}
        />
      )}
    </div>
  );
}

function HistoryTab({
  supabase,
  onLoad,
}: {
  supabase: NonNullable<ReturnType<typeof useAccount>["supabase"]>;
  onLoad: (content: PlannerContent, version: number) => void;
}) {
  const [rows, setRows] = useState<VersionRow[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    supabase
      .from("content_versions")
      .select("version, note, published_at, published_by_email")
      .order("version", { ascending: false })
      .limit(100)
      .then(({ data, error: e }) => {
        if (e) setError(true);
        else setRows((data as VersionRow[]) ?? []);
      });
  }, [supabase]);

  const load = async (version: number) => {
    const { data } = await supabase.from("content_versions").select("data").eq("version", version).maybeSingle();
    if (data && looksLikeContent(data.data)) onLoad(withDefaults(data.data), version);
  };

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
      <div>
        <h2 className="text-lg font-semibold">Published versions</h2>
        <p className="text-[13px] text-muted">Every publish is kept. Load an older version to undo a change, then publish it again.</p>
      </div>
      {error && <p className="text-sm text-danger">The history couldn&apos;t be loaded.</p>}
      {rows === null && !error && <p className="text-sm text-muted">Loading…</p>}
      {rows?.length === 0 && <p className="text-sm text-muted">Nothing has been published yet. Members currently see the built-in draft content.</p>}
      {rows && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-start text-[13px] text-muted">
                <th className="py-2 pe-3 text-start font-semibold">Version</th>
                <th className="py-2 pe-3 text-start font-semibold">Published</th>
                <th className="py-2 pe-3 text-start font-semibold">By</th>
                <th className="py-2 pe-3 text-start font-semibold">What changed</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.version} className="border-b border-line">
                  <td className="py-2 pe-3 font-semibold tabular-nums">{r.version}</td>
                  <td className="py-2 pe-3 tabular-nums">{new Date(r.published_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</td>
                  <td className="py-2 pe-3" dir="ltr">
                    {r.published_by_email ?? "–"}
                  </td>
                  <td className="py-2 pe-3">{r.note ?? ""}</td>
                  <td className="py-2 text-end">
                    <SmallButton onClick={() => load(r.version)}>Load into editor</SmallButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
