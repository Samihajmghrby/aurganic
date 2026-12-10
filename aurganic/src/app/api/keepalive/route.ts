import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { cloudConfig } from "@/lib/members/server-content";

// Always runs fresh: the point is a real request to the database every time.
export const dynamic = "force-dynamic";

/**
 * Called once a day by Vercel Cron (see vercel.json). It does one tiny read of the published planner
 * content, so the Supabase project (free plan) sees regular activity and is not paused for being idle.
 * It returns only whether the database answered, plus the published version number. Nothing private.
 * A 503 shows as a failed run in Vercel → project → Cron Jobs, which is how a paused or unreachable
 * database gets noticed. This is a stopgap: moving the project to a paid plan is the real fix.
 */
export async function GET() {
  const config = cloudConfig();
  if (!config) return NextResponse.json({ ok: true, database: "not configured" });
  try {
    const supabase = createClient(config.url, config.key, { auth: { persistSession: false } });
    const { data, error } = await supabase.from("planner_content").select("version").eq("id", 1).maybeSingle();
    if (error) return NextResponse.json({ ok: false, database: "error" }, { status: 503 });
    return NextResponse.json({ ok: true, database: "reachable", published: data?.version ?? null });
  } catch {
    return NextResponse.json({ ok: false, database: "unreachable" }, { status: 503 });
  }
}
