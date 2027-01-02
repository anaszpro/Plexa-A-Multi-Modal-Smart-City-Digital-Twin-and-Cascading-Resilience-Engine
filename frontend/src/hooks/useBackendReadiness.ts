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

interface PageNeeds {
  /** False if the page works without the backend. Then nothing is checked. */
  backend: boolean;
  /** The scenario whose data has to be there. Without one, any answer is enough. */
  scenarioId?: string;
}

/**
 * Tells a page whether the backend can give it what it needs. While the backend is
 * starting, the hook keeps asking, so the page opens by itself once it is ready.
 */
export function useBackendReadiness({ backend, scenarioId }: PageNeeds) {
  const [readiness, setReadiness] = useState<Readiness>(CONNECTING);
  // What passed the check is not checked again: a scenario, or the backend itself.
  const [passed, setPassed] = useState<string | null>(null);
  // "Try again" raises this number, which makes the effect below run once more.
  const [attempt, setAttempt] = useState(0);
  const subject = scenarioId ?? "backend";
  const ready = backend && subject === passed;

  useEffect(() => {
    if (ready || !backend) return;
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
        const problem = scenarioId && findScenarioProblem(health, scenarioId);
        if (problem) setReadiness({ state: "not-ready", message: problem });
        else setPassed(subject);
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
  }, [attempt, backend, ready, scenarioId, subject]);

  return {
    readiness: ready ? ({ state: "ready" } as const) : readiness,
    retry: () => setAttempt((current) => current + 1),
  };
}
