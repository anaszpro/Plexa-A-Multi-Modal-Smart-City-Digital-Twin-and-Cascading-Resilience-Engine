import type { Page } from "@playwright/test";
import { expect, test } from "./support/test";

/** From a small phone to a large screen: everything fits, and nothing covers something else. */

const SIZES = [
  [320, 640],
  [390, 844],
  [768, 1024],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
];

// The team agreed on this minimum for secondary text.
const SMALLEST_TEXT_PX = 11;

for (const [width, height] of SIZES) {
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: width < 1000 });

    test("every page fits", async ({ page }) => {
      for (const address of ["/", "/route-intelligence", "/research"]) {
        await page.goto(address);
        await expectReadablePage(page);
      }
    });

    test("the panels of the replay stand next to each other", async ({
      page,
      replay,
    }) => {
      await replay.open();
      await expect(replay.results).toContainText("47.7%");
      const parts = {
        "Route planner": replay.planner,
        "Climate & mobility": replay.estimates,
        Timeline: replay.timeline,
        Results: replay.results,
        "Map controls": page.getByRole("group", { name: "Map controls" }),
        "Map legend": page.getByRole("list", { name: "Map legend" }),
      };

      for (const tab of ["Comparison", "Replay trend", "Evidence"] as const) {
        await replay.openTab(tab);
        await expectReadablePage(page);

        const boxes: Box[] = [];
        for (const [name, part] of Object.entries(parts)) {
          // Phones leave the legend out.
          const box = (await part.isVisible()) && (await part.boundingBox());
          if (box) boxes.push({ name, ...box });
        }
        expect(boxes.length).toBeGreaterThanOrEqual(5);
        expect(findOverlaps(boxes), `tab “${tab}”`).toEqual([]);
      }
    });
  });
}

/** Nothing sticks out to the right, and no text is too small. */
async function expectReadablePage(page: Page) {
  const tooWide = () => {
    const { scrollWidth, clientWidth } = document.documentElement;
    return scrollWidth - clientWidth;
  };
  expect(await page.evaluate(tooWide), "pixels too wide").toBe(0);

  const smallTexts = await page.evaluate((smallest) => {
    const found = [];
    const texts = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (texts.nextNode()) {
      const text = texts.currentNode.textContent?.trim();
      const element = texts.currentNode.parentElement;
      if (!text || !element?.checkVisibility()) continue;
      const size = parseFloat(getComputedStyle(element).fontSize);
      if (size < smallest) found.push(`${text} (${size}px)`);
    }
    return found;
  }, SMALLEST_TEXT_PX);
  expect(smallTexts).toEqual([]);
}

interface Box {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

function findOverlaps(boxes: Box[]) {
  return boxes.flatMap((a, index) =>
    boxes
      .slice(index + 1)
      .filter(
        (b) =>
          a.x < b.x + b.width &&
          b.x < a.x + a.width &&
          a.y < b.y + b.height &&
          b.y < a.y + a.height,
      )
      .map((b) => `${a.name} and ${b.name}`),
  );
}
