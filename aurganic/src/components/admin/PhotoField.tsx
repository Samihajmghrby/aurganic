"use client";

import { useId, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isUploadedPhoto, pickedFileProblem } from "@/lib/planner";
import { RecipePhoto } from "../planner/RecipePhoto";
import { SmallButton, TextInput } from "./fields";
import { PhotoError, resizeToSquareJpeg, uploadRecipePhoto } from "./photoUpload";

type Notice = { kind: "ok" | "error"; text: string } | null;

/**
 * A recipe's photo in the admin: Upload / Replace / Remove, with a preview exactly as members see it.
 * The picture is cut to a square, shrunk and stored in Supabase Storage. Pasting a link still works.
 * Members see a new photo only after "Publish to members", like every other change.
 */
export function PhotoField({
  recipeId,
  value,
  onChange,
  supabase,
}: {
  recipeId: string;
  value: string | undefined;
  /** Called with the photo's link, or undefined to remove it. Always for the recipe this field was opened on. */
  onChange: (recipeId: string, url: string | undefined) => void;
  supabase: SupabaseClient;
}) {
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [unreadable, setUnreadable] = useState<string | null>(null);
  const linkOk = !!value && /^https:\/\/\S+$/.test(value);

  async function pick(file: File | undefined) {
    if (!file) return;
    const problem = pickedFileProblem(file);
    if (problem) return setNotice({ kind: "error", text: problem });
    setBusy(true);
    setNotice(null);
    try {
      const photo = await resizeToSquareJpeg(file);
      const url = await uploadRecipePhoto(supabase, recipeId, photo);
      onChange(recipeId, url);
      setNotice({ kind: "ok", text: `Photo added (${Math.max(1, Math.round(photo.size / 1000))} KB). Members see it after you publish.` });
    } catch (e) {
      setNotice({ kind: "error", text: e instanceof PhotoError ? e.message : "The upload did not work. Check your connection and try again." });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold">Photo (optional)</span>
      <div className="flex flex-wrap items-center gap-3">
        {linkOk && unreadable !== value ? (
          <RecipePhoto key={value} url={value} className="size-20" onFail={setUnreadable} />
        ) : (
          <div className="grid size-20 shrink-0 place-items-center rounded-xl border border-dashed border-line px-1 text-center text-xs text-muted">
            {linkOk ? "Will not open" : "No photo"}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <input
              ref={input}
              id={inputId}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void pick(e.target.files?.[0])}
            />
            <SmallButton tone="primary" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? "Uploading…" : value ? "Replace photo" : "Upload photo"}
            </SmallButton>
            {value && (
              <SmallButton disabled={busy} onClick={() => (onChange(recipeId, undefined), setNotice({ kind: "ok", text: "Photo removed. Members stop seeing it after you publish." }))}>
                Remove photo
              </SmallButton>
            )}
          </div>
          <span className="max-w-md text-xs text-muted">
            A photo of the finished dish, shown beside the meal. Any picture works: it is cut to a square from the middle and made small so the page stays fast.
          </span>
        </div>
      </div>
      {notice && (
        <p role={notice.kind === "error" ? "alert" : "status"} className={`text-[13px] ${notice.kind === "error" ? "text-danger" : "text-muted"}`}>
          {notice.text}
        </p>
      )}
      {linkOk && unreadable === value && (
        <p role="alert" className="text-[13px] text-danger">
          {isUploadedPhoto(value)
            ? "This photo is stored but does not open. Check that the photo setup (migration 0009) has been run, or upload it again."
            : "This link does not open a picture. Check it, or upload the photo instead."}
        </p>
      )}
      {value && !linkOk && <p className="text-[13px] text-danger">The link must start with https://</p>}
      <details className="text-[13px]">
        <summary className="cursor-pointer select-none font-semibold text-accent">Or paste a link to a photo instead</summary>
        <div className="pt-2">
          <TextInput
            label="Photo link"
            dir="ltr"
            value={value ?? ""}
            onChange={(v) => onChange(recipeId, v.trim() || undefined)}
            hint="Must start with https://. Square works best, about 600 px wide and under 150 KB."
          />
        </div>
      </details>
    </div>
  );
}
