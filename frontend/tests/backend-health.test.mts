import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { ApiError, type Failure } from "@/services/api-client";
import {
  fetchBackendHealth,
  findScenarioProblem,
  waitForBackend,
} from "@/services/health/api";

const readyHealth = {
  status: "ready",
  scenarios: {
    ida: { state: "ready", missing_assets: [] },
    "2024": {
      state: "assets_unavailable",
      missing_assets: ["Climate model", "Safety delivery"],
    },
  },
};

const ready = () => Response.json(readyHealth);
// What Next.js answers when it finds no backend.
const offline = () => new Response("Internal Server Error", { status: 500 });

/** Replaces fetch. The last answer repeats for every further request. */
function answerInTurn(...answers: (() => Response)[]) {
  let next = 0;
  return mock.method(globalThis, "fetch", async () =>
    answers[Math.min(next++, answers.length - 1)](),
  );
}

function failsWith(failure: Failure) {
  return (error: unknown) =>
    error instanceof ApiError && error.failure === failure;
}

afterEach(() => mock.restoreAll());

describe("the health check", () => {
  it("asks the backend which scenarios are ready", async () => {
    const fetchMock = answerInTurn(ready);
    const health = await fetchBackendHealth();

    const [address] = fetchMock.mock.calls[0].arguments as unknown[];
    assert.equal(address, "/api/v1/health");
    assert.equal(health.scenarios.ida.state, "ready");
  });

  it("reads the answer of a backend that is not ready", async () => {
    answerInTurn(() =>
      Response.json(
        {
          status: "unavailable",
          scenarios: {
            ida: { state: "initialization_failed", missing_assets: [] },
          },
        },
        { status: 503 },
      ),
    );

    const health = await fetchBackendHealth();
    assert.equal(health.scenarios.ida.state, "initialization_failed");
  });
});

describe("waiting for the backend", () => {
  it("asks again until the backend answers", async () => {
    const fetchMock = answerInTurn(offline, offline, ready);
    const messages: string[] = [];

    const health = await waitForBackend({
      retryEveryMs: 1,
      onWaiting: (error) => messages.push(error.message),
    });

    assert.equal(health.scenarios.ida.state, "ready");
    assert.equal(fetchMock.mock.callCount(), 3);
    assert.deepEqual(messages, [
      "The PLEXA backend is not running, or it is still starting.",
      "The PLEXA backend is not running, or it is still starting.",
    ]);
  });

  it("gives up after the time limit", async () => {
    const fetchMock = answerInTurn(offline);
    await assert.rejects(
      waitForBackend({ retryEveryMs: 5, giveUpAfterMs: 40 }),
      failsWith("backend-offline"),
    );

    const requests = fetchMock.mock.callCount();
    assert.ok(requests > 1, "it should ask more than once");
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.equal(fetchMock.mock.callCount(), requests);
  });

  it("does not ask again when waiting cannot help", async () => {
    mock.method(console, "error", () => {});
    const fetchMock = answerInTurn(() => Response.json({ status: "ready" }));

    await assert.rejects(
      waitForBackend({ retryEveryMs: 1 }),
      failsWith("unreadable-answer"),
    );
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it("stops when the user leaves the page", async () => {
    const fetchMock = mock.method(
      globalThis,
      "fetch",
      async (_address: string, init: RequestInit) => {
        init.signal?.throwIfAborted();
        return offline();
      },
    );
    const page = new AbortController();

    await assert.rejects(
      waitForBackend({
        signal: page.signal,
        retryEveryMs: 60_000,
        onWaiting: () => setTimeout(() => page.abort(), 1),
      }),
      { name: "AbortError" },
    );
    assert.ok(fetchMock.mock.callCount() <= 2);
  });
});

describe("the reason a scenario cannot be opened", () => {
  it("is empty when the data is ready", () => {
    assert.equal(findScenarioProblem(readyHealth, "ida"), null);
  });

  it("names the missing data", () => {
    assert.equal(
      findScenarioProblem(readyHealth, "2024"),
      "The PLEXA backend is running, but data for this scenario is missing: Climate model and Safety delivery.",
    );
  });

  it("covers a failed start and an unknown scenario", () => {
    const failed = {
      scenarios: {
        ida: { state: "initialization_failed", missing_assets: [] },
      },
    };
    assert.match(
      findScenarioProblem(failed, "ida") ?? "",
      /could not load the road network/,
    );
    assert.match(
      findScenarioProblem(failed, "2030") ?? "",
      /has no data for this scenario/,
    );
  });
});
