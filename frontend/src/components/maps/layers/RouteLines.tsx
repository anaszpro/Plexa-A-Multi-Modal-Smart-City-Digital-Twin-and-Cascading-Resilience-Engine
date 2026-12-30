import { memo } from "react";
import { divIcon } from "leaflet";
import { Marker, Pane, Polyline, Tooltip } from "react-leaflet";
import {
  findRoadWarnings,
  getRouteLines,
  getStreetLines,
} from "@/services/routes/geometry";
import type { FoundRoutes, Route } from "@/services/routes/schema";
import { formatStreetName } from "@/services/routes/street-names";
import { PANE_ORDER } from "./map-panes";
import styles from "../CityMap.module.css";

const LINE_WIDTH = 5;
const EDGE_WIDTH = 9;

const warningIcon = divIcon({
  html: "!",
  className: styles.warning,
  iconSize: [20, 20],
});

interface RouteLinesProps {
  response: FoundRoutes;
  linesVisible: boolean;
  warningsVisible: boolean;
}

/** The two compared routes, and a warning sign on every street with a linked report. */
export default memo(function RouteLines({
  response,
  linesVisible,
  warningsVisible,
}: RouteLinesProps) {
  const { shortest, recommended } = response.routes;

  return (
    <>
      <Pane name="routes" style={{ zIndex: PANE_ORDER.routes }}>
        {linesVisible && (
          <>
            {response.changed_from_shortest && (
              <RouteLine
                label="Shortest route"
                route={shortest}
                color="var(--color-route-shortest)"
                dashed
              />
            )}
            <RouteLine
              label="Recommended route"
              route={recommended}
              color="var(--color-route-recommended)"
            />
          </>
        )}
      </Pane>

      {warningsVisible &&
        findRoadWarnings(response).map(({ id, street, position }) => (
          <Marker
            key={id}
            position={position}
            icon={warningIcon}
            keyboard={false}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              <strong>Road warning · {formatStreetName(street)}</strong>
              <br />
              From an unverified report
            </Tooltip>
          </Marker>
        ))}
    </>
  );
});

interface RouteLineProps {
  label: string;
  route: Route;
  color: string;
  dashed?: boolean;
}

/** A white edge with the coloured line on top, so the route stands out from the streets. */
function RouteLine({ label, route, color, dashed = false }: RouteLineProps) {
  return (
    <>
      <Polyline
        positions={getRouteLines(route)}
        pathOptions={{ color: "var(--color-surface)", weight: EDGE_WIDTH }}
        interactive={false}
      />
      {route.geometry.features.map((street, index) => (
        <Polyline
          key={`${index}-${street.properties.lion_segment_id}`}
          positions={getStreetLines(street)}
          pathOptions={{
            color,
            weight: LINE_WIDTH,
            dashArray: dashed ? "7 7" : undefined,
          }}
        >
          <Tooltip sticky>
            {label} · {formatStreetName(street.properties.street)}
          </Tooltip>
        </Polyline>
      ))}
    </>
  );
}
