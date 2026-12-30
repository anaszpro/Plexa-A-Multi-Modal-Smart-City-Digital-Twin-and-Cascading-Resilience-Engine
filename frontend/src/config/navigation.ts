import type { Route } from "next";

/**
 * Every page address in the app. Links use these names, so a URL is typed once.
 * TypeScript reports an error here if an address has no matching page in src/app.
 */
export const ROUTES = {
  overview: "/",
  routeIntelligence: "/route-intelligence",
  idaReplay: "/route-intelligence/ida",
  research: "/research",
  integrationDemo: "/integration-demo", // test page with made-up data, not in the menu
} as const satisfies Record<string, Route>;

/** The links in the header, in order. */
export const MAIN_NAVIGATION = [
  { label: "Overview", href: ROUTES.overview },
  { label: "Route Intelligence", href: ROUTES.routeIntelligence },
  { label: "Research & Evaluation", href: ROUTES.research },
] as const;

/**
 * Decides which header link is highlighted. Overview matches "/" only.
 * The others also match their sub-pages, so the Ida replay highlights Route Intelligence.
 */
export function isActivePage(pathname: string, href: string) {
  if (href === ROUTES.overview) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface PageMode {
  place: string;
  label: string;
  /** Amber dot: the page shows historical or made-up data, not the current city. */
  warning?: boolean;
}

/** What the right side of the header says on each page. */
export const PAGE_MODES: Record<string, PageMode> = {
  [ROUTES.overview]: { place: "PLEXA Platform", label: "Platform overview" },
  [ROUTES.routeIntelligence]: {
    place: "New York City, US",
    label: "City overview",
  },
  [ROUTES.idaReplay]: {
    place: "New York City, US",
    label: "Historical replay · prototype",
    warning: true,
  },
  [ROUTES.research]: { place: "PLEXA Platform", label: "Model evaluation" },
  [ROUTES.integrationDemo]: {
    place: "Test page",
    label: "Synthetic integration demo",
    warning: true,
  },
};
