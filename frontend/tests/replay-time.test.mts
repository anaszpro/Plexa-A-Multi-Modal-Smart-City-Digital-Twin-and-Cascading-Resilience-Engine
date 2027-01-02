import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatHour,
  formatHourShort,
  getHourStart,
  limitHour,
} from "@/features/scenarios/replay-time";
import {
  FEATURED_SCENARIO,
  findScenario,
} from "@/features/scenarios/scenarios";

const { replay, example } = FEATURED_SCENARIO;

/** Some Node versions put a narrow space before "PM". */
const withPlainSpaces = (text: string) => text.replace(/\s/g, " ");

describe("the hours of the Ida replay", () => {
  it("run from midnight on September 1 to the end of September 2 in New York", () => {
    assert.equal(getHourStart(replay, 1), "2021-09-01T04:00:00Z");
    assert.equal(getHourStart(replay, 48), "2021-09-03T03:00:00Z");
    assert.equal(
      withPlainSpaces(formatHour(replay, 1)),
      "Sep 1, 2021, 12:00 AM EDT",
    );
    assert.equal(withPlainSpaces(formatHourShort(replay, 48)), "Sep 2 · 11 PM");
  });

  it("show 10 PM in New York at hour 23", () => {
    assert.equal(getHourStart(replay, 23), "2021-09-02T02:00:00Z");
    assert.equal(
      withPlainSpaces(formatHour(replay, 23)),
      "Sep 1, 2021, 10:00 PM EDT",
    );
  });

  it("never leave the replay", () => {
    assert.equal(limitHour(replay, 0), 1);
    assert.equal(limitHour(replay, 24), 24);
    assert.equal(limitHour(replay, 49), 48);
  });
});

describe("the prepared example", () => {
  it("has an hour before and after its first warning", () => {
    assert.ok(example.warningHour > 1);
    assert.ok(example.warningHour < replay.hours);
  });

  it("starts and ends at different road points", () => {
    assert.notEqual(example.origin.node_id, example.destination.node_id);
  });
});

describe("the address of a scenario", () => {
  it("opens the scenario with that ID, and the city for anything else", () => {
    assert.equal(findScenario("ida"), FEATURED_SCENARIO);
    assert.equal(findScenario(null), null);
    assert.equal(findScenario("unknown"), null);
  });
});
