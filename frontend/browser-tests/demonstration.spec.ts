import { expect, test } from "@playwright/test";
import { expectBackend, takePicture } from "./support/rehearsal";
import { ReplayPage } from "./support/replay-page";

/**
 * A rehearsal of the demonstration with the real backend and the private Ida data, which
 * all other browser tests do without. The expected numbers are the results that the team
 * checked and approved on 2026-12-30.
 *
 * The report shows a picture of every step: npx playwright show-report
 */

test.beforeEach(({ request }) => expectBackend(request));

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

/** The time of a replay hour in New York, for example "10 PM" for hour 23. */
function getTime(hour: number, options: Intl.DateTimeFormatOptions) {
  // Hour 1 begins at midnight in New York, which is 4:00 in UTC.
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "America/New_York",
  }).format(Date.UTC(2021, 8, 1, 3 + hour));
}

test("after the preparation nothing loads again, and every panel shows the same hour", async ({
  page,
}) => {
  test.setTimeout(12 * 60_000); // The backend compares 96 hours, about 2 seconds each.
  const replay = new ReplayPage(page);
  const { results, timeline, estimates } = replay;
  const examples = ["Church Avenue", "Ocean Parkway"];
  let comparisons = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/routes")) comparisons += 1;
  });
  await replay.open();
  await replay.openTab("Replay trend");

  for (const example of examples) {
    await test.step(`${example}: compare all hours`, async () => {
      await replay.chooseExample(example);
      await replay.press("Compare all hours");
      await expect(results).not.toContainText("of 48 hours compared", {
        timeout: 5 * 60_000,
      });
      await takePicture(page, `${example}, the chart of all hours`);
    });
  }

  const askedOnce = 2 * 48; // Both examples, every hour.
  expect(comparisons).toBe(askedOnce);
  await replay.leaveAndReturn();

  for (const example of examples) {
    await replay.chooseExample(example);
    for (const hour of [1, 22, 23, 24, 48]) {
      await test.step(`${example}, hour ${hour}`, async () => {
        await replay.goToHour(hour);
        const time = getTime(hour, { hour: "numeric" });
        const day = getTime(hour, { month: "short", day: "numeric" });
        const title = `Hour ${hour} · ${day} · ${time}`;

        await expect(timeline).toContainText(`Hour ${hour} / 48`);
        await expect(results).toContainText(`hour ${hour} of 48`);
        await expect(estimates).toContainText(`Estimates for ${time} – `);

        await replay.openTab("Comparison");
        const read = (row: string) =>
          replay.getCells("Route comparison", row).allInnerTexts();
        const costs = await read("Modeled cost");
        const [coverage] = await read("Traffic coverage");
        const [linkedReports] = await read("Linked reports");
        await expect(estimates).toContainText(
          coverage === "0%" ? "None for these streets" : `${coverage} covered`,
        );

        await replay.openTab("Replay trend");
        await expect(results).toContainText(title);
        await expect(results.getByRole("definition")).toHaveText(costs);

        await replay.openTab("Evidence");
        await expect(results).toContainText(title);
        const linked = results.getByRole("list", {
          name: "Reports linked to these routes",
        });
        await expect(linked.getByRole("listitem")).toHaveCount(
          Number(linkedReports),
        );
      });
    }
  }
  expect(comparisons).toBe(askedOnce);
});
