import { useState } from "react";
import { formatHourShort } from "@/features/scenarios/replay-time";
import type { Replay } from "@/features/scenarios/scenarios";
import { getNewReports } from "../../report-counts";
import HourChart from "../charts/HourChart";
import Stats from "../charts/Stats";
import styles from "./ReportArrivals.module.css";

interface ReportArrivalsProps {
  /** How many reports were known at each hour. Null for hours that are still loading. */
  totals: (number | null)[];
  replay: Replay;
  hour: number;
  onChangeHour: (hour: number) => void;
}

/** How many reports there were at each hour, and how many of them were new. */
export default function ReportArrivals({
  totals,
  replay,
  hour,
  onChangeHour,
}: ReportArrivalsProps) {
  // While the mouse points at an hour, the numbers belong to that hour.
  const [pointedHour, setPointedHour] = useState<number | null>(null);
  const shownHour = pointedHour ?? hour;

  const newReports = getNewReports(totals);
  const most = Math.max(1, ...newReports.map((count) => count ?? 0));
  const format = (count: number | null) =>
    count?.toLocaleString("en-US") ?? "–";

  return (
    <div className={styles.arrivals}>
      <h4>
        Hour {shownHour} · {formatHourShort(replay, shownHour)}
      </h4>
      <Stats
        stats={[
          { label: "Reports so far", value: format(totals[shownHour - 1]) },
          {
            label: "New in the last hour",
            value: format(newReports[shownHour - 1]),
          },
        ]}
      />
      <p>New reports per hour</p>
      <HourChart
        replay={replay}
        hour={hour}
        label="Replay hour in the chart of new reports"
        valueText={`${formatHourShort(replay, hour)}. New reports in the last hour: ${format(newReports[hour - 1])}`}
        onChange={onChangeHour}
        onPoint={setPointedHour}
      >
        <div className={styles.bars} aria-hidden="true">
          {newReports.map((count, index) => (
            <i
              key={index}
              style={{ height: `${((count ?? 0) / most) * 100}%` }}
              data-unknown={count === null}
              data-shown={index + 1 === shownHour}
              data-later={index + 1 > hour}
            />
          ))}
        </div>
      </HourChart>
    </div>
  );
}
