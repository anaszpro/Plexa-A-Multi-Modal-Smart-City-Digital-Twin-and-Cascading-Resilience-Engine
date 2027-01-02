import { z } from "zod";

/**
 * Every request to the PLEXA backend goes through requestJson() in this file.
 * It sends the request, stops waiting after a time limit and checks the answer.
 * If something goes wrong, it throws an ApiError with a message for the page.
 */

// The browser asks this website, and next.config.ts passes /api/v1 on to the backend.
const API_PATH = "/api/v1";

// The first answer after a backend start can take about 10 seconds.
// Next.js stops waiting after 30 seconds, so this limit has to stay below that.
const TIME_LIMIT_MS = 25_000;

const FAILURE_MESSAGES = {
  "connection-lost": "The connection to this website was lost.",
  "backend-offline":
    "The PLEXA backend is not running, or it is still starting.",
  "too-slow": "The PLEXA backend took too long to answer.",
  "data-unavailable":
    "The PLEXA backend is running, but its data is not available.",
  "request-rejected": "The PLEXA backend did not accept the request.",
  "not-offered":
    "This version of the PLEXA backend does not offer this information.",
  "backend-error": "The PLEXA backend ran into a problem.",
  "unreadable-answer":
    "The PLEXA backend sent an answer this page cannot read.",
} as const;

export type Failure = keyof typeof FAILURE_MESSAGES;

export class ApiError extends Error {
  readonly failure: Failure;

  constructor(failure: Failure, cause?: unknown) {
    super(FAILURE_MESSAGES[failure], { cause });
    this.name = "ApiError";
    this.failure = failure;
  }
}

/** Says what failed and why, for example "Could not compare the routes. The PLEXA backend…" */
export function describeFailure(whatFailed: string, error: unknown) {
  return error instanceof ApiError
    ? `${whatFailed} ${error.message}`
    : whatFailed;
}

interface RequestOptions {
  /** Added to the address, for example ?limit=20. */
  query?: Record<string, string | number>;
  /** Sent as JSON. A request with a body is a POST request. */
  body?: unknown;
  /** Lets the page cancel the request, for example when the user changes the hour. */
  signal?: AbortSignal;
  timeLimitMs?: number;
  /** Error codes that still come with a useful answer, for example 503 from the health check. */
  alsoAccept?: number[];
}

export async function requestJson<Schema extends z.ZodType>(
  path: string,
  schema: Schema,
  {
    query,
    body,
    signal,
    timeLimitMs = TIME_LIMIT_MS,
    alsoAccept = [],
  }: RequestOptions = {},
): Promise<z.infer<Schema>> {
  const timeLimit = AbortSignal.timeout(timeLimitMs);
  let response: Response;
  let text: string;

  try {
    response = await fetch(buildAddress(path, query), {
      ...(body !== undefined && {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
      signal: signal ? AbortSignal.any([signal, timeLimit]) : timeLimit,
    });
    text = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error; // The page cancelled it, so nothing went wrong.
    throw new ApiError(
      timeLimit.aborted ? "too-slow" : "connection-lost",
      error,
    );
  }

  const answer = parseJson(text);
  if (!response.ok && !alsoAccept.includes(response.status)) {
    throw new ApiError(findFailure(response.status, answer), answer);
  }

  const checked = schema.safeParse(answer);
  if (!checked.success) {
    // For developers: shows which field differs from the schema.
    console.error(`Unexpected answer from ${path}:`, checked.error);
    throw new ApiError("unreadable-answer", checked.error);
  }
  return checked.data;
}

function buildAddress(path: string, query: RequestOptions["query"] = {}) {
  const params = new URLSearchParams(
    Object.entries(query).map(([name, value]) => [name, String(value)]),
  );
  return `${API_PATH}${path}${params.size > 0 ? `?${params}` : ""}`;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// The format of the backend's own error answers (backend/src/plexa/cascading/api.py).
const backendErrorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

function findFailure(status: number, answer: unknown): Failure {
  // Without the backend's format, the error came from Next.js: it found no backend.
  if (!backendErrorSchema.safeParse(answer).success) return "backend-offline";
  if (status === 404) return "not-offered";
  if (status === 503) return "data-unavailable";
  return status >= 500 ? "backend-error" : "request-rejected";
}
