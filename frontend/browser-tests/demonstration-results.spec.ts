import { expect, test } from "@playwright/test";
import {
  describeImprovement,
  describeInterval,
  formatCount,
} from "@/features/research/texts";
import type { Evaluations } from "@/services/evaluations/schema";
import { expectBackend, takePicture } from "./support/rehearsal";

/**
 * Compares the page Research & Evaluation with the answer of the real backend: every value,
 * interval, test, limit and the model version. Nothing has to be changed here once the
 * backend has the address. Until then, the test makes sure that the page shows no figures.
 */

const TESTS = [
  ["within_road", "Held-out days"],
  ["unseen_roads", "Unseen roads"],
  ["time", "Later years"],
  ["season_transfer", "Season transfer"],
];

const MODELS = [
  ["B1_global", "Global baseline"],
  ["B2_road_scaled", "Road-scaled baseline"],
  ["B3_gradient_boosted", "LightGBM"],
];

test.beforeEach(({ request }) => expectBackend(request));

test("Research & Evaluation shows exactly what the backend says", async ({
  page,
  request,
}) => {
  const answer = await request.get("/api/v1/evaluations");
  await page.goto("/research");

  if (answer.status() === 404) {
    const content = page.getByRole("main");
    await expect(content).toContainText(
      "Evaluation results are not connected yet",
    );
    await expect(content).not.toContainText(/\d/);
    await takePicture(page, "Research & Evaluation without results");
    return;
  }

  expect(answer.ok(), "The backend could not send the results").toBe(true);
  const evaluations: Evaluations = await answer.json();
  const findPanel = (name: string) => page.getByRole("region", { name });

  for (const [id, name] of TESTS) {
    await test.step(name, async () => {
      const { errors, model, change } = findRows(evaluations, id);
      const coverage = `${(model.coverage_80! * 100).toFixed(1)}%`;

      const row = page
        .getByRole("table", { name: "Exact benchmark values" })
        .getByRole("row", { name });
      await expect(row.getByRole("cell")).toHaveText([
        formatCount(model.n_segments),
        formatCount(model.n_rows),
        ...errors.map((error) => error.toFixed(4)),
        describeImprovement(change),
        describeInterval(change.interval),
      ]);

      const findInChart = (title: string) =>
        findPanel(title)
          .getByRole("listitem")
          .filter({ has: page.getByRole("heading", { name }) });
      await expect(
        findInChart("Traffic estimate error").getByRole("listitem"),
      ).toHaveText(
        MODELS.map(
          ([, title], index) => `${title}:${errors[index].toFixed(1)}`,
        ),
      );
      await expect(findInChart("Prediction interval reliability")).toHaveText(
        name + coverage,
      );
    });
  }

  const { model, change } = findRows(evaluations, "unseen_roads");
  const { unit, model_version, served_scenario, benchmark_checks } =
    evaluations;
  const finding = findPanel("Can PLEXA estimate traffic on roads");
  const limits = page.getByRole("complementary", {
    name: "Important limitations",
  });

  await test.step("the main figure", async () => {
    await expect(finding).toContainText(
      `${Math.abs(change.percent).toFixed(1)}%${change.percent < 0 ? "Higher" : "Lower"} MAE on unseen roads`,
    );
    await expect(finding.getByRole("definition")).toHaveText([
      `${formatCount(model.n_segments)} street segments with ${formatCount(model.n_rows)} hourly counts`,
      describeInterval(change.interval, unit),
      model_version,
      served_scenario === "unseen_roads" ? "This one" : /^Not /,
    ]);
  });

  await test.step("its limits", async () => {
    const { coverage_target, coverage_tolerance } = benchmark_checks;
    const distance = Math.abs(model.coverage_80! - coverage_target);
    await expect(
      limits.getByText("lie inside the 80% prediction interval"),
    ).toHaveCount(distance > coverage_tolerance ? 1 : 0);

    const weakerTests = TESTS.filter(
      ([id]) => findRows(evaluations, id).change.percent < 0,
    );
    await expect(
      limits.getByText("higher than that of the road-scaled baseline"),
    ).toHaveCount(weakerTests.length);

    await expect(limits.getByText("Traffic on the map")).toHaveCount(
      served_scenario === "unseen_roads" ? 0 : 1,
    );
  });
  await takePicture(page, "Research & Evaluation with results");
});

/** The rows of the answer that belong to one test. */
function findRows(
  { all_models_metrics, paired_comparison }: Evaluations,
  id: string,
) {
  const [global, roadScaled, model] = MODELS.map(([baseline]) =>
    all_models_metrics.find(
      (row) => row.scenario === id && row.baseline === baseline,
    ),
  );
  const pair = paired_comparison.find(
    (row) => row.scenario === id && row.reference_baseline === "B2_road_scaled",
  );
  if (!global || !roadScaled || !model || !pair) {
    throw new Error(`The answer of the backend has no complete test "${id}".`);
  }

  return {
    errors: [global.mae, roadScaled.mae, model.mae],
    model,
    change: {
      amount: pair.mae_improvement_b1_minus_b2,
      percent: pair.mae_reduction_percent,
      interval: [pair.ci95_lower!, pair.ci95_upper!] as [number, number],
    },
  };
}
