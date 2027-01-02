import { ApiError, type Failure, requestJson } from "@/services/api-client";
import { type BackendHealth, backendHealthSchema } from "./schema";

/** Asks the backend once which scenarios are ready. */
export function fetchBackendHealth(signal?: AbortSignal) {
  return requestJson("/health", backendHealthSchema, {
    signal,
    timeLimitMs: 10_000,
    // With 503 the backend says that nothing is ready, and the answer tells why.
    alsoAccept: [503],
  });
}

// These problems can go away by themselves, for example while the backend starts.
const TEMPORARY_FAILURES: Failure[] = [
  "backend-offline",
  "too-slow",
  "connection-lost",
];

interface WaitOptions {
  signal?: AbortSignal;
  /** Called each time the backend did not answer and will be asked again. */
  onWaiting?: (error: ApiError) => void;
  retryEveryMs?: number;
  giveUpAfterMs?: number;
}

/**
 * Asks every 3 seconds until the backend answers, and gives up after two minutes.
 * The backend needs about half a minute to start.
 */
export async function waitForBackend({
  signal,
  onWaiting,
  retryEveryMs = 3_000,
  giveUpAfterMs = 120_000,
}: WaitOptions = {}): Promise<BackendHealth> {
  const giveUpAt = Date.now() + giveUpAfterMs;

  while (true) {
    try {
      return await fetchBackendHealth(signal);
    } catch (error) {
      const temporary =
        error instanceof ApiError && TEMPORARY_FAILURES.includes(error.failure);
      if (signal?.aborted || !temporary || Date.now() >= giveUpAt) throw error;
      onWaiting?.(error);
    }
    await pause(retryEveryMs, signal);
  }
}

/** Ends early when the page cancels, so nothing keeps running in the background. */
function pause(durationMs: number, signal?: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, durationMs);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** Says why a scenario cannot be opened. Returns null when its data is ready. */
export function findScenarioProblem(health: BackendHealth, scenarioId: string) {
  const scenario = health.scenarios[scenarioId];

  if (scenario?.state === "ready") return null;
  if (scenario?.state === "initialization_failed") {
    return "The PLEXA backend is running, but it could not load the road network.";
  }
  if (scenario?.missing_assets.length) {
    const missing = new Intl.ListFormat("en").format(scenario.missing_assets);
    return `The PLEXA backend is running, but data for this scenario is missing: ${missing}.`;
  }
  return "The PLEXA backend is running, but it has no data for this scenario.";
}
