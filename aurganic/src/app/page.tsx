import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";

export const metadata: Metadata = { title: "aurganic meal planner" };

/** Public welcome page. The planner itself is at /planner and needs an account. */
export default function Home() {
  return <HomePage />;
}
