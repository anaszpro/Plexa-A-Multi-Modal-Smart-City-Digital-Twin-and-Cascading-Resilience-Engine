import type { Metadata } from "next";

export const metadata: Metadata = { title: "Route Intelligence" };

/** The city view. The map and its panels come from layout.tsx. */
export default function Page() {
  return <h1 className="sr-only">Route Intelligence</h1>;
}
