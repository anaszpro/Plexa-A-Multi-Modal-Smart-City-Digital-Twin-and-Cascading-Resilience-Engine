import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getCostLines,
  getHourCosts,
  getStepPath,
} from "@/features/route-intelligence/cost-history";
import {
  describeMissingTraffic,
  describeReason,
} from "@/features/route-intelligence/cost-texts";
import { formatHourRange } from "@/features/route-intelligence/format";
import { getNewReports } from "@/features/route-intelligence/report-counts";
import { getExample } from "./example-route.mts";

describe("the sentence below the result", () => {
  it("explains a road warning with the numbers of the backend", () => {
    assert.equal(
      describeReason(getExample()),
      "Road warnings add 175.0 eq. m to the shortest route. The recommended route avoids them.",
    );
  });

  it("does not say that warnings are avoided if some are left", () => {
    const example = getExample();
    example.routes.shortest.penalties_m.road_warning = 350;
    example.routes.recommended.penalties_m.road_warning = 175;

    assert.match(describeReason(example), /350\.0 eq\. m.*has fewer\.$/);
  });

  it("explains a difference that comes from traffic", () => {
    const example = getExample();
    example.routes.shortest.penalties_m = {
      traffic: 80.23,
      missing_traffic: 0,
      road_warning: 0,
    };
    example.routes.recommended.penalties_m.traffic = 5.74;

    assert.match(
      describeReason(example),
      /less estimated traffic.*5\.7 instead of 80\.2 eq\. m/,
    );
  });

  it("does not sell missing data as less traffic", () => {
    const example = getExample();
    example.routes.shortest.penalties_m = {
      traffic: 0,
      missing_traffic: 30,
      road_warning: 0,
    };
    example.routes.recommended.penalties_m.missing_traffic = 0;

    assert.match(describeReason(example), /does not prove/);
  });

  it("never calls a route safe because it has no warning", () => {
    const example = getExample();
    example.changed_from_shortest = false;
    assert.match(describeReason(example), /no other route has a lower cost/);

    example.routes.shortest.penalties_m.road_warning = 0;
    assert.match(describeReason(example), /does not mean the route is safe/);
  });
});

describe("the note about missing traffic estimates", () => {
  it("says that the comparison tells nothing about traffic at 0% coverage", () => {
    const example = getExample();
    for (const route of [example.routes.shortest, example.routes.recommended]) {
      route.traffic_coverage = { covered_distance_m: 0, percent: 0 };
    }
    example.routes.shortest.penalties_m.missing_traffic = 185.4;
    example.routes.recommended.penalties_m.missing_traffic = 189.9;

    const note = describeMissingTraffic(example);
    assert.match(note!.title, /^No traffic estimates/);
    assert.match(note!.text, /185\.4 and 189\.9 eq\. m.*nothing about traffic/);
  });

  it("is shorter if only some streets have no estimate", () => {
    const note = describeMissingTraffic(getExample());
    assert.match(note!.title, /^Some streets/);
    assert.match(note!.text, /0\.0 and 18\.8 eq\. m/);
  });

  it("is left out if nothing is missing", () => {
    const example = getExample();
    example.routes.recommended.penalties_m.missing_traffic = 0;

    assert.equal(describeMissingTraffic(example), null);
  });
});

describe("the cost chart", () => {
  it("reads the costs of an hour from the answer of the backend", () => {
    const costs = getHourCosts(getExample());
    assert.equal(costs?.shortest, 275);
    assert.equal(costs?.recommended, 143.75);
    assert.equal(costs?.reduction.toFixed(1), "47.7");
    assert.equal(costs?.warning, true);
    assert.equal(getHourCosts(null), null);
  });

  it("uses round numbers with space around the values", () => {
    assert.deepEqual(
      getCostLines([803.4, 978.4, 1153.4]),
      [600, 800, 1000, 1200],
    );
    assert.deepEqual(getCostLines([299.9, 376.9]), [250, 300, 350, 400]);
  });

  it("also works if the cost never changes", () => {
    const lines = getCostLines([581.2, 581.2]);
    assert.ok(lines[0] < 581.2);
    assert.ok(lines[lines.length - 1] > 581.2);
  });

  it("draws one step per hour and leaves a gap where an hour is missing", () => {
    assert.equal(getStepPath([null, 40, 10, null, 25]), "M1 40H2V10H3M4 25H5");
  });
});

describe("the chart of new reports", () => {
  it("shows the difference to the hour before", () => {
    assert.deepEqual(getNewReports([1, 7104, 7941]), [null, 7103, 837]);
  });

  it("shows nothing while one of the two totals is missing", () => {
    assert.deepEqual(getNewReports([7104, null, 9460]), [null, null, null]);
  });
});

describe("the hour of the estimates", () => {
  it("is written in the time zone of the scenario, without dates at midnight", () => {
    const range = formatHourRange(
      "2021-09-02T03:00:00Z",
      "2021-09-02T04:00:00Z",
      "America/New_York",
    );
    assert.equal(range.replace(/\s/g, " "), "11 PM – 12 AM");
  });
});
