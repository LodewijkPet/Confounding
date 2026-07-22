import {
  DEFAULT_PROTOCOL,
  WEEKS_PER_YEAR,
  sampleCohort,
  type CohortPerson,
  type DeathCause,
  type HairGroup,
  type Person,
  type StudyProtocol,
} from "./simulation.ts";

export type CompetingRiskEstimator = "cumulative-incidence" | "one-minus-km";

export interface CompetingRiskProtocol {
  targetCause: DeathCause;
  followupYears: 5 | 10 | 20;
  sampleSize: 100 | 200;
  estimator: CompetingRiskEstimator;
  stratifyByHair: boolean;
  populationSeed: number;
  sampleSeed: number;
}

export interface CompetingRiskPoint {
  week: number;
  targetCif: number;
  competingCif: number;
  eventFree: number;
  atRisk: number;
}

export interface NaiveRiskPoint {
  week: number;
  risk: number;
  atRisk: number;
}

export interface CompetingRiskSnapshot {
  week: number;
  atRisk: number;
  targetEvents: number;
  competingEvents: number;
  censored: number;
  personYears: number;
}

export interface CauseSummary {
  cause: DeathCause;
  events: number;
  cumulativeIncidence: number;
}

export const COMPETING_CAUSES: DeathCause[] = [
  "Cardiovasculair",
  "Kanker",
  "Respiratoir",
  "Overig",
];

export const DEFAULT_COMPETING_RISK_PROTOCOL: CompetingRiskProtocol = {
  targetCause: "Cardiovasculair",
  followupYears: 20,
  sampleSize: 200,
  estimator: "cumulative-incidence",
  stratifyByHair: true,
  populationSeed: DEFAULT_PROTOCOL.populationSeed,
  sampleSeed: DEFAULT_PROTOCOL.sampleSeed,
};

export function competingRiskEndWeek(protocol: CompetingRiskProtocol) {
  return protocol.followupYears * WEEKS_PER_YEAR;
}

function baseProtocol(protocol: CompetingRiskProtocol): StudyProtocol {
  return {
    ...DEFAULT_PROTOCOL,
    followupMode: "fixed",
    followupYears: protocol.followupYears,
    sampleSize: protocol.sampleSize,
    populationSeed: protocol.populationSeed,
    sampleSeed: protocol.sampleSeed,
  };
}

export function createCompetingRiskCohort(
  source: Person[],
  protocol: CompetingRiskProtocol,
) {
  return sampleCohort(source, baseProtocol(protocol));
}

function membersForGroup(
  people: CohortPerson[],
  group?: HairGroup,
) {
  return group ? people.filter((person) => person.group === group) : people;
}

export function cumulativeIncidenceCurve(
  people: CohortPerson[],
  targetCause: DeathCause,
  throughWeek: number,
  endWeek: number,
  group?: HairGroup,
): CompetingRiskPoint[] {
  const members = membersForGroup(people, group);
  const horizon = Math.min(throughWeek, endWeek);
  const events = members
    .filter((person) => person.deathWeek <= horizon)
    .sort((a, b) => a.deathWeek - b.deathWeek);
  const points: CompetingRiskPoint[] = [{
    week: 0,
    targetCif: 0,
    competingCif: 0,
    eventFree: 1,
    atRisk: members.length,
  }];
  let atRisk = members.length;
  let eventFree = 1;
  let targetCif = 0;
  let competingCif = 0;

  for (let index = 0; index < events.length; ) {
    const eventWeek = events[index].deathWeek;
    let totalDeaths = 0;
    let targetDeaths = 0;
    while (
      index + totalDeaths < events.length &&
      Math.abs(events[index + totalDeaths].deathWeek - eventWeek) < 1e-8
    ) {
      if (events[index + totalDeaths].deathCause === targetCause) {
        targetDeaths += 1;
      }
      totalDeaths += 1;
    }
    const competingDeaths = totalDeaths - targetDeaths;
    points.push({
      week: eventWeek,
      targetCif,
      competingCif,
      eventFree,
      atRisk,
    });
    if (atRisk > 0) {
      targetCif += eventFree * (targetDeaths / atRisk);
      competingCif += eventFree * (competingDeaths / atRisk);
      eventFree *= 1 - totalDeaths / atRisk;
    }
    atRisk -= totalDeaths;
    points.push({ week: eventWeek, targetCif, competingCif, eventFree, atRisk });
    index += totalDeaths;
  }

  points.push({ week: horizon, targetCif, competingCif, eventFree, atRisk });
  return points;
}

export function naiveOneMinusKaplanMeier(
  people: CohortPerson[],
  targetCause: DeathCause,
  throughWeek: number,
  endWeek: number,
  group?: HairGroup,
): NaiveRiskPoint[] {
  const members = membersForGroup(people, group);
  const horizon = Math.min(throughWeek, endWeek);
  const events = members
    .filter((person) => person.deathWeek <= horizon)
    .sort((a, b) => a.deathWeek - b.deathWeek);
  const points: NaiveRiskPoint[] = [{ week: 0, risk: 0, atRisk: members.length }];
  let atRisk = members.length;
  let targetEventFree = 1;

  for (let index = 0; index < events.length; ) {
    const eventWeek = events[index].deathWeek;
    let totalDeaths = 0;
    let targetDeaths = 0;
    while (
      index + totalDeaths < events.length &&
      Math.abs(events[index + totalDeaths].deathWeek - eventWeek) < 1e-8
    ) {
      if (events[index + totalDeaths].deathCause === targetCause) {
        targetDeaths += 1;
      }
      totalDeaths += 1;
    }
    points.push({ week: eventWeek, risk: 1 - targetEventFree, atRisk });
    if (atRisk > 0 && targetDeaths > 0) {
      targetEventFree *= 1 - targetDeaths / atRisk;
    }
    atRisk -= totalDeaths;
    points.push({ week: eventWeek, risk: 1 - targetEventFree, atRisk });
    index += totalDeaths;
  }

  points.push({ week: horizon, risk: 1 - targetEventFree, atRisk });
  return points;
}

export function competingRiskSnapshot(
  people: CohortPerson[],
  protocol: CompetingRiskProtocol,
  week: number,
): CompetingRiskSnapshot {
  const endWeek = competingRiskEndWeek(protocol);
  const horizon = Math.max(0, Math.min(week, endWeek));
  const observedDeaths = people.filter((person) => person.deathWeek <= horizon);
  const targetEvents = observedDeaths.filter(
    (person) => person.deathCause === protocol.targetCause,
  ).length;
  const competingEvents = observedDeaths.length - targetEvents;
  const completed = horizon >= endWeek;
  const censored = completed
    ? people.filter((person) => person.deathWeek > endWeek).length
    : 0;
  const personWeeks = people.reduce(
    (sum, person) => sum + Math.min(horizon, person.deathWeek, endWeek),
    0,
  );
  return {
    week: horizon,
    atRisk: people.length - observedDeaths.length - censored,
    targetEvents,
    competingEvents,
    censored,
    personYears: personWeeks / WEEKS_PER_YEAR,
  };
}

export function causeSummaries(
  people: CohortPerson[],
  endWeek: number,
): CauseSummary[] {
  return COMPETING_CAUSES.map((cause) => {
    const curve = cumulativeIncidenceCurve(
      people,
      cause,
      endWeek,
      endWeek,
    );
    const last = curve.at(-1);
    return {
      cause,
      events: people.filter(
        (person) => person.deathWeek <= endWeek && person.deathCause === cause,
      ).length,
      cumulativeIncidence: last?.targetCif ?? 0,
    };
  });
}
