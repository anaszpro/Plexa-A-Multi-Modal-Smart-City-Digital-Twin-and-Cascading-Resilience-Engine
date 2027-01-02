import type { TestResult } from "../evaluation";
import { describeInterval, formatCount } from "../texts";
import styles from "./MainFinding.module.css";

interface MainFindingProps {
  result: TestResult;
  unit: string;
  modelVersion: string;
  /** Whether the map uses this model or another one. */
  mapModel: string;
}

/** The dark panel: the question, the main figure, and what belongs to this figure. */
export default function MainFinding({
  result: { name, errors, improvement, streetSegments, hourlyCounts },
  unit,
  modelVersion,
  mapModel,
}: MainFindingProps) {
  const [, baseline, model] = errors;

  return (
    <section className={styles.panel} aria-labelledby="finding-heading">
      <div>
        <p className={styles.topic}>Mobility · LightGBM</p>
        <h2 id="finding-heading">
          Can PLEXA estimate traffic on roads it has not seen before?
        </h2>
        <p className={styles.method}>
          The LightGBM model is compared with two simpler baselines. A lower
          mean absolute error (MAE) means that the estimates are closer to the
          measured traffic.
        </p>
      </div>

      {improvement && (
        <p className={styles.answer}>
          <b>{Math.abs(improvement.percent).toFixed(1)}%</b>
          <strong>
            {improvement.percent < 0 ? "Higher" : "Lower"} MAE on{" "}
            {name.toLowerCase()}
          </strong>
          <small>
            {model?.toFixed(1)} vs {baseline?.toFixed(1)} {unit}, compared with
            the road-scaled baseline. This is a change in error, not an accuracy
            score.
          </small>
        </p>
      )}

      <dl className={styles.facts}>
        <div>
          <dt>Test data</dt>
          <dd>
            {formatCount(streetSegments)} street segments with{" "}
            {formatCount(hourlyCounts)} hourly counts
          </dd>
        </div>
        {improvement?.interval && (
          <div>
            <dt>95% confidence interval</dt>
            <dd>{describeInterval(improvement.interval, unit)}</dd>
          </div>
        )}
        <div>
          <dt>Model version</dt>
          <dd>{modelVersion}</dd>
        </div>
        <div>
          <dt>Model behind the map</dt>
          <dd>{mapModel}</dd>
        </div>
      </dl>
    </section>
  );
}
