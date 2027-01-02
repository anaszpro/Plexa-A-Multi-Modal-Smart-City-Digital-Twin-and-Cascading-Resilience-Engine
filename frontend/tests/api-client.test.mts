import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import { z } from "zod";
import {
  ApiError,
  describeFailure,
  type Failure,
  requestJson,
} from "@/services/api-client";

const schema = z.object({ total: z.number() });

/** Replaces fetch, so these tests need neither the website nor the backend. */
function answerWith(body: string, status = 200) {
  return mock.method(
    globalThis,
    "fetch",
    async () => new Response(body, { status }),
  );
}

/** A backend that never answers. Like the real fetch, it stops when told to. */
function neverAnswer() {
  mock.method(globalThis, "fetch", (_address: string, init: RequestInit) => {
    return new Promise((_resolve, reject) => {
      const { signal } = init;
      signal?.addEventListener("abort", () => reject(signal.reason));
    });
  });
}

function failsWith(failure: Failure) {
  return (error: unknown) =>
    error instanceof ApiError && error.failure === failure;
}

afterEach(() => mock.restoreAll());

describe("a request that works", () => {
  it("returns the checked answer", async () => {
    answerWith('{"total": 7941}');
    assert.deepEqual(await requestJson("/incidents", schema), { total: 7941 });
  });

  it("puts the query in the address", async () => {
    const fetchMock = answerWith('{"total": 1}');
    await requestJson("/incidents", schema, {
      query: { scenario: "ida", limit: 20 },
    });

    const [address] = fetchMock.mock.calls[0].arguments as unknown[];
    assert.equal(address, "/api/v1/incidents?scenario=ida&limit=20");
  });

  it("sends a body as a JSON POST request", async () => {
    const fetchMock = answerWith('{"total": 1}');
    await requestJson("/routes", schema, { body: { scenario: "ida" } });

    const [address, init] = fetchMock.mock.calls[0].arguments as unknown as [
      string,
      RequestInit,
    ];
    assert.equal(address, "/api/v1/routes");
    assert.equal(init.method, "POST");
    assert.equal(init.body, '{"scenario":"ida"}');
  });
});

describe("a request that fails", () => {
  const backendError = '{"error": {"code": "some_code", "message": "Details"}}';

  it("says the backend is off when only Next.js answers", async () => {
    answerWith("Internal Server Error", 500);
    await assert.rejects(
      requestJson("/incidents", schema),
      failsWith("backend-offline"),
    );
  });

  it("says the data is not available on 503", async () => {
    answerWith(backendError, 503);
    await assert.rejects(
      requestJson("/incidents", schema),
      failsWith("data-unavailable"),
    );
  });

  it("notices an address that the backend does not have", async () => {
    answerWith(backendError, 404);
    await assert.rejects(
      requestJson("/evaluations", schema),
      failsWith("not-offered"),
    );
  });

  it("separates a rejected request from a backend problem", async () => {
    answerWith(backendError, 422);
    await assert.rejects(
      requestJson("/routes", schema),
      failsWith("request-rejected"),
    );

    answerWith(backendError, 500);
    await assert.rejects(
      requestJson("/routes", schema),
      failsWith("backend-error"),
    );
  });

  it("does not pass on an answer that breaks the schema", async () => {
    const log = mock.method(console, "error", () => {});
    answerWith('{"total": "many"}');

    await assert.rejects(
      requestJson("/incidents", schema),
      failsWith("unreadable-answer"),
    );
    assert.equal(log.mock.callCount(), 1);
  });

  it("notices a lost connection", async () => {
    mock.method(globalThis, "fetch", async () => {
      throw new TypeError("Failed to fetch");
    });
    await assert.rejects(
      requestJson("/incidents", schema),
      failsWith("connection-lost"),
    );
  });

  it("stops waiting after the time limit", async () => {
    neverAnswer();
    await assert.rejects(
      requestJson("/incidents", schema, { timeLimitMs: 20 }),
      failsWith("too-slow"),
    );
  });

  it("is not an error when the page cancels it", async () => {
    neverAnswer();
    const controller = new AbortController();
    const request = requestJson("/incidents", schema, {
      signal: controller.signal,
    });
    controller.abort();

    await assert.rejects(
      request,
      (error: Error) =>
        error.name === "AbortError" && !(error instanceof ApiError),
    );
  });
});

describe("the message on the page", () => {
  it("says what failed and why", () => {
    assert.equal(
      describeFailure(
        "Could not compare the routes.",
        new ApiError("too-slow"),
      ),
      "Could not compare the routes. The PLEXA backend took too long to answer.",
    );
  });

  it("does not show the text of an unknown error", () => {
    assert.equal(
      describeFailure("Could not compare the routes.", new Error("x is null")),
      "Could not compare the routes.",
    );
  });
});
