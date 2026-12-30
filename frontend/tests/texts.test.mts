import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatMetres,
  formatPercent,
  formatReportTime,
} from "@/features/route-intelligence/format";
import { describeClassification } from "@/services/incidents/classification";
import { formatStreetName } from "@/services/routes/street-names";

function classify(status: string, hazard_type: string | null) {
  return describeClassification({
    status,
    hazard_type,
    reason_code: null,
    rule_id: null,
    severity: null,
    severity_basis: null,
    score: null,
    warnings: [],
  });
}

describe("the classification of a report", () => {
  it("names the kind of rule that matched", () => {
    assert.equal(classify("ok", "flood").category, "flood");
    assert.equal(classify("ok", "road_blockage").category, "blockage");
    assert.equal(classify("skipped", null).category, "other");
    assert.equal(classify("error", null).category, "other");
  });

  it("speaks of a match, never of a confirmed hazard", () => {
    for (const hazard of ["flood", "road_blockage"]) {
      const { label } = classify("ok", hazard);
      assert.match(label, /rule match/);
      assert.doesNotMatch(label, /confirmed|verified|closed/i);
    }
  });
});

describe("numbers, times and names", () => {
  it("shows metres with one decimal", () => {
    assert.equal(formatMetres(618), "618.0");
    assert.equal(formatMetres(1_153.39), "1,153.4");
  });

  it("does not show a tiny saving as 0%", () => {
    assert.equal(formatPercent(15.91), "15.9%");
    assert.equal(formatPercent(0.01), "less than 0.1%");
    assert.equal(formatPercent(0), "0.0%");
  });

  it("shows report times in the time zone of the scenario", () => {
    const text = formatReportTime("2021-09-02T01:59:00Z", "America/New_York");
    assert.equal(text.replace(/\s/g, " "), "Sep 1, 9:59 PM");
  });

  it("writes street names the way people read them", () => {
    assert.equal(formatStreetName("EAST 8 STREET"), "East 8 Street");
    assert.equal(formatStreetName("FDR DRIVE"), "FDR Drive");
  });
});
