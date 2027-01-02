import { useEffect, useState } from "react";
import { ApiError } from "@/services/api-client";
import { findScenarioProblem, waitForBackend } from "@/services/health/api";

type Readiness =
  | { state: "connecting"; message: string }
  | { state: "ready" }
  | { state: "not-ready"; message: string };

const CONNECTING: Readiness = {
  state: "connecting",
  message: "Connecting to the PLEXA backend…",
};

/**
 * Tells a page whether the backend can serve a scenario. While the backend is
 * starting, the hook keeps asking, so the page opens by itself once it is ready.
 * Without a scenario there is nothing to check.
 */
export function useBackendReadiness(scenarioId: string | null) {
  const [readiness, setReadiness] = useState<Readiness>(CONNECTING);
  // A scenario that passed the check is not checked again.
  const [readyScenarioId, setReadyScenarioId] = useState<string | null>(null);
  // "Try again" raises this number, which makes the effect below run once more.
  const [attempt, setAttempt] = useState(0);
  const ready = scenarioId !== null && scenarioId === readyScenarioId;

  useEffect(() => {
    if (ready || scenarioId === null) return;
    const controller = new AbortController();
    const { signal } = controller;

    void waitForBackend({
      signal,
      onWaiting: (error) =>
        setReadiness({
          state: "connecting",
          message: `${error.message} Trying again…`,
        }),
    })
      .then((health) => {
        if (signal.aborted) return;
        const problem = findScenarioProblem(health, scenarioId);
        if (problem) setReadiness({ state: "not-ready", message: problem });
        else setReadyScenarioId(scenarioId);
      })
      .catch((error) => {
        if (signal.aborted) return;
        setReadiness({
          state: "not-ready",
          message:
            error instanceof ApiError
              ? error.message
              : "Could not connect to the PLEXA backend.",
        });
      });

    return () => {
      controller.abort();
      setReadiness(CONNECTING); // An old message must not wait for the user's return.
    };
  }, [attempt, ready, scenarioId]);

  return {
    readiness: ready ? ({ state: "ready" } as const) : readiness,
    retry: () => setAttempt((current) => current + 1),
  };
}
