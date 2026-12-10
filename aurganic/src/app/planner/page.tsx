import { PlannerApp } from "@/components/planner/PlannerApp";
import { ContentProvider } from "@/components/planner/content-context";
import { cloudConfig, loadPublishedContent } from "@/lib/members/server-content";

// Read settings and published content on every request, so the dietitian's
// changes appear as soon as they are published.
export const dynamic = "force-dynamic";

export default async function PlannerPage() {
  const { content } = await loadPublishedContent();
  return (
    <ContentProvider content={content}>
      <PlannerApp cloud={cloudConfig()} />
    </ContentProvider>
  );
}
