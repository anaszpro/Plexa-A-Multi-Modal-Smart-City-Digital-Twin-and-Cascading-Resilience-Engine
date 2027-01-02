import { useEffect, useEffectEvent, useState } from "react";
import { describeFailure } from "@/services/api-client";

// A short wait before asking. Dragging the time slider over 20 hours then sends
// one request for the last hour instead of 20.
const WAIT_BEFORE_REQUEST_MS = 200;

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

  const next = requests.find(({ key }) => !(key in answers));
  const keyToLoad = next && next.key !== failure?.key ? next.key : null;

  const loadNext = useEffectEvent(async (signal: AbortSignal) => {
    if (!next) return;
    const { key, load, whatFailed } = next;

    try {
      const answer = await load(signal);
      if (signal.aborted) return;
      setAnswers((current) => ({ ...current, [key]: answer }));
    } catch (reason) {
      if (signal.aborted) return;
      setFailure({ key, message: describeFailure(whatFailed, reason) });
    }
  });

  useEffect(() => {
    if (keyToLoad === null) return;
    const controller = new AbortController();
    const timer = setTimeout(
      () => loadNext(controller.signal),
      WAIT_BEFORE_REQUEST_MS,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [keyToLoad]);

  // An old error must not wait for the user who comes back to this page later.
  useEffect(() => () => setFailure(null), []);

  return { answers, failure, retry: () => setFailure(null) };
}
