import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_PROTOCOL,
  MEASUREMENT_BUDGET,
  SOURCE_SIZE,
  WEEKS_PER_YEAR,
  baselineTable,
  bootstrapStandardizedIntervals,
  classifyExposure,
  eligiblePopulation,
  generateSourcePopulation,
  groupSummary,
  kaplanMeier,
  measurementCost,
  populationFlow,
  riskIntervals,
  sampleCohort,
  standardizedSummary,
  standardizedSurvivalCurves,
  studyFeedback,
  studyEndWeek,
} from "../app/simulation.ts";

test("generates a deterministic source population and sample", () => {
  const first = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const second = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  assert.deepEqual(first, second);

  const firstSample = sampleCohort(first, DEFAULT_PROTOCOL);
  const secondSample = sampleCohort(second, DEFAULT_PROTOCOL);
  assert.deepEqual(firstSample, secondSample);
  assert.equal(firstSample.length, DEFAULT_PROTOCOL.sampleSize);
  assert.ok(firstSample.every((person) => person.group === "grey" || person.group === "not-grey"));
});

test("protocol choices change exposure classification and eligibility", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const visibleProtocol = { ...DEFAULT_PROTOCOL, exposureMeasure: "visible" };
  const changedClassifications = source.filter(
    (person) =>
      classifyExposure(person, DEFAULT_PROTOCOL) !==
      classifyExposure(person, visibleProtocol),
  );
  assert.ok(changedClassifications.length > 0);

  const excludeBaldProtocol = { ...DEFAULT_PROTOCOL, baldHandling: "exclude" };
  assert.ok(
    eligiblePopulation(source, excludeBaldProtocol).length <
      eligiblePopulation(source, DEFAULT_PROTOCOL).length,
  );
  assert.ok(measurementCost(DEFAULT_PROTOCOL) <= MEASUREMENT_BUDGET);
});

test("age adjustment removes most of the tutorial's crude association", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const cohort = sampleCohort(source, DEFAULT_PROTOCOL);
  const endWeek = studyEndWeek(DEFAULT_PROTOCOL, cohort);
  const grey = groupSummary(cohort, "grey", endWeek);
  const notGrey = groupSummary(cohort, "not-grey", endWeek);
  const crudeRiskRatio = grey.risk / notGrey.risk;
  const adjusted = standardizedSummary(cohort, DEFAULT_PROTOCOL, endWeek);

  assert.ok(crudeRiskRatio > 2);
  assert.ok(grey.meanAge > notGrey.meanAge + 15);
  assert.ok(adjusted);
  assert.ok(Math.abs(adjusted.riskRatio - 1) < Math.abs(crudeRiskRatio - 1));
  assert.ok(adjusted.riskRatio > 0.7 && adjusted.riskRatio < 1.3);
});

test("Kaplan-Meier and lifetime follow-up respect the selected horizon", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const cohort = sampleCohort(source, DEFAULT_PROTOCOL);
  const endWeek = studyEndWeek(DEFAULT_PROTOCOL, cohort);
  const greySummary = groupSummary(cohort, "grey", endWeek);
  const curve = kaplanMeier(cohort, "grey", endWeek, endWeek);
  const lastPoint = curve.at(-1);
  assert.ok(lastPoint);
  assert.equal(lastPoint.week, endWeek);
  assert.ok(
    Math.abs(lastPoint.survival - (1 - greySummary.risk)) < 1e-10,
  );

  const lifetimeProtocol = { ...DEFAULT_PROTOCOL, followupMode: "lifetime" };
  const lifetimeCohort = sampleCohort(source, lifetimeProtocol);
  const lifetimeEnd = studyEndWeek(lifetimeProtocol, lifetimeCohort);
  assert.ok(lifetimeEnd > 10 * WEEKS_PER_YEAR);
  assert.equal(groupSummary(lifetimeCohort, "grey", lifetimeEnd).risk, 1);
  assert.equal(groupSummary(lifetimeCohort, "not-grey", lifetimeEnd).risk, 1);
});

