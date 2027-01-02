import type { Scenario } from "@/features/scenarios/scenarios";
import {
  findMainReason,
  getCostReduction,
  hasRoadWarning,
} from "@/services/routes/costs";
import type { FoundRoutes, RouteResponse } from "@/services/routes/schema";
import { formatMetres, formatPercent } from "../format";
import styles from "./MapStatus.module.css";

const CAUSES = {
  road_warning: "Road warning",
  traffic: "Estimated traffic",
  missing_traffic: "Missing traffic data",
};

interface MapStatusProps {
  scenario: Scenario | null;
  response: RouteResponse | null;
}

/** Says in a few words what the map shows: the city, or a replay and its result. */
export default function MapStatus({ scenario, response }: MapStatusProps) {
  if (!scenario) {
    return <p className={styles.title}>City network · overview</p>;
  }

  const warning = response !== null && hasRoadWarning(response);
  return (
    <>
      <p className={`${styles.title} ${warning ? styles.warning : ""}`}>
        {scenario.name} · {warning ? "road warning" : "replay"}
      </p>
      {response?.route_found && <CauseAndEffect response={response} />}
    </>
  );
}

/** For example "Road warning +175.0 eq. m → Another route lowers the cost by 15.9%". */
function CauseAndEffect({ response }: { response: FoundRoutes }) {
  const cause = findMainReason(response) ?? "road_warning";
  const addedCost = response.routes.shortest.penalties_m[cause];

  return (
    <p className={styles.story}>
      <span>
        <b>{CAUSES[cause]}</b>{" "}
        {addedCost > 0 ? <em>+{formatMetres(addedCost)} eq. m</em> : "none"}
      </span>
      <span aria-hidden="true">→</span>
      <span>
        {response.changed_from_shortest ? (
          <>
            <b>Another route</b> lowers the cost by{" "}
            {formatPercent(getCostReduction(response))}
          </>
        ) : (
          <>
            <b>Shortest route</b> has the lowest cost
          </>
        )}
      </span>
    </p>
  );
}
