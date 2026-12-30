"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ErrorMessage from "@/components/common/ErrorMessage";
import IncidentDetails from "./components/IncidentDetails";
import IncidentList from "./components/IncidentList";
import CityMapLoader from "@/components/maps/CityMapLoader";
import RouteComparison from "./components/RouteComparison";
import { useBackendReadiness } from "@/hooks/useBackendReadiness";
import { describeFailure } from "@/services/api-client";
import { fetchIdaIncident, fetchIdaIncidents } from "@/services/incidents/api";
import { fetchEndpointCandidates, fetchIdaRoute } from "@/services/routes/api";
import type { MapPoint, MapSelectionRole } from "@/components/maps/types";
import type {
  EndpointCandidate,
  RouteResponse,
} from "@/services/routes/schema";
import type { ApiIncidentPage } from "@/services/incidents/api-schema";

const REPLAY_START_MS = Date.parse("2021-09-01T04:00:00Z");
const FRAME_COUNT = 48;
const MAX_ROUTE_SNAP_DISTANCE_M = 250;
const LAST_FRAME_INDEX = FRAME_COUNT - 1;
const DEFAULT_FRAME_INDEX = 22; // 2021-09-02 02:00 UTC

function getAsOfUtc(frameIndex: number) {
  return new Date(REPLAY_START_MS + frameIndex * 60 * 60 * 1000)
    .toISOString()
    .replace(".000Z", "Z");
}

function formatReplayTime(asOfUtc: string) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/New_York",
    timeZoneName: "short",
  }).format(new Date(asOfUtc));
}

function roadKey(candidate: EndpointCandidate) {
  return `${candidate.node_id}:${candidate.node_level}`;
}

