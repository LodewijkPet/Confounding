import {
  DEFAULT_PROTOCOL,
  WEEKS_PER_YEAR,
  sampleCohort,
  type CohortPerson,
  type HairGroup,
  type Person,
  type StudyProtocol,
} from "./simulation.ts";

export type ExposureAnalysisRule =
  | "time-updated"
  | "baseline-fixed"
  | "ever-exposed";

export interface TimeVaryingExposureProtocol {
  followupYears: 5 | 10 | 20;
  sampleSize: 100 | 200;
  greyThreshold: 40 | 50 | 60;
  measurementEveryYears: 1 | 2 | 5;
  analysisRule: ExposureAnalysisRule;
  populationSeed: number;
  sampleSeed: number;
  progressionSeed: number;
}

export interface TimeVaryingPerson extends CohortPerson {
  baselineGreyPercentage: number;
  annualGreyChange: number;
  biologicalSwitchWeek: number | null;
  recordedSwitchWeek: number | null;
  exitWeek: number;
  eventObserved: boolean;
}

export interface ExposureGroupSummary {
  group: HairGroup;
  deaths: number;
  personYears: number;
  incidencePerThousand: number;
}

export interface ExposureAnalysisSummary {
  rule: ExposureAnalysisRule;
  grey: ExposureGroupSummary;
  notGrey: ExposureGroupSummary;
  rateRatio: number;
  misallocatedPersonYears: number;
}

export interface TimeVaryingSnapshot {
  week: number;
  atRisk: number;
  deaths: number;
  biologicallyGrey: number;
  recordedGrey: number;
  biologicalSwitches: number;
  recordedSwitches: number;
  greyPersonYears: number;
  notGreyPersonYears: number;
}

export interface ExposureStatePoint {
  week: number;
  greyAtRisk: number;
  notGreyAtRisk: number;
  cumulativeDeaths: number;
}

export const EXPOSURE_RULE_LABELS: Record<ExposureAnalysisRule, string> = {
  "time-updated": "Tijd-geüpdatet",
  "baseline-fixed": "Alleen baseline",
  "ever-exposed": "Ooit grijs, vanaf dag 1",
};

export const DEFAULT_TIME_VARYING_PROTOCOL: TimeVaryingExposureProtocol = {
  followupYears: 20,
  sampleSize: 200,
  greyThreshold: 50,
  measurementEveryYears: 2,
  analysisRule: "time-updated",
  populationSeed: DEFAULT_PROTOCOL.populationSeed,
  sampleSeed: DEFAULT_PROTOCOL.sampleSeed,
  progressionSeed: 271828,
};

export function timeVaryingEndWeek(protocol: TimeVaryingExposureProtocol) {
  return protocol.followupYears * WEEKS_PER_YEAR;
}

function baseProtocol(protocol: TimeVaryingExposureProtocol): StudyProtocol {
  return {
    ...DEFAULT_PROTOCOL,
    followupMode: "fixed",
    followupYears: protocol.followupYears,
    sampleSize: protocol.sampleSize,
    greyThreshold: protocol.greyThreshold,
    populationSeed: protocol.populationSeed,
    sampleSeed: protocol.sampleSeed,
  };
}

