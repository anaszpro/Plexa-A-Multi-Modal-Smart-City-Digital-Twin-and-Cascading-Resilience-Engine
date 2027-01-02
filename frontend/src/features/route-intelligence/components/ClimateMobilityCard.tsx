import CollapsibleCard from "@/components/common/CollapsibleCard";
import {
  getClimateEstimates,
  getStreetTraffic,
} from "@/services/routes/estimates";
import type { FoundRoutes, Route } from "@/services/routes/schema";
import { formatStreetName } from "@/services/routes/street-names";
import { formatHourRange } from "../format";
import type { ReplayState } from "../hooks/useReplay";
import styles from "./ClimateMobilityCard.module.css";

// From this volume on, the backend does not add more cost for traffic (see its README).
const FULL_BAR = 600;

interface ClimateMobilityCardProps {
  comparison: ReplayState["comparison"];
  timeZone: string;
  open: boolean;
  onToggle: () => void;
}

/** What the climate and the mobility model estimate for the streets of the two routes. */
export default function ClimateMobilityCard({
  comparison,
  timeZone,
  open,
  onToggle,
}: ClimateMobilityCardProps) {
  const { response } = comparison;

  return (
    <CollapsibleCard
      title="Climate & mobility"
      subtitle={
        response
          ? `Estimates for ${formatHourRange(response.target_start_utc, response.target_end_utc, timeZone)}`
          : "Estimates for the compared routes"
      }
      open={open}
      onToggle={onToggle}
      textOnly
    >
      {response?.route_found ? (
        <div className={styles.signals}>
          <Climate response={response} />
          <Traffic response={response} />
        </div>
      ) : (
        <p role="status" className={styles.hint}>
          {getHint(comparison)}
        </p>
      )}
    </CollapsibleCard>
  );
}

function getHint({ loading, response }: ReplayState["comparison"]) {
  if (loading) return "Loading the estimates for this hour…";
  if (response) return "There are no estimates without a route.";
  return "Estimates appear here once two routes are compared.";
}

function Climate({ response }: { response: FoundRoutes }) {
  const { sections, estimatedSections, streetsWithAlert, highestScore } =
    getClimateEstimates(response);
  const alerts = streetsWithAlert.map(formatStreetName).join(", ");

  return (
    <section>
      <div className={styles.title}>
        <h3>Climate model</h3>
        <span>
          {estimatedSections} of {sections} road sections
        </span>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>Rainfall</dt>
          <dd>Not available yet</dd>
        </div>
        <div>
          <dt>Flood alerts</dt>
          <dd className={alerts ? styles.alert : ""}>
            {alerts || (estimatedSections > 0 ? "None" : "No estimate")}
          </dd>
        </div>
        {highestScore !== null && (
          <div>
            <dt>Highest flood score</dt>
            <dd>{highestScore.toFixed(5)}</dd>
          </div>
        )}
      </dl>
      {highestScore !== null && <p>The score is not a probability.</p>}
    </section>
  );
}

function Traffic({ response }: { response: FoundRoutes }) {
  const { shortest, recommended } = response.routes;
  const hasEstimates = [shortest, recommended].some(
    ({ traffic_coverage }) => traffic_coverage.percent > 0,
  );

  return (
    <section>
      <div className={styles.title}>
        <h3>Mobility model</h3>
        <span>
          {hasEstimates ? "vehicles / hour" : "None for these streets"}
        </span>
      </div>
      {hasEstimates && (
        <>
          <RouteTraffic name="Shortest route" route={shortest} />
          {response.changed_from_shortest && (
            <RouteTraffic name="Recommended route" route={recommended} />
          )}
          <p>
            Typical traffic, not measured during the storm. A full bar means{" "}
            {FULL_BAR} or more.
          </p>
        </>
      )}
    </section>
  );
}

/** One bar for every street of the route that has an estimate. */
function RouteTraffic({ name, route }: { name: string; route: Route }) {
  return (
    <div className={styles.route}>
      <p className={styles.title}>
        <b>{name}</b>
        <span>{Math.round(route.traffic_coverage.percent)}% covered</span>
      </p>
      <ul>
        {getStreetTraffic(route).map(({ street, vehiclesPerHour }) => (
          <li key={street}>
            <span>{formatStreetName(street)}</span>
            <span className={styles.bar} aria-hidden="true">
              <i
                style={{
                  width: `${Math.min(vehiclesPerHour / FULL_BAR, 1) * 100}%`,
                }}
              />
            </span>
            <b>{Math.round(vehiclesPerHour).toLocaleString("en-US")}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
