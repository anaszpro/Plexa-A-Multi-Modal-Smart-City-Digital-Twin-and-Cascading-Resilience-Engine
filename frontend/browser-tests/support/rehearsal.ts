import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from "@playwright/test";

/** What the rehearsals with the real backend have in common. */

export async function expectBackend(request: APIRequestContext) {
  const health = await request.get("/api/v1/health");
  expect(health.ok(), "Is the backend running and ready? See SETUP.md").toBe(
    true,
  );
}

/** Adds a picture of the page to the report. */
export async function takePicture(page: Page, name: string) {
  await page.waitForTimeout(1_500); // The map moves, and the street names arrive.
  await test.info().attach(name, {
    body: await page.screenshot(),
    contentType: "image/png",
  });
}
