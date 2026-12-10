"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { SEED_CONTENT, indexContent, type IndexedContent, type PlannerContent } from "@/lib/planner";

const ContentContext = createContext<IndexedContent>(indexContent(SEED_CONTENT));

/** Makes the published recipes, foods, plans and rules available to every screen. */
export function ContentProvider({ content, children }: { content: PlannerContent; children: ReactNode }) {
  const value = useMemo(() => indexContent(content), [content]);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): IndexedContent {
  return useContext(ContentContext);
}
