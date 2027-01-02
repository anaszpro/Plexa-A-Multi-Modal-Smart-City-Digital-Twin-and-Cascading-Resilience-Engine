import { useBackendReadiness } from "@/hooks/useBackendReadiness";
import { useRequests } from "@/hooks/useRequests";
import { fetchEvaluations } from "@/services/evaluations/api";
import type { Evaluations } from "@/services/evaluations/schema";

type EvaluationsState =
  | { state: "loading"; message: string }
  | { state: "failed"; message: string; retry: () => void }
  /** This version of the backend has no address for the results. */
  | { state: "not-offered" }
  | { state: "ready"; evaluations: Evaluations };

const REQUEST = {
  key: "evaluations",
  load: fetchEvaluations,
  whatFailed: "Could not load the evaluation results.",
};

/**
 * Loads the evaluation results as soon as the backend answers. They stay until the user
 * reloads the page. After a problem, the page asks again when the user comes back to it.
 */
export function useEvaluations(): EvaluationsState {
  const { readiness, retry: reconnect } = useBackendReadiness({
    backend: true,
  });
  const ready = readiness.state === "ready";
  const { answers, failure, retry } = useRequests(ready ? [REQUEST] : []);

  if (readiness.state === "connecting") {
    return { state: "loading", message: readiness.message };
  }
  if (readiness.state === "not-ready") {
    return { state: "failed", message: readiness.message, retry: reconnect };
  }
  if (failure?.reason === "not-offered") return { state: "not-offered" };
  if (failure) return { state: "failed", message: failure.message, retry };

  const evaluations = answers[REQUEST.key];
  return evaluations
    ? { state: "ready", evaluations }
    : { state: "loading", message: "Loading the evaluation results…" };
}
