import { getLinkedReportIds, hasRoadWarning } from "@/services/routes/costs";
import type { FoundRoutes } from "@/services/routes/schema";
import { describeMissingTraffic, describeReason } from "../../cost-texts";
import { formatMetres } from "../../format";
import CostBreakdown from "./CostBreakdown";
import CostResult from "./CostResult";
import RouteTable, { type RouteTableRow } from "./RouteTable";
import styles from "./RouteComparison.module.css";

const METRICS: RouteTableRow[] = [
  {
    label: "Distance",
    unit: "m",
    getValue: (route) => formatMetres(route.distance_m),
  },
  {
    label: "Modeled cost",
    unit: "eq. m",
    getValue: (route) => formatMetres(route.routing_cost_m),
  },
  {
    label: "Traffic coverage",
    getValue: (route) => `${Math.round(route.traffic_coverage.percent)}%`,
  },
  {
    label: "Linked reports",
    getValue: (route) => String(route.safety_warnings.length),
  },
];

interface RouteComparisonProps {
  response: FoundRoutes;
  /** Moves the map to the two routes. */
  onShowRoute: () => void;
  /** Opens the reports behind the road warnings. */
  onShowReports: () => void;
  /** Opens the costs of the other hours. Left out where there is only one hour. */
  onShowTrend?: () => void;
}

/** Compares the two routes of the backend. Every number comes from its answer. */
export default function RouteComparison({
  response,
  onShowRoute,
  onShowReports,
  onShowTrend,
}: RouteComparisonProps) {
  const { shortest, recommended } = response.routes;
  const missingTraffic = describeMissingTraffic(response);
  const linkedReports = getLinkedReportIds(response).length;

  return (
    <div className={styles.comparison}>
      <CostResult response={response} />

      <div
        className={`${styles.reason} ${hasRoadWarning(response) ? styles.warning : ""}`}
      >
        <p>{describeReason(response)}</p>
        {linkedReports > 0 && (
          <button type="button" onClick={onShowReports}>
            {linkedReports === 1
              ? "See the unverified report →"
              : `See the ${linkedReports} unverified reports →`}
          </button>
        )}
      </div>

      <div>
        <div className={styles.title}>
          <h3>Route comparison</h3>
          <button type="button" className={styles.link} onClick={onShowRoute}>
            Show on map ↗
          </button>
        </div>
        <RouteTable
          label="Route comparison"
          rows={METRICS}
          shortest={shortest}
          recommended={recommended}
        />
      </div>

      <CostBreakdown shortest={shortest} recommended={recommended} />

      {missingTraffic && (
        <p>
          <strong>{missingTraffic.title}</strong> {missingTraffic.text}
        </p>
      )}

      {onShowTrend && (
        <button type="button" className={styles.link} onClick={onShowTrend}>
          See the cost in the other hours →
        </button>
      )}

      <p className={styles.note}>
        Modeled cost is not travel time, and a lower cost does not make a route
        safe. It adds penalties to the distance to compare routes.
      </p>
    </div>
  );
}
