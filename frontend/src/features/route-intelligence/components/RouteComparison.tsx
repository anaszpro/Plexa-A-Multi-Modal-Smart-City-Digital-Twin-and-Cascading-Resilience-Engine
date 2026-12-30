import { getCostReduction } from "@/services/routes/costs";
import type { Route, RouteResponse } from "@/services/routes/schema";
import { formatMetres, formatPercent } from "../format";
import styles from "./RouteComparison.module.css";

// The parts of the cost, in the order in which they add up.
const COST_PARTS: { label: string; getMetres: (route: Route) => number }[] = [
  { label: "Distance", getMetres: (route) => route.distance_m },
  { label: "+ Traffic", getMetres: (route) => route.penalties_m.traffic },
  {
    label: "+ Missing traffic data",
    getMetres: (route) => route.penalties_m.missing_traffic,
  },
  {
    label: "+ Road warnings",
    getMetres: (route) => route.penalties_m.road_warning,
  },
];

interface RouteComparisonProps {
  response: RouteResponse;
  onSelectIncident: (incidentId: string) => void;
}

/** Compares the two routes of the backend. Every number comes from its answer. */
export default function RouteComparison({
  response,
  onSelectIncident,
}: RouteComparisonProps) {
  if (!response.route_found) {
    return <p role="status">There is no route between these two points.</p>;
  }

  const { shortest, recommended } = response.routes;
  const routes = [shortest, recommended];
  // Both routes can use the same street, so the same report can be in both lists.
  const linkedReports = new Set(
    routes.flatMap(({ safety_warnings }) =>
      safety_warnings.map(({ incident_id }) => incident_id),
    ),
  );

  return (
    <div className={styles.comparison}>
      <p
        className={`${styles.result} ${linkedReports.size > 0 ? styles.warning : ""}`}
      >
        {response.changed_from_shortest
          ? `Another route lowers the modeled cost by ${formatPercent(getCostReduction(response))}.`
          : "The shortest route also has the lowest modeled cost."}
      </p>

      <table>
        <caption>Cost in equivalent metres</caption>
        <thead>
          <tr>
            <td />
            <th scope="col">Shortest</th>
            <th scope="col">Recommended</th>
          </tr>
        </thead>
        <tbody>
          {COST_PARTS.map(({ label, getMetres }) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {routes.map((route, index) => (
                <td key={index}>{formatMetres(getMetres(route))}</td>
              ))}
            </tr>
          ))}
          <tr className={styles.total}>
            <th scope="row">Modeled cost</th>
            {routes.map(({ routing_cost_m }, index) => (
              <td key={index}>{formatMetres(routing_cost_m)}</td>
            ))}
          </tr>
          <tr>
            <th scope="row">Traffic coverage</th>
            {routes.map(({ traffic_coverage }, index) => (
              <td key={index}>{Math.round(traffic_coverage.percent)}%</td>
            ))}
          </tr>
        </tbody>
      </table>

      <h3>Reports behind the road warnings</h3>
      {linkedReports.size > 0 ? (
        <ul>
          {[...linkedReports].map((incidentId) => (
            <li key={incidentId}>
              <button
                type="button"
                onClick={() => onSelectIncident(incidentId)}
              >
                View report {incidentId}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          No report is linked to these routes. That does not mean they are safe.
        </p>
      )}

      <p className={styles.note}>
        Modeled cost is not travel time. It adds penalties to the distance to
        compare routes.
      </p>
    </div>
  );
}
