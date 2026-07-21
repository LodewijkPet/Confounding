import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_PROTOCOL,
  SOURCE_SIZE,
  generateSourcePopulation,
  groupSummary,
  sampleCohort,
  standardizedSummary,
  studyEndWeek,
} from "../app/simulation.ts";

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

test("tutorial calibration shows confounding across many deterministic worlds", () => {
  const results = [];
  for (let index = 0; index < 60; index += 1) {
    const protocol = {
      ...DEFAULT_PROTOCOL,
      populationSeed: DEFAULT_PROTOCOL.populationSeed + index * 7919,
      sampleSeed: DEFAULT_PROTOCOL.sampleSeed + index * 104729,
    };
    const source = generateSourcePopulation(SOURCE_SIZE, protocol.populationSeed);
    const cohort = sampleCohort(source, protocol);
    const endWeek = studyEndWeek(protocol, cohort);
    const grey = groupSummary(cohort, "grey", endWeek);
    const notGrey = groupSummary(cohort, "not-grey", endWeek);
    const adjusted = standardizedSummary(cohort, protocol, endWeek, 1000);
    if (!grey.n || !notGrey.n || !notGrey.risk || !adjusted || !Number.isFinite(adjusted.riskRatio)) continue;
    results.push({
      crude: grey.risk / notGrey.risk,
      adjusted: adjusted.riskRatio,
    });
  }

  assert.ok(results.length >= 55);
  assert.ok(median(results.map((result) => result.crude)) > 2.5);
  assert.ok(median(results.map((result) => result.adjusted)) > 0.7);
  assert.ok(median(results.map((result) => result.adjusted)) < 1.5);
  const correctionImproves = results.filter(
    (result) => Math.abs(result.adjusted - 1) < Math.abs(result.crude - 1),
  ).length / results.length;
  assert.ok(correctionImproves > 0.9);
});
