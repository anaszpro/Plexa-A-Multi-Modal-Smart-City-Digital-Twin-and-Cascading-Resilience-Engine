import { getCostReduction, hasRoadWarning } from "@/services/routes/costs";
import type { RouteResponse } from "@/services/routes/schema";

/** The costs of both routes in one hour of the replay. */
export interface HourCosts {
  shortest: number;
  recommended: number;
  /** How much lower the recommended cost is, in percent. */
  reduction: number;
  warning: boolean;
}

/** Null if this hour was not compared yet, or if there is no route. */
export function getHourCosts(answer: RouteResponse | null): HourCosts | null {
  if (!answer?.route_found) return null;
  return {
    shortest: answer.routes.shortest.routing_cost_m,
    recommended: answer.routes.recommended.routing_cost_m,
    reduction: getCostReduction(answer),
    warning: hasRoadWarning(answer),
  };
}

/**
 * The lines of the cost chart, from the lowest to the highest: round numbers with a little
 * space around the values. The chart does not start at 0, so it always shows these numbers.
 */
export function getCostLines(values: number[]) {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);

  // If the cost never changes, the chart shows the surrounding 10%.
  const range = Math.max(highest - lowest, highest * 0.1, 1);
  const power = 10 ** Math.floor(Math.log10(range / 3));
  const factor = [1, 2, 5, 10].find((each) => each * power >= range / 3) ?? 10;
  const step = factor * power;

  const first = Math.floor(lowest / step - 0.1);
  const last = Math.ceil(highest / step + 0.1);
  return Array.from(
    { length: last - first + 1 },
    (_, index) => (first + index) * step,
  );
}

/**
 * An SVG path with one step per hour. Every hour is 1 unit wide. Hours without a value
 * leave a gap, so the chart never guesses.
 */
export function getStepPath(heights: (number | null)[]) {
  return heights
    .map((height, index) => {
      if (height === null) return "";
      const previous = heights[index - 1] ?? null;
      const start = previous === null ? `M${index} ${height}` : `V${height}`;
      return `${start}H${index + 1}`;
    })
    .join("");
}
