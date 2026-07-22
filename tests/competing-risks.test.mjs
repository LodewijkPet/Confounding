import assert from "node:assert/strict";
import test from "node:test";
import { SOURCE_SIZE, generateSourcePopulation } from "../app/simulation.ts";
import {
  DEFAULT_COMPETING_RISK_PROTOCOL,
  causeSummaries,
  competingRiskEndWeek,
  competingRiskSnapshot,
  createCompetingRiskCohort,
  cumulativeIncidenceCurve,
  naiveOneMinusKaplanMeier,
} from "../app/competingRisksSimulation.ts";

test("competing-risk cohorts are deterministic", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_COMPETING_RISK_PROTOCOL.populationSeed,
  );
  const first = createCompetingRiskCohort(source, DEFAULT_COMPETING_RISK_PROTOCOL);
  const second = createCompetingRiskCohort(source, DEFAULT_COMPETING_RISK_PROTOCOL);
  assert.deepEqual(first, second);
  assert.equal(first.length, DEFAULT_COMPETING_RISK_PROTOCOL.sampleSize);
});

test("Aalen-Johansen cumulative incidence matches a hand calculation", () => {
  const people = [
    { group: "grey", deathWeek: 1, deathCause: "Cardiovasculair" },
    { group: "grey", deathWeek: 2, deathCause: "Kanker" },
    { group: "grey", deathWeek: 3, deathCause: "Cardiovasculair" },
    { group: "grey", deathWeek: 20, deathCause: "Overig" },
  ];
  const correct = cumulativeIncidenceCurve(
    people,
    "Cardiovasculair",
    10,
    10,
  );
  const naive = naiveOneMinusKaplanMeier(
    people,
    "Cardiovasculair",
    10,
    10,
  );
  assert.ok(Math.abs(correct.at(-1).targetCif - 0.5) < 1e-12);
  assert.ok(Math.abs(correct.at(-1).competingCif - 0.25) < 1e-12);
  assert.ok(Math.abs(correct.at(-1).eventFree - 0.25) < 1e-12);
  assert.ok(Math.abs(naive.at(-1).risk - 0.625) < 1e-12);
  assert.ok(naive.at(-1).risk > correct.at(-1).targetCif);
});

test("cause-specific cumulative incidences sum to all-cause risk", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_COMPETING_RISK_PROTOCOL.populationSeed,
  );
  const cohort = createCompetingRiskCohort(source, DEFAULT_COMPETING_RISK_PROTOCOL);
  const endWeek = competingRiskEndWeek(DEFAULT_COMPETING_RISK_PROTOCOL);
  const summaries = causeSummaries(cohort, endWeek);
  const snapshot = competingRiskSnapshot(
    cohort,
    DEFAULT_COMPETING_RISK_PROTOCOL,
    endWeek,
  );
  const summedIncidence = summaries.reduce(
    (sum, summary) => sum + summary.cumulativeIncidence,
    0,
  );
  assert.ok(
    Math.abs(summedIncidence - (snapshot.targetEvents + snapshot.competingEvents) / cohort.length) < 1e-12,
  );
  assert.equal(snapshot.atRisk, 0);
  assert.equal(
    snapshot.targetEvents + snapshot.competingEvents + snapshot.censored,
    cohort.length,
  );
});

test("changing the target cause preserves event-free probability", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_COMPETING_RISK_PROTOCOL.populationSeed,
  );
  const cohort = createCompetingRiskCohort(source, DEFAULT_COMPETING_RISK_PROTOCOL);
  const endWeek = competingRiskEndWeek(DEFAULT_COMPETING_RISK_PROTOCOL);
  const cardiovascular = cumulativeIncidenceCurve(
    cohort,
    "Cardiovasculair",
    endWeek,
    endWeek,
  );
  const cancer = cumulativeIncidenceCurve(
    cohort,
    "Kanker",
    endWeek,
    endWeek,
  );
  assert.equal(cardiovascular.at(-1).eventFree, cancer.at(-1).eventFree);
  assert.notEqual(cardiovascular.at(-1).targetCif, cancer.at(-1).targetCif);
});
