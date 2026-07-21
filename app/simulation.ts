export const WEEKS_PER_YEAR = 365.25 / 7;
export const SOURCE_SIZE = 420;
export const MEASUREMENT_BUDGET = 10;

export type HairGroup = "grey" | "not-grey";
export type DeathCause =
  | "Cardiovasculair"
  | "Kanker"
  | "Respiratoir"
  | "Overig";
export type CovariateId =
  | "age"
  | "sex"
  | "smoking"
  | "socioeconomic"
  | "bmi"
  | "bloodPressure"
  | "diabetes"
  | "birthMonth";

export interface StudyProtocol {
  minAge: number;
  maxAge: number;
  greyThreshold: number;
  exposureMeasure: "natural" | "visible";
  baldHandling: "exclude" | "not-grey" | "history";
  excludeDyedHair: boolean;
  followupMode: "fixed" | "lifetime";
  followupYears: number;
  requireStudyArea: boolean;
  excludeTerminalIllness: boolean;
  requireConsent: boolean;
  sampleSize: number;
  measuredCovariates: CovariateId[];
  adjustmentCovariates: CovariateId[];
  showEventCauses: boolean;
  populationSeed: number;
  sampleSeed: number;
}

export interface Person {
  id: number;
  age: number;
  sex: "Vrouw" | "Man";
  naturalGreyPercentage: number;
  visibleGreyPercentage: number;
  bald: boolean;
  hairDyed: boolean;
  smoker: boolean;
  socioeconomicScore: number;
  bmi: number;
  systolicBloodPressure: number;
  diabetes: boolean;
  birthMonth: number;
  terminalIllness: boolean;
  inStudyArea: boolean;
  consent: boolean;
  deathWeek: number;
  deathCause: DeathCause;
  x: number;
  y: number;
  driftX: number;
  driftY: number;
  walkDuration: number;
  walkDelay: number;
}

export interface CohortPerson extends Person {
  group: HairGroup;
}

export interface Criterion {
  id: string;
  label: string;
  shortLabel: string;
  passes: (person: Person) => boolean;
}

export interface CurvePoint {
  week: number;
  survival: number;
}

export interface StandardizedSummary {
  greyRisk: number;
  notGreyRisk: number;
  riskDifference: number;
  riskRatio: number;
  variables: CovariateId[];
}

export interface PopulationFlowStep {
  id: string;
  label: string;
  before: number;
  excluded: number;
  after: number;
}

export interface BaselineRow {
  id: CovariateId;
  label: string;
  kind: "mean" | "proportion";
  greyValue: number;
  notGreyValue: number;
  standardizedDifference: number;
  suffix: string;
}

export interface Interval {
  estimate: number;
  lower: number;
  upper: number;
}

export interface RiskIntervals {
  greyRisk: Interval;
  notGreyRisk: Interval;
  riskDifference: Interval;
  riskRatio: Interval;
}

export interface StandardizedSurvivalResult {
  grey: CurvePoint[];
  notGrey: CurvePoint[];
}

export interface BootstrapIntervals {
  greyRisk: Interval;
  notGreyRisk: Interval;
  riskDifference: Interval;
  riskRatio: Interval;
  replicates: number;
}

export interface StudyFeedbackItem {
  id: string;
  tone: "good" | "warning" | "insight";
  title: string;
  body: string;
}

export const COVARIATE_CATALOG: Array<{
  id: CovariateId;
  label: string;
  description: string;
  cost: number;
  role: string;
}> = [
  {
    id: "age",
    label: "Exacte leeftijd",
    description: "Geboortedatum uit het register.",
    cost: 2,
    role: "Sterke gemeenschappelijke oorzaak",
  },
  {
    id: "sex",
    label: "Sekse",
    description: "Baselinekenmerk uit het register.",
    cost: 1,
    role: "Beïnvloedt haarpatronen en sterfte",
  },
  {
    id: "smoking",
    label: "Rookstatus",
    description: "Huidige roker versus geen huidige roker.",
    cost: 2,
    role: "Kan vergrijzing en sterfte beïnvloeden",
  },
  {
    id: "socioeconomic",
    label: "Sociaaleconomische positie",
    description: "Samengestelde index van 1–5.",
    cost: 2,
    role: "Context, gedrag en gezondheid",
  },
  {
    id: "bmi",
    label: "BMI",
    description: "Lengte en gewicht gemeten bij inclusie.",
    cost: 2,
    role: "Vooral prognostisch",
  },
  {
    id: "bloodPressure",
    label: "Bloeddruk",
    description: "Gemiddelde van twee systolische metingen.",
    cost: 3,
    role: "Sterke uitkomstvoorspeller",
  },
  {
    id: "diabetes",
    label: "Diabetes",
    description: "Dossierdiagnose bij inclusie.",
    cost: 2,
    role: "Prognostisch en leeftijdsgerelateerd",
  },
  {
    id: "birthMonth",
    label: "Geboortemaand",
    description: "Goedkoop beschikbaar, inhoudelijk irrelevant.",
    cost: 1,
    role: "Ruisvariabele",
  },
];

