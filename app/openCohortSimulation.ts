import {
  DEFAULT_PROTOCOL,
  WEEKS_PER_YEAR,
  sampleCohort,
  type CohortPerson,
  type CurvePoint,
  type HairGroup,
  type Person,
  type StudyProtocol,
} from "./simulation.ts";

export type RiskSetRule = "delayed-entry" | "selected-from-start";
export type OpenCohortTimeScale = "calendar" | "since-entry";

export interface OpenCohortProtocol {
  recruitmentYears: 0 | 1 | 2 | 3;
  studyYears: 5 | 8;
  sampleSize: 100 | 200;
  riskSetRule: RiskSetRule;
  timeScale: OpenCohortTimeScale;
  populationSeed: number;
  sampleSeed: number;
  entrySeed: number;
}

export interface OpenCohortPerson extends CohortPerson {
  entryWeek: number;
  calendarDeathWeek: number;
  exitWeek: number;
  eventObserved: boolean;
}

export interface OpenCohortSnapshot {
  week: number;
  waiting: number;
  entered: number;
  actualAtRisk: number;
  selectedAtRisk: number;
  chosenAtRisk: number;
  deaths: number;
  correctPersonYears: number;
  naivePersonYears: number;
}

export interface OpenCohortGroupSummary {
  group: HairGroup;
  n: number;
  events: number;
  personYears: number;
  naivePersonYears: number;
  incidencePerThousand: number;
  naiveIncidencePerThousand: number;
}

export const DEFAULT_OPEN_COHORT_PROTOCOL: OpenCohortProtocol = {
  recruitmentYears: 2,
  studyYears: 8,
  sampleSize: 100,
  riskSetRule: "delayed-entry",
  timeScale: "since-entry",
  populationSeed: DEFAULT_PROTOCOL.populationSeed,
  sampleSeed: DEFAULT_PROTOCOL.sampleSeed,
  entrySeed: 8675309,
};

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function openCohortEndWeek(protocol: OpenCohortProtocol) {
  return protocol.studyYears * WEEKS_PER_YEAR;
}

function baseProtocol(protocol: OpenCohortProtocol): StudyProtocol {
  return {
    ...DEFAULT_PROTOCOL,
    followupMode: "fixed",
    followupYears: protocol.studyYears,
    sampleSize: protocol.sampleSize,
    populationSeed: protocol.populationSeed,
    sampleSeed: protocol.sampleSeed,
  };
}

export function createOpenCohort(
  source: Person[],
  protocol: OpenCohortProtocol,
): OpenCohortPerson[] {
  const sampled = sampleCohort(source, baseProtocol(protocol));
  const random = mulberry32(protocol.entrySeed);
  const recruitmentWeeks = protocol.recruitmentYears * WEEKS_PER_YEAR;
  const endWeek = openCohortEndWeek(protocol);

  return sampled.map((person) => {
    const entryWeek = recruitmentWeeks
      ? Math.floor(random() * recruitmentWeeks * 7) / 7
      : 0;
    const calendarDeathWeek = entryWeek + person.deathWeek;
    const eventObserved = calendarDeathWeek <= endWeek;
    return {
      ...person,
      entryWeek,
      calendarDeathWeek,
      exitWeek: eventObserved ? calendarDeathWeek : endWeek,
      eventObserved,
    };
  });
}

export function calendarRiskSet(
  people: OpenCohortPerson[],
  week: number,
  rule: RiskSetRule,
) {
  return people.filter((person) => {
    const started = rule === "selected-from-start" || person.entryWeek <= week;
    return started && person.exitWeek > week;
  }).length;
}

