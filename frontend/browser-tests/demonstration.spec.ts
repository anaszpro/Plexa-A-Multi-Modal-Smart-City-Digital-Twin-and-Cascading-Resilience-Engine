import { expect, type Page, test } from "@playwright/test";
import { ReplayPage } from "./support/replay-page";

/**
 * A rehearsal of the demonstration with the real backend and the private Ida data, which
 * all other browser tests do without. The expected numbers are the results that the team
 * checked and approved on 2026-12-30.
 *
 * The report shows a picture of every step: npx playwright show-report
 */

test.beforeEach(async ({ request }) => {
  const health = await request.get("/api/v1/health");
  expect(health.ok(), "Is the backend running and ready? See SETUP.md").toBe(
    true,
  );
});

async function takePicture(page: Page, name: string) {
  await page.waitForTimeout(1_500); // The map moves, and the street names arrive.
  await test.info().attach(name, {
    body: await page.screenshot(),
    contentType: "image/png",
  });
}

const CHURCH_AVENUE = [
  {
    hour: 22,
    headline: "The shortest route stays",
    lowerCost: "0.0%",
    distance: ["618.0", "618.0"],
    cost: ["803.4", "803.4"],
    linkedReports: ["0", "0"],
  },
  {
    hour: 23,
    headline: "Another route is recommended",
    lowerCost: "15.9%",
    distance: ["618.0", "632.9"],
    cost: ["978.4", "822.7"],
    linkedReports: ["1", "0"],
  },
  {
    hour: 24,
    headline: "Another route is recommended",
    lowerCost: "28.7%",
    distance: ["618.0", "632.9"],
    cost: ["1,153.4", "822.7"],
    linkedReports: ["4", "0"],
  },
];

test("Church Avenue: another route once the flooding reports arrive", async ({
  page,
}) => {
  const replay = new ReplayPage(page);
  const { results } = replay;
  await replay.open();
  await replay.press("Compare routes");

  for (const expected of CHURCH_AVENUE) {
    await test.step(`hour ${expected.hour}`, async () => {
      await replay.goToHour(expected.hour);
      await expect(results).toContainText(`hour ${expected.hour} of 48`);
      await expect(results).toContainText(expected.headline);
      await expect(results).toContainText(expected.lowerCost);

      const table = "Route comparison";
      await expect(replay.getCells(table, "Distance")).toHaveText(
        expected.distance,
      );
      await expect(replay.getCells(table, "Modeled cost")).toHaveText(
        expected.cost,
      );
      await expect(replay.getCells(table, "Linked reports")).toHaveText(
        expected.linkedReports,
      );
      await takePicture(page, `Church Avenue, hour ${expected.hour}`);
    });
  }

  await replay.openTab("Evidence");
  const linked = results.getByRole("list", {
    name: "Reports linked to these routes",
  });
  await expect(linked.getByRole("listitem")).toHaveCount(4);
  await expect(linked.getByText("Flood-rule match · Unverified")).toHaveCount(
    4,
  );
  await takePicture(page, "Church Avenue, the four unverified reports");
});

test("Ocean Parkway: the traffic estimates decide", async ({ page }) => {
  const replay = new ReplayPage(page);
  const { results, estimates } = replay;
  await replay.open();
  await replay.chooseExample("Ocean Parkway");
  await replay.press("Compare routes");

  await expect(results).toContainText("19.2%");
  const table = "Route comparison";
  await expect(replay.getCells(table, "Distance")).toHaveText([
    "289.9",
    "291.9",
  ]);
  await expect(replay.getCells(table, "Modeled cost")).toHaveText([
    "376.9",
    "304.7",
  ]);
  await expect(replay.getCells(table, "Traffic coverage")).toHaveText([
    "92%",
    "92%",
  ]);
  await expect(estimates).toContainText("653");
  await expect(estimates).toContainText("43");
  await takePicture(page, "Ocean Parkway, hour 23");
});

test("hour 23 has 7,941 reports, and none of them is verified", async ({
  page,
}) => {
  const replay = new ReplayPage(page);
  const { results } = replay;
  await replay.open();
  await expect(results).toContainText("15.9%");
  await replay.openTab("Evidence");

  await expect(results).toContainText(
    "The newest 200 of 7,941 reports. None of them is verified.",
  );
  await expect(results).toContainText("New in the last hour837");
  await takePicture(page, "The reports of hour 23");
});
