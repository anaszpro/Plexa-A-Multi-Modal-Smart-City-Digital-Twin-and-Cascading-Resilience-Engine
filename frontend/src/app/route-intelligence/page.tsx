import type { Metadata } from "next";
import RouteIntelligencePage from "@/features/route-intelligence/RouteIntelligencePage";

export const metadata: Metadata = { title: "Route Intelligence" };

export default function Page() {
  return <RouteIntelligencePage />;
}
