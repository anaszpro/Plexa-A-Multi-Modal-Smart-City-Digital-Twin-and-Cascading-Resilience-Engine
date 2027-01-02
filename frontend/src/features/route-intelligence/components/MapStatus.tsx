import type { Scenario } from "@/features/scenarios/scenarios";
import { getCostReduction, hasRoadWarning } from "@/services/routes/costs";
import type { RouteResponse } from "@/services/routes/schema";
import { formatMetres, formatPercent } from "../format";
import styles from "./MapStatus.module.css";

interface MapStatusProps {
  scenario: Scenario | null;
  response: RouteResponse | null;
}

/** Says in a few words what the map shows: the city, or a replay and its road warning. */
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

      {response?.route_found && (
        <p className={styles.story}>
          <span>
            <b>Road warning</b>{" "}
            {warning ? (
              <em>
                +
                {formatMetres(
                  response.routes.shortest.penalties_m.road_warning,
                )}{" "}
                eq. m
              </em>
            ) : (
              "none"
            )}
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
      )}
    </>
  );
}
