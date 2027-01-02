import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./support/test";

/**
 * Can everybody use the pages? axe-core checks contrast, names, labels and roles against
 * the international rules (WCAG 2.1, level AA). The other tests use only the keyboard.
 */
async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  const found = violations.flatMap(({ help, nodes }) =>
    nodes.map(({ target }) => `${help}: ${target.join(" ")}`),
  );
  expect(found).toEqual([]);
}

for (const address of ["/", "/route-intelligence"]) {
  test(`${address} follows the rules`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1 })).toBeAttached();
    await expectAccessible(page);
  });
}

test("the evaluation results follow the rules", async ({ page }) => {
  await page.goto("/research");
  await expect(page.getByRole("table")).toBeVisible();
  await expectAccessible(page);
});

test("the page without evaluation results follows the rules", async ({
  page,
  backend,
}) => {
  backend.fail("/evaluations", 404);
  await page.goto("/research");
  await expect(page.getByRole("main")).toContainText("not connected yet");
  await expectAccessible(page);
});

test("the tab “Comparison” follows the rules", async ({ page, replay }) => {
  await replay.open();
  await expect(replay.results).toContainText("47.7%");
  await expectAccessible(page);
});

test("the tab “Replay trend” follows the rules", async ({ page, replay }) => {
  await replay.open();
  await expect(replay.results).toContainText("47.7%");
  await replay.openTab("Replay trend");
  await page.getByText("Show the numbers as a table").click();
  await expectAccessible(page);
});

test("the tab “Evidence” follows the rules", async ({ page, replay }) => {
  await replay.open();
  await replay.openTab("Evidence");
  await expect(replay.results).toContainText("The newest 200 of 230 reports.");
  await expectAccessible(page);
});

test("an open report and the map layers follow the rules", async ({
  page,
  replay,
}) => {
  await replay.open();
  await replay.press("See the unverified report");
  await replay.press("Street Condition");
  await page.getByText("Source and time evidence").click();
  await replay.press("Map layers");
  await expectAccessible(page);
});

test("the first Tab key offers a way past the header", async ({
  page,
  browserName,
}) => {
  test.skip(
    browserName === "webkit",
    "Safari reaches links with Tab only after a change in its settings.",
  );
  await page.goto("/");
  await page.keyboard.press("Tab");

  const link = page.getByRole("link", { name: "Skip to main content" });
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("the arrow keys move through the tabs and the hours", async ({
  page,
  replay,
}) => {
  const { results, timeline } = replay;
  await replay.open();
  await expect(results).toContainText("47.7%");

  await results.getByRole("tab", { name: "Comparison" }).press("ArrowRight");
  const trend = results.getByRole("tab", { name: "Replay trend" });
  await expect(trend).toBeFocused();
  await expect(trend).toHaveAttribute("aria-selected", "true");

  const chart = results.getByRole("slider", {
    name: "Replay hour in the cost chart",
  });
  await chart.press("ArrowLeft");
  await expect(timeline).toContainText("Hour 22 / 48");
  await expect(chart).toHaveAttribute(
    "aria-valuetext",
    "Sep 1 · 9 PM. Shortest 100.0, recommended 100.0 equivalent metres",
  );
  await expect(page.getByRole("main")).toContainText("Shortest route");
});

test("Escape closes a popup and returns to its button", async ({
  page,
  replay,
}) => {
  await replay.open();
  const button = page.getByRole("button", { name: "Map layers" });
  const popup = page.getByRole("region", { name: "Map layers" });

  await button.press("Enter");
  await expect(popup.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await expect(button).toBeFocused();
});

test("the Overview stands still for people who prefer less motion", async ({
  page,
}) => {
  const countMovements = () =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(({ playState }) => playState === "running").length,
    );

  await page.goto("/");
  await expect.poll(countMovements).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(countMovements).toBe(0);
});
