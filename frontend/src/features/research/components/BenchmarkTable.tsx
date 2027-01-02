import { MODELS, type TestResult } from "../evaluation";
import { describeImprovement, describeInterval, formatCount } from "../texts";
import ResearchPanel from "./ResearchPanel";
import styles from "./BenchmarkTable.module.css";

const COLUMNS: { title: string; getValue: (test: TestResult) => string }[] = [
  {
    title: "Street segments",
    getValue: ({ streetSegments }) => formatCount(streetSegments),
  },
  {
    title: "Hourly counts",
    getValue: ({ hourlyCounts }) => formatCount(hourlyCounts),
  },
  ...MODELS.map(({ name }, index) => ({
    title: name,
    // Four decimals, as in the report of the mobility module.
    getValue: ({ errors }: TestResult) => errors[index]?.toFixed(4) ?? "–",
  })),
  {
    title: "LightGBM vs road-scaled",
    getValue: ({ improvement }) =>
      improvement ? describeImprovement(improvement) : "–",
  },
  {
    title: "95% confidence interval",
    getValue: ({ improvement }) =>
      improvement?.interval ? describeInterval(improvement.interval) : "–",
  },
];

interface BenchmarkTableProps {
  tests: TestResult[];
  unit: string;
  modelVersion: string;
}

/**
 * The numbers behind the charts, and how certain they are. On small screens every row
 * becomes a block, and each value then shows the title of its column (data-title).
 */
export default function BenchmarkTable({
  tests,
  unit,
  modelVersion,
}: BenchmarkTableProps) {
  return (
    <ResearchPanel
      title="Exact benchmark values"
      description={`Mean absolute error (MAE) in ${unit}, and how LightGBM differs from the road-scaled baseline.`}
      className={styles.panel}
    >
      <table className={styles.table} aria-label="Exact benchmark values">
        <thead>
          <tr>
            <th scope="col">Test</th>
            {COLUMNS.map(({ title }) => (
              <th key={title} scope="col">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tests.map((test) => (
            <tr key={test.id}>
              <th scope="row">{test.name}</th>
              {COLUMNS.map(({ title, getValue }) => (
                <td key={title} data-title={title}>
                  {getValue(test)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <p className={styles.source}>
        Source: evaluation files of the mobility model {modelVersion}, loaded
        from the PLEXA backend. Every test trains its own model. None of these
        figures was measured in the Hurricane Ida replay.
      </p>
    </ResearchPanel>
  );
}
