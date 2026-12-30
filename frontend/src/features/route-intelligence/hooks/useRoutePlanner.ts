import { useEffect, useRef, useState } from "react";
import type { MapPoint } from "@/components/maps/types";
import type {
  ExampleRoute,
  RouteEndpoint,
} from "@/features/scenarios/scenarios";
import { describeFailure } from "@/services/api-client";
import {
  type EndpointRole,
  fetchEndpointCandidates,
} from "@/services/routes/api";
import type { EndpointCandidate } from "@/services/routes/schema";
import { checkRoadPoints, createEndpoint } from "../route-planning";

interface RouteChoice {
  origin: RouteEndpoint | null;
  destination: RouteEndpoint | null;
}

const NOTHING_CHOSEN: RouteChoice = { origin: null, destination: null };
const NO_NEARBY_POINTS = { origin: [], destination: [] };

export type RoutePlannerState = ReturnType<typeof useRoutePlanner>;

/** Start and destination of the route, and picking them on the map. */
export function useRoutePlanner(example: ExampleRoute | null) {
  // Null means that the user has not touched the planner. A scenario then shows its example.
  const [ownChoice, setOwnChoice] = useState<RouteChoice | null>(null);
  const [nearbyPoints, setNearbyPoints] =
    useState<Record<EndpointRole, EndpointCandidate[]>>(NO_NEARBY_POINTS);
  // The choice for which the user pressed "Compare routes". Any change makes it outdated.
  const [comparedChoice, setComparedChoice] = useState<RouteChoice | null>(
    null,
  );

  const [pickingRole, setPickingRole] = useState<EndpointRole | null>(null);
  const [searching, setSearching] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const searchRef = useRef<AbortController | null>(null);

  const showsExample = ownChoice === null && example !== null;
  const choice = ownChoice ?? example ?? NOTHING_CHOSEN;
  const { origin, destination } = choice;
  const isCompared = showsExample || comparedChoice === ownChoice;

  function stopSearch() {
    searchRef.current?.abort();
    searchRef.current = null;
    setSearching(false);
    setProblem(null);
  }

  function stopPicking() {
    stopSearch();
    setPickingRole(null);
  }

  function setEndpoint(role: EndpointRole, endpoint: RouteEndpoint) {
    setOwnChoice({ origin, destination, [role]: endpoint });
  }

  // Leaving the page also ends the search for a road point.
  useEffect(() => () => searchRef.current?.abort(), []);

  async function pickPoint({ latitude, longitude }: MapPoint) {
    if (!pickingRole) return;
    const role = pickingRole;
    const otherEnd = role === "origin" ? destination : origin;

    stopSearch();
    const controller = new AbortController();
    searchRef.current = controller;
    setSearching(true);

    try {
      const { candidates } = await fetchEndpointCandidates(
        latitude,
        longitude,
        role,
        controller.signal,
      );
      if (controller.signal.aborted) return;

      const search = checkRoadPoints(candidates, otherEnd);
      if (!search.found) {
        setProblem(search.problem);
      } else {
        setEndpoint(role, createEndpoint(search.nearby[0]));
        setNearbyPoints((current) => ({ ...current, [role]: search.nearby }));
        // After the first point, the user goes straight on to the other one.
        const otherRole = role === "origin" ? "destination" : "origin";
        setPickingRole(otherEnd ? null : otherRole);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      setProblem(describeFailure("Could not find a road point.", error));
    }
    setSearching(false);
  }

  return {
    origin,
    destination,
    nearbyPoints: ownChoice ? nearbyPoints : NO_NEARBY_POINTS,
    showsExample,
    /** The route to compare. Null until both ends are set and the user asks for it. */
    comparedRoute:
      isCompared && origin && destination ? { origin, destination } : null,
    canCompare: origin !== null && destination !== null && !pickingRole,

    pickingRole,
    searching,
    problem,

    startPicking(role: EndpointRole) {
      stopSearch();
      setPickingRole(role);
    },
    stopPicking,
    pickPoint,
    setEndpoint,
    compare: () => setComparedChoice(ownChoice),
    clear() {
      stopPicking();
      setOwnChoice(NOTHING_CHOSEN);
    },
    showExample() {
      stopPicking();
      setOwnChoice(null);
    },
  };
}
