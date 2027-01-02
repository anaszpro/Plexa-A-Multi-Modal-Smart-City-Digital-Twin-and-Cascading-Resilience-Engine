import type { Page } from "@playwright/test";
import { expect, test } from "./support/test";
import type { Problem } from "./support/stand-in-backend";

/** The page Research & Evaluation shows what the backend says, and nothing of its own. */

const ADDRESS = "/research";
const NOT_CONNECTED = "Evaluation results are not connected yet";

function findPanel(page: Page, name: string) {
  return page.getByRole("region", { name });
}

test("the main figure comes with everything that belongs to it", async ({
  page,
}) => {
  await page.goto(ADDRESS);
  const finding = findPanel(page, "Can PLEXA estimate traffic on roads");

  await expect(finding).toContainText("25.0%Lower MAE on unseen roads");
  await expect(finding).toContainText(
    "15.0 vs 20.0 vehicles per hour, compared with the road-scaled baseline. This is a change in error, not an accuracy score.",
  );
  await expect(finding.getByRole("definition")).toHaveText([
    "20 street segments with 2,000 hourly counts",
    "2.0 to 8.0 vehicles per hour lower",
    "made_up_v0",
    "Not this one, but the one from “Later years”",
  ]);
});

test("the main figure never speaks for the map, even without a name for its model", async ({
  page,
  backend,
}) => {
  backend.evaluations.served_scenario = null;
  await page.goto(ADDRESS);

  const finding = findPanel(page, "Can PLEXA estimate traffic on roads");
  await expect(finding.getByRole("definition").last()).toHaveText(
    "Not named in these results",
  );
  await expect(page.getByRole("main")).toContainText(
    "So the result on unseen roads must not be read as the quality of the map.",
  );
});

test("the limits stand on the same page", async ({ page }) => {
  await page.goto(ADDRESS);
  const limits = page.getByRole("complementary", {
    name: "Important limitations",
  });

  await expect(limits.getByRole("listitem")).toHaveText([
    /^Unseen roads: 60\.0% of the measured values .* so the interval is too narrow\.$/,
    /^Later years: the error of LightGBM is 10\.0% higher/,
    /^Traffic on the map: .* The map uses the one from “Later years”/,
    "These tests do not show how a deployed system would perform.",
  ]);
});

test("a model that is worse is not called better", async ({
  page,
  backend,
}) => {
  for (const row of backend.evaluations.paired_comparison) {
    row.mae_reduction_percent = -12;
  }
  await page.goto(ADDRESS);
  await expect(findPanel(page, "Can PLEXA estimate")).toContainText(
    "12.0%Higher MAE on unseen roads",
  );
});

test("the bars are as long as the numbers say", async ({ page }) => {
  await page.goto(ADDRESS);

  const errors = findPanel(page, "Traffic estimate error");
  const getErrorBar = async (model: string, value: string) => {
    const row = errors
      .getByRole("listitem")
      .filter({ has: page.getByRole("heading", { name: "Unseen roads" }) })
      .getByRole("listitem")
      .filter({ hasText: model });
    await expect(row).toHaveText(`${model}:${value}`);
    return (await row.locator("i").boundingBox())?.width ?? 0;
  };
  const longest = await getErrorBar("Global baseline", "40.0");
  const model = await getErrorBar("LightGBM", "15.0");
  expect(longest).toBeGreaterThan(100);
  expect(model / longest).toBeCloseTo(15 / 40, 1);

  const coverage = findPanel(page, "Prediction interval reliability")
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "Later years" }) });
  await expect(coverage).toHaveText("Later years50.0%");
  const bar = await coverage.locator("i").boundingBox();
  const track = await coverage.locator("div").boundingBox();
  expect((bar?.width ?? 0) / (track?.width ?? 1)).toBeCloseTo(0.5, 2);
});

test("the table shows the exact values, also on a phone", async ({ page }) => {
  await page.goto(ADDRESS);
  const table = page.getByRole("table", { name: "Exact benchmark values" });
  const cells = table
    .getByRole("row", { name: "Unseen roads" })
    .getByRole("cell");

  await expect(cells).toHaveText([
    "20",
    "2,000",
    "40.0000",
    "20.0000",
    "15.0000",
    "5.0 lower (25.0%)",
    "2.0 to 8.0 lower",
  ]);
  const titles = await table.getByRole("columnheader").allTextContents();

  // There, the titles move from the top of the table in front of each value.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(table.getByRole("columnheader")).toHaveCount(0);
  const titlesInFront = await cells.evaluateAll((all) =>
    all.map((cell) => getComputedStyle(cell, "::before").content),
  );
  expect(titlesInFront).toEqual(titles.slice(1).map((title) => `"${title}"`));
});

test("without an address for the results, the page shows no figures", async ({
  page,
  backend,
}) => {
  backend.fail("/evaluations", 404);
  await page.goto(ADDRESS);

  const content = page.getByRole("main");
  await expect(content).toContainText(NOT_CONNECTED);
  await expect(content).not.toContainText(/\d/);

  // A newer backend starts. Whoever comes back to the page then sees the results.
  backend.repair("/evaluations");
  const menu = page.getByRole("navigation", { name: "Main navigation" });
  await menu.getByRole("link", { name: "Overview" }).click();
  await menu.getByRole("link", { name: "Research & Evaluation" }).click();
  await expect(content).toContainText("25.0%Lower MAE on unseen roads");
  await expect(content).not.toContainText(NOT_CONNECTED);
});

const FAILURES: [Problem, string][] = [
  [500, "The PLEXA backend ran into a problem."],
  [
    "unreadable answer",
    "The PLEXA backend sent an answer this page cannot read.",
  ],
];

for (const [problem, explanation] of FAILURES) {
  test(`explains a failed request (${problem}) and tries again`, async ({
    page,
    backend,
  }) => {
    backend.fail("/evaluations", problem);
    await page.goto(ADDRESS);

    const content = page.getByRole("main");
    const message = content.getByRole("alert");
    await expect(message).toContainText(
      `Could not load the evaluation results. ${explanation}`,
    );
    await expect(content).not.toContainText(/\d/);

    backend.repair("/evaluations");
    await message.getByRole("button", { name: "Try again" }).click();
    await expect(content).toContainText("25.0%Lower MAE on unseen roads");
    await expect(message).toBeHidden();
  });
}

test("waits for a backend that is still starting, then shows the results", async ({
  page,
  backend,
}) => {
  backend.fail("/health", "switched off");
  await page.goto(ADDRESS);
  await expect(page.getByRole("main").getByRole("status")).toHaveText(
    "The PLEXA backend is not running, or it is still starting. Trying again…",
  );
  expect(new Set(backend.requests)).toEqual(new Set(["/health"]));

  backend.repair("/health");
  await expect(findPanel(page, "Exact benchmark values")).toBeVisible({
    timeout: 10_000,
  });
});

test("the results need no scenario data", async ({ page, backend }) => {
  backend.missingData = ["Climate Ida extension"];
  await page.goto(ADDRESS);
  await expect(findPanel(page, "Exact benchmark values")).toBeVisible();
});

test("“Back to operations map” leads to the map", async ({ page }) => {
  await page.goto(ADDRESS);
  await page.getByRole("link", { name: "Back to operations map" }).click();
  await expect(page).toHaveURL("/route-intelligence");
});
