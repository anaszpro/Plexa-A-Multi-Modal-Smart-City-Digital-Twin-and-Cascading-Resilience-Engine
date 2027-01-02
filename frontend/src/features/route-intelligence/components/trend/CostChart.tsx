import { type HourCosts, getCostLines, getStepPath } from "../../cost-history";
import styles from "./CostChart.module.css";

interface CostChartProps {
  /** One entry per hour. Null for the hours that were not compared yet. */
  costs: (HourCosts | null)[];
  /** The hour that the vertical line marks. */
  hour: number;
}

/** Draws the cost of both routes, one step per hour, and the hours with a road warning. */
export default function CostChart({ costs, hour }: CostChartProps) {
  const values = costs.flatMap((each) =>
    each ? [each.shortest, each.recommended] : [],
  );
  const lines = getCostLines(values);
  const bottom = lines[0];
  const top = lines[lines.length - 1];

  // The drawing is as wide as the number of hours and 100 high. SVG counts from the top.
  const getHeight = (cost: number) =>
    100 - ((cost - bottom) / (top - bottom)) * 100;
  const getPath = (route: "shortest" | "recommended") =>
    getStepPath(costs.map((each) => (each ? getHeight(each[route]) : null)));
  const marked = costs[hour - 1];

  return (
    <div className={styles.chart}>
      {lines.map((cost) => (
        <span
          key={cost}
          className={styles.cost}
          style={{ top: `${getHeight(cost)}%` }}
          aria-hidden="true"
        >
          {cost.toLocaleString("en-US")}
        </span>
      ))}

      <svg
        viewBox={`0 0 ${costs.length} 100`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {costs.map(
          (each, index) =>
            each?.warning && (
              <rect
                key={index}
                className={styles.warning}
                x={index}
                width={1}
                height={100}
              />
            ),
        )}
        {lines.map((cost) => (
          <path
            key={cost}
            className={styles.line}
            d={`M0 ${getHeight(cost)}H${costs.length}`}
          />
        ))}
        <path className={styles.recommended} d={getPath("recommended")} />
        <path className={styles.shortest} d={getPath("shortest")} />
      </svg>

      <div
        className={styles.marker}
        style={{ left: `${((hour - 0.5) / costs.length) * 100}%` }}
      >
        {marked && (
          <>
            <i
              className={styles.recommendedDot}
              style={{ top: `${getHeight(marked.recommended)}%` }}
            />
            <i
              className={styles.shortestDot}
              style={{ top: `${getHeight(marked.shortest)}%` }}
            />
          </>
        )}
      </div>
    </div>
  );
}
