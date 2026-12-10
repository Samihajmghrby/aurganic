import { createClient } from "@supabase/supabase-js";
import { SEED_CONTENT, looksLikeContent, withDefaults, type PlannerContent } from "@/lib/planner";

/** Public database settings from Vercel's environment, or null when none are set. */
export function cloudConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

/**
 * The published planner content. Falls back to the built-in draft when the
 * database isn't set up, nothing is published yet, or it can't be reached.
 */
export async function loadPublishedContent(): Promise<{ content: PlannerContent; version: number }> {
  const config = cloudConfig();
  if (!config) return { content: SEED_CONTENT, version: 0 };
  try {
    const supabase = createClient(config.url, config.key, { auth: { persistSession: false } });
    const { data, error } = await supabase.from("planner_content").select("version, data").eq("id", 1).maybeSingle();
    if (error || !data || !looksLikeContent(data.data)) return { content: SEED_CONTENT, version: 0 };
    return { content: withDefaults(data.data), version: data.version };
  } catch {
    return { content: SEED_CONTENT, version: 0 };
  }
}
