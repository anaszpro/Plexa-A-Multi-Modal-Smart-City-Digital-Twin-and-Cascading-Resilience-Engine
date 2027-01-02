import type { Locator, Page } from "@playwright/test";

/** The parts of Route Intelligence, found by the names that users and screen readers get. */
export class ReplayPage {
  readonly planner: Locator;
  readonly estimates: Locator;
  readonly timeline: Locator;
  readonly results: Locator;
  readonly map: Locator;
  /** The lines of both routes on the map. */
  readonly routeLines: Locator;

  constructor(private readonly page: Page) {
    const findPanel = (name: string) => page.getByRole("region", { name });

    this.planner = findPanel("Route planner");
    this.estimates = findPanel("Climate & mobility");
    this.timeline = findPanel("Historical replay of Hurricane Ida");
    this.results = findPanel("Route Intelligence");
    this.map = page.getByRole("region", {
      name: /^(Map of New York City|Choose a road point)/,
    });
    this.routeLines = page.locator(
      ".leaflet-shortest-route-pane path, .leaflet-recommended-route-pane path",
    );
  }

  /** Opens the page and waits until it reacts to clicks. */
  async open(address = "/route-intelligence/ida") {
    // The buttons are visible before React runs. React then asks for the map first.
    const reactRuns = this.page.waitForRequest("**/data/nyc-map.json");
    await this.page.goto(address);
    await reactRuns;
  }

  /** Opens every page of the menu, and then the replay again. */
  async leaveAndReturn() {
    const menu = this.page.getByRole("navigation", { name: "Main navigation" });
    for (const [name, address] of [
      ["Overview", "/"],
      ["Research & Evaluation", "/research"],
      ["Route Intelligence", "/route-intelligence"],
    ]) {
      await menu.getByRole("link", { name }).click();
      await this.page.waitForURL(address);
    }
    await this.page
      .getByRole("link", { name: "Start Hurricane Ida replay" })
      .click();
    await this.page.waitForURL("/route-intelligence/ida");
  }

  async press(button: string) {
    await this.page.getByRole("button", { name: button }).click();
  }

  async chooseExample(name: string) {
    const list = this.planner.getByRole("combobox", { name: "Route" });
    await list.selectOption(name);
  }

  async goToHour(hour: number) {
    await this.timeline.getByRole("slider").fill(String(hour));
  }

  async openTab(name: "Comparison" | "Replay trend" | "Evidence") {
    await this.results.getByRole("tab", { name }).click();
  }

  /** The cells of one row in a table of the results, for example ["275.0", "143.8"]. */
  getCells(table: string, row: string) {
    return this.results
      .getByRole("table", { name: table, exact: true })
      .getByRole("row", { name: row })
      .getByRole("cell");
  }
}
