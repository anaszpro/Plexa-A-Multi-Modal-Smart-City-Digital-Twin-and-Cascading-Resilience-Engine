import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ApiError, describeFailure, type Failure } from "@/services/api-client";

// A short wait after the user changes something. Dragging the time slider over 20 hours
// then sends one request for the last hour instead of 20.
const WAIT_AFTER_CHANGE_MS = 200;

export interface PlannedRequest<Answer> {
  /** Requests with the same key ask for the same thing. */
  key: string;
  load: (signal: AbortSignal) => Promise<Answer>;
  /** The start of the error message, for example "Could not compare the routes." */
  whatFailed: string;
}

/** The request that failed, and the message for the user. */
interface FailedRequest {
  key: string;
  message: string;
  /** What went wrong, for a page that treats one of the reasons in its own way. */
  reason?: Failure;
}

/**
 * Loads what a page needs, one request at a time, the most important one first.
 *
 * - Every answer is kept under its key. Going back to an hour needs no new request,
 *   and a late answer can never replace the answer for another hour.
 * - When the page no longer needs the running request, it is cancelled.
 * - After an error nothing more is sent until the user tries again.
 */
export function useRequests<Answer>(requests: PlannedRequest<Answer>[]) {
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [failure, setFailure] = useState<FailedRequest | null>(null);
  // After an answer, the next request in the line follows at once.
  const waitRef = useRef(WAIT_AFTER_CHANGE_MS);

  const next = requests.find(({ key }) => !(key in answers));
  const keyToLoad = next && next.key !== failure?.key ? next.key : null;

  const loadNext = useEffectEvent(async (signal: AbortSignal) => {
    if (!next) return;
    const { key, load, whatFailed } = next;

    try {
      const answer = await load(signal);
      if (signal.aborted) return;
      waitRef.current = 0;
      setAnswers((current) => ({ ...current, [key]: answer }));
    } catch (error) {
      if (signal.aborted) return;
      setFailure({
        key,
        message: describeFailure(whatFailed, error),
        reason: error instanceof ApiError ? error.failure : undefined,
      });
    }
  });

  useEffect(() => {
    const wait = waitRef.current;
    waitRef.current = WAIT_AFTER_CHANGE_MS;
    if (keyToLoad === null) return;

    const controller = new AbortController();
    const timer = setTimeout(() => loadNext(controller.signal), wait);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [keyToLoad]);

  // An old error must not wait for the user who comes back to this page later.
  useEffect(() => () => setFailure(null), []);

  return { answers, failure, retry: () => setFailure(null) };
}