test("population flow applies every exclusion sequentially", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const flow = populationFlow(source, DEFAULT_PROTOCOL);
  const eligible = eligiblePopulation(source, DEFAULT_PROTOCOL);

  assert.ok(flow.length >= 1);
  assert.equal(flow[0].before, source.length);
  flow.forEach((step, index) => {
    assert.equal(step.before - step.excluded, step.after);
    if (index > 0) assert.equal(step.before, flow[index - 1].after);
  });
  assert.equal(flow.at(-1).after, eligible.length);
});

test("Table 1 exposes only measured covariates and flags age imbalance", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const cohort = sampleCohort(source, DEFAULT_PROTOCOL);
  const rows = baselineTable(cohort, DEFAULT_PROTOCOL);

  assert.deepEqual(rows.map((row) => row.id), DEFAULT_PROTOCOL.measuredCovariates);
  const age = rows.find((row) => row.id === "age");
  assert.ok(age);
  assert.ok(Math.abs(age.standardizedDifference) > 0.1);
});

test("raw confidence intervals contain their estimates", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const cohort = sampleCohort(source, DEFAULT_PROTOCOL);
  const endWeek = studyEndWeek(DEFAULT_PROTOCOL, cohort);
  const intervals = riskIntervals(cohort, endWeek);

  for (const interval of Object.values(intervals)) {
    assert.ok(Number.isFinite(interval.estimate));
    assert.ok(interval.lower <= interval.estimate);
    assert.ok(interval.upper >= interval.estimate);
  }
});

test("standardized survival curves are monotone and end at adjusted risk", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const cohort = sampleCohort(source, DEFAULT_PROTOCOL);
  const endWeek = studyEndWeek(DEFAULT_PROTOCOL, cohort);
  const curves = standardizedSurvivalCurves(cohort, DEFAULT_PROTOCOL, endWeek, 12);
  const adjusted = standardizedSummary(cohort, DEFAULT_PROTOCOL, endWeek);

  assert.ok(adjusted);
  for (const curve of [curves.grey, curves.notGrey]) {
    assert.equal(curve[0].survival, 1);
    assert.equal(curve.at(-1).week, endWeek);
    curve.slice(1).forEach((point, index) => {
      assert.ok(point.survival <= curve[index].survival + 1e-12);
    });
  }
  assert.ok(Math.abs(curves.grey.at(-1).survival - (1 - adjusted.greyRisk)) < 0.02);
  assert.ok(Math.abs(curves.notGrey.at(-1).survival - (1 - adjusted.notGreyRisk)) < 0.02);
});

test("bootstrap intervals are deterministic for the protocol seed", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const cohort = sampleCohort(source, DEFAULT_PROTOCOL);
  const endWeek = studyEndWeek(DEFAULT_PROTOCOL, cohort);
  const first = bootstrapStandardizedIntervals(cohort, DEFAULT_PROTOCOL, endWeek, 30);
  const second = bootstrapStandardizedIntervals(cohort, DEFAULT_PROTOCOL, endWeek, 30);

  assert.ok(first);
  assert.deepEqual(first, second);
  assert.ok(first.replicates >= 20);
  assert.ok(Number.isFinite(first.riskRatio.lower));
  assert.ok(first.riskRatio.lower <= first.riskRatio.upper);
});

test("personal feedback responds to the locked protocol", () => {
  const source = generateSourcePopulation(SOURCE_SIZE, DEFAULT_PROTOCOL.populationSeed);
  const cohort = sampleCohort(source, DEFAULT_PROTOCOL);
  const defaultFeedback = studyFeedback(source, cohort, DEFAULT_PROTOCOL);
  assert.ok(defaultFeedback.some((item) => item.id === "age-adjusted" && item.tone === "good"));

  const weakProtocol = {
    ...DEFAULT_PROTOCOL,
    exposureMeasure: "visible",
    measuredCovariates: ["birthMonth"],
    adjustmentCovariates: ["birthMonth"],
  };
  const weakCohort = sampleCohort(source, weakProtocol);
  const weakFeedback = studyFeedback(source, weakCohort, weakProtocol);
  assert.ok(weakFeedback.some((item) => item.id === "age-unmeasured"));
  assert.ok(weakFeedback.some((item) => item.id === "visible-dyed"));
  assert.ok(weakFeedback.some((item) => item.id === "birth-month"));
});
