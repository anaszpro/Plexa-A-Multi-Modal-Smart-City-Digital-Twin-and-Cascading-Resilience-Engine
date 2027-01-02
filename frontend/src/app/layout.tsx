import type { Metadata } from "next";
import AppHeader from "@/components/layout/AppHeader";
import SkipLink from "@/components/layout/SkipLink";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: {
    default: "PLEXA | Urban Resilience Intelligence",
    template: "%s | PLEXA",
  },
  description:
    "PLEXA is a research prototype of a multi-modal smart city digital twin and cascading resilience engine.",
};

/** Wraps every page: the header stays in place and only <main> changes. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <SkipLink />
        <AppHeader />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
