import { expect, test as base } from "@playwright/test";
import { ReplayPage } from "./replay-page";
import { StandInBackend } from "./stand-in-backend";

interface Tools {
  backend: StandInBackend;
  replay: ReplayPage;
}

/**
 * The "test" function of all files in browser-tests/. Every test gets its own stand-in for
 * the backend and works without the internet. It also fails if the page crashes on the way.
 */
export const test = base.extend<Tools>({
  backend: [
    async ({ page }, provide, testInfo) => {
      const crashes: string[] = [];
      page.on("pageerror", (error) => crashes.push(error.message));

      const backend = new StandInBackend();
      await page.route("**/api/v1/**", (route) => backend.answer(route));
      // OpenStreetMap is the only thing that the pages load from somewhere else.
      await page.route(/^https:/, (route) => route.abort());

      await provide(backend);
      expect(crashes, "errors that the page did not handle").toEqual([]);
      // Otherwise a last request of the page could still go to the real backend.
      // After a failure the page stays as it is, for the report.
      if (testInfo.status === "passed") await page.goto("about:blank");
    },
    { auto: true },
  ],

  replay: async ({ page }, provide) => {
    await provide(new ReplayPage(page));
  },
});

export { expect };
