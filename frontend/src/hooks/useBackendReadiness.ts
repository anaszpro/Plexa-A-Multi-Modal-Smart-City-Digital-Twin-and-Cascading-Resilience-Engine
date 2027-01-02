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
 */
export function useBackendReadiness(scenarioId: string) {
  const [readiness, setReadiness] = useState<Readiness>(CONNECTING);
  // "Try again" raises this number, which makes the effect below run once more.
  const [attempt, setAttempt] = useState(0);
  const ready = readiness.state === "ready";

  useEffect(() => {
    if (ready) return;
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
        setReadiness(
          problem
            ? { state: "not-ready", message: problem }
            : { state: "ready" },
        );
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
      // An old message must not wait for the user's return.
      setReadiness((current) =>
        current.state === "ready" ? current : CONNECTING,
      );
    };
  }, [attempt, ready, scenarioId]);

  return { readiness, retry: () => setAttempt((current) => current + 1) };
}
