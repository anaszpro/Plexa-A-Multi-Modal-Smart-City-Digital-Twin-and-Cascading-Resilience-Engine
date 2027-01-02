import { expect, test } from "./support/test";

/** Every page opens, and the menu and the buttons lead to the right place. */

const PAGES = [
  {
    address: "/",
    title: "PLEXA | Urban Resilience Intelligence",
    heading: "Platform Overview",
    menuItem: "Overview",
  },
  {
    address: "/route-intelligence",
    title: "Route Intelligence | PLEXA",
    heading: "Route Intelligence",
    menuItem: "Route Intelligence",
  },
  {
    address: "/route-intelligence/ida",
    title: "Hurricane Ida replay | PLEXA",
    heading: "Hurricane Ida replay",
    menuItem: "Route Intelligence",
  },
  {
    address: "/research",
    title: "Research & Evaluation | PLEXA",
    heading: "Research & Evaluation",
    menuItem: "Research & Evaluation",
  },
];

for (const { address, title, heading, menuItem } of PAGES) {
  test(`${address} opens with its title and menu item`, async ({ page }) => {
    await page.goto(address);

    await expect(page).toHaveTitle(title);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(
      page.getByRole("navigation").locator("[aria-current=page]"),
    ).toHaveText(menuItem);
  });
}

test("the menu changes the page, and Back returns", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Main navigation" });

  await menu.getByRole("link", { name: "Research & Evaluation" }).click();
  await expect(page).toHaveURL("/research");
  await menu.getByRole("link", { name: "Route Intelligence" }).click();
  await expect(page).toHaveURL("/route-intelligence");

  await page.goBack();
  await expect(page).toHaveTitle("Research & Evaluation | PLEXA");
  await page.getByRole("link", { name: "PLEXA", exact: true }).click();
  await expect(page).toHaveTitle("PLEXA | Urban Resilience Intelligence");
});

const OVERVIEW_LINKS = [
  ["Open city intelligence workspace", "/route-intelligence"],
  ["Open workspace", "/route-intelligence"],
  ["View model evidence", "/research"],
  ["Launch replay", "/route-intelligence/ida"],
];

for (const [link, address] of OVERVIEW_LINKS) {
  test(`“${link}” on the Overview leads to ${address}`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: link }).click();
    await expect(page).toHaveURL(address);
  });
}

test("the old address of the replay still works", async ({ page }) => {
  await page.goto("/ida");
  await expect(page).toHaveURL("/route-intelligence/ida");
});

test("an unknown address leads back to the Overview", async ({ page }) => {
  const answer = await page.goto("/no-such-page");
  expect(answer?.status()).toBe(404);

  await page.getByRole("link", { name: "Go to the overview" }).click();
  await expect(page).toHaveURL("/");
});

test("Research & Evaluation shows no figures without the backend", async ({
  page,
}) => {
  await page.goto("/research");

  const content = page.getByRole("main");
  await expect(content).toContainText(
    "Evaluation results are not connected yet",
  );
  await expect(content).not.toContainText(/\d/);
});
