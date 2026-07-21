import assert from "node:assert/strict";
import test from "node:test";
import { SOURCE_SIZE, generateSourcePopulation } from "../app/simulation.ts";
import {
  DEFAULT_OPEN_COHORT_PROTOCOL,
  calendarRiskSet,
  createOpenCohort,
  openCohortEndWeek,
  openCohortKaplanMeier,
  openCohortSnapshot,
} from "../app/openCohortSimulation.ts";

test("open-cohort entries are deterministic and inside the recruitment window", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_OPEN_COHORT_PROTOCOL.populationSeed,
  );
  const first = createOpenCohort(source, DEFAULT_OPEN_COHORT_PROTOCOL);
  const second = createOpenCohort(source, DEFAULT_OPEN_COHORT_PROTOCOL);
  assert.deepEqual(first, second);
  assert.equal(first.length, DEFAULT_OPEN_COHORT_PROTOCOL.sampleSize);
  const lastEntry = DEFAULT_OPEN_COHORT_PROTOCOL.recruitmentYears * 365.25 / 7;
  assert.ok(first.every((person) => person.entryWeek >= 0 && person.entryWeek < lastEntry));
  assert.ok(first.every((person) => person.exitWeek <= openCohortEndWeek(DEFAULT_OPEN_COHORT_PROTOCOL)));
});

test("risk sets and person-time start at each participant's actual entry", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_OPEN_COHORT_PROTOCOL.populationSeed,
  );
  const cohort = createOpenCohort(source, DEFAULT_OPEN_COHORT_PROTOCOL);
  const week = 26;
  const snapshot = openCohortSnapshot(cohort, week, DEFAULT_OPEN_COHORT_PROTOCOL);
  assert.equal(snapshot.actualAtRisk, calendarRiskSet(cohort, week, "delayed-entry"));
  assert.equal(snapshot.selectedAtRisk, calendarRiskSet(cohort, week, "selected-from-start"));
  assert.ok(snapshot.waiting > 0);
  assert.ok(snapshot.actualAtRisk < snapshot.selectedAtRisk);
  assert.ok(snapshot.correctPersonYears < snapshot.naivePersonYears);
  assert.deepEqual(
    openCohortKaplanMeier(cohort, "grey", "since-entry", "delayed-entry"),
    openCohortKaplanMeier(cohort, "grey", "since-entry", "selected-from-start"),
  );
});

test("calendar Kaplan-Meier uses delayed-entry risk sets at event times", () => {
  const people = [
    { group: "grey", entryWeek: 0, exitWeek: 4, eventObserved: true, calendarDeathWeek: 4 },
    { group: "grey", entryWeek: 3, exitWeek: 5, eventObserved: true, calendarDeathWeek: 5 },
    { group: "grey", entryWeek: 6, exitWeek: 10, eventObserved: false, calendarDeathWeek: 20 },
  ];
  const correct = openCohortKaplanMeier(people, "grey", "calendar", "delayed-entry");
  const naive = openCohortKaplanMeier(people, "grey", "calendar", "selected-from-start");
  assert.equal(correct.at(-1).survival, 0);
  assert.ok(Math.abs(naive.at(-1).survival - 1 / 3) < 1e-12);
});

test("simultaneous entry makes correct and naive rules equivalent", () => {
  const source = generateSourcePopulation(
    SOURCE_SIZE,
    DEFAULT_OPEN_COHORT_PROTOCOL.populationSeed,
  );
  const protocol = { ...DEFAULT_OPEN_COHORT_PROTOCOL, recruitmentYears: 0 };
  const cohort = createOpenCohort(source, protocol);
  const snapshot = openCohortSnapshot(cohort, 52, protocol);
  assert.equal(snapshot.waiting, 0);
  assert.equal(snapshot.actualAtRisk, snapshot.selectedAtRisk);
  assert.equal(snapshot.correctPersonYears, snapshot.naivePersonYears);
  assert.deepEqual(
    openCohortKaplanMeier(cohort, "grey", "calendar", "delayed-entry"),
    openCohortKaplanMeier(cohort, "grey", "calendar", "selected-from-start"),
  );
});
