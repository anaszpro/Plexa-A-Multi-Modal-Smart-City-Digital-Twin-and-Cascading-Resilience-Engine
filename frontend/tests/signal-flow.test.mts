import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DOMAINS,
  ENGINE,
  getSignalStep,
  STEP_COUNT,
} from "@/features/overview/signal-flow";

const steps = Array.from({ length: STEP_COUNT }, (_, step) =>
  getSignalStep(step),
);
const domainIds = DOMAINS.map(({ id }) => id).sort();

describe("Overview signal flow", () => {
  it("has four domains", () => {
    assert.deepEqual(domainIds, [
      "citizen-signals",
      "environment",
      "infrastructure",
      "mobility",
    ]);
  });

  it("lets every domain send one signal and receive one signal per cycle", () => {
    const senders = steps.filter((step) => step.travel && !step.engineActive);
    const receivers = steps.filter((step) => step.travel && step.engineActive);

    assert.deepEqual(
      senders.map((step) => step.activeDomain).sort(),
      domainIds,
    );
    assert.deepEqual(
      receivers.map((step) => step.activeDomain).sort(),
      domainIds,
    );
  });

  it("always passes through the engine between two domains", () => {
    steps.forEach((step, index) => {
      const next = steps[(index + 1) % STEP_COUNT];
      if (step.activeDomain && next.activeDomain) {
        assert.equal(step.activeDomain, next.activeDomain);
      }
    });
  });

  it("repeats without a jump: the last receiver sends the first signal", () => {
    assert.equal(steps.at(-1)?.activeDomain, steps[0].activeDomain);
  });

  it("moves each signal along the line between its domain and the engine", () => {
    for (const { activeDomain, travel } of steps) {
      if (!travel) continue;
      const domain = DOMAINS.find(({ id }) => id === activeDomain)!;

      for (const point of [travel.from, travel.to]) {
        const acrossX = (point.x - domain.x) / (ENGINE.x - domain.x);
        const acrossY = (point.y - domain.y) / (ENGINE.y - domain.y);
        assert.ok(
          Math.abs(acrossX - acrossY) < 1e-9,
          "the point is off the line",
        );
        assert.ok(acrossX > 0 && acrossX < 1, "the point is outside the line");
      }
    }
  });

  it("takes 3.6 seconds per signal", () => {
    const total = steps.reduce((sum, step) => sum + step.duration, 0);
    assert.equal(total, DOMAINS.length * 3600);
  });
});
