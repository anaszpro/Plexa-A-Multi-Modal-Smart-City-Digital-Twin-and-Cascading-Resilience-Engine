import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { describe, it } from "node:test";
import {
  isActivePage,
  MAIN_NAVIGATION,
  PAGE_MODES,
  ROUTES,
} from "@/config/navigation";
import { FEATURED_SCENARIO, SCENARIOS } from "@/features/scenarios/scenarios";

function highlightedLinks(pathname: string) {
  return MAIN_NAVIGATION.filter(({ href }) => isActivePage(pathname, href)).map(
    ({ label }) => label,
  );
}

describe("main navigation", () => {
  it("has the three agreed pages, in order", () => {
    assert.deepEqual(
      MAIN_NAVIGATION.map(({ label }) => label),
      ["Overview", "Route Intelligence", "Research & Evaluation"],
    );
  });

  it("highlights exactly one link on each page", () => {
    assert.deepEqual(highlightedLinks("/"), ["Overview"]);
    assert.deepEqual(highlightedLinks("/route-intelligence"), [
      "Route Intelligence",
    ]);
    assert.deepEqual(highlightedLinks("/research"), ["Research & Evaluation"]);
  });

  it("keeps Route Intelligence highlighted inside the Ida replay", () => {
    assert.deepEqual(highlightedLinks(ROUTES.idaReplay), [
      "Route Intelligence",
    ]);
  });

  it("highlights nothing for an address that only looks similar", () => {
    assert.deepEqual(highlightedLinks("/research-notes"), []);
  });

  it("has a page file and a header label for every address", () => {
    for (const route of Object.values(ROUTES)) {
      const file = new URL(
        `../src/app${route === "/" ? "" : route}/page.tsx`,
        import.meta.url,
      );
      assert.ok(existsSync(file), `${route} has no page.tsx`);
      assert.ok(PAGE_MODES[route], `${route} has no header label`);
    }
  });
});

describe("scenarios", () => {
  it("open inside Route Intelligence but are never its default page", () => {
    for (const { href } of SCENARIOS) {
      assert.ok(href.startsWith(`${ROUTES.routeIntelligence}/`));
    }
  });

  it("features the Ida replay, marked as historical", () => {
    assert.equal(FEATURED_SCENARIO.href, ROUTES.idaReplay);
    assert.match(PAGE_MODES[ROUTES.idaReplay].label, /historical/i);
  });
});
