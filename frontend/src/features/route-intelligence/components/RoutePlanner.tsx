import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import Button from "@/components/common/Button";
import Card from "@/components/common/Card";
import LinkButton from "@/components/common/LinkButton";
import { ROUTES } from "@/config/navigation";
import {
  type ExampleRoute,
  FEATURED_SCENARIO,
  type RouteEndpoint,
  type Scenario,
  SCENARIOS,
} from "@/features/scenarios/scenarios";
import type { RoutePlannerState } from "../hooks/useRoutePlanner";
import EndpointField from "./EndpointField";
import RoadPointOptions from "./RoadPointOptions";
import styles from "./RoutePlanner.module.css";

interface RoutePlannerProps {
  /** Null in the city overview. */
  scenario: Scenario | null;
  planner: RoutePlannerState;
  onLocate: (endpoint: RouteEndpoint) => void;
  comparing: boolean;
  onCompare: () => void;
  onShowExample: (example: ExampleRoute) => void;
}

/** The panel for choosing a scenario and the two ends of a route. */
export default function RoutePlanner({
  scenario,
  planner,
  onLocate,
  comparing,
  onCompare,
  onShowExample,
}: RoutePlannerProps) {
  const { origin, destination, pickingRole, showsExample } = planner;
  const router = useRouter();
  const canCompare = scenario !== null && planner.canCompare && !comparing;

  // After the last point was picked on the map, the next step is "Compare routes".
  const compareRef = useRef<HTMLButtonElement>(null);
  const wasPickingRef = useRef(false);
  useEffect(() => {
    if (wasPickingRef.current && canCompare) compareRef.current?.focus();
    wasPickingRef.current = pickingRole !== null;
  }, [pickingRole, canCompare]);

  // "Clear" and "Show the prepared example" disappear after a click. The keyboard focus
  // then goes to the first field instead of getting lost.
  const startRef = useRef<HTMLButtonElement>(null);
  function change(action: () => void) {
    action();
    startRef.current?.focus();
  }

  return (
    <Card
      as="section"
      floating
      className={styles.planner}
      aria-labelledby="planner-heading"
    >
      <h2 id="planner-heading">Route planner</h2>
      <p className={styles.place}>New York City · 2D map</p>

      <label className={styles.scenario}>
        Scenario
        <select
          value={scenario?.href ?? ROUTES.routeIntelligence}
          onChange={(event) => router.push(event.target.value as Route)}
        >
          <option value={ROUTES.routeIntelligence}>City overview</option>
          {SCENARIOS.map(({ id, name, year, href }) => (
            <option key={id} value={href}>
              {name} · {year}
            </option>
          ))}
        </select>
      </label>

      {!scenario && (
        <div className={styles.start}>
          <LinkButton href={FEATURED_SCENARIO.href} variant="primary">
            Start {FEATURED_SCENARIO.name} replay
          </LinkButton>
        </div>
      )}

      <div className={styles.route}>
        <div className={styles.routeTitle}>
          <h3>{showsExample ? "Prepared example" : "Plan a route"}</h3>
          {(origin || destination) && (
            <button type="button" onClick={() => change(planner.clear)}>
              Clear
            </button>
          )}
        </div>

        <EndpointField
          ref={startRef}
          letter="A"
          label="Start point"
          endpoint={origin}
          picking={pickingRole === "origin"}
          onPick={() => planner.startPicking("origin")}
          onLocate={onLocate}
        />
        <EndpointField
          letter="B"
          label="Destination"
          endpoint={destination}
          picking={pickingRole === "destination"}
          onPick={() => planner.startPicking("destination")}
          onLocate={onLocate}
        />
        <RoadPointOptions
          origin={origin}
          destination={destination}
          nearbyPoints={planner.nearbyPoints}
          onChange={planner.setEndpoint}
        />

        <Button ref={compareRef} disabled={!canCompare} onClick={onCompare}>
          {comparing ? "Comparing routes…" : "Compare routes"}
        </Button>

        <p className={styles.note}>
          {!scenario
            ? "Route costs belong to a scenario. Start the replay to compare; your points stay."
            : showsExample
              ? `${scenario.example.name}. Choose other points to compare your own route.`
              : "Each point moves to the nearest road."}
        </p>
        {scenario && !showsExample && (
          <button
            type="button"
            className={styles.example}
            onClick={() => change(() => onShowExample(scenario.example))}
          >
            Show the prepared example
          </button>
        )}
      </div>
    </Card>
  );
}
