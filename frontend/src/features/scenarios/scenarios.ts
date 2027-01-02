import type { Route } from "next";
import { ROUTES } from "@/config/navigation";

export interface Scenario {
  id: string;
  name: string;
  place: string;
  dates: string;
  kind: string;
  href: Route;
}

const hurricaneIda: Scenario = {
  id: "ida",
  name: "Hurricane Ida",
  place: "New York City",
  dates: "Sep 1–2, 2021",
  kind: "Historical replay",
  href: ROUTES.idaReplay,
};

/** Scenarios a user can open. PLEXA is the product; a scenario is one demonstration of it. */
export const SCENARIOS = [hurricaneIda];

/** The scenario shown on the Overview page. */
export const FEATURED_SCENARIO = hurricaneIda;
