import type { ReactNode } from "react";
import { type CoverageGoal, meetsGoal, type TestResult } from "../evaluation";
import ResearchPanel from "./ResearchPanel";
import styles from "./CoverageChart.module.css";

interface CoverageChartProps {
  tests: TestResult[];
  goal: CoverageGoal;
  /** The limitations stand below the chart. */
  children: ReactNode;
}

/** One bar for each test: how many of the measured values the model's interval contains. */
export default function CoverageChart({
  tests,
  goal,
  children,
}: CoverageChartProps) {
  return (
    <ResearchPanel
      title="Prediction interval reliability"
      description={`The share of measured values inside the ${goal.target}% prediction interval of LightGBM.`}
    >
      <ul className={styles.tests}>
        {tests.map(({ id, name, coverage }) => (
          <li key={id}>
            <h3>{name}</h3>
            {coverage === null ? (
              "not available"
            ) : (
              <>
                <CoverageBar coverage={coverage} goal={goal} />
                <b>{coverage.toFixed(1)}%</b>
              </>
            )}
          </li>
        ))}
      </ul>

      <ul className={styles.key}>
        <li>
          <i className={styles.inside} aria-hidden="true" />
          In the agreed range
        </li>
        <li>
          <i className={styles.outside} aria-hidden="true" />
          Outside
        </li>
        <li>
          <i className={styles.range} aria-hidden="true" />
          Agreed range, {goal.lowest}% to {goal.highest}%
        </li>
        <li>
          <i className={styles.target} aria-hidden="true" />
          Target, {goal.target}%
        </li>
      </ul>

      {children}
    </ResearchPanel>
  );
}

/** The track is 100% wide. The agreed range lies behind the bar, the target above it. */
function CoverageBar({
  coverage,
  goal,
}: {
  coverage: number;
  goal: CoverageGoal;
}) {
  return (
    <div className={styles.track} aria-hidden="true">
      <span
        className={styles.range}
        style={{
          left: `${goal.lowest}%`,
          width: `${goal.highest - goal.lowest}%`,
        }}
      />
      <i
        className={meetsGoal(coverage, goal) ? styles.inside : styles.outside}
        style={{ width: `${coverage}%` }}
      />
      <span className={styles.target} style={{ left: `${goal.target}%` }} />
    </div>
  );
}
