import { MODELS, type TestResult } from "../evaluation";
import { formatCount } from "../texts";
import ResearchPanel from "./ResearchPanel";
import styles from "./ErrorChart.module.css";

interface ErrorChartProps {
  tests: TestResult[];
  unit: string;
}

/** Three bars for each test, one for each model. A short bar means a small error. */
export default function ErrorChart({ tests, unit }: ErrorChartProps) {
  // All bars use the same scale, so their lengths can be compared.
  const highest = Math.max(
    ...tests.flatMap(({ errors }) => errors.map(Number)),
  );

  return (
    <ResearchPanel
      title="Traffic estimate error"
      description={`Mean absolute error (MAE) in ${unit}. Lower is better.`}
    >
      <ul className={styles.tests}>
        {tests.map(({ id, name, explanation, streetSegments, errors }) => (
          <li key={id}>
            <div className={styles.test}>
              <h3>{name}</h3>
              <p>
                {explanation} {formatCount(streetSegments)} street segments.
              </p>
            </div>
            <ul className={styles.bars}>
              {MODELS.map((model, index) => (
                <Bar
                  key={model.id}
                  name={model.name}
                  color={model.color}
                  error={errors[index]}
                  highest={highest}
                />
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <ul className={styles.key}>
        {MODELS.map(({ id, name, explanation, color }) => (
          <li key={id}>
            <i style={{ background: color }} aria-hidden="true" />
            <b>{name}:</b> {explanation}
          </li>
        ))}
      </ul>
    </ResearchPanel>
  );
}

interface BarProps {
  name: string;
  color: string;
  error: number | null;
  /** The error that fills the whole width. */
  highest: number;
}

function Bar({ name, color, error, highest }: BarProps) {
  return (
    <li>
      <span className="sr-only">{name}:</span>
      {error === null ? (
        "not available"
      ) : (
        <>
          <i
            style={{
              width: `calc((100% - 4em) * ${error / highest})`,
              background: color,
            }}
            aria-hidden="true"
          />
          {error.toFixed(1)}
        </>
      )}
    </li>
  );
}
