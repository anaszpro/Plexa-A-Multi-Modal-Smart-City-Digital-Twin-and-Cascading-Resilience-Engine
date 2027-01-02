import { expect, test } from "./support/test";

/** Choosing the two ends of a route on the map, instead of taking a prepared example. */

const IN_BROOKLYN = { x: 660, y: 370 };
const IN_QUEENS = { x: 780, y: 330 };

test("two clicks on the map make a route that the replay can compare", async ({
  page,
  replay,
}) => {
  const { planner, map, results } = replay;
  await replay.open("/route-intelligence");

  await planner.getByRole("button", { name: /^Start point/ }).click();
  await expect(
    page.getByText("Click a road on the map for your start point."),
  ).toBeVisible();
  await map.click({ position: IN_BROOKLYN });

  // After the first point, the planner asks for the other one by itself.
  await expect(
    page.getByText("Click a road on the map for your destination."),
  ).toBeVisible();
  await map.click({ position: IN_QUEENS });

  const chosenPoints = planner.getByText("Nearest road · 12 m away");
  const compare = planner.getByRole("button", { name: "Compare routes" });
  await expect(chosenPoints).toHaveCount(2);
  await expect(compare).toBeDisabled(); // costs belong to a scenario

  await planner.getByRole("link", { name: /Start Hurricane Ida/ }).click();
  await expect(chosenPoints).toHaveCount(2);
  await compare.click();
  await expect(results).toContainText("The shortest route stays");
});

test("refuses a spot that is too far away from a road", async ({
  page,
  backend,
  replay,
}) => {
  const { planner, map } = replay;
  const problem = page.getByRole("main").getByRole("alert");
  await replay.open("/route-intelligence");
  await planner.getByRole("button", { name: /^Start point/ }).click();

  backend.metresToRoad = 251;
  await map.click({ position: IN_QUEENS });
  await expect(problem).toContainText("There is no road within 250 m");

  backend.metresToRoad = 250;
  await map.click({ position: IN_BROOKLYN });
  await expect(planner).toContainText("Nearest road · 250 m away");
  await expect(problem).toBeHidden();
});

test("works with the keyboard alone", async ({ page, replay }) => {
  const { planner, map, results } = replay;
  await replay.open();
  await expect(results).toContainText("47.7%");

  await planner.getByRole("button", { name: /^Start point/ }).press("Enter");
  await expect(map).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(planner).toContainText("Nearest road · 12 m away");

  // The next step has the focus already.
  await expect(
    planner.getByRole("button", { name: "Compare routes" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(results).toContainText("The shortest route stays");
});

test("takes another road point near the click", async ({ page, replay }) => {
  const { planner, map } = replay;
  await replay.open();
  await planner.getByRole("button", { name: /^Start point/ }).click();
  await map.click({ position: IN_BROOKLYN });

  await page.getByText("Adjust road points").click();
  await planner
    .getByRole("combobox", { name: "Start" })
    .selectOption("Option 2 · 48.0 m away");
  await expect(planner).toContainText("Nearest road · 48 m away");
});

test("starts again after Clear, and stops picking with Escape", async ({
  page,
  replay,
}) => {
  const { planner, map } = replay;
  const start = planner.getByRole("button", { name: /^Start point/ });
  await replay.open();
  await start.click();
  await map.click({ position: IN_BROOKLYN });
  await expect(planner).toContainText("Nearest road · 12 m away");

  await planner.getByRole("button", { name: "Clear" }).click();
  await expect(planner.getByText("Choose on map")).toHaveCount(2);
  await expect(start).toBeFocused();

  await start.press("Enter");
  await expect(start).toContainText("Click a road…");
  await page.keyboard.press("Escape");
  await expect(start).toContainText("Choose on map");
});
