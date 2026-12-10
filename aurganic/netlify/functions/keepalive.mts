// Daily keep-alive on Netlify (replaces the Vercel cron in vercel.json): one small request to the
// site's /api/keepalive, which reads the database so a free Supabase project is not paused for idling.
import type { Config } from "@netlify/functions";

export default async () => {
  const base = process.env.URL; // the site's main address, set by Netlify
  if (!base) return new Response("no site URL", { status: 500 });
  const res = await fetch(`${base}/api/keepalive`, { cache: "no-store" });
  return new Response(`keepalive ${res.status}`, { status: res.ok ? 200 : 503 });
};

export const config: Config = { schedule: "17 5 * * *" };