export function openCohortSnapshot(
  people: OpenCohortPerson[],
  week: number,
  protocol: OpenCohortProtocol,
): OpenCohortSnapshot {
  const boundedWeek = Math.max(0, Math.min(week, openCohortEndWeek(protocol)));
  const waiting = people.filter((person) => person.entryWeek > boundedWeek).length;
  const deaths = people.filter(
    (person) => person.eventObserved && person.calendarDeathWeek <= boundedWeek,
  ).length;
  const correctPersonWeeks = people.reduce(
    (sum, person) =>
      sum + Math.max(0, Math.min(boundedWeek, person.exitWeek) - person.entryWeek),
    0,
  );
  const naivePersonWeeks = people.reduce(
    (sum, person) => sum + Math.max(0, Math.min(boundedWeek, person.exitWeek)),
    0,
  );
  const actualAtRisk = calendarRiskSet(people, boundedWeek, "delayed-entry");
  const selectedAtRisk = calendarRiskSet(people, boundedWeek, "selected-from-start");

  return {
    week: boundedWeek,
    waiting,
    entered: people.length - waiting,
    actualAtRisk,
    selectedAtRisk,
    chosenAtRisk:
      protocol.riskSetRule === "delayed-entry" ? actualAtRisk : selectedAtRisk,
    deaths,
    correctPersonYears: correctPersonWeeks / WEEKS_PER_YEAR,
    naivePersonYears: naivePersonWeeks / WEEKS_PER_YEAR,
  };
}

export function openCohortGroupSummary(
  people: OpenCohortPerson[],
  group: HairGroup,
): OpenCohortGroupSummary {
  const members = people.filter((person) => person.group === group);
  const events = members.filter((person) => person.eventObserved).length;
  const personWeeks = members.reduce(
    (sum, person) => sum + Math.max(0, person.exitWeek - person.entryWeek),
    0,
  );
  const naivePersonWeeks = members.reduce(
    (sum, person) => sum + person.exitWeek,
    0,
  );
  const personYears = personWeeks / WEEKS_PER_YEAR;
  const naivePersonYears = naivePersonWeeks / WEEKS_PER_YEAR;
  return {
    group,
    n: members.length,
    events,
    personYears,
    naivePersonYears,
    incidencePerThousand: personYears ? (events / personYears) * 1000 : 0,
    naiveIncidencePerThousand: naivePersonYears
      ? (events / naivePersonYears) * 1000
      : 0,
  };
}

export function openCohortKaplanMeier(
  people: OpenCohortPerson[],
  group: HairGroup,
  timeScale: OpenCohortTimeScale,
  rule: RiskSetRule = "delayed-entry",
): CurvePoint[] {
  const members = people.filter((person) => person.group === group);
  const eventTimes = members
    .filter((person) => person.eventObserved)
    .map((person) =>
      timeScale === "calendar"
        ? person.calendarDeathWeek
        : person.calendarDeathWeek - person.entryWeek,
    )
    .sort((a, b) => a - b);
  const curveEnd = members.reduce((latest, person) => {
    const exitTime = timeScale === "calendar"
      ? person.exitWeek
      : person.exitWeek - person.entryWeek;
    return Math.max(latest, exitTime);
  }, 0);
  const points: CurvePoint[] = [{ week: 0, survival: 1 }];
  let survival = 1;

  for (let index = 0; index < eventTimes.length; ) {
    const eventTime = eventTimes[index];
    let deaths = 1;
    while (
      index + deaths < eventTimes.length &&
      Math.abs(eventTimes[index + deaths] - eventTime) < 1e-8
    ) {
      deaths += 1;
    }
    const atRisk = members.filter((person) => {
      if (timeScale === "calendar") {
        const entered = rule === "selected-from-start" || person.entryWeek <= eventTime;
        return entered && person.exitWeek >= eventTime;
      }
      return person.exitWeek - person.entryWeek >= eventTime;
    }).length;
    points.push({ week: eventTime, survival });
    if (atRisk > 0) survival *= 1 - deaths / atRisk;
    points.push({ week: eventTime, survival });
    index += deaths;
  }

  points.push({ week: curveEnd, survival });
  return points;
}
