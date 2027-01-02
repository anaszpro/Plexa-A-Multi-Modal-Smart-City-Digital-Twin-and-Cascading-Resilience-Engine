import type { Metadata } from "next";
import IdaDashboard from "@/features/route-intelligence/IdaDashboard";

export const metadata: Metadata = { title: "Hurricane Ida replay" };

export default function Page() {
  return <IdaDashboard />;
}