export const DEFAULT_PROTOCOL: StudyProtocol = {
  minAge: 40,
  maxAge: 85,
  greyThreshold: 50,
  exposureMeasure: "natural",
  baldHandling: "history",
  excludeDyedHair: false,
  followupMode: "fixed",
  followupYears: 10,
  requireStudyArea: true,
  excludeTerminalIllness: true,
  requireConsent: true,
  sampleSize: 100,
  measuredCovariates: ["age", "sex", "smoking"],
  adjustmentCovariates: ["age"],
  showEventCauses: true,
  populationSeed: 20260721,
  sampleSeed: 481516,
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

function streamSeed(seed: number, personIndex: number, stream: number) {
  let value = seed ^ Math.imul(personIndex + 1, 0x9e3779b1) ^ Math.imul(stream, 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}

function normal(random: () => number) {
  const u = Math.max(random(), Number.EPSILON);
  const v = Math.max(random(), Number.EPSILON);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function sigmoid(value: number) {
  return 1 / (1 + Math.exp(-value));
}

function chooseCause(random: () => number, smoker: boolean): DeathCause {
  const draw = random();
  const respiratoryCutoff = smoker ? 0.16 : 0.08;
  const cancerCutoff = respiratoryCutoff + (smoker ? 0.34 : 0.28);
  const cardiovascularCutoff = cancerCutoff + 0.38;

  if (draw < respiratoryCutoff) return "Respiratoir";
  if (draw < cancerCutoff) return "Kanker";
  if (draw < cardiovascularCutoff) return "Cardiovasculair";
  return "Overig";
}

function timeToDeathYears(
  random: () => number,
  person: {
    age: number;
    sex: Person["sex"];
    smoker: boolean;
    socioeconomicScore: number;
    bmi: number;
    systolicBloodPressure: number;
    diabetes: boolean;
    terminalIllness: boolean;
  },
) {
  const annualAgeingRate = 0.085;
  const baselineHazard =
    0.0012 *
    Math.exp(annualAgeingRate * (person.age - 40)) *
    (person.sex === "Man" ? 1.18 : 1) *
    (person.smoker ? 1.65 : 1) *
    Math.exp((3 - person.socioeconomicScore) * 0.09) *
    Math.exp(Math.max(0, person.bmi - 27) * 0.025) *
    Math.exp(Math.max(0, person.systolicBloodPressure - 130) * 0.008) *
    (person.diabetes ? 1.55 : 1) *
    (person.terminalIllness ? 5.5 : 1);
  const exponentialDraw = -Math.log(Math.max(random(), Number.EPSILON));

  return (
    Math.log(1 + (annualAgeingRate * exponentialDraw) / baselineHazard) /
    annualAgeingRate
  );
}

export function generateSourcePopulation(
  size = SOURCE_SIZE,
  seed = DEFAULT_PROTOCOL.populationSeed,
): Person[] {
  return Array.from({ length: size }, (_, index) => {
    const demographyRandom = mulberry32(streamSeed(seed, index, 1));
    const hairRandom = mulberry32(streamSeed(seed, index, 2));
    const healthRandom = mulberry32(streamSeed(seed, index, 3));
    const outcomeRandom = mulberry32(streamSeed(seed, index, 4));
    const visualRandom = mulberry32(streamSeed(seed, index, 5));

    const age = Math.round(35 + demographyRandom() * 55);
    const sex: Person["sex"] = demographyRandom() < 0.51 ? "Vrouw" : "Man";
    const socioeconomicScore = clamp(
      Math.round(3 + normal(demographyRandom) * 1.15),
      1,
      5,
    );
    const smokingChance = 0.12 + (5 - socioeconomicScore) * 0.035;
    const smoker = demographyRandom() < smokingChance;
    const birthMonth = 1 + Math.floor(demographyRandom() * 12);

    const naturalGreyPercentage = Math.round(
      clamp(
        (age - 35) * 1.68 +
          normal(hairRandom) * 13 +
          (smoker ? 7 : 0) +
          (sex === "Man" ? 2 : 0),
        0,
        100,
      ),
    );
    const baldChance =
      sex === "Man"
        ? 0.03 + 0.58 * sigmoid((age - 57) / 8)
        : 0.01 + 0.09 * sigmoid((age - 68) / 9);
    const bald = hairRandom() < baldChance;
    const dyeChance =
      sex === "Vrouw"
        ? 0.08 + 0.28 * sigmoid((naturalGreyPercentage - 30) / 12)
        : 0.025 + 0.09 * sigmoid((naturalGreyPercentage - 45) / 12);
    const hairDyed = !bald && hairRandom() < dyeChance;
    const visibleGreyPercentage = hairDyed
      ? Math.round(naturalGreyPercentage * (0.04 + hairRandom() * 0.14))
      : naturalGreyPercentage;

    const bmi = clamp(
      24.2 + (age - 50) * 0.045 + (smoker ? -0.7 : 0) + normal(healthRandom) * 3.5,
      16,
      45,
    );
    const systolicBloodPressure = clamp(
      104 + age * 0.46 + (bmi - 25) * 0.7 + normal(healthRandom) * 9,
      90,
      205,
    );
    const diabetesChance = sigmoid(-6.6 + age * 0.055 + Math.max(0, bmi - 25) * 0.11);
    const diabetes = healthRandom() < diabetesChance;
    const terminalRisk = 0.006 + Math.max(0, age - 68) * 0.0015;
    const terminalIllness = healthRandom() < terminalRisk;
    const inStudyArea = healthRandom() >= 0.09;
    const consent = healthRandom() >= (age > 80 ? 0.15 : 0.08);

    const deathWeek =
      timeToDeathYears(outcomeRandom, {
        age,
        sex,
        smoker,
        socioeconomicScore,
        bmi,
        systolicBloodPressure,
        diabetes,
        terminalIllness,
      }) * WEEKS_PER_YEAR;

    return {
      id: index + 1,
      age,
      sex,
      naturalGreyPercentage,
      visibleGreyPercentage,
      bald,
      hairDyed,
      smoker,
      socioeconomicScore,
      bmi,
      systolicBloodPressure,
      diabetes,
      birthMonth,
      terminalIllness,
      inStudyArea,
      consent,
      deathWeek,
      deathCause: chooseCause(outcomeRandom, smoker),
      x: 5 + visualRandom() * 88,
      y: 11 + visualRandom() * 73,
      driftX: -18 + visualRandom() * 36,
      driftY: -8 + visualRandom() * 16,
      walkDuration: 4.4 + visualRandom() * 4.8,
      walkDelay: -visualRandom() * 8,
    };
  });
}

export function measurementCost(protocol: StudyProtocol) {
  return protocol.measuredCovariates.reduce((total, id) => {
    return total + (COVARIATE_CATALOG.find((item) => item.id === id)?.cost ?? 0);
  }, 0);
}

export function classifyExposure(
  person: Person,
  protocol: StudyProtocol,
): HairGroup | null {
  if (person.bald) {
    if (protocol.baldHandling === "exclude") return null;
    if (protocol.baldHandling === "not-grey") return "not-grey";
  }
  if (protocol.excludeDyedHair && person.hairDyed) return null;

  const greyPercentage =
    person.bald && protocol.baldHandling === "history"
      ? person.naturalGreyPercentage
      : protocol.exposureMeasure === "natural"
        ? person.naturalGreyPercentage
        : person.visibleGreyPercentage;
  return greyPercentage >= protocol.greyThreshold ? "grey" : "not-grey";
}

export function buildCriteria(protocol: StudyProtocol): Criterion[] {
  const criteria: Criterion[] = [];
  if (protocol.requireStudyArea) {
    criteria.push({
      id: "area",
      label: "Woont in het studiegebied",
      shortLabel: "Studiegebied",
      passes: (person) => person.inStudyArea,
    });
  }
  criteria.push({
    id: "age",
    label: `Leeftijd tussen ${protocol.minAge} en ${protocol.maxAge} jaar`,
    shortLabel: `${protocol.minAge}–${protocol.maxAge} jaar`,
    passes: (person) => person.age >= protocol.minAge && person.age <= protocol.maxAge,
  });
  if (protocol.excludeTerminalIllness) {
    criteria.push({
      id: "terminal",
      label: "Geen terminale ziekte op baseline",
      shortLabel: "Geen terminale ziekte",
      passes: (person) => !person.terminalIllness,
    });
  }
  if (protocol.requireConsent) {
    criteria.push({
      id: "consent",
      label: "Geeft toestemming voor deelname",
      shortLabel: "Toestemming",
      passes: (person) => person.consent,
    });
  }
  if (protocol.baldHandling === "exclude") {
    criteria.push({
      id: "bald",
      label: "Voldoende haar om de exposure te classificeren",
      shortLabel: "Niet kaal",
      passes: (person) => !person.bald,
    });
  }
  if (protocol.excludeDyedHair) {
    criteria.push({
      id: "dyed",
      label: "Geen geverfd haar bij inclusie",
      shortLabel: "Niet geverfd",
      passes: (person) => !person.hairDyed,
    });
  }
  return criteria;
}

export function firstFailedCriterion(person: Person, criteria: Criterion[]) {
  return criteria.findIndex((criterion) => !criterion.passes(person));
}

export function eligiblePopulation(source: Person[], protocol: StudyProtocol) {
  const criteria = buildCriteria(protocol);
  return source.filter(
    (person) =>
      firstFailedCriterion(person, criteria) === -1 &&
      classifyExposure(person, protocol) !== null,
  );
}

export function populationFlow(
  source: Person[],
  protocol: StudyProtocol,
): PopulationFlowStep[] {
  const criteria = buildCriteria(protocol);
  let remaining = [...source];
  return criteria.map((criterion) => {
    const before = remaining.length;
    const included = remaining.filter((person) => criterion.passes(person));
    const step = {
      id: criterion.id,
      label: criterion.label,
      before,
      excluded: before - included.length,
      after: included.length,
    };
    remaining = included;
    return step;
  });
}

export function sampleCohort(
  source: Person[],
  protocol: StudyProtocol,
): CohortPerson[] {
  const random = mulberry32(protocol.sampleSeed);
  const pool = [...eligiblePopulation(source, protocol)];

  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [pool[index], pool[swapIndex]] = [pool[swapIndex], pool[index]];
  }

  return pool
    .slice(0, Math.min(protocol.sampleSize, pool.length))
    .map((person) => ({
      ...person,
      group: classifyExposure(person, protocol) as HairGroup,
    }))
    .sort((a, b) => a.id - b.id);
}

export function studyEndWeek(
  protocol: StudyProtocol,
  cohort: Array<Person | CohortPerson> = [],
) {
  if (protocol.followupMode === "fixed") {
    return protocol.followupYears * WEEKS_PER_YEAR;
  }
  const lastDeath = cohort.reduce(
    (latest, person) => Math.max(latest, person.deathWeek),
    0,
  );
  return Math.max(WEEKS_PER_YEAR, Math.ceil(lastDeath + 1));
}

export function kaplanMeier(
  people: CohortPerson[],
  group: HairGroup,
  throughWeek: number,
  endWeek: number,
): CurvePoint[] {
  const groupMembers = people.filter((person) => person.group === group);
  const eventWeeks = groupMembers
    .map((person) => person.deathWeek)
    .filter((week) => week <= throughWeek && week <= endWeek)
    .sort((a, b) => a - b);

  let atRisk = groupMembers.length;
  let survival = 1;
  const points: CurvePoint[] = [{ week: 0, survival: 1 }];

  for (let index = 0; index < eventWeeks.length; ) {
    const eventWeek = eventWeeks[index];
    let deaths = 1;
    while (
      index + deaths < eventWeeks.length &&
      Math.abs(eventWeeks[index + deaths] - eventWeek) < 1e-8
    ) {
      deaths += 1;
    }

    points.push({ week: eventWeek, survival });
    survival *= 1 - deaths / atRisk;
    points.push({ week: eventWeek, survival });
    atRisk -= deaths;
    index += deaths;
  }

  points.push({ week: Math.min(throughWeek, endWeek), survival });
  return points;
}

export function groupSummary(
  people: CohortPerson[],
  group: HairGroup,
  endWeek: number,
) {
  const members = people.filter((person) => person.group === group);
  const deaths = members.filter((person) => person.deathWeek <= endWeek).length;
  const meanAge = members.length
    ? members.reduce((sum, person) => sum + person.age, 0) / members.length
    : 0;

  return {
    n: members.length,
    deaths,
    risk: members.length ? deaths / members.length : 0,
    meanAge,
  };
}

function rawCovariate(person: CohortPerson, id: CovariateId) {
  switch (id) {
    case "age":
      return person.age;
    case "sex":
      return person.sex === "Man" ? 1 : 0;
    case "smoking":
      return person.smoker ? 1 : 0;
    case "socioeconomic":
      return person.socioeconomicScore;
    case "bmi":
      return person.bmi;
    case "bloodPressure":
      return person.systolicBloodPressure;
    case "diabetes":
      return person.diabetes ? 1 : 0;
    case "birthMonth":
      return person.birthMonth;
  }
}

function logistic(value: number) {
  if (value >= 0) return 1 / (1 + Math.exp(-value));
  const exponential = Math.exp(value);
  return exponential / (1 + exponential);
}

export function standardizedSummary(
  people: CohortPerson[],
  protocol: StudyProtocol,
  endWeek: number,
  iterations = 2400,
): StandardizedSummary | null {
  if (!people.length) return null;
  if (
    !people.some((person) => person.group === "grey") ||
    !people.some((person) => person.group === "not-grey")
  ) {
    return null;
  }
  const variables = protocol.adjustmentCovariates.filter((id) =>
    protocol.measuredCovariates.includes(id),
  );
  const rawColumns = variables.map((id) => people.map((person) => rawCovariate(person, id)));
  const columnStats = rawColumns.map((column) => {
    const mean = column.reduce((sum, value) => sum + value, 0) / column.length;
    const variance = column.reduce((sum, value) => sum + (value - mean) ** 2, 0) / column.length;
    return { mean, standardDeviation: Math.sqrt(variance) || 1 };
  });
  const rows = people.map((person, rowIndex) => [
    1,
    person.group === "grey" ? 1 : 0,
    ...rawColumns.map(
      (column, columnIndex) =>
        (column[rowIndex] - columnStats[columnIndex].mean) /
        columnStats[columnIndex].standardDeviation,
    ),
  ]);
  const outcomes = people.map((person) => (person.deathWeek <= endWeek ? 1 : 0));
  if (outcomes.every((outcome) => outcome === 1)) {
    return {
      greyRisk: 1,
      notGreyRisk: 1,
      riskDifference: 0,
      riskRatio: 1,
      variables,
    };
  }
  if (outcomes.every((outcome) => outcome === 0)) {
    return {
      greyRisk: 0,
      notGreyRisk: 0,
      riskDifference: 0,
      riskRatio: Number.NaN,
      variables,
    };
  }
  const coefficients = new Array(rows[0].length).fill(0);
  const ridgePenalty = 0.025;
  const learningRate = 0.12;

  for (let iteration = 0; iteration < iterations; iteration += 1) {
    const gradients = new Array(coefficients.length).fill(0);
    rows.forEach((row, rowIndex) => {
      const linearPredictor = row.reduce(
        (sum, value, index) => sum + value * coefficients[index],
        0,
      );
      const residual = logistic(linearPredictor) - outcomes[rowIndex];
      row.forEach((value, index) => {
        gradients[index] += residual * value;
      });
    });
    coefficients.forEach((coefficient, index) => {
      const penalty = index === 0 ? 0 : ridgePenalty * coefficient;
      coefficients[index] -=
        learningRate * (gradients[index] / rows.length + penalty);
    });
  }

  const standardizedRisk = (exposure: 0 | 1) => {
    const predictions = rows.map((row) => {
      const counterfactualRow = [...row];
      counterfactualRow[1] = exposure;
      return logistic(
        counterfactualRow.reduce(
          (sum, value, index) => sum + value * coefficients[index],
          0,
        ),
      );
    });
    return predictions.reduce((sum, value) => sum + value, 0) / predictions.length;
  };

  const greyRisk = standardizedRisk(1);
  const notGreyRisk = standardizedRisk(0);
  return {
    greyRisk,
    notGreyRisk,
    riskDifference: greyRisk - notGreyRisk,
    riskRatio: notGreyRisk ? greyRisk / notGreyRisk : Number.NaN,
    variables,
  };
}

function mean(values: number[]) {
  return values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

function variance(values: number[], average = mean(values)) {
  return values.length > 1
    ? values.reduce((sum, value) => sum + (value - average) ** 2, 0) /
        (values.length - 1)
    : 0;
}

export function baselineTable(people: CohortPerson[], protocol: StudyProtocol) {
  const grey = people.filter((person) => person.group === "grey");
  const notGrey = people.filter((person) => person.group === "not-grey");
  const definitions: Record<
    CovariateId,
    {
      label: string;
      kind: BaselineRow["kind"];
      suffix: string;
      value: (person: CohortPerson) => number;
    }
  > = {
    age: { label: "Leeftijd", kind: "mean", suffix: " jaar", value: (person) => person.age },
    sex: { label: "Man", kind: "proportion", suffix: "", value: (person) => (person.sex === "Man" ? 1 : 0) },
    smoking: { label: "Huidige roker", kind: "proportion", suffix: "", value: (person) => (person.smoker ? 1 : 0) },
    socioeconomic: { label: "Sociaaleconomische index", kind: "mean", suffix: "/5", value: (person) => person.socioeconomicScore },
    bmi: { label: "BMI", kind: "mean", suffix: " kg/m²", value: (person) => person.bmi },
    bloodPressure: { label: "Systolische bloeddruk", kind: "mean", suffix: " mmHg", value: (person) => person.systolicBloodPressure },
    diabetes: { label: "Diabetes", kind: "proportion", suffix: "", value: (person) => (person.diabetes ? 1 : 0) },
    birthMonth: { label: "Geboortemaand", kind: "mean", suffix: "", value: (person) => person.birthMonth },
  };

  return protocol.measuredCovariates.map((id): BaselineRow => {
    const definition = definitions[id];
    const greyValues = grey.map(definition.value);
    const notGreyValues = notGrey.map(definition.value);
    const greyValue = mean(greyValues);
    const notGreyValue = mean(notGreyValues);
    const pooledStandardDeviation = Math.sqrt(
      (variance(greyValues, greyValue) + variance(notGreyValues, notGreyValue)) / 2,
    );
    return {
      id,
      label: definition.label,
      kind: definition.kind,
      greyValue,
      notGreyValue,
      standardizedDifference: pooledStandardDeviation
        ? (greyValue - notGreyValue) / pooledStandardDeviation
        : 0,
      suffix: definition.suffix,
    };
  });
}

function wilsonInterval(events: number, total: number): Interval {
  if (!total) return { estimate: Number.NaN, lower: Number.NaN, upper: Number.NaN };
  const estimate = events / total;
  const z = 1.959963984540054;
  const denominator = 1 + (z * z) / total;
  const center = (estimate + (z * z) / (2 * total)) / denominator;
  const distance =
    (z / denominator) *
    Math.sqrt((estimate * (1 - estimate)) / total + (z * z) / (4 * total * total));
  return {
    estimate,
    lower: Math.max(0, center - distance),
    upper: Math.min(1, center + distance),
  };
}

export function riskIntervals(
  people: CohortPerson[],
  endWeek: number,
): RiskIntervals {
  const grey = groupSummary(people, "grey", endWeek);
  const notGrey = groupSummary(people, "not-grey", endWeek);
  const greyRisk = wilsonInterval(grey.deaths, grey.n);
  const notGreyRisk = wilsonInterval(notGrey.deaths, notGrey.n);
  const riskDifference = grey.risk - notGrey.risk;
  const differenceStandardError = Math.sqrt(
    (grey.risk * (1 - grey.risk)) / Math.max(1, grey.n) +
      (notGrey.risk * (1 - notGrey.risk)) / Math.max(1, notGrey.n),
  );
  const correctedGreyDeaths = grey.deaths + 0.5;
  const correctedNotGreyDeaths = notGrey.deaths + 0.5;
  const correctedGreyTotal = grey.n + 1;
  const correctedNotGreyTotal = notGrey.n + 1;
  const correctedRiskRatio =
    (correctedGreyDeaths / correctedGreyTotal) /
    (correctedNotGreyDeaths / correctedNotGreyTotal);
  const logRatioStandardError = Math.sqrt(
    1 / correctedGreyDeaths -
      1 / correctedGreyTotal +
      1 / correctedNotGreyDeaths -
      1 / correctedNotGreyTotal,
  );

  return {
    greyRisk,
    notGreyRisk,
    riskDifference: {
      estimate: riskDifference,
      lower: Math.max(-1, riskDifference - 1.96 * differenceStandardError),
      upper: Math.min(1, riskDifference + 1.96 * differenceStandardError),
    },
    riskRatio: {
      estimate: notGrey.risk ? grey.risk / notGrey.risk : Number.NaN,
      lower: Math.exp(Math.log(correctedRiskRatio) - 1.96 * logRatioStandardError),
      upper: Math.exp(Math.log(correctedRiskRatio) + 1.96 * logRatioStandardError),
    },
  };
}

export function standardizedSurvivalCurves(
  people: CohortPerson[],
  protocol: StudyProtocol,
  endWeek: number,
  pointCount = 25,
): StandardizedSurvivalResult {
  const grey: CurvePoint[] = [];
  const notGrey: CurvePoint[] = [];
  let previousGrey = 1;
  let previousNotGrey = 1;

  for (let index = 0; index < pointCount; index += 1) {
    const week = (endWeek * index) / Math.max(1, pointCount - 1);
    const summary = standardizedSummary(people, protocol, week, 650);
    const greySurvival = Math.min(previousGrey, 1 - (summary?.greyRisk ?? 0));
    const notGreySurvival = Math.min(
      previousNotGrey,
      1 - (summary?.notGreyRisk ?? 0),
    );
    grey.push({ week, survival: greySurvival });
    notGrey.push({ week, survival: notGreySurvival });
    previousGrey = greySurvival;
    previousNotGrey = notGreySurvival;
  }
  return { grey, notGrey };
}

function quantile(values: number[], probability: number) {
  if (!values.length) return Number.NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * probability;
  const lowerIndex = Math.floor(position);
  const upperIndex = Math.ceil(position);
  if (lowerIndex === upperIndex) return sorted[lowerIndex];
  const fraction = position - lowerIndex;
  return sorted[lowerIndex] * (1 - fraction) + sorted[upperIndex] * fraction;
}

export function bootstrapStandardizedIntervals(
  people: CohortPerson[],
  protocol: StudyProtocol,
  endWeek: number,
  replicates = 80,
): BootstrapIntervals | null {
  if (!people.length || !protocol.adjustmentCovariates.length) return null;
  const random = mulberry32(protocol.sampleSeed ^ 0x6a09e667);
  const results: StandardizedSummary[] = [];

  for (let replicate = 0; replicate < replicates; replicate += 1) {
    const resample = Array.from(
      { length: people.length },
      () => people[Math.floor(random() * people.length)],
    );
    if (
      !resample.some((person) => person.group === "grey") ||
      !resample.some((person) => person.group === "not-grey")
    ) {
      continue;
    }
    const summary = standardizedSummary(resample, protocol, endWeek, 500);
    if (summary && Number.isFinite(summary.riskRatio)) results.push(summary);
  }
  if (results.length < Math.max(20, replicates / 3)) return null;

  const current = standardizedSummary(people, protocol, endWeek);
  if (!current) return null;
  const interval = (
    estimate: number,
    values: number[],
  ): Interval => ({
    estimate,
    lower: quantile(values, 0.025),
    upper: quantile(values, 0.975),
  });

  return {
    greyRisk: interval(current.greyRisk, results.map((result) => result.greyRisk)),
    notGreyRisk: interval(
      current.notGreyRisk,
      results.map((result) => result.notGreyRisk),
    ),
    riskDifference: interval(
      current.riskDifference,
      results.map((result) => result.riskDifference),
    ),
    riskRatio: interval(
      current.riskRatio,
      results.map((result) => result.riskRatio),
    ),
    replicates: results.length,
  };
}

export function studyFeedback(
  source: Person[],
  people: CohortPerson[],
  protocol: StudyProtocol,
): StudyFeedbackItem[] {
  const feedback: StudyFeedbackItem[] = [];
  const measuredAge = protocol.measuredCovariates.includes("age");
  const adjustedAge = protocol.adjustmentCovariates.includes("age");

  if (adjustedAge) {
    feedback.push({
      id: "age-adjusted",
      tone: "good",
      title: "Leeftijd zat vooraf in je correctieplan",
      body: "Je analyse vergelijkt de twee haarcondities daardoor bij dezelfde leeftijdsverdeling. Dat pakt de dominante confoundingroute in deze wereld aan.",
    });
  } else if (measuredAge) {
    feedback.push({
      id: "age-measured-only",
      tone: "warning",
      title: "Meten is nog niet corrigeren",
      body: "Leeftijd staat in Table 1, maar niet in je vooraf gekozen correctieset. De ruwe associatie blijft daarom leeftijdsverschillen meenemen.",
    });
  } else {
    feedback.push({
      id: "age-unmeasured",
      tone: "warning",
      title: "De belangrijkste confounder bleef ongemeten",
      body: "Je ziet leeftijd niet in Table 1 en kunt er achteraf niet betrouwbaar voor corrigeren. Een volgende studie moet dit al bij baseline vastleggen.",
    });
  }

  if (protocol.exposureMeasure === "visible" && !protocol.excludeDyedHair) {
    feedback.push({
      id: "visible-dyed",
      tone: "insight",
      title: "Zichtbare haarkleur mengt biologie en haarverf",
      body: "Sommige natuurlijk grijze personen zijn als niet-grijs geclassificeerd. Dat is misclassificatie van de exposure en kan de groepen naar elkaar toe trekken.",
    });
  } else if (protocol.excludeDyedHair) {
    feedback.push({
      id: "exclude-dyed",
      tone: "insight",
      title: "Een schonere meting kostte deelnemers",
      body: "Door geverfd haar uit te sluiten verminderde je classificatieproblemen, maar veranderde je ook de geselecteerde populatie en de generaliseerbaarheid.",
    });
  } else {
    feedback.push({
      id: "natural-hair",
      tone: "good",
      title: "Je exposure sluit aan bij natuurlijke vergrijzing",
      body: "Haargeschiedenis voorkomt dat haarverf de gekozen exposuregroep rechtstreeks bepaalt.",
    });
  }

  if (protocol.baldHandling === "not-grey") {
    feedback.push({
      id: "bald-not-grey",
      tone: "warning",
      title: "Kaal werd automatisch niet-grijs",
      body: "Afwezig haar bewijst geen afwezige vergrijzing. Deze keuze kan vooral oudere mannen verkeerd indelen en een nieuw groepsverschil creëren.",
    });
  } else if (protocol.baldHandling === "exclude") {
    feedback.push({
      id: "bald-excluded",
      tone: "insight",
      title: "Kaalheid werd een selectiecriterium",
      body: "De exposure is eenvoudiger te meten, maar je conclusie geldt niet meer voor kale personen. Omdat kaalheid met leeftijd samenhangt, is dit geen neutrale uitsluiting.",
    });
  }

  const greyCount = people.filter((person) => person.group === "grey").length;
  const notGreyCount = people.length - greyCount;
  const smallestGroup = Math.min(greyCount, notGreyCount);
  if (smallestGroup === 0) {
    feedback.push({
      id: "empty-group",
      tone: "warning",
      title: "Er ontbreekt een vergelijkingsgroep",
      body: "Je exposuredrempel en selectie leverden niet zowel grijze als niet-grijze deelnemers op. Zonder contrast is geen effectschatting mogelijk.",
    });
  } else if (smallestGroup < 15) {
    feedback.push({
      id: "small-group",
      tone: "warning",
      title: "Eén exposuregroep is erg klein",
      body: `De kleinste groep telt ${smallestGroup} deelnemers. Toeval krijgt daardoor veel invloed en betrouwbaarheidsintervallen worden breed.`,
    });
  } else {
    feedback.push({
      id: "two-groups",
      tone: "good",
      title: "Beide exposuregroepen zijn observeerbaar",
      body: `Je cohort bevat ${greyCount} grijze en ${notGreyCount} niet-grijze deelnemers, zodat een directe vergelijking mogelijk is.`,
    });
  }

  if (protocol.followupMode === "lifetime") {
    feedback.push({
      id: "lifetime",
      tone: "warning",
      title: "Zonder eindtijd sterft uiteindelijk iedereen",
      body: "Het eindrisico is in beide groepen 100%. De timing van overlijden kan nog verschillen, maar het uiteindelijke risico niet.",
    });
  } else if (protocol.followupYears <= 1) {
    feedback.push({
      id: "short-followup",
      tone: "insight",
      title: "Een korte horizon levert weinig events",
      body: "Met één jaar follow-up blijven veel sterfteverschillen onzichtbaar. Dat geeft minder informatie en meestal meer onzekerheid.",
    });
  }

  if (protocol.adjustmentCovariates.includes("birthMonth")) {
    feedback.push({
      id: "birth-month",
      tone: "insight",
      title: "Geboortemaand voegt vooral ruis toe",
      body: "Deze variabele is goedkoop, maar geen confounder in de synthetische wereld. Meer correctievariabelen betekenen niet automatisch minder bias.",
    });
  }

  const eligibleFraction = eligiblePopulation(source, protocol).length / Math.max(1, source.length);
  if (eligibleFraction < 0.45) {
    feedback.push({
      id: "restrictive-selection",
      tone: "insight",
      title: "Je protocol selecteerde een smalle populatie",
      body: `Slechts ${Math.round(eligibleFraction * 100)}% van de bronpopulatie was geschikt. Interne vergelijkbaarheid en brede toepasbaarheid zijn verschillende doelen.`,
    });
  }

  return feedback.slice(0, 6);
}
