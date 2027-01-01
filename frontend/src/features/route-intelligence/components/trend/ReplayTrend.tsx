import { useState } from "react";
import Button from "@/components/common/Button";
import ErrorMessage from "@/components/common/ErrorMessage";
import { formatHourShort } from "@/features/scenarios/replay-time";
import type { Replay } from "@/features/scenarios/scenarios";
import { getHourCosts, type HourCosts } from "../../cost-history";
import { formatMetres, formatPercent } from "../../format";
import type { ReplayState } from "../../hooks/useReplay";
import HourChart from "../charts/HourChart";
import Stats from "../charts/Stats";
import CostChart from "./CostChart";
import styles from "./ReplayTrend.module.css";

interface ReplayTrendProps {
  comparison: ReplayState["comparison"];
  replay: Replay;
  hour: number;
  onChangeHour: (hour: number) => void;
}

/** The cost of the same two routes in every hour. Choosing an hour changes the whole page. */
export default function ReplayTrend({
  comparison: { answersByHour, loading, allHours, retry },
  replay,
  hour,
  onChangeHour,
}: ReplayTrendProps) {
  // While the mouse points at an hour, the numbers below the chart belong to that hour.
  const [pointedHour, setPointedHour] = useState<number | null>(null);
  const shownHour = pointedHour ?? hour;

  const costs = answersByHour.map(getHourCosts);
  const compared = costs.filter((each) => each !== null).length;
  const shown = costs[shownHour - 1];

  return (
    <div className={styles.trend}>
      <div>
        <h3>Routing cost over {replay.hours} hours</h3>
        <p>Equivalent metres, always between the same two points</p>
      </div>

      <div className={styles.chart}>
        <HourChart
          replay={replay}
          hour={hour}
          label="Replay hour in the cost chart"
          valueText={`${formatHourShort(replay, hour)}. ${describeCosts(costs[hour - 1])}`}
          onChange={onChangeHour}
          onPoint={setPointedHour}
        >
          <CostChart costs={costs} hour={shownHour} />
        </HourChart>
      </div>

      <ul className={styles.key}>
        <li>
          <i className={styles.shortest} aria-hidden="true" />
          Shortest
        </li>
        <li>
          <i className={styles.recommended} aria-hidden="true" />
          Recommended
        </li>
        <li>
          <i className={styles.warning} aria-hidden="true" />
          Road warning
        </li>
      </ul>

      {compared < replay.hours && (
        <div className={styles.missing}>
          {allHours.error ? (
            <ErrorMessage onRetry={retry}>{allHours.error}</ErrorMessage>
          ) : (
            <>
              <p role="status">
                {compared} of {replay.hours} hours compared
                {allHours.wanted && "…"}
              </p>
              <Button
                variant="secondary"
                onClick={allHours.wanted ? allHours.stop : allHours.compare}
              >
                {allHours.wanted ? "Stop" : "Compare all hours"}
              </Button>
            </>
          )}
        </div>
      )}

      <div className={styles.shownHour}>
        <div className={styles.title}>
          <h4>
            Hour {shownHour} · {formatHourShort(replay, shownHour)}
          </h4>
          {shown?.warning && <span>Road warning</span>}
        </div>
        <Stats
          stats={[
            {
              label: "Shortest · eq. m",
              value: shown ? formatMetres(shown.shortest) : "–",
            },
            {
              label: "Recommended · eq. m",
              value: shown ? formatMetres(shown.recommended) : "–",
            },
          ]}
        />
        <p>
          {loading && shownHour === hour
            ? "Comparing the routes of this hour…"
            : describeDifference(shown)}
        </p>
      </div>

      <details className={styles.table}>
        <summary>Show the numbers as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Hour</th>
              <th scope="col">Shortest</th>
              <th scope="col">Recommended</th>
              <th scope="col">Lower by</th>
            </tr>
          </thead>
          <tbody>
            {costs.map(
              (each, index) =>
                each && (
                  <tr key={index}>
                    <th scope="row">{index + 1}</th>
                    <td>{formatMetres(each.shortest)}</td>
                    <td>{formatMetres(each.recommended)}</td>
                    <td>{formatPercent(each.reduction)}</td>
                  </tr>
                ),
            )}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** For screen readers: the numbers of the hour that the slider of the chart stands on. */
function describeCosts(costs: HourCosts | null) {
  if (!costs) return "Not compared yet";
  return `Shortest ${formatMetres(costs.shortest)}, recommended ${formatMetres(costs.recommended)} equivalent metres`;
}

function describeDifference(costs: HourCosts | null) {
  if (!costs) return "Not compared yet. Click this hour to compare it now.";
  return costs.recommended < costs.shortest
    ? `The recommended route costs ${formatPercent(costs.reduction)} less.`
    : "The shortest route has the lowest cost.";
}
