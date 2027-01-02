import { expect, test } from "./support/test";

/**
 * The Hurricane Ida replay with a working backend. The expected numbers are the made-up
 * ones from support/made-up-answers.ts.
 */

test.beforeEach(({ replay }) => replay.open());

test("opens with the first example and its road warning", async ({
  page,
  replay,
}) => {
  const { results, timeline } = replay;

  await expect(timeline).toContainText("Hour 23 / 48");
  await expect(timeline).toContainText("Sep 1, 2021, 10:00 PM EDT");

  await expect(results).toContainText("47.7%");
  await expect(results).toContainText("Another route is recommended");
  await expect(page.getByRole("main")).toContainText(
    "Another route lowers the cost by 47.7%",
  );

  const comparison = "Route comparison";
  await expect(replay.getCells(comparison, "Distance")).toHaveText([
    "100.0",
    "125.0",
  ]);
  await expect(replay.getCells(comparison, "Modeled cost")).toHaveText([
    "275.0",
    "143.8",
  ]);
  await expect(replay.getCells(comparison, "Traffic coverage")).toHaveText([
    "100%",
    "50%",
  ]);
  await expect(replay.getCells(comparison, "Linked reports")).toHaveText([
    "1",
    "0",
  ]);

  const costs = "Routing cost breakdown in equivalent metres";
  await expect(replay.getCells(costs, "Missing traffic data")).toHaveText([
    "0.0",
    "18.8",
  ]);
  await expect(replay.getCells(costs, "Road warnings")).toHaveText([
    "175.0",
    "0.0",
  ]);

  await expect(results).toContainText(
    "a lower cost does not make a route safe",
  );
});

test("keeps the shortest route before the warning", async ({ replay }) => {
  const { results, timeline } = replay;

  await replay.press("Before the warning");
  await expect(timeline).toContainText("Hour 22 / 48");
  await expect(results).toContainText("The shortest route stays");
  await expect(results).toContainText("0.0%");

  await replay.press("First warning");
  await expect(timeline).toContainText("Hour 23 / 48");
  await expect(results).toContainText("Another route is recommended");
});

test("explains the second example with traffic estimates", async ({
  replay,
}) => {
  const { results, estimates } = replay;
  await replay.chooseExample("Ocean Parkway");

  await expect(results).toContainText("1.9%");
  await expect(results).toContainText(
    "Its traffic penalty is 2.5 instead of 30.0 eq. m.",
  );
  await expect(estimates).toContainText("600");
  await expect(estimates).toContainText("40");
  await expect(estimates).toContainText("not measured during the storm");
});

test("shows the same hour everywhere", async ({ replay }) => {
  const { results, timeline, estimates } = replay;
  await replay.goToHour(30);

  await expect(timeline).toContainText("Hour 30 / 48");
  await expect(timeline).toContainText("Sep 2, 2021, 5:00 AM EDT");
  await expect(results).toContainText("Hurricane Ida · hour 30 of 48");
  await expect(estimates).toContainText("Estimates for 5 AM – 6 AM");

  await replay.openTab("Evidence");
  await expect(results).toContainText("The newest 200 of 300 reports.");
});

