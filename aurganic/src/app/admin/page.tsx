import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";
import { cloudConfig, loadPublishedContent } from "@/lib/members/server-content";
import { BRAND } from "@/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${BRAND.name.en} admin`,
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const { content, version } = await loadPublishedContent();
  return <AdminApp cloud={cloudConfig()} initial={content} initialVersion={version} />;
}