export default function IdaDashboard() {
  const { readiness, retry: retryBackend } = useBackendReadiness("ida");
  const backendReady = readiness.state === "ready";
  const [frameIndex, setFrameIndex] = useState(DEFAULT_FRAME_INDEX);
  const [playing, setPlaying] = useState(false);
  const [page, setPage] = useState<ApiIncidentPage | null>(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(
    null,
  );
  const [fetchedIncident, setFetchedIncident] = useState<
    ApiIncidentPage["incidents"][number] | null
  >(null);
  const [incidentLookupLoading, setIncidentLookupLoading] = useState(false);
  const [incidentLookupError, setIncidentLookupError] = useState<string | null>(
    null,
  );

  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // "Try again" raises this number, which makes the loading effect run once more.
  const [attempt, setAttempt] = useState(0);
  const [selectionRole, setSelectionRole] = useState<MapSelectionRole | null>(
    null,
  );
  const [originCandidates, setOriginCandidates] = useState<EndpointCandidate[]>(
    [],
  );
  const [destinationCandidates, setDestinationCandidates] = useState<
    EndpointCandidate[]
  >([]);
  const [origin, setOrigin] = useState<EndpointCandidate | null>(null);
  const [destination, setDestination] = useState<EndpointCandidate | null>(
    null,
  );
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [candidateError, setCandidateError] = useState<string | null>(null);
  const [routeResponse, setRouteResponse] = useState<RouteResponse | null>(
    null,
  );
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const requestControllerRef = useRef<AbortController | null>(null);
  const candidateControllerRef = useRef<AbortController | null>(null);
  const routeControllerRef = useRef<AbortController | null>(null);
  const lookupControllerRef = useRef<AbortController | null>(null);
  const chooseDestinationRef = useRef<HTMLButtonElement>(null);
  const compareRoutesRef = useRef<HTMLButtonElement>(null);
  const comparisonHeadingRef = useRef<HTMLHeadingElement>(null);
  const reportHeadingRef = useRef<HTMLHeadingElement>(null);
  const nextRouteControlRef = useRef<"destination" | "compare" | null>(null);

  const asOfUtc = getAsOfUtc(frameIndex);
  const activePage =
    page && Date.parse(page.as_of_utc) === Date.parse(asOfUtc) ? page : null;
  const sameRoadPoint =
    !!origin && !!destination && roadKey(origin) === roadKey(destination);
  const canCompare =
    !!activePage &&
    !!origin &&
    !!destination &&
    !sameRoadPoint &&
    !selectionRole &&
    !candidateLoading &&
    !routeLoading;

  const selectedIncident =
    activePage?.incidents.find(
      (incident) => incident.incident_id === selectedIncidentId,
    ) ??
    (fetchedIncident?.incident_id === selectedIncidentId
      ? fetchedIncident
      : null);
  const clearIncidentLookup = useCallback(() => {
    lookupControllerRef.current?.abort();
    lookupControllerRef.current = null;
    setFetchedIncident(null);
    setIncidentLookupLoading(false);
    setIncidentLookupError(null);
  }, []);

  function handleIncidentSelect(incidentId: string) {
    clearIncidentLookup();
    setSelectedIncidentId(incidentId);
  }

  async function handleWarningIncidentSelect(incidentId: string) {
    const alreadyLoaded = activePage?.incidents.some(
      (incident) => incident.incident_id === incidentId,
    );

    clearIncidentLookup();
    setSelectedIncidentId(incidentId);

    reportHeadingRef.current?.focus({ preventScroll: true });
    reportHeadingRef.current?.scrollIntoView({ block: "start" });

    if (alreadyLoaded) return;

    const controller = new AbortController();
    lookupControllerRef.current = controller;
    setIncidentLookupLoading(true);

    try {
      const incident = await fetchIdaIncident(
        asOfUtc,
        incidentId,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      if (incident) {
        setFetchedIncident(incident);
      } else {
        setIncidentLookupError(
          "That report could not be found for this replay hour.",
        );
      }
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setIncidentLookupError(
          describeFailure("Could not load the selected report.", requestError),
        );
      }
    } finally {
      if (lookupControllerRef.current === controller) {
        lookupControllerRef.current = null;
        setIncidentLookupLoading(false);
      }
    }
  }

  const clearRouteResult = useCallback(() => {
    routeControllerRef.current?.abort();
    routeControllerRef.current = null;
    setRouteResponse(null);
    setRouteError(null);
    setRouteLoading(false);
  }, []);

  function beginMapSelection(role: MapSelectionRole) {
    const nextRole = selectionRole === role ? null : role;
    candidateControllerRef.current?.abort();
    candidateControllerRef.current = null;
    setPlaying(false);
    setCandidateLoading(false);
    setCandidateError(null);
    if (nextRole) clearRouteResult();
    setSelectionRole(nextRole);
  }

  async function handleMapPointSelect(point: MapPoint) {
    const role = selectionRole;
    if (!role || !activePage || candidateLoading) return;

    candidateControllerRef.current?.abort();

    const controller = new AbortController();
    candidateControllerRef.current = controller;

    setCandidateLoading(true);
    setCandidateError(null);

    try {
      const result = await fetchEndpointCandidates(
        point.latitude,
        point.longitude,
        role,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      const nearbyCandidates = result.candidates.filter(
        (candidate) =>
          candidate.distance_from_pin_m <= MAX_ROUTE_SNAP_DISTANCE_M,
      );
      const [closest] = nearbyCandidates;

      if (!closest) {
        setCandidateError(
          `Choose a spot closer to a road. The nearest road point must be within ${MAX_ROUTE_SNAP_DISTANCE_M} m.`,
        );
        return;
      }

      const other = role === "origin" ? destination : origin;
      if (other && roadKey(other) === roadKey(closest)) {
        setCandidateError(
          "That’s the same road point. Pick a spot farther away.",
        );
        return;
      }

      setSelectionRole(null);
      if (role === "origin") {
        setOrigin(closest);
        setOriginCandidates(nearbyCandidates);
      } else {
        setDestination(closest);
        setDestinationCandidates(nearbyCandidates);
      }
      nextRouteControlRef.current =
        role === "origin" && !destination ? "destination" : "compare";
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setCandidateError(
          describeFailure("Could not find nearby road points.", requestError),
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setCandidateLoading(false);
        candidateControllerRef.current = null;
      }
    }
  }

  async function compareRoutes() {
    if (!canCompare || !origin || !destination) return;

    routeControllerRef.current?.abort();

    const controller = new AbortController();
    routeControllerRef.current = controller;

    setRouteResponse(null);
    setRouteError(null);
    setRouteLoading(true);

    try {
      const result = await fetchIdaRoute(
        {
          as_of_utc: asOfUtc,
          origin: {
            node_id: origin.node_id,
            node_level: origin.node_level,
          },
          destination: {
            node_id: destination.node_id,
            node_level: destination.node_level,
          },
        },
        controller.signal,
      );

      if (!controller.signal.aborted) {
        setRouteResponse(result);
      }
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setRouteError(
          describeFailure("Could not compare the routes.", requestError),
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setRouteLoading(false);
        routeControllerRef.current = null;
      }
    }
  }

  const resetRoutePlanner = useCallback(() => {
    candidateControllerRef.current?.abort();
    candidateControllerRef.current = null;
    nextRouteControlRef.current = null;
    setSelectionRole(null);
    setOriginCandidates([]);
    setDestinationCandidates([]);
    setOrigin(null);
    setDestination(null);
    setCandidateLoading(false);
    setCandidateError(null);
    clearRouteResult();
  }, [clearRouteResult]);

  useEffect(() => {
    const next = nextRouteControlRef.current;
    if (candidateLoading || !next) return;
    nextRouteControlRef.current = null;
    const button =
      next === "destination" ? chooseDestinationRef : compareRoutesRef;
    button.current?.focus();
  }, [candidateLoading]);

  useEffect(() => {
    if (!routeResponse) return;
    comparisonHeadingRef.current?.focus({ preventScroll: true });
    comparisonHeadingRef.current?.scrollIntoView({ block: "nearest" });
  }, [routeResponse]);

  function changeFrame(nextIndex: number) {
    const boundedIndex = Math.max(0, Math.min(LAST_FRAME_INDEX, nextIndex));

    if (boundedIndex === frameIndex) return;

    requestControllerRef.current?.abort();
    clearIncidentLookup();
    resetRoutePlanner();
    setPlaying(false);
    setPage(null);
    setSelectedIncidentId(null);
    setLoadingMore(false);
    setError(null);
    setFrameIndex(boundedIndex);
  }

  function retryHour() {
    setError(null);
    setAttempt((current) => current + 1);
  }

  useEffect(() => {
    if (!backendReady) return;
    const controller = new AbortController();

    requestControllerRef.current?.abort();
    requestControllerRef.current = controller;

    void fetchIdaIncidents(asOfUtc, 0, controller.signal)
      .then((firstPage) => {
        if (!controller.signal.aborted) {
          setPage(firstPage);
        }
      })
      .catch((requestError) => {
        if (!controller.signal.aborted) {
          setPlaying(false);
          setError(
            describeFailure(
              "Could not load the incident reports.",
              requestError,
            ),
          );
        }
      });

    return () => {
      controller.abort();
      setError(null); // An old message must not wait for the user's return.

      if (requestControllerRef.current === controller) {
        requestControllerRef.current = null;
      }
    };
  }, [asOfUtc, attempt, backendReady]);

  useEffect(() => {
    if (!playing || !activePage || frameIndex >= LAST_FRAME_INDEX) return;

    const timer = window.setTimeout(() => {
      const nextIndex = Math.min(LAST_FRAME_INDEX, frameIndex + 1);

      requestControllerRef.current?.abort();
      clearIncidentLookup();
      resetRoutePlanner();
      setPage(null);
      setSelectedIncidentId(null);
      setLoadingMore(false);
      setError(null);
      setFrameIndex(nextIndex);

      if (nextIndex === LAST_FRAME_INDEX) {
        setPlaying(false);
      }
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [activePage, clearIncidentLookup, frameIndex, playing, resetRoutePlanner]);

  async function loadMore() {
    const nextOffset = activePage?.pagination.next_offset;
    const controller = requestControllerRef.current;

    if (
      nextOffset == null ||
      loadingMore ||
      !controller ||
      controller.signal.aborted
    ) {
      return;
    }

    setLoadingMore(true);
    setError(null);

    try {
      const nextPage = await fetchIdaIncidents(
        asOfUtc,
        nextOffset,
        controller.signal,
      );

      if (controller.signal.aborted) return;

      setPage((currentPage) => {
        if (
          !currentPage ||
          Date.parse(currentPage.as_of_utc) !== Date.parse(asOfUtc)
        ) {
          return currentPage;
        }

        return {
          ...nextPage,
          incidents: [...currentPage.incidents, ...nextPage.incidents],
        };
      });
    } catch (requestError) {
      if (!controller.signal.aborted) {
        setError(describeFailure("Could not load more reports.", requestError));
      }
    } finally {
      setLoadingMore(false);
    }
  }

  const endpointSteps = [
    {
      role: "origin",
      label: "Start",
      selected: origin,
      candidates: originCandidates,
      other: destination,
    },
    {
      role: "destination",
      label: "Destination",
      selected: destination,
      candidates: destinationCandidates,
      other: origin,
    },
  ] as const;

  return (
    <div className="ida-dashboard">
      <h1>Hurricane Ida replay</h1>

      <section
        className="timeline-panel ida-replay-panel"
        aria-labelledby="ida-timeline-heading"
      >
        <div className="ida-replay-time">
          <h2 id="ida-timeline-heading">Replay timeline</h2>
          <p>
            <strong className="ida-replay-hour">
              Hour {frameIndex + 1} of {FRAME_COUNT}
            </strong>
            {" · "}
            {formatReplayTime(asOfUtc)}
          </p>
        </div>

        <div className="ida-replay-actions">
          <button
            type="button"
            onClick={() => changeFrame(frameIndex - 1)}
            disabled={frameIndex === 0}
          >
            Previous hour
          </button>
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => setPlaying((current) => !current)}
            disabled={frameIndex === LAST_FRAME_INDEX}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={() => changeFrame(frameIndex + 1)}
            disabled={frameIndex === LAST_FRAME_INDEX}
          >
            Next hour
          </button>
        </div>

        <label className="sr-only" htmlFor="ida-replay-hour">
          Replay hour
        </label>
        <input
          id="ida-replay-hour"
          type="range"
          min={0}
          max={LAST_FRAME_INDEX}
          step={1}
          value={frameIndex}
          onChange={(event) => changeFrame(Number(event.currentTarget.value))}
          aria-valuetext={
            "Hour " +
            (frameIndex + 1) +
            " of " +
            FRAME_COUNT +
            ": " +
            formatReplayTime(asOfUtc)
          }
        />
      </section>

      <div className="ida-route-workspace">
        <section
          className="ida-route-planner"
          aria-labelledby="ida-route-planner-heading"
        >
          <h2 id="ida-route-planner-heading">Plan a route</h2>
          <p>
            Pick two spots on the map. Each pin snaps to the nearest road point.
          </p>
          <ol className="ida-route-steps" aria-label="Route planning steps">
            {endpointSteps.map(({ role, label, selected }, index) => (
              <li key={role}>
                <button
                  ref={
                    role === "destination" ? chooseDestinationRef : undefined
                  }
                  type="button"
                  aria-pressed={selectionRole === role}
                  aria-controls="ida-map"
                  data-next={
                    !selectionRole &&
                    (role === "origin" ? !origin : !!origin && !destination)
                  }
                  disabled={
                    !activePage ||
                    candidateLoading ||
                    (role === "destination" && !origin)
                  }
                  onClick={() => beginMapSelection(role)}
                >
                  <span className="ida-step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  Choose {label.toLowerCase()}
                </button>
                {selected && selectionRole !== role && (
                  <p className="ida-step-status">{label} set</p>
                )}
              </li>
            ))}
            <li>
              <button
                ref={compareRoutesRef}
                type="button"
                disabled={!canCompare}
                onClick={compareRoutes}
              >
                <span className="ida-step-number" aria-hidden="true">
                  3
                </span>
                {routeLoading ? "Comparing routes…" : "Compare routes"}
              </button>
            </li>
          </ol>
          {routeLoading && (
            <p role="status">Comparing routes for this replay hour…</p>
          )}
          {routeError && <p role="alert">{routeError}</p>}

          {endpointSteps.some(({ candidates }) => candidates.length > 1) && (
            <details className="ida-road-options">
              <summary>Adjust nearby road points</summary>
              {endpointSteps.map(
                ({ role, label, selected, candidates, other }) =>
                  candidates.length > 1 &&
                  selected && (
                    <label key={role}>
                      {label} road point
                      <select
                        value={roadKey(selected)}
                        disabled={candidateLoading || !!selectionRole}
                        onChange={(event) => {
                          const candidate = candidates.find(
                            (item) =>
                              roadKey(item) === event.currentTarget.value,
                          );
                          if (!candidate) return;

                          if (role === "origin") setOrigin(candidate);
                          else setDestination(candidate);

                          clearRouteResult();
                        }}
                      >
                        {candidates.map((candidate, index) => (
                          <option
                            key={roadKey(candidate)}
                            value={roadKey(candidate)}
                            disabled={
                              !!other && roadKey(other) === roadKey(candidate)
                            }
                          >
                            {index === 0 ? "Closest" : "Option " + (index + 1)}{" "}
                            · {candidate.distance_from_pin_m.toFixed(1)} m from
                            pin
                          </option>
                        ))}
                      </select>
                    </label>
                  ),
              )}
            </details>
          )}
        </section>

        <div className="ida-map-column">
          <section
            id="ida-map"
            className={
              selectionRole ? "map-panel ida-map-picking" : "map-panel"
            }
            aria-labelledby="ida-map-heading"
          >
            <div className="ida-map-heading">
              <h2 id="ida-map-heading">Incident map</h2>
              {selectionRole && (
                <p role="status">
                  {candidateLoading
                    ? "Finding the nearest road point…"
                    : "Select a road for your " +
                      (selectionRole === "origin" ? "start" : "destination") +
                      ". Use the map crosshair and Enter if you’re using a keyboard."}
                </p>
              )}
              {candidateError && <p role="alert">{candidateError}</p>}
              {readiness.state === "connecting" && (
                <p role="status">{readiness.message}</p>
              )}
              {readiness.state === "not-ready" && (
                <ErrorMessage onRetry={retryBackend}>
                  {readiness.message}
                </ErrorMessage>
              )}
              {error && !activePage && (
                <ErrorMessage onRetry={retryHour}>{error}</ErrorMessage>
              )}
              {backendReady && !error && !activePage && (
                <p role="status">Loading reports for this hour…</p>
              )}
            </div>
            <CityMapLoader
              incidents={activePage?.incidents ?? []}
              selectedIncidentId={selectedIncidentId}
              onSelect={handleIncidentSelect}
              selectionRole={selectionRole}
              onMapPointSelect={handleMapPointSelect}
              draftStart={origin}
              draftDestination={destination}
              routeResponse={routeResponse ?? undefined}
            />
          </section>

          {routeResponse && (
            <RouteComparison
              headingRef={comparisonHeadingRef}
              response={routeResponse}
              onSelectIncident={handleWarningIncidentSelect}
            />
          )}
        </div>
      </div>

      {activePage && (
        <div className="ida-report-workspace">
          <section
            className="ida-incidents-panel"
            aria-labelledby="ida-incidents-heading"
          >
            <h2 id="ida-incidents-heading">Incident reports</h2>
            <p role="status">
              Showing {activePage.incidents.length} of{" "}
              {activePage.pagination.total.toLocaleString("en-US")} reports.
            </p>

            <IncidentList
              incidents={activePage.incidents}
              selectedIncidentId={selectedIncidentId}
              displayTimezone={activePage.display_timezone}
              onSelect={handleIncidentSelect}
            />

            {error && <p role="alert">{error}</p>}
            {activePage.pagination.next_offset !== null && (
              <button type="button" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load more reports"}
              </button>
            )}
          </section>

          <section
            className="ida-details-panel"
            aria-labelledby="ida-report-details"
          >
            <h2 ref={reportHeadingRef} id="ida-report-details" tabIndex={-1}>
              Report details
            </h2>
            {incidentLookupLoading ? (
              <p role="status">Loading the linked report…</p>
            ) : incidentLookupError ? (
              <p role="alert">{incidentLookupError}</p>
            ) : (
              <IncidentDetails incident={selectedIncident} />
            )}
          </section>
        </div>
      )}
    </div>
  );
}
