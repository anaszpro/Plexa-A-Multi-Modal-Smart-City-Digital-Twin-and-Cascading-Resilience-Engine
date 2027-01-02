import type { Request } from "@playwright/test";
import { expect, test } from "./support/test";
import type { Problem } from "./support/stand-in-backend";

/** What the user reads when something goes wrong, and how the page recovers. */

test("waits for a backend that is still starting, then goes on by itself", async ({
  page,
  backend,
  replay,
}) => {
  backend.fail("/health", "switched off");
  await replay.open();
  await expect(
    page.getByText(
      "The PLEXA backend is not running, or it is still starting. Trying again…",
    ),
  ).toBeVisible();
  expect(new Set(backend.requests)).toEqual(new Set(["/health"]));

  backend.repair("/health");
  await expect(replay.results).toContainText("47.7%", { timeout: 10_000 });
});

test("gives up after two minutes, and the user can try again", async ({
  page,
  backend,
  replay,
}) => {
  await page.clock.install();
  backend.fail("/health", "switched off");
  await replay.open();
  await expect(page.getByText("Trying again…")).toBeVisible();

  await page.clock.fastForward("02:01");
  const problem = page.getByRole("main").getByRole("alert");
  await expect(problem).toContainText("The PLEXA backend is not running");

  backend.repair("/health");
  await problem.getByRole("button", { name: "Try again" }).click();
  await expect(replay.results).toContainText("47.7%");
});

test("names the data that the backend cannot find", async ({
  page,
  backend,
  replay,
}) => {
  backend.missingData = ["Climate Ida extension", "Safety delivery"];
  await replay.open();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "data for this scenario is missing: Climate Ida extension and Safety delivery.",
  );
});

const FAILURES: [Problem, string][] = [
  ["no connection", "The connection to this website was lost."],
  [
    "unreadable answer",
    "The PLEXA backend sent an answer this page cannot read.",
  ],
  [422, "The PLEXA backend did not accept the request."],
  [500, "The PLEXA backend ran into a problem."],
  [503, "The PLEXA backend is running, but its data is not available."],
];

for (const [failure, explanation] of FAILURES) {
  test(`explains a failed comparison (${failure}) and tries again`, async ({
    page,
    backend,
    replay,
  }) => {
    backend.fail("/routes", failure);
    await replay.open();

    const problem = page.getByRole("main").getByRole("alert");
    await expect(problem).toContainText(
      `Could not compare the routes. ${explanation}`,
    );
    await expect(replay.results).not.toContainText("%");

    backend.repair("/routes");
    await problem.getByRole("button", { name: "Try again" }).click();
    await expect(replay.results).toContainText("47.7%");
    await expect(problem).toBeHidden();
  });
}

test("stops waiting for an answer that never comes", async ({
  page,
  backend,
  replay,
}) => {
  // In this test, the limit of 25 seconds passes ten times faster.
  await page.addInitScript(() => {
    const original = AbortSignal.timeout;
    AbortSignal.timeout = (ms) => original.call(AbortSignal, ms / 10);
  });
  backend.fail("/routes", "never answers");
  await replay.open();

  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Could not compare the routes. The PLEXA backend took too long to answer.",
  );
});

const isComparison = (request: Request) => request.url().endsWith("/routes");

test("never shows a late answer at another hour", async ({
  page,
  backend,
  replay,
}) => {
  const timesAsked = () =>
    backend.requests.filter((request) => request === "/routes hour 23").length;
  const sendHour23 = backend.holdBack("/routes hour 23");
  await replay.open();
  await expect.poll(timesAsked).toBe(1);
  await expect(replay.results).toContainText("Comparing routes for this hour…");

  const cancelled = page.waitForEvent("requestfailed", isComparison);
  await replay.press("Previous hour");
  await cancelled;
  await expect(replay.results).toContainText("The shortest route stays");

  // At hour 22 the page loads hour 23 ahead. Its answer must not replace hour 22.
  await expect.poll(timesAsked).toBe(2);
  const arrived = page.waitForResponse((response) =>
    isComparison(response.request()),
  );
  sendHour23();
  await arrived;
  await page.waitForTimeout(300); // Time for a wrong result to appear.
  await expect(replay.results).toContainText("hour 22 of 48");
  await expect(replay.results).toContainText("The shortest route stays");
});

test("sends few requests while the time slider is dragged", async ({
  page,
  backend,
  replay,
}) => {
  await replay.open();
  await expect.poll(() => backend.requests).toContain("/routes hour 24");
  const before = backend.requests.length;

  const slider = replay.timeline.getByRole("slider");
  const { x, y, width, height } = (await slider.boundingBox())!;
  await page.mouse.move(x + width * 0.5, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.9, y + height / 2, { steps: 20 });
  await page.mouse.up();

  const hour = Number(await slider.inputValue());
  expect(hour).toBeGreaterThan(40);
  await expect
    .poll(() => backend.requests)
    .toContain(`/routes hour ${hour + 1}`);
  const comparisons = backend.requests
    .slice(before)
    .filter((request) => request.startsWith("/routes"));
  expect(comparisons.length).toBeLessThan(5);
});

test("works without the file that draws the city", async ({ page, replay }) => {
  await page.route("**/data/nyc-map.json", (route) => route.abort());
  await replay.open();
  await expect(replay.results).toContainText("47.7%");
  await expect(replay.map).toBeVisible();
});

test("says so when Next.js finds no backend", async ({
  page,
  request,
  replay,
}) => {
  const health = await request.get("/api/v1/health");
  test.skip(health.ok(), "The real backend is running on this computer.");

  await page.unrouteAll(); // From here on, the requests really go through Next.js.
  await replay.open();
  await expect(
    page.getByText(
      "The PLEXA backend is not running, or it is still starting.",
    ),
  ).toBeVisible();
});
