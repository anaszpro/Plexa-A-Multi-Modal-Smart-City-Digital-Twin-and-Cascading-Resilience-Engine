import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getCoverageGoal,
  getTestResults,
  meetsGoal,
} from "@/features/research/evaluation";
import {
  describeImprovement,
  describeInterval,
  findLimits,
} from "@/features/research/texts";
import type { Evaluations } from "@/services/evaluations/schema";
import { getMadeUpEvaluations } from "../browser-tests/support/made-up-evaluations.ts";

const LIGHTGBM = "B3_gradient_boosted";

function findRow({ all_models_metrics }: Evaluations, test: string) {
  const row = all_models_metrics.find(
    ({ scenario, baseline }) => scenario === test && baseline === LIGHTGBM,
  );
  assert.ok(row);
  return row;
}

describe("the evaluation results", () => {
  it("keep the order of the backend and get readable names", () => {
    const names = getTestResults(getMadeUpEvaluations()).map(
      ({ name }) => name,
    );
    assert.deepEqual(names, [
      "Held-out days",
      "Unseen roads",
      "Later years",
      "Season transfer",
    ]);
  });

  it("take every number from the rows of the same test", () => {
    const [, unseenRoads] = getTestResults(getMadeUpEvaluations());
    assert.deepEqual(unseenRoads, {
      id: "unseen_roads",
      name: "Unseen roads",
      explanation: "Made-up explanation of unseen_roads.",
      streetSegments: 20,
      hourlyCounts: 2000,
      errors: [40, 20, 15],
      coverage: 60,
      // Against the road-scaled baseline, not against the global one.
      improvement: { amount: 5, percent: 25, interval: [2, 8] },
    });
  });

  it("leave out what the backend does not have", () => {
    const evaluations = getMadeUpEvaluations();
    evaluations.all_models_metrics = evaluations.all_models_metrics.filter(
      ({ baseline }) => baseline !== "B1_global",
    );
    evaluations.paired_comparison = [];
    evaluations.tests = {};
    findRow(evaluations, "within_road").coverage_80 = null;

    const [heldOutDays] = getTestResults(evaluations);
    assert.deepEqual(heldOutDays.errors, [null, 20, 10]);
    assert.equal(heldOutDays.explanation, undefined);
    assert.equal(heldOutDays.coverage, null);
    assert.equal(heldOutDays.improvement, null);
  });

  it("show a test that this page does not know yet under its own name", () => {
    const evaluations = getMadeUpEvaluations();
    findRow(evaluations, "time").scenario = "new_test";
    assert.ok(
      getTestResults(evaluations).some(({ name }) => name === "new_test"),
    );
  });
});

describe("the agreed range of the prediction interval", () => {
  const goal = getCoverageGoal(getMadeUpEvaluations());

  it("comes from the backend, without rounding errors", () => {
    assert.deepEqual(goal, { target: 80, lowest: 75, highest: 85 });
  });

  it("includes both ends", () => {
    const results = [74.9, 75, 85, 85.1].map((value) => meetsGoal(value, goal));
    assert.deepEqual(results, [false, true, true, false]);
  });
});

describe("the limits next to the main figure", () => {
  function getLimits(evaluations: Evaluations) {
    return findLimits(evaluations).map(
      ({ topic, text }) => `${topic}: ${text}`,
    );
  }

  it("name the narrow interval, the weaker test and the model of the map", () => {
    assert.deepEqual(getLimits(getMadeUpEvaluations()), [
      "Unseen roads: 60.0% of the measured values lie inside the 80% prediction interval. The agreed range is 75% to 85%, so the interval is too narrow.",
      "Later years: the error of LightGBM is 10.0% higher than that of the road-scaled baseline (22.0 against 20.0 vehicles per hour).",
      "Traffic on the map: every test trains its own model. The map uses the one from “Later years”, not the one from “Unseen roads”.",
    ]);
  });

  it("also notice an interval that is too wide", () => {
    const evaluations = getMadeUpEvaluations();
    findRow(evaluations, "unseen_roads").coverage_80 = 0.95;
    assert.match(getLimits(evaluations)[0], /so the interval is too wide\.$/);
  });

  it("say nothing about the map if the backend does not say it", () => {
    const evaluations = getMadeUpEvaluations();
    evaluations.served_scenario = null;
    assert.ok(
      getLimits(evaluations).every((limit) => !limit.startsWith("Traffic")),
    );
  });

  it("disappear when a better model removes them", () => {
    const evaluations = getMadeUpEvaluations();
    findRow(evaluations, "unseen_roads").coverage_80 = 0.8;
    for (const row of evaluations.paired_comparison) {
      row.mae_reduction_percent = 5;
    }
    evaluations.served_scenario = "unseen_roads";
    assert.deepEqual(getLimits(evaluations), []);
  });
});

describe("the sentences about a change", () => {
  it("say whether the error is lower or higher", () => {
    const interval = null;
    assert.equal(
      describeImprovement({ amount: 5, percent: 25, interval }),
      "5.0 lower (25.0%)",
    );
    assert.equal(
      describeImprovement({ amount: -2, percent: -10, interval }),
      "2.0 higher (10.0%)",
    );
  });

  it("start a confidence interval with the smaller change", () => {
    assert.equal(describeInterval([2, 8]), "2.0 to 8.0 lower");
    assert.equal(describeInterval([-3, -1]), "1.0 to 3.0 higher");
    assert.equal(
      describeInterval([2, 8], "vehicles per hour"),
      "2.0 to 8.0 vehicles per hour lower",
    );
  });

  it("name both directions when the interval includes zero", () => {
    assert.equal(describeInterval([-1.5, 4]), "1.5 higher to 4.0 lower");
  });
});