test("plays to the last hour and stops there", async ({ page, replay }) => {
  await replay.goToHour(46);
  await replay.press("Play replay");
  await expect(
    page.getByRole("button", { name: "Pause replay" }),
  ).toBeVisible();

  await expect(replay.timeline).toContainText("Hour 48 / 48");
  await expect(page.getByRole("button", { name: "Play replay" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next hour" })).toBeDisabled();
});

test("leads from a road warning to its unverified report", async ({
  page,
  replay,
}) => {
  const { results } = replay;
  await replay.press("See the unverified report");

  const linked = results.getByRole("list", {
    name: "Reports linked to these routes",
  });
  await linked.getByRole("button", { name: "Street Condition" }).click();

  await expect(
    results.getByRole("heading", { name: "Street Condition" }),
  ).toBeFocused();
  await expect(results).toContainText("Road-blockage-rule match · Unverified");
  await expect(results).toContainText(
    "A report or a rule match does not confirm a hazard or a closed road.",
  );

  await page.getByText("Safety rule evidence").click();
  await expect(results).toContainText("S311-09");

  await replay.press("All reports");
  await expect(linked).toBeVisible();
});

test("loads more reports on request", async ({ replay }) => {
  const { results } = replay;
  await replay.openTab("Evidence");
  await expect(results).toContainText("The newest 200 of 230 reports.");

  await replay.press("Load more reports");
  await expect(results).toContainText("The newest 230 of 230 reports.");
  await expect(
    results.getByRole("list", { name: "Newest reports" }).getByRole("listitem"),
  ).toHaveCount(230);
});

test("compares all 48 hours in one chart", async ({ page, replay }) => {
  await replay.openTab("Replay trend");
  await replay.press("Compare all hours");
  await expect(replay.results).not.toContainText("of 48 hours compared", {
    timeout: 20_000,
  });

  await page.getByText("Show the numbers as a table").click();
  const rows = replay.results.getByRole("row");
  await expect(rows).toHaveCount(49); // with the row of the headings
  await expect(rows.nth(22)).toHaveText(/22\s*100\.0\s*100\.0\s*0\.0%/);
  await expect(rows.nth(23)).toHaveText(/23\s*275\.0\s*143\.8\s*47\.7%/);
});

test("keeps all compared hours when other routes and pages are opened", async ({
  page,
  backend,
  replay,
}) => {
  const examples = ["Church Avenue", "Ocean Parkway"];
  const countComparisons = () =>
    backend.requests.filter((name) => name.startsWith("/routes")).length;

  await replay.openTab("Replay trend");
  for (const example of examples) {
    await replay.chooseExample(example);
    await replay.press("Compare all hours");
    await expect(replay.results).not.toContainText("of 48 hours compared", {
      timeout: 20_000,
    });
  }
  expect(countComparisons()).toBe(2 * 48);

  await replay.leaveAndReturn();

  // With the real backend this takes minutes, so a presentation must not need it twice.
  await page.getByText("Show the numbers as a table").click();
  for (const example of examples) {
    await replay.chooseExample(example);
    await expect(replay.results.getByRole("row")).toHaveCount(49);
  }
  expect(countComparisons()).toBe(2 * 48);
});

test("draws both routes, and the layers turn them off", async ({
  page,
  replay,
}) => {
  await replay.press("Show on map");
  await expect(replay.routeLines).not.toHaveCount(0);

  await replay.press("Map layers");
  const layers = page.getByRole("region", { name: "Map layers" });
  await layers.getByLabel("Route comparison").uncheck();
  await expect(replay.routeLines).toHaveCount(0);

  await expect(layers.getByLabel("Rainfall")).toBeDisabled();
  await expect(layers).toContainText("Not available yet");
});

test("draws the recommended route in front of the shortest one", async ({
  page,
  replay,
}) => {
  await replay.press("Show on map");
  // Hour 23 is already loaded now. Its lines must not change when it is opened again.
  await replay.press("Before the warning");
  await expect(replay.results).toContainText("The shortest route stays");
  await replay.press("First warning");
  await expect(replay.results).toContainText("47.7%");

  // Both routes leave A on the same street, in the direction of the height of B.
  const [a, b] = await Promise.all(["A", "B"].map(findPin));
  const middle = a.y + (b.y - a.y) * 0.25;
  for (const offset of [0, 3, 6, 9, 12]) {
    await page.mouse.move(a.x, middle + offset);
    await expect(page.getByRole("tooltip")).toContainText("Recommended route");
  }

  async function findPin(letter: string) {
    const pin = replay.map.getByText(letter, { exact: true });
    const { x, y, width, height } = (await pin.boundingBox())!;
    return { x: x + width / 2, y: y + height / 2 };
  }
});

test("says so when there is no way between two points", async ({
  backend,
  replay,
}) => {
  backend.routeExists = false;
  await replay.goToHour(10);

  await expect(replay.results).toContainText(
    "There is no route between these two points.",
  );
});

test("fills the screen and comes back", async ({ page, browserName }) => {
  test.skip(
    browserName !== "chromium",
    "Without a window, only Chromium can fill the screen.",
  );

  await page.getByRole("button", { name: "Fullscreen" }).click();
  await page.getByRole("button", { name: "Leave fullscreen" }).click();
  await expect(page.getByRole("button", { name: "Fullscreen" })).toBeVisible();
});