function progressionFraction(personId: number, seed: number) {
  let value = (seed ^ Math.imul(personId + 1, 0x9e3779b1)) >>> 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

export function createTimeVaryingCohort(
  source: Person[],
  protocol: TimeVaryingExposureProtocol,
): TimeVaryingPerson[] {
  const endWeek = timeVaryingEndWeek(protocol);
  const measurementWeeks = protocol.measurementEveryYears * WEEKS_PER_YEAR;
  return sampleCohort(source, baseProtocol(protocol)).map((person) => {
    const baselineGreyPercentage = person.naturalGreyPercentage;
    const annualGreyChange =
      1.05 + progressionFraction(person.id, protocol.progressionSeed) * 1.55 +
      (person.smoker ? 0.2 : 0);
    const biologicalSwitchWeek = baselineGreyPercentage >= protocol.greyThreshold
      ? 0
      : ((protocol.greyThreshold - baselineGreyPercentage) / annualGreyChange) *
        WEEKS_PER_YEAR;
    const scheduledMeasurement = biologicalSwitchWeek === 0
      ? 0
      : Math.ceil(biologicalSwitchWeek / measurementWeeks) * measurementWeeks;
    const exitWeek = Math.min(person.deathWeek, endWeek);
    const recordedSwitchWeek = scheduledMeasurement <= exitWeek
      ? scheduledMeasurement
      : null;
    return {
      ...person,
      baselineGreyPercentage,
      annualGreyChange,
      biologicalSwitchWeek:
        biologicalSwitchWeek <= endWeek ? biologicalSwitchWeek : null,
      recordedSwitchWeek,
      exitWeek,
      eventObserved: person.deathWeek <= endWeek,
    };
  });
}

export function greyPercentageAt(person: TimeVaryingPerson, week: number) {
  return Math.min(
    100,
    person.baselineGreyPercentage +
      person.annualGreyChange * (Math.max(0, week) / WEEKS_PER_YEAR),
  );
}

export function exposureGroupAt(
  person: TimeVaryingPerson,
  week: number,
  rule: ExposureAnalysisRule,
): HairGroup {
  if (rule === "baseline-fixed") {
    return person.biologicalSwitchWeek === 0 ? "grey" : "not-grey";
  }
  if (rule === "ever-exposed") {
    return person.recordedSwitchWeek !== null ? "grey" : "not-grey";
  }
  return person.recordedSwitchWeek !== null && person.recordedSwitchWeek <= week
    ? "grey"
    : "not-grey";
}

function overlapWeeks(
  person: TimeVaryingPerson,
  horizon: number,
  rule: ExposureAnalysisRule,
  group: HairGroup,
) {
  const exit = Math.min(person.exitWeek, horizon);
  if (exit <= 0) return 0;
  if (rule !== "time-updated") {
    return exposureGroupAt(person, 0, rule) === group ? exit : 0;
  }
  const switchWeek = person.recordedSwitchWeek;
  if (switchWeek === null || switchWeek >= exit) {
    return group === "not-grey" ? exit : 0;
  }
  if (switchWeek <= 0) return group === "grey" ? exit : 0;
  return group === "grey" ? exit - switchWeek : switchWeek;
}

export function summarizeExposureRule(
  people: TimeVaryingPerson[],
  protocol: TimeVaryingExposureProtocol,
  rule: ExposureAnalysisRule,
  throughWeek = timeVaryingEndWeek(protocol),
): ExposureAnalysisSummary {
  const horizon = Math.max(0, Math.min(throughWeek, timeVaryingEndWeek(protocol)));
  const summarize = (group: HairGroup): ExposureGroupSummary => {
    const personWeeks = people.reduce(
      (sum, person) => sum + overlapWeeks(person, horizon, rule, group),
      0,
    );
    const deaths = people.filter(
      (person) =>
        person.eventObserved &&
        person.deathWeek <= horizon &&
        exposureGroupAt(person, person.deathWeek, rule) === group,
    ).length;
    const personYears = personWeeks / WEEKS_PER_YEAR;
    return {
      group,
      deaths,
      personYears,
      incidencePerThousand: personYears > 0 ? (deaths / personYears) * 1000 : 0,
    };
  };
  const grey = summarize("grey");
  const notGrey = summarize("not-grey");
  const correctGreyWeeks = people.reduce(
    (sum, person) => sum + overlapWeeks(person, horizon, "time-updated", "grey"),
    0,
  );
  const chosenGreyWeeks = people.reduce(
    (sum, person) => sum + overlapWeeks(person, horizon, rule, "grey"),
    0,
  );
  return {
    rule,
    grey,
    notGrey,
    rateRatio:
      notGrey.incidencePerThousand > 0
        ? grey.incidencePerThousand / notGrey.incidencePerThousand
        : Number.NaN,
    misallocatedPersonYears:
      Math.abs(chosenGreyWeeks - correctGreyWeeks) / WEEKS_PER_YEAR,
  };
}

export function compareExposureRules(
  people: TimeVaryingPerson[],
  protocol: TimeVaryingExposureProtocol,
) {
  return (["time-updated", "baseline-fixed", "ever-exposed"] as const).map(
    (rule) => summarizeExposureRule(people, protocol, rule),
  );
}

export function timeVaryingSnapshot(
  people: TimeVaryingPerson[],
  protocol: TimeVaryingExposureProtocol,
  week: number,
): TimeVaryingSnapshot {
  const horizon = Math.max(0, Math.min(week, timeVaryingEndWeek(protocol)));
  const summary = summarizeExposureRule(
    people,
    protocol,
    protocol.analysisRule,
    horizon,
  );
  const living = people.filter((person) => person.exitWeek > horizon);
  return {
    week: horizon,
    atRisk: living.length,
    deaths: people.filter(
      (person) => person.eventObserved && person.deathWeek <= horizon,
    ).length,
    biologicallyGrey: living.filter(
      (person) =>
        person.biologicalSwitchWeek !== null &&
        person.biologicalSwitchWeek <= horizon,
    ).length,
    recordedGrey: living.filter(
      (person) =>
        person.recordedSwitchWeek !== null && person.recordedSwitchWeek <= horizon,
    ).length,
    biologicalSwitches: people.filter(
      (person) =>
        person.biologicalSwitchWeek !== null &&
        person.biologicalSwitchWeek > 0 &&
        person.biologicalSwitchWeek <= horizon &&
        person.biologicalSwitchWeek <= person.exitWeek,
    ).length,
    recordedSwitches: people.filter(
      (person) =>
        person.recordedSwitchWeek !== null &&
        person.recordedSwitchWeek > 0 &&
        person.recordedSwitchWeek <= horizon,
    ).length,
    greyPersonYears: summary.grey.personYears,
    notGreyPersonYears: summary.notGrey.personYears,
  };
}

export function exposureStateCurve(
  people: TimeVaryingPerson[],
  protocol: TimeVaryingExposureProtocol,
  rule: ExposureAnalysisRule,
  throughWeek = timeVaryingEndWeek(protocol),
  points = 41,
): ExposureStatePoint[] {
  const horizon = Math.max(0, Math.min(throughWeek, timeVaryingEndWeek(protocol)));
  return Array.from({ length: points }, (_, index) => {
    const week = points === 1 ? horizon : (horizon * index) / (points - 1);
    const living = people.filter(
      (person) =>
        person.exitWeek >= week &&
        !(person.eventObserved && person.deathWeek <= week),
    );
    return {
      week,
      greyAtRisk: living.filter(
        (person) => exposureGroupAt(person, week, rule) === "grey",
      ).length,
      notGreyAtRisk: living.filter(
        (person) => exposureGroupAt(person, week, rule) === "not-grey",
      ).length,
      cumulativeDeaths: people.filter(
        (person) => person.eventObserved && person.deathWeek <= week,
      ).length,
    };
  });
}
