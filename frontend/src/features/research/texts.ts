import type { Evaluations } from "@/services/evaluations/schema";
import {
  getCoverageGoal,
  getTestResults,
  type Improvement,
  type Interval,
  MAIN_TEST,
  meetsGoal,
} from "./evaluation";

/** For example 12345 becomes "12,345". */
export function formatCount(value: number) {
  return value.toLocaleString("en-US");
}

function getDirection(change: number) {
  return change < 0 ? "higher" : "lower";
}

/** For example "5.0 lower (25.0%)", or "2.0 higher (10.0%)" if LightGBM is worse. */
export function describeImprovement({ amount, percent }: Improvement) {
  const [change, share] = [amount, percent].map((value) =>
    Math.abs(value).toFixed(1),
  );
  return `${change} ${getDirection(amount)} (${share}%)`;
}

/** For example "2.0 to 8.0 lower", or "1.5 higher to 4.0 lower" around zero. */
export function describeInterval([lowest, highest]: Interval, unit?: string) {
  // The smaller change comes first in both directions, as in "1.0 to 3.0 higher".
  const ends =
    lowest < 0 && highest < 0 ? [highest, lowest] : [lowest, highest];
  const [first, last] = ends.map(getDirection);
  const [small, large] = ends.map((end) => Math.abs(end).toFixed(1));

  const start = first === last ? small : `${small} ${first}`;
  return [start, "to", large, unit, last].filter(Boolean).join(" ");
}

export interface Limit {
  topic: string;
  text: string;
}

/**
 * The limits that belong next to the main figure. They are read from the results, so a
 * limit disappears from the page when a better model removes it.
 */
export function findLimits(evaluations: Evaluations): Limit[] {
  const tests = getTestResults(evaluations);
  const goal = getCoverageGoal(evaluations);
  const limits: Limit[] = [];

  const main = tests.find(({ id }) => id === MAIN_TEST);
  if (main && main.coverage !== null && !meetsGoal(main.coverage, goal)) {
    const width = main.coverage < goal.lowest ? "narrow" : "wide";
    limits.push({
      topic: main.name,
      text: `${main.coverage.toFixed(1)}% of the measured values lie inside the ${goal.target}% prediction interval. The agreed range is ${goal.lowest}% to ${goal.highest}%, so the interval is too ${width}.`,
    });
  }

  for (const { name, errors, improvement } of tests) {
    if (!improvement || improvement.percent >= 0) continue;
    const [, baseline, model] = errors.map((error) => error?.toFixed(1));
    const change = Math.abs(improvement.percent).toFixed(1);
    limits.push({
      topic: name,
      text: `the error of LightGBM is ${change}% higher than that of the road-scaled baseline (${model} against ${baseline} ${evaluations.unit}).`,
    });
  }

  const served = tests.find(({ id }) => id === evaluations.served_scenario);
  if (main && served && served !== main) {
    limits.push({
      topic: "Traffic on the map",
      text: `every test trains its own model. The map uses the one from “${served.name}”, not the one from “${main.name}”.`,
    });
  }

  return limits;
}
