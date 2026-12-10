"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import type { Messages } from "@/i18n/messages";
import type { AuthError, SaveStatus, SocialProvider } from "./cloud";
import { GhostButton, PrimaryButton } from "./ui";

export function AccountControls({
  enabled,
  ready,
  user,
  status,
  onSignOut,
  onOpen,
  t,
}: {
  enabled: boolean;
  ready: boolean;
  user: User | null;
  status: SaveStatus;
  onSignOut: () => void;
  onOpen: () => void;
  t: Messages;
}) {
  if (!enabled || !ready) return null;
  const a = t.account;
  if (!user) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="hidden text-[13px] text-muted sm:inline">{a.deviceOnly}</span>
        <PrimaryButton className="!h-10" onClick={onOpen}>
          {a.signIn}
        </PrimaryButton>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span aria-live="polite" className={`text-[13px] ${status === "error" ? "text-danger" : "text-muted"}`}>
        {a.status[status]}
      </span>
      <span dir="ltr" className="max-w-[14rem] truncate text-[13px] font-medium">
        {user.email}
      </span>
      <GhostButton onClick={onSignOut}>{a.signOut}</GhostButton>
    </div>
  );
}

export function AccountDialog({
  onClose,
  signIn,
  signUp,
  signInWith,
  providers,
  initialMode = "signIn",
  t,
}: {
  initialMode?: "signIn" | "create";
  onClose: () => void;
  signIn: (email: string, password: string) => Promise<AuthError | null>;
  signUp: (email: string, password: string) => Promise<AuthError | null>;
  signInWith: (provider: SocialProvider) => Promise<AuthError | null>;
  providers: SocialProvider[];
  t: Messages;
}) {
  const a = t.account;
  const [mode, setMode] = useState<"signIn" | "create">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<AuthError | null>(null);
  const [busy, setBusy] = useState(false);
  const firstField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstField.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = mode === "signIn" ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    setBusy(false);
    if (result) setError(result);
    else onClose();
  };

  const inputClass = "h-12 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink";

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-[rgba(18,49,43,0.45)] p-4 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-title"
        className="fade-in w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2 flex items-start justify-between gap-3">
          <h2 id="account-title" className="text-xl font-semibold">
            {mode === "signIn" ? a.signInTitle : a.createTitle}
          </h2>
          <button type="button" onClick={onClose} aria-label={a.close} className="-m-2 flex size-11 items-center justify-center rounded-xl text-muted hover:text-ink">
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <p className="mb-4 text-sm text-muted">{a.intro}</p>
        {providers.length > 0 && (
          <div className="mb-4 flex flex-col gap-2.5">
            {providers.map((provider) => (
              <button
                key={provider}
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError(null);
                  // On success the browser leaves for the provider's sign-in page.
                  const result = await signInWith(provider);
                  if (result) {
                    setError(result);
                    setBusy(false);
                  }
                }}
                className="h-12 rounded-xl border border-line bg-surface px-5 font-semibold text-ink hover:border-accent disabled:opacity-60"
              >
                {a.continueWith(provider === "google" ? "Google" : "Apple")}
              </button>
            ))}
            <div className="flex items-center gap-3 text-[13px] text-muted">
              <span className="h-px flex-1 bg-line" />
              {a.or}
              <span className="h-px flex-1 bg-line" />
            </div>
          </div>
        )}
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{a.email}</span>
            <input ref={firstField} id="account-email" type="email" required autoComplete="email" dir="ltr" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold">{a.password}</span>
            <input
              id="account-password"
              type="password"
              required
              minLength={mode === "create" ? 8 : undefined}
              autoComplete={mode === "create" ? "new-password" : "current-password"}
              dir="ltr"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {mode === "create" && <span className="text-xs text-muted">{a.passwordHint}</span>}
          </label>
          {error && (
            <p role="alert" className="text-sm font-medium text-danger">
              {a.errors[error]}
            </p>
          )}
          <button type="submit" disabled={busy} className="h-12 rounded-xl bg-accent px-5 font-semibold text-accent-ink disabled:opacity-60">
            {busy ? a.working : mode === "signIn" ? a.submitSignIn : a.submitCreate}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode(mode === "signIn" ? "create" : "signIn");
              setError(null);
            }}
            className="min-h-11 text-sm font-semibold text-accent underline-offset-2 hover:underline"
          >
            {mode === "signIn" ? a.toCreate : a.toSignIn}
          </button>
        </form>
      </div>
    </div>
  );
}
