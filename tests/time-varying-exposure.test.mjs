import assert from "node:assert/strict";
import test from "node:test";
import { SOURCE_SIZE, WEEKS_PER_YEAR, generateSourcePopulation } from "../app/simulation.ts";
import {
  DEFAULT_TIME_VARYING_PROTOCOL,
  compareExposureRules,
  createTimeVaryingCohort,
  exposureGroupAt,
  exposureStateCurve,
  summarizeExposureRule,
} from "../app/timeVaryingExposureSimulation.ts";

test("time-varying exposure cohorts are deterministic", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_TIME_VARYING_PROTOCOL.populationSeed,
  );
  const first = createTimeVaryingCohort(source, DEFAULT_TIME_VARYING_PROTOCOL);
  const second = createTimeVaryingCohort(source, DEFAULT_TIME_VARYING_PROTOCOL);
  assert.deepEqual(first, second);
  assert.equal(first.length, DEFAULT_TIME_VARYING_PROTOCOL.sampleSize);
  assert.ok(first.some((person) => (person.recordedSwitchWeek ?? 0) > 0));
});

test("time-updated person-time is split at the recorded switch", () => {
  const people = [
    { biologicalSwitchWeek: 0, recordedSwitchWeek: 0, exitWeek: 10, eventObserved: true, deathWeek: 10 },
    { biologicalSwitchWeek: 5, recordedSwitchWeek: 6, exitWeek: 10, eventObserved: true, deathWeek: 10 },
    { biologicalSwitchWeek: 3, recordedSwitchWeek: null, exitWeek: 4, eventObserved: true, deathWeek: 4 },
    { biologicalSwitchWeek: null, recordedSwitchWeek: null, exitWeek: 10, eventObserved: false, deathWeek: 50 },
  ];
  const summary = summarizeExposureRule(
    people,
    DEFAULT_TIME_VARYING_PROTOCOL,
    "time-updated",
    10,
  );
  assert.ok(Math.abs(summary.grey.personYears - 14 / WEEKS_PER_YEAR) < 1e-12);
  assert.ok(Math.abs(summary.notGrey.personYears - 20 / WEEKS_PER_YEAR) < 1e-12);
  assert.equal(summary.grey.deaths, 2);
  assert.equal(summary.notGrey.deaths, 1);
});

test("ever-exposed moves pre-switch time back to the exposed group", () => {
  const switcher = {
    biologicalSwitchWeek: 5,
    recordedSwitchWeek: 6,
    exitWeek: 10,
    eventObserved: true,
    deathWeek: 10,
  };
  assert.equal(exposureGroupAt(switcher, 2, "time-updated"), "not-grey");
  assert.equal(exposureGroupAt(switcher, 8, "time-updated"), "grey");
  assert.equal(exposureGroupAt(switcher, 2, "ever-exposed"), "grey");

  const comparison = summarizeExposureRule(
    [switcher],
    DEFAULT_TIME_VARYING_PROTOCOL,
    "ever-exposed",
    10,
  );
  assert.ok(Math.abs(comparison.grey.personYears - 10 / WEEKS_PER_YEAR) < 1e-12);
  assert.ok(Math.abs(comparison.misallocatedPersonYears - 6 / WEEKS_PER_YEAR) < 1e-12);
});

test("every rule preserves the cohort's total observed person-time", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_TIME_VARYING_PROTOCOL.populationSeed,
  );
  const cohort = createTimeVaryingCohort(source, DEFAULT_TIME_VARYING_PROTOCOL);
  const expected = cohort.reduce((sum, person) => sum + person.exitWeek, 0) / WEEKS_PER_YEAR;
  for (const summary of compareExposureRules(cohort, DEFAULT_TIME_VARYING_PROTOCOL)) {
    assert.ok(
      Math.abs(summary.grey.personYears + summary.notGrey.personYears - expected) < 1e-9,
    );
  }
  const curve = exposureStateCurve(
    cohort,
    DEFAULT_TIME_VARYING_PROTOCOL,
    "time-updated",
  );
  const last = curve.at(-1);
  assert.equal(
    last.greyAtRisk + last.notGreyAtRisk,
    cohort.filter((person) => !person.eventObserved).length,
  );
  assert.equal(last.cumulativeDeaths, cohort.filter((person) => person.eventObserved).length);
});
