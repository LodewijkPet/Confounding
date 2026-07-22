"use client";

import {
  type CSSProperties,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  COVARIATE_CATALOG,
  DEFAULT_PROTOCOL,
  MEASUREMENT_BUDGET,
  SOURCE_SIZE,
  WEEKS_PER_YEAR,
  baselineTable,
  bootstrapStandardizedIntervals,
  buildCriteria,
  classifyExposure,
  eligiblePopulation,
  firstFailedCriterion,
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
  type CohortPerson,
  type CovariateId,
  type Criterion,
  type CurvePoint,
  type HairGroup,
  type Person,
  type StudyProtocol,
} from "./simulation";

type Phase =
  | "intro"
  | "protocol"
  | "eligibility"
  | "sampling"
  | "followup"
  | "analysis";
type Prediction = "cause" | "confounding" | "uncertain";
type GroupFocus = "both" | HairGroup;

interface CompletedRun {
  id: number;
  protocol: StudyProtocol;
  cohort: CohortPerson[];
  endWeek: number;
  eligibleCount: number;
}

const PHASES: Array<{ id: Phase; label: string }> = [
  { id: "intro", label: "Vraag" },
  { id: "protocol", label: "Protocol" },
  { id: "eligibility", label: "Selectie" },
  { id: "sampling", label: "Steekproef" },
  { id: "followup", label: "Follow-up" },
  { id: "analysis", label: "Analyse" },
];

const PREDICTION_LABELS: Record<Prediction, string> = {
  cause: "Grijs haar verhoogt waarschijnlijk zelf het risico.",
  confounding: "Andere kenmerken verklaren waarschijnlijk het verband.",
  uncertain: "Met deze observatie kan ik dat nog niet zeggen.",
};

const GROUP_LABELS: Record<HairGroup, string> = {
  grey: "Grijs haar",
  "not-grey": "Niet-grijs haar",
};

const GLOSSARY = [
  { term: "Exposure", definition: "Het kenmerk waarvan je onderzoekt of het met de uitkomst samenhangt; hier de gekozen definitie van grijs haar." },
  { term: "Uitkomst", definition: "De gebeurtenis die wordt gevolgd; in deze studie overlijden binnen de gekozen follow-up." },
  { term: "Confounder", definition: "Een derde factor die zowel met de exposure als met de uitkomst samenhangt en daardoor een ruwe associatie kan vertekenen." },
  { term: "Risk set", definition: "Alle deelnemers die op een bepaald moment nog leven en onder observatie zijn." },
  { term: "Persoonstijd", definition: "De opgetelde tijd waarin iedere deelnemer werkelijk onder observatie en at risk was." },
  { term: "Kaplan-Meiercurve", definition: "Een ongecorrigeerde schatting van de overlevingskans die bij ieder waargenomen event een stap omlaag maakt." },
  { term: "Standaardisatie", definition: "Een modelmatige vergelijking waarbij voor beide exposurewaarden dezelfde verdeling van vooraf gekozen covariaten wordt gebruikt." },
  { term: "Gestandaardiseerd verschil", definition: "Een schaalvrije maat voor baselineverschil tussen groepen. Een absolute waarde boven 0,10 geldt hier als aandachtssignaal." },
  { term: "95%-betrouwbaarheidsinterval", definition: "Een interval dat de statistische onzekerheid rond een schatting laat zien; smaller betekent doorgaans meer precisie." },
  { term: "Censoring", definition: "Het einde van observatie zonder waargenomen event. Bij vaste follow-up worden overlevenden op de einddatum gecensureerd." },
  { term: "Open cohort", definition: "Een cohort waarin deelnemers op verschillende kalenderdata kunnen instromen in plaats van allemaal op dezelfde startdag." },
  { term: "Delayed entry", definition: "Een deelnemer komt pas na het gekozen tijdsoorsprongspunt onder observatie en telt vóór de eigen entry niet mee in risk set of person-time." },
  { term: "Competing event", definition: "Een gebeurtenis die voorkomt dat de doeluitkomst later nog kan optreden; overlijden aan een andere oorzaak is daarvan een klassiek voorbeeld." },
  { term: "Cumulatieve incidentie", definition: "De absolute kans dat een specifieke eerste gebeurtenis vóór een tijdstip optreedt, terwijl andere eventsoorten eveneens kunnen optreden." },
  { term: "Aalen–Johansen", definition: "Een product-limitmethode die toestands- en cumulatieve-incidentiekansen schat wanneer meerdere eerste eventsoorten met elkaar concurreren." },
  { term: "Tijdsafhankelijke exposure", definition: "Een blootstelling waarvan de waarde tijdens follow-up kan veranderen; persoonstijd vóór en na een wissel kan daardoor in verschillende exposuregroepen vallen." },
  { term: "Immortal-time bias", definition: "Vertekening die ontstaat wanneer een deelnemer een toekomstige exposurestatus krijgt voor een eerdere periode die diegene eerst eventvrij moest overleven." },
];

function phaseIndex(phase: Phase) {
  return PHASES.findIndex((item) => item.id === phase);
}

function formatPercent(value: number, digits = 0) {
  return new Intl.NumberFormat("nl-NL", {
    style: "percent",
    maximumFractionDigits: digits,
  }).format(value);
}

function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat("nl-NL", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function formatPercentInterval(lower: number, upper: number, digits = 1) {
  return `${formatPercent(lower, digits)}–${formatPercent(upper, digits)}`;
}

function formatRatioInterval(lower: number, upper: number) {
  return `${formatNumber(lower, 2)}–${formatNumber(upper, 2)}`;
}

function curveValueAt(points: CurvePoint[], week: number) {
  return points.reduce(
    (value, point) => (point.week <= week ? point.survival : value),
    1,
  );
}

function chartTimePoints(endWeek: number) {
  return [0, 0.25, 0.5, 0.75, 1].map((fraction) => endWeek * fraction);
}

function horizonLabel(protocol: StudyProtocol) {
  return protocol.followupMode === "lifetime"
    ? "tot iedereen is overleden"
    : `${protocol.followupYears} jaar`;
}

function outcomeWindow(protocol: StudyProtocol) {
  return protocol.followupMode === "lifetime"
    ? "ooit"
    : `binnen ${protocol.followupYears} jaar`;
}

function studyTimeLabel(week: number, endWeek: number, protocol: StudyProtocol) {
  const completeYears = Math.floor(week / WEEKS_PER_YEAR);
  const weekInYear = Math.floor(week - completeYears * WEEKS_PER_YEAR) + 1;
  if (week >= endWeek) {
    return protocol.followupMode === "lifetime"
      ? `${formatNumber(endWeek / WEEKS_PER_YEAR, 1)} jaar · iedereen overleden`
      : `${protocol.followupYears} jaar · einde follow-up`;
  }
  return `Jaar ${completeYears + 1} · week ${weekInYear}`;
}

function researchQuestion(protocol: StudyProtocol) {
  const measurement = protocol.exposureMeasure === "natural" ? "natuurlijk" : "zichtbaar";
  return `Hebben inwoners van ${protocol.minAge}–${protocol.maxAge} jaar met ten minste ${protocol.greyThreshold}% ${measurement} grijs haar een grotere kans om ${outcomeWindow(protocol)} te overlijden dan inwoners met minder grijs haar?`;
}

function Header({
  phase,
  reducedMotion,
  teacherMode,
  onToggleMotion,
  onToggleTeacherMode,
  onOpenGlossary,
}: {
  phase: Phase;
  reducedMotion: boolean;
  teacherMode: boolean;
  onToggleMotion: () => void;
  onToggleTeacherMode: () => void;
  onOpenGlossary: () => void;
}) {
  const activeIndex = phaseIndex(phase);

  return (
    <header className="site-header">
      <a className="brand" href="#top" aria-label="Grijs Gebied, naar boven">
        <span className="brand-mark" aria-hidden="true">
          G
        </span>
        <span>
          <strong>Grijs Gebied</strong>
          <small>Een studie die je kunt zien gebeuren</small>
        </span>
      </a>
      <ol className="progress-steps" aria-label="Voortgang van de studie">
        {PHASES.map((item, index) => (
          <li
            className={index <= activeIndex ? "is-reached" : ""}
            aria-current={item.id === phase ? "step" : undefined}
            key={item.id}
          >
            <span>{index + 1}</span>
            {item.label}
          </li>
        ))}
      </ol>
      <div className="header-tools" aria-label="Hulpmiddelen">
        <button
          aria-pressed={reducedMotion}
          className="utility-button"
          onClick={onToggleMotion}
          type="button"
        >
          <span aria-hidden="true">{reducedMotion ? "◼" : "≈"}</span>
          Rustige modus
        </button>
        <button
          aria-pressed={teacherMode}
          className="utility-button"
          onClick={onToggleTeacherMode}
          type="button"
        >
          <span aria-hidden="true">⌁</span>
          Docentmodus
        </button>
        <button className="utility-button" onClick={onOpenGlossary} type="button">
          <span aria-hidden="true">?</span>
          Begrippen
        </button>
      </div>
    </header>
  );
}

function GlossaryDrawer({ onClose }: { onClose: () => void }) {
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previousFocus?.focus();
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(
      "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])",
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="drawer-layer">
      <button aria-label="Sluit begrippenlijst" className="drawer-scrim" onClick={onClose} type="button" />
      <aside
        aria-labelledby="glossary-title"
        aria-modal="true"
        className="glossary-drawer"
        onKeyDown={handleKeyDown}
        ref={drawerRef}
        role="dialog"
      >
        <button className="drawer-close" onClick={onClose} ref={closeRef} type="button" aria-label="Sluit begrippenlijst">×</button>
        <p className="eyebrow">Naslag tijdens de studie</p>
        <h2 id="glossary-title">Begrippenlijst</h2>
        <p className="glossary-intro">Korte definities van de termen die je in de simulatie tegenkomt.</p>
        <dl className="glossary-list">
          {GLOSSARY.map((item) => (
            <div key={item.term}>
              <dt>{item.term}</dt>
              <dd>{item.definition}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </div>
  );
}

function IntroScene({
  prediction,
  onPrediction,
  onContinue,
}: {
  prediction: Prediction | null;
  onPrediction: (prediction: Prediction) => void;
  onContinue: () => void;
}) {
  return (
    <main className="intro-scene scene-shell" id="main-content">
      <section className="intro-copy">
        <p className="eyebrow">Een observationeel raadsel</p>
        <h1>Is grijs haar dodelijk?</h1>
        <p className="lead">
          In de stad lijken opvallend veel mensen met grijs haar binnen tien jaar
          te overlijden. Jij gaat een cohortstudie ontwerpen om uit te zoeken wat
          hier werkelijk speelt.
        </p>

        <section className="learning-brief" aria-labelledby="learning-title">
          <div>
            <span>10–15 min</span>
            <strong id="learning-title">Na deze simulatie kun je:</strong>
          </div>
          <ul>
            <li>associatie en causatie van elkaar onderscheiden;</li>
            <li>zien hoe selectie en exposuredefinitie je studie vormen;</li>
            <li>uitleggen wat correctie voor een confounder verandert.</li>
          </ul>
        </section>

        <fieldset className="prediction-fieldset">
          <legend>Wat verwacht je voordat de studie begint?</legend>
          {(Object.keys(PREDICTION_LABELS) as Prediction[]).map((key) => (
            <label className={prediction === key ? "prediction selected" : "prediction"} key={key}>
              <input
                checked={prediction === key}
                name="prediction"
                onChange={() => onPrediction(key)}
                type="radio"
              />
              <span className="radio-dot" aria-hidden="true" />
              <span>{PREDICTION_LABELS[key]}</span>
            </label>
          ))}
        </fieldset>

        <button className="primary-button" disabled={!prediction} onClick={onContinue}>
          Bouw de studie <span aria-hidden="true">→</span>
        </button>
        <p className="synthetic-note">
          <span aria-hidden="true">✦</span> Alle personen en gebeurtenissen zijn
          synthetisch.
        </p>
        <div className="module-route-list" aria-label="Verdiepingsmodules">
          <Link className="module-route-link" href="/open-cohort">
            <span>Module 2</span>
            Open cohort: wanneer begint iemands tijd? <b aria-hidden="true">→</b>
          </Link>
          <Link className="module-route-link" href="/competing-risks">
            <span>Module 3</span>
            Competing risks: niet elk overlijden is hetzelfde event <b aria-hidden="true">→</b>
          </Link>
          <Link className="module-route-link" href="/time-varying-exposure">
            <span>Module 4</span>
            Tijdsafhankelijke exposure: een baselinefoto is geen film <b aria-hidden="true">→</b>
          </Link>
        </div>
      </section>

      <aside className="observation-card" aria-label="De eerste observatie">
        <div className="paper-label">Veldnotitie 01</div>
        <p className="observation-kicker">Een patroon valt op…</p>
        <div className="portrait-row" aria-hidden="true">
          <Portrait grey age="72" />
          <Portrait grey age="68" />
          <Portrait grey age="81" />
          <Portrait age="45" />
        </div>
        <div className="observation-stat">
          <strong>?</strong>
          <span>
            Komt het door het haar,
            <br />of door iets erachter?
          </span>
        </div>
        <div className="scribble" aria-hidden="true">
          associatie ≠ oorzaak
        </div>
      </aside>
    </main>
  );
}

function Portrait({ grey = false, age }: { grey?: boolean; age: string }) {
  return (
    <div className="portrait">
      <div className={`portrait-head ${grey ? "grey" : "dark"}`}>
        <span />
      </div>
      <small>{age} jr</small>
    </div>
  );
}

function ProtocolScene({
  protocol,
  source,
  onChange,
  onStart,
}: {
  protocol: StudyProtocol;
  source: Person[];
  onChange: (protocol: StudyProtocol) => void;
  onStart: () => void;
}) {
  const eligible = eligiblePopulation(source, protocol);
  const usedBudget = measurementCost(protocol);
  const groupCounts = eligible.reduce(
    (counts, person) => {
      const group = classifyExposure(person, protocol);
      if (group) counts[group] += 1;
      return counts;
    },
    { grey: 0, "not-grey": 0 } as Record<HairGroup, number>,
  );
  const warnings: string[] = [];
  if (protocol.minAge >= protocol.maxAge) warnings.push("De minimumleeftijd moet lager zijn dan de maximumleeftijd.");
  if (protocol.sampleSize > eligible.length) warnings.push(`De gewenste steekproef is groter dan de ${eligible.length} geschikte personen.`);
  if (groupCounts.grey < 10 || groupCounts["not-grey"] < 10) warnings.push("Minstens één haargroep wordt erg klein.");
  if (!protocol.requireConsent) warnings.push("Zonder toestemmingscriterium ontstaat een ethisch onuitvoerbaar protocol.");
  if (protocol.followupMode === "lifetime") warnings.push("Zonder eindtijd zal uiteindelijk iedereen overlijden.");
  if (protocol.baldHandling === "not-grey") warnings.push("Kaalheid als niet-grijs classificeren veroorzaakt bewuste misclassificatie.");
  const canStart =
    protocol.minAge < protocol.maxAge &&
    protocol.sampleSize <= eligible.length &&
    groupCounts.grey > 0 &&
    groupCounts["not-grey"] > 0 &&
    usedBudget <= MEASUREMENT_BUDGET;

  const setProtocol = <Key extends keyof StudyProtocol>(
    key: Key,
    value: StudyProtocol[Key],
  ) => onChange({ ...protocol, [key]: value });

  const toggleMeasured = (id: CovariateId) => {
    const isMeasured = protocol.measuredCovariates.includes(id);
    const measuredCovariates = isMeasured
      ? protocol.measuredCovariates.filter((item) => item !== id)
      : [...protocol.measuredCovariates, id];
    const adjustmentCovariates = isMeasured
      ? protocol.adjustmentCovariates.filter((item) => item !== id)
      : protocol.adjustmentCovariates;
    onChange({ ...protocol, measuredCovariates, adjustmentCovariates });
  };

  const toggleAdjustment = (id: CovariateId) => {
    const adjustmentCovariates = protocol.adjustmentCovariates.includes(id)
      ? protocol.adjustmentCovariates.filter((item) => item !== id)
      : [...protocol.adjustmentCovariates, id];
    onChange({ ...protocol, adjustmentCovariates });
  };

  return (
    <main className="protocol-builder scene-shell" id="main-content">
      <div className="scene-heading protocol-heading">
        <div>
          <p className="eyebrow">Stap 1 · Protocol</p>
          <h1>Ontwerp je cohortstudie</h1>
        </div>
        <p>
          Iedere keuze werkt door in de bronpopulatie, de steekproef, de curves en
          de analyse. Na de start staat het protocol vast.
        </p>
      </div>

      <section className="research-question-card live-question">
        <span>Jouw onderzoeksvraag</span>
        <p>{researchQuestion(protocol)}</p>
      </section>

      <div className="protocol-builder-grid">
        <div className="protocol-form">
          <section className="builder-section">
            <div className="builder-section-heading">
              <span>01</span>
              <div><h2>Definieer grijs haar</h2><p>Dezelfde hoofden kunnen anders worden ingedeeld.</p></div>
            </div>

            <div className="setting-block">
              <label htmlFor="grey-threshold">Drempel voor de grijze groep</label>
              <div className="range-row">
                <input
                  id="grey-threshold"
                  max="90"
                  min="10"
                  onChange={(event) => setProtocol("greyThreshold", Number(event.target.value))}
                  step="5"
                  type="range"
                  value={protocol.greyThreshold}
                />
                <output htmlFor="grey-threshold">≥ {protocol.greyThreshold}%</output>
              </div>
            </div>

            <fieldset className="choice-fieldset">
              <legend>Welke haarkleur meet je?</legend>
              <div className="choice-grid two-columns">
                <ChoiceCard
                  checked={protocol.exposureMeasure === "natural"}
                  detail="Zelfrapportage van de natuurlijke vergrijzing"
                  label="Natuurlijke haarkleur"
                  name="exposure-measure"
                  onChange={() => setProtocol("exposureMeasure", "natural")}
                />
                <ChoiceCard
                  checked={protocol.exposureMeasure === "visible"}
                  detail="Wat de onderzoeker bij inclusie werkelijk ziet"
                  label="Zichtbare haarkleur"
                  name="exposure-measure"
                  onChange={() => setProtocol("exposureMeasure", "visible")}
                />
              </div>
            </fieldset>

            <fieldset className="choice-fieldset">
              <legend>Hoe behandel je kale deelnemers?</legend>
              <div className="segmented-options three-options">
                {([
                  ["history", "Classificeer via voorgeschiedenis"],
                  ["exclude", "Sluit uit"],
                  ["not-grey", "Noem niet-grijs"],
                ] as const).map(([value, label]) => (
                  <label className={protocol.baldHandling === value ? "active" : ""} key={value}>
                    <input
                      checked={protocol.baldHandling === value}
                      name="bald-handling"
                      onChange={() => setProtocol("baldHandling", value)}
                      type="radio"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>

            <ToggleRow
              checked={protocol.excludeDyedHair}
              description="Dit maakt de exposure beter zichtbaar, maar selecteert ook de populatie."
              label="Personen met geverfd haar uitsluiten"
              onChange={(checked) => setProtocol("excludeDyedHair", checked)}
            />
          </section>

          <section className="builder-section">
            <div className="builder-section-heading">
              <span>02</span>
              <div><h2>Kies de follow-up</h2><p>De uitkomst wordt op dagresolutie gegenereerd.</p></div>
            </div>
            <fieldset className="choice-fieldset no-margin">
              <legend>Wanneer eindigt de studie?</legend>
              <div className="segmented-options horizon-options">
                {[1, 5, 10, 20].map((years) => (
                  <label
                    className={protocol.followupMode === "fixed" && protocol.followupYears === years ? "active" : ""}
                    key={years}
                  >
                    <input
                      checked={protocol.followupMode === "fixed" && protocol.followupYears === years}
                      name="followup"
                      onChange={() => onChange({ ...protocol, followupMode: "fixed", followupYears: years })}
                      type="radio"
                    />
                    {years} jaar
                  </label>
                ))}
                <label className={protocol.followupMode === "lifetime" ? "active danger-option" : "danger-option"}>
                  <input
                    checked={protocol.followupMode === "lifetime"}
                    name="followup"
                    onChange={() => setProtocol("followupMode", "lifetime")}
                    type="radio"
                  />
                  Geen eindtijd
                </label>
              </div>
            </fieldset>
          </section>

          <section className="builder-section">
            <div className="builder-section-heading">
              <span>03</span>
              <div><h2>Selecteer de populatie</h2><p>Criteria worden straks één voor één toegepast.</p></div>
            </div>
            <div className="age-range-grid">
              <label>
                Minimumleeftijd
                <select value={protocol.minAge} onChange={(event) => setProtocol("minAge", Number(event.target.value))}>
                  {[35, 40, 50, 60, 65, 70].map((age) => <option key={age} value={age}>{age} jaar</option>)}
                </select>
              </label>
              <label>
                Maximumleeftijd
                <select value={protocol.maxAge} onChange={(event) => setProtocol("maxAge", Number(event.target.value))}>
                  {[65, 70, 75, 80, 85, 90].map((age) => <option key={age} value={age}>{age} jaar</option>)}
                </select>
              </label>
            </div>
            <div className="toggle-stack">
              <ToggleRow checked={protocol.requireStudyArea} description="Begrenst de bronpopulatie geografisch." label="Wonen in studiegebied vereist" onChange={(value) => setProtocol("requireStudyArea", value)} />
              <ToggleRow checked={protocol.excludeTerminalIllness} description="Verwijdert deelnemers met zeer vroeg verwacht overlijden." label="Terminale ziekte uitsluiten" onChange={(value) => setProtocol("excludeTerminalIllness", value)} />
              <ToggleRow checked={protocol.requireConsent} description="Een uitvoerbare studie vraagt toestemming." label="Toestemming vereist" onChange={(value) => setProtocol("requireConsent", value)} />
            </div>

            <fieldset className="choice-fieldset sample-size-fieldset">
              <legend>Gewenste aselecte steekproef</legend>
              <div className="segmented-options sample-options">
                {[50, 100, 200, 300].map((size) => (
                  <label className={protocol.sampleSize === size ? "active" : ""} key={size}>
                    <input checked={protocol.sampleSize === size} name="sample-size" onChange={() => setProtocol("sampleSize", size)} type="radio" />
                    n = {size}
                  </label>
                ))}
              </div>
            </fieldset>
          </section>

          <section className="builder-section covariate-section">
            <div className="builder-section-heading">
              <span>04</span>
              <div><h2>Maak een meet- en analyseplan</h2><p>Meten en corrigeren zijn afzonderlijke beslissingen.</p></div>
              <div className={usedBudget > MEASUREMENT_BUDGET ? "budget-meter over" : "budget-meter"}>
                <strong>{usedBudget}/{MEASUREMENT_BUDGET}</strong><small>meetpunten</small>
              </div>
            </div>
            <div className="covariate-grid">
              {COVARIATE_CATALOG.map((item) => {
                const measured = protocol.measuredCovariates.includes(item.id);
                const adjusted = protocol.adjustmentCovariates.includes(item.id);
                const cannotAdd = !measured && usedBudget + item.cost > MEASUREMENT_BUDGET;
                return (
                  <article className={measured ? "covariate-card measured" : "covariate-card"} key={item.id}>
                    <div className="covariate-title">
                      <div><strong>{item.label}</strong><small>{item.description}</small></div>
                      <span>{item.cost} pt</span>
                    </div>
                    <p>{item.role}</p>
                    <div className="covariate-actions">
                      <label>
                        <input checked={measured} disabled={cannotAdd} onChange={() => toggleMeasured(item.id)} type="checkbox" />
                        Meten
                      </label>
                      <label className={!measured ? "disabled" : ""}>
                        <input checked={adjusted} disabled={!measured} onChange={() => toggleAdjustment(item.id)} type="checkbox" />
                        Corrigeren
                      </label>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="builder-section compact-builder-section">
            <div className="builder-section-heading">
              <span>05</span>
              <div><h2>Eventinformatie</h2><p>Deze instelling verandert alleen wat tijdens de route zichtbaar is.</p></div>
            </div>
            <ToggleRow checked={protocol.showEventCauses} description="Toon de gesimuleerde doodsoorzaak in het eventlog en op de grafsteen." label="Doodsoorzaak direct tonen" onChange={(value) => setProtocol("showEventCauses", value)} />
          </section>
        </div>

        <aside className="protocol-review">
          <p className="eyebrow">Protocolcheck</p>
          <h2>Klaar om vast te leggen?</h2>
          <dl className="review-counts">
            <div><dt>Bronpopulatie</dt><dd>{source.length}</dd></div>
            <div><dt>Verwacht geschikt</dt><dd>{eligible.length}</dd></div>
            <div><dt>Grijze groep</dt><dd>{groupCounts.grey}</dd></div>
            <div><dt>Niet-grijze groep</dt><dd>{groupCounts["not-grey"]}</dd></div>
            <div><dt>Steekproef</dt><dd>n = {protocol.sampleSize}</dd></div>
            <div><dt>Follow-up</dt><dd>{horizonLabel(protocol)}</dd></div>
          </dl>

          <div className="analysis-plan-summary">
            <span>Vooraf gekozen correctie</span>
            <p>
              {protocol.adjustmentCovariates.length
                ? protocol.adjustmentCovariates
                    .map((id) => COVARIATE_CATALOG.find((item) => item.id === id)?.label)
                    .join(", ")
                : "Geen covariaten"}
            </p>
          </div>

          {warnings.length > 0 && (
            <ul className="protocol-warnings">
              {warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          )}

          <div className="lock-reminder">
            <span aria-hidden="true">⌾</span>
            <p><strong>Na de start staat alles vast.</strong> Alleen weergavebediening blijft beschikbaar.</p>
          </div>
          <button className="primary-button full-width" disabled={!canStart} onClick={onStart}>
            Leg protocol vast <span aria-hidden="true">→</span>
          </button>
        </aside>
      </div>
    </main>
  );
}

function ChoiceCard({
  checked,
  detail,
  label,
  name,
  onChange,
}: {
  checked: boolean;
  detail: string;
  label: string;
  name: string;
  onChange: () => void;
}) {
  return (
    <label className={checked ? "choice-card selected" : "choice-card"}>
      <input checked={checked} name={name} onChange={onChange} type="radio" />
      <span className="choice-radio" aria-hidden="true" />
      <strong>{label}</strong>
      <small>{detail}</small>
    </label>
  );
}

function ToggleRow({
  checked,
  description,
  label,
  onChange,
}: {
  checked: boolean;
  description: string;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="toggle-row">
      <span><strong>{label}</strong><small>{description}</small></span>
      <input checked={checked} onChange={(event) => onChange(event.target.checked)} type="checkbox" />
      <i aria-hidden="true" />
    </label>
  );
}

function SelectionScene({
  source,
  criteria,
  protocol,
  criterionStep,
  onNext,
  onSample,
}: {
  source: Person[];
  criteria: Criterion[];
  protocol: StudyProtocol;
  criterionStep: number;
  onNext: () => void;
  onSample: () => void;
}) {
  const appliedCount = criterionStep + 1;
  const allApplied = appliedCount === criteria.length;
  const remaining = source.filter((person) => {
    const failedAt = firstFailedCriterion(person, criteria);
    return failedAt === -1 || failedAt >= appliedCount;
  }).length;
  const removedNow = criterionStep >= 0
    ? source.filter((person) => firstFailedCriterion(person, criteria) === criterionStep).length
    : 0;

  return (
    <main className="selection-layout" id="main-content">
      <section className="population-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Bronpopulatie</p>
            <h1>{SOURCE_SIZE} mogelijke deelnemers</h1>
          </div>
          <div className="population-total">
            <strong>{remaining}</strong>
            <span>nog geschikt</span>
          </div>
        </div>

        <div className="source-field" aria-hidden="true">
          {source.map((person) => {
            const failedAt = firstFailedCriterion(person, criteria);
            const excluded = failedAt >= 0 && failedAt < appliedCount;
            const currentFailure = failedAt === criterionStep;
            const currentPass = criterionStep >= 0 && !excluded;
            const exposureGroup = classifyExposure(person, protocol) ?? "unclassified";
            return (
              <span
                className={`source-person ${excluded ? "excluded" : ""} ${
                  currentFailure ? "newly-excluded" : ""
                } ${currentPass ? "current-pass" : ""} ${exposureGroup} ${person.bald ? "bald" : ""} ${person.hairDyed ? "dyed" : ""}`}
                key={person.id}
              >
                <i className="source-head" />
                <i className="source-body" />
                {currentFailure && <b>×</b>}
                {currentPass && <b>✓</b>}
              </span>
            );
          })}
        </div>

        <p className="screen-reader-summary" aria-live="polite">
          {criterionStep < 0
            ? `${SOURCE_SIZE} personen in de bronpopulatie.`
            : `${criteria[criterionStep].label}: ${removedNow} personen uitgesloten, ${remaining} over.`}
        </p>
      </section>

      <aside className="selection-sidebar">
        <p className="eyebrow">Selectiepad</p>
        <h2>Wie mag meedoen?</h2>
        <ol className="criteria-list">
          {criteria.map((criterion, index) => {
            const removed = source.filter((person) => firstFailedCriterion(person, criteria) === index).length;
            const state = index < appliedCount ? "done" : index === appliedCount ? "next" : "waiting";
            return (
              <li className={state} key={criterion.id}>
                <span className="criterion-state" aria-hidden="true">
                  {state === "done" ? "✓" : index + 1}
                </span>
                <div>
                  <strong>{criterion.shortLabel}</strong>
                  <small>{state === "done" ? `${removed} uitgesloten` : "Nog toepassen"}</small>
                </div>
              </li>
            );
          })}
        </ol>

        {criterionStep >= 0 && (
          <div className="attrition-callout">
            <span>Deze stap</span>
            <strong>−{removedNow}</strong>
            <small>{criteria[criterionStep].label}</small>
          </div>
        )}

        {!allApplied ? (
          <button className="primary-button full-width" onClick={onNext}>
            {criterionStep < 0 ? "Pas eerste criterium toe" : "Volgend criterium"}
            <span aria-hidden="true">→</span>
          </button>
        ) : (
          <button className="primary-button full-width" onClick={onSample}>
            Trek aselect n = {protocol.sampleSize} <span aria-hidden="true">→</span>
          </button>
        )}
      </aside>
    </main>
  );
}

function SamplingScene({
  source,
  cohort,
  protocol,
  onFollowup,
}: {
  source: Person[];
  cohort: CohortPerson[];
  protocol: StudyProtocol;
  onFollowup: () => void;
}) {
  const cohortIds = useMemo(() => new Set(cohort.map((person) => person.id)), [cohort]);
  const eligible = eligiblePopulation(source, protocol);

  return (
    <main className="sampling-scene scene-shell" id="main-content">
      <div className="scene-heading compact">
        <div>
          <p className="eyebrow">Aselecte steekproef</p>
          <h1>De onderzoeksgroep is geloot</h1>
        </div>
        <p>Iedere geschikte persoon had dezelfde kans om geselecteerd te worden.</p>
      </div>

      <section className="lottery-card">
        <div className="sample-field" aria-hidden="true">
          {eligible.map((person) => (
            <span
              className={`sample-person ${cohortIds.has(person.id) ? "selected" : "not-selected"} ${classifyExposure(person, protocol)} ${person.bald ? "bald" : ""} ${person.hairDyed ? "dyed" : ""}`}
              key={person.id}
            >
              <i />
            </span>
          ))}
        </div>
        <div className="sample-result">
          <div><strong>{eligible.length}</strong><span>geschikt</span></div>
          <span className="sample-arrow" aria-hidden="true">→</span>
          <div className="highlight"><strong>{cohort.length}</strong><span>ingeloot</span></div>
          <span className="sample-arrow" aria-hidden="true">→</span>
          <div><strong>{eligible.length - cohort.length}</strong><span>niet geselecteerd</span></div>
        </div>
      </section>

      <div className="sampling-footer">
        <p>
          <span className="seed-dot" aria-hidden="true" />
          Reproduceerbare steekproefseed <code>{protocol.sampleSeed}</code>
        </p>
        <button className="primary-button" onClick={onFollowup}>
          Start follow-up <span aria-hidden="true">→</span>
        </button>
      </div>
    </main>
  );
}

function FollowUpScene({
  cohort,
  protocol,
  endWeek,
  week,
  running,
  speed,
  focus,
  selectedPerson,
  onToggleRunning,
  onSpeed,
  onFocus,
  onSelectPerson,
  onAnalysis,
  onCompleteFollowup,
  teacherMode,
}: {
  cohort: CohortPerson[];
  protocol: StudyProtocol;
  endWeek: number;
  week: number;
  running: boolean;
  speed: number;
  focus: GroupFocus;
  selectedPerson: CohortPerson | null;
  onToggleRunning: () => void;
  onSpeed: (speed: number) => void;
  onFocus: (focus: GroupFocus) => void;
  onSelectPerson: (person: CohortPerson | null) => void;
  onAnalysis: () => void;
  onCompleteFollowup: () => void;
  teacherMode: boolean;
}) {
  const deaths = cohort.filter((person) => person.deathWeek <= week);
  const atRisk = cohort.length - deaths.length;
  const personYears = cohort.reduce(
    (sum, person) => sum + Math.min(week, person.deathWeek, endWeek),
    0,
  ) / WEEKS_PER_YEAR;
  const recentEvents = [...deaths]
    .sort((a, b) => b.deathWeek - a.deathWeek)
    .slice(0, 4);
  const completed = week >= endWeek;
  const speedOptions = useMemo(
    () => teacherMode
      ? [1, 4, 16, 64, 256]
      : protocol.followupMode === "lifetime"
        ? [1, 4, 16, 64]
        : [1, 4, 16],
    [protocol.followupMode, teacherMode],
  );

  useEffect(() => {
    const handleShortcut = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, button, select, textarea, a, summary")) return;
      if (event.code === "Space" && !completed) {
        event.preventDefault();
        onToggleRunning();
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        const nextIndex = Math.min(speedOptions.length - 1, speedOptions.indexOf(speed) + 1);
        onSpeed(speedOptions[Math.max(0, nextIndex)]);
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const previousIndex = Math.max(0, speedOptions.indexOf(speed) - 1);
        onSpeed(speedOptions[previousIndex]);
      }
      if (event.key === "End" && teacherMode && !completed) {
        event.preventDefault();
        onCompleteFollowup();
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [completed, onCompleteFollowup, onSpeed, onToggleRunning, speed, speedOptions, teacherMode]);

  return (
    <main className="followup-shell" id="main-content">
      <section className="followup-topline">
        <div>
          <p className="eyebrow">Live cohortstudie</p>
          <h1>{studyTimeLabel(week, endWeek, protocol)}</h1>
        </div>
        <div className="time-track" aria-label={`${formatPercent(week / endWeek)} van de follow-up voltooid`}>
          <span style={{ width: `${Math.min(100, (week / endWeek) * 100)}%` }} />
        </div>
        <div className="live-indicator">
          <span className={running ? "pulse" : ""} />
          {completed ? "Follow-up voltooid" : running ? "Studie loopt" : "Gepauzeerd"}
        </div>
      </section>

      <div className="followup-main-grid">
        <section className="cohort-stage-card">
          <div className="cohort-stage-toolbar">
            <div className="group-legend">
              <span><i className="legend-swatch grey" aria-hidden="true">G</i> Grijs haar</span>
              <span><i className="legend-swatch dark" aria-hidden="true">N</i> Niet-grijs</span>
              <span><i className="legend-tomb" /> Overleden</span>
            </div>
            <fieldset className="focus-control">
              <legend className="screen-reader-summary">Visuele groepsfocus</legend>
              {([
                ["both", "Beide"],
                ["grey", "Grijs"],
                ["not-grey", "Niet-grijs"],
              ] as Array<[GroupFocus, string]>).map(([value, label]) => (
                <label className={focus === value ? "active" : ""} key={value}>
                  <input
                    checked={focus === value}
                    name="focus"
                    onChange={() => onFocus(value)}
                    type="radio"
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          </div>

          <div className="cohort-stage" aria-label="Geanimeerde onderzoekspopulatie">
            <div className="field-horizon" aria-hidden="true" />
            {cohort.map((person) => {
              const dead = person.deathWeek <= week;
              const muted = focus !== "both" && focus !== person.group;
              const style = {
                left: `${person.x}%`,
                top: `${person.y}%`,
                "--drift-x": `${person.driftX}px`,
                "--drift-y": `${person.driftY}px`,
                "--walk-duration": `${person.walkDuration}s`,
                "--walk-delay": `${person.walkDelay}s`,
              } as CSSProperties;

              if (dead) {
                return (
                  <div className={`event-token ${person.group} ${person.bald ? "bald" : ""} ${person.hairDyed ? "dyed" : ""} ${muted ? "muted" : ""}`} key={person.id} style={style}>
                    <span className="fallen-person" aria-hidden="true"><i /></span>
                    <span className="puff-cloud" aria-hidden="true"><i /><i /><i /></span>
                    <button
                      aria-label={`Bekijk deelnemer ${person.id}, ${GROUP_LABELS[person.group].toLowerCase()}, overleden na ${formatNumber(person.deathWeek / WEEKS_PER_YEAR, 1)} jaar`}
                      className="tombstone"
                      onClick={() => onSelectPerson(person)}
                    >
                      <span className="exposure-orb" aria-hidden="true">{person.group === "grey" ? "G" : "N"}</span>
                      <b>†</b>
                      <small>{person.id}</small>
                    </button>
                  </div>
                );
              }

              return (
                <span
                  aria-hidden="true"
                  className={`walking-person ${person.group} ${person.bald ? "bald" : ""} ${person.hairDyed ? "dyed" : ""} ${muted ? "muted" : ""}`}
                  key={person.id}
                  style={style}
                >
                  <i className="walker-head"><b /></i>
                  <i className="walker-body" />
                  <i className="walker-leg left" />
                  <i className="walker-leg right" />
                </span>
              );
            })}
          </div>
        </section>

        <aside className="live-sidebar">
          <div className="live-stat-grid">
            <Stat label="At risk" value={atRisk.toString()} />
            <Stat label="Events" value={deaths.length.toString()} accent />
            <Stat label="Persoonsjaren" value={formatNumber(personYears, 0)} />
            <Stat
              label="Per 1.000 pj"
              value={personYears ? formatNumber((deaths.length / personYears) * 1000, 1) : "0,0"}
            />
          </div>

          <div className="event-log">
            <div className="aside-heading">
              <h2>Eventlog</h2>
              <span>{deaths.length}</span>
            </div>
            {recentEvents.length ? (
              <ol aria-live="polite">
                {recentEvents.map((person) => (
                  <li key={person.id}>
                    <span className={`event-group-dot ${person.group}`} />
                    <div>
                      <strong>Deelnemer {person.id}</strong>
                      <small>
                        {protocol.showEventCauses ? `${person.deathCause} · ` : "Event · "}
                        jaar {formatNumber(person.deathWeek / WEEKS_PER_YEAR, 1)}
                      </small>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="empty-log">Nog geen events waargenomen.</p>
            )}
          </div>
        </aside>
      </div>

      <section className="survival-card">
        <div className="survival-heading">
          <div>
            <p className="eyebrow">Ongecorrigeerd</p>
            <h2>Kaplan-Meieroverleving</h2>
          </div>
          <p>Iedere stap omlaag is een waargenomen overlijden.</p>
        </div>
        <SurvivalChart cohort={cohort} endWeek={endWeek} focus={focus} throughWeek={week} />
      </section>

      <div className="player-bar">
        <button className="pause-button" disabled={completed} onClick={onToggleRunning}>
          <span aria-hidden="true">{running ? "Ⅱ" : "▶"}</span>
          {running ? "Pauze" : "Verder"}
        </button>
        <fieldset className="speed-control">
          <legend>Snelheid</legend>
          {speedOptions.map((value) => (
            <label className={speed === value ? "active" : ""} key={value}>
              <input
                checked={speed === value}
                name="speed"
                onChange={() => onSpeed(value)}
                type="radio"
              />
              {value}×
            </label>
          ))}
        </fieldset>
        <p>1× = één studieweek per seconde</p>
        {teacherMode && !completed && (
          <button className="teacher-skip-button" onClick={onCompleteFollowup} type="button">
            Naar einde
          </button>
        )}
        {completed && (
          <button className="primary-button compact-button" onClick={onAnalysis}>
            Bekijk analyse <span aria-hidden="true">→</span>
          </button>
        )}
      </div>

      <details className="keyboard-help">
        <summary>Toetsenbordbediening</summary>
        <span><kbd>Spatie</kbd> pauze of verder</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> snelheid</span>
        {teacherMode && <span><kbd>End</kbd> naar einde follow-up</span>}
      </details>

      {selectedPerson && (
        <PersonDrawer person={selectedPerson} protocol={protocol} onClose={() => onSelectPerson(null)} />
      )}
    </main>
  );
}

function Stat({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className={accent ? "live-stat accent" : "live-stat"}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function PersonDrawer({
  person,
  protocol,
  onClose,
}: {
  person: CohortPerson;
  protocol: StudyProtocol;
  onClose: () => void;
}) {
  const drawerRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => previousFocus?.focus();
  }, []);
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = drawerRef.current?.querySelectorAll<HTMLElement>("button, [tabindex]:not([tabindex='-1'])");
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  const measuredRows = protocol.measuredCovariates.map((id) => {
    switch (id) {
      case "age": return ["Leeftijd bij inclusie", `${person.age} jaar`];
      case "sex": return ["Sekse", person.sex];
      case "smoking": return ["Rookstatus", person.smoker ? "Huidige roker" : "Geen huidige roker"];
      case "socioeconomic": return ["Sociaaleconomische index", `${person.socioeconomicScore} van 5`];
      case "bmi": return ["BMI", formatNumber(person.bmi, 1)];
      case "bloodPressure": return ["Systolische bloeddruk", `${formatNumber(person.systolicBloodPressure, 0)} mmHg`];
      case "diabetes": return ["Diabetes", person.diabetes ? "Ja" : "Nee"];
      case "birthMonth": return ["Geboortemaand", person.birthMonth.toString()];
    }
  });
  const measuredGrey = protocol.exposureMeasure === "natural"
    ? person.naturalGreyPercentage
    : person.visibleGreyPercentage;

  return (
    <aside
      aria-labelledby="person-drawer-title"
      aria-modal="true"
      className="person-drawer"
      onKeyDown={handleKeyDown}
      ref={drawerRef}
      role="dialog"
    >
      <button className="drawer-close" aria-label="Sluit deelnemerdetails" onClick={onClose} ref={closeRef}>×</button>
      <p className="eyebrow">Grafsteen #{person.id}</p>
      <h2 id="person-drawer-title">{GROUP_LABELS[person.group]}</h2>
      <dl>
        <div><dt>Exposuremeting</dt><dd>{measuredGrey}% {protocol.exposureMeasure === "natural" ? "natuurlijk" : "zichtbaar"} grijs</dd></div>
        {measuredRows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div><dt>Tijd tot event</dt><dd>{formatNumber(person.deathWeek / WEEKS_PER_YEAR, 1)} jaar</dd></div>
        {protocol.showEventCauses && <div><dt>Gesimuleerde oorzaak</dt><dd>{person.deathCause}</dd></div>}
      </dl>
      <p className="drawer-note">
        Alleen de volgens jouw protocol gemeten kenmerken zijn zichtbaar. Niet
        gemeten informatie kan na de start niet worden teruggehaald.
      </p>
    </aside>
  );
}

function SurvivalChart({
  cohort,
  throughWeek,
  endWeek,
  focus,
}: {
  cohort: CohortPerson[];
  throughWeek: number;
  endWeek: number;
  focus: GroupFocus;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tableVisible, setTableVisible] = useState(false);
  const greyCurve = useMemo(() => kaplanMeier(cohort, "grey", throughWeek, endWeek), [cohort, endWeek, throughWeek]);
  const darkCurve = useMemo(() => kaplanMeier(cohort, "not-grey", throughWeek, endWeek), [cohort, endWeek, throughWeek]);
  const tableWeeks = useMemo(() => chartTimePoints(endWeek), [endWeek]);
  const visibleTableWeeks = useMemo(() => {
    const observed = tableWeeks.filter((tableWeek) => tableWeek <= throughWeek);
    const lastObserved = observed.at(-1) ?? 0;
    return throughWeek > lastObserved + 0.01 ? [...observed, throughWeek] : observed;
  }, [tableWeeks, throughWeek]);
  const greySummary = groupSummary(cohort, "grey", endWeek);
  const darkSummary = groupSummary(cohort, "not-grey", endWeek);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(320, rect.width);
    const height = 230;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const margin = { left: 48, right: 18, top: 16, bottom: 38 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    const x = (week: number) => margin.left + (week / endWeek) * chartWidth;
    const y = (survival: number) => margin.top + (1 - survival) * chartHeight;

    context.font = "11px Arial";
    context.textAlign = "right";
    context.textBaseline = "middle";
    [0, 0.25, 0.5, 0.75, 1].forEach((tick) => {
      const tickY = y(tick);
      context.strokeStyle = "rgba(31, 48, 42, 0.10)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(margin.left, tickY);
      context.lineTo(width - margin.right, tickY);
      context.stroke();
      context.fillStyle = "#617069";
      context.fillText(formatNumber(tick, 2), margin.left - 8, tickY);
    });

    context.textAlign = "center";
    context.textBaseline = "top";
    const endYears = endWeek / WEEKS_PER_YEAR;
    Array.from({ length: 6 }, (_, index) => (endYears * index) / 5).forEach((year) => {
      const tickX = x(year * WEEKS_PER_YEAR);
      context.fillStyle = "#617069";
      context.fillText(formatNumber(year, endYears <= 5 ? 1 : 0), tickX, height - margin.bottom + 10);
    });

    context.save();
    context.translate(13, margin.top + chartHeight / 2);
    context.rotate(-Math.PI / 2);
    context.fillStyle = "#405048";
    context.textAlign = "center";
    context.fillText("Overlevingskans", 0, 0);
    context.restore();
    context.fillStyle = "#405048";
    context.fillText("Jaren sinds inclusie", margin.left + chartWidth / 2, height - 12);

    const drawCurve = (points: Array<{ week: number; survival: number }>, color: string, alpha: number) => {
      context.strokeStyle = color;
      context.globalAlpha = alpha;
      context.lineWidth = 3;
      context.lineJoin = "round";
      context.beginPath();
      points.forEach((point, index) => {
        if (index === 0) context.moveTo(x(point.week), y(point.survival));
        else context.lineTo(x(point.week), y(point.survival));
      });
      context.stroke();
      context.globalAlpha = 1;
    };

    drawCurve(greyCurve, "#a35c43", focus === "not-grey" ? 0.18 : 1);
    drawCurve(darkCurve, "#1f4a3d", focus === "grey" ? 0.18 : 1);
  }, [darkCurve, endWeek, focus, greyCurve]);

  return (
    <div className="chart-wrap">
      <div className="chart-access-bar">
        <button
          aria-controls="raw-survival-table"
          aria-expanded={tableVisible}
          onClick={() => setTableVisible((value) => !value)}
          type="button"
        >
          {tableVisible ? "Verberg datatabel" : "Toon datatabel"}
        </button>
      </div>
      <canvas
        aria-label="Ruwe Kaplan-Meiercurves voor grijs en niet-grijs haar"
        ref={canvasRef}
        role="img"
      />
      {tableVisible && (
        <div className="table-scroll chart-table-wrap" id="raw-survival-table">
          <table className="chart-data-table">
            <caption>Ruwe Kaplan-Meieroverleving en aantal nog in leven</caption>
            <thead>
              <tr><th>Jaar</th><th>Grijs: overleving</th><th>Grijs: in leven</th><th>Niet-grijs: overleving</th><th>Niet-grijs: in leven</th></tr>
            </thead>
            <tbody>
              {visibleTableWeeks.map((tableWeek) => (
                <tr key={tableWeek}>
                  <th>{formatNumber(tableWeek / WEEKS_PER_YEAR, 1)}</th>
                  <td>{formatPercent(curveValueAt(greyCurve, tableWeek), 1)}</td>
                  <td>{cohort.filter((person) => person.group === "grey" && person.deathWeek > tableWeek).length}</td>
                  <td>{formatPercent(curveValueAt(darkCurve, tableWeek), 1)}</td>
                  <td>{cohort.filter((person) => person.group === "not-grey" && person.deathWeek > tableWeek).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <table className="screen-reader-summary">
            <caption>Huidige ruwe overleving per haargroep</caption>
            <thead><tr><th>Groep</th><th>N</th><th>Events binnen de gekozen follow-up</th></tr></thead>
        <tbody>
          <tr><th>Grijs haar</th><td>{greySummary.n}</td><td>{greySummary.deaths}</td></tr>
          <tr><th>Niet-grijs haar</th><td>{darkSummary.n}</td><td>{darkSummary.deaths}</td></tr>
        </tbody>
      </table>
    </div>
  );
}

function PopulationFunnel({
  source,
  protocol,
  cohort,
}: {
  source: Person[];
  protocol: StudyProtocol;
  cohort: CohortPerson[];
}) {
  const flow = useMemo(() => populationFlow(source, protocol), [protocol, source]);
  const eligibleCount = flow.at(-1)?.after ?? source.length;

  return (
    <section className="analysis-section funnel-panel">
      <div className="report-heading">
        <div>
          <p className="eyebrow">Van bron naar cohort</p>
          <h2>Populatiefunnel</h2>
        </div>
        <p>Elke ontwerpkeuze bepaalt op wie jouw conclusie uiteindelijk betrekking heeft.</p>
      </div>
      <ol className="population-funnel">
        <li className="funnel-source">
          <span>Bronpopulatie</span>
          <strong>{source.length}</strong>
          <small>synthetische inwoners</small>
        </li>
        {flow.map((step) => (
          <li className="funnel-step" key={step.id}>
            <span className="funnel-excluded">−{step.excluded}</span>
            <div>
              <span>{step.label}</span>
              <small>{step.before} → {step.after}</small>
            </div>
            <strong>{step.after}</strong>
          </li>
        ))}
        <li className="funnel-sample">
          <span>Aselect ingeloot</span>
          <strong>{cohort.length}</strong>
          <small>{Math.max(0, eligibleCount - cohort.length)} geschikte personen niet geselecteerd</small>
        </li>
      </ol>
    </section>
  );
}

function BaselineTable({
  cohort,
  protocol,
}: {
  cohort: CohortPerson[];
  protocol: StudyProtocol;
}) {
  const rows = useMemo(() => baselineTable(cohort, protocol), [cohort, protocol]);
  const greyN = cohort.filter((person) => person.group === "grey").length;
  const notGreyN = cohort.length - greyN;
  const displayValue = (value: number, kind: "mean" | "proportion", suffix: string) =>
    kind === "proportion" ? formatPercent(value, 1) : `${formatNumber(value, 1)}${suffix}`;

  return (
    <section className="analysis-section baseline-panel">
      <div className="report-heading">
        <div>
          <p className="eyebrow">Baseline</p>
          <h2>Table 1: wat je daadwerkelijk hebt gemeten</h2>
        </div>
        <p>Een absoluut gestandaardiseerd verschil boven 0,10 markeert groepsverschil.</p>
      </div>
      <div className="table-scroll">
        <table className="baseline-table">
          <thead>
            <tr>
              <th>Kenmerk</th>
              <th>Grijs (n = {greyN})</th>
              <th>Niet-grijs (n = {notGreyN})</th>
              <th>Gestand. verschil</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const imbalance = Math.abs(row.standardizedDifference) >= 0.1;
              return (
                <tr key={row.id}>
                  <th>{row.label}</th>
                  <td>{displayValue(row.greyValue, row.kind, row.suffix)}</td>
                  <td>{displayValue(row.notGreyValue, row.kind, row.suffix)}</td>
                  <td>
                    <span className={imbalance ? "smd-badge imbalanced" : "smd-badge"}>
                      {formatNumber(row.standardizedDifference, 2)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && (
        <p className="empty-analysis-note">Je hebt geen baselinecovariaten gemeten; Table 1 blijft daarom leeg.</p>
      )}
    </section>
  );
}

function AdjustedSurvivalChart({
  cohort,
  protocol,
  endWeek,
}: {
  cohort: CohortPerson[];
  protocol: StudyProtocol;
  endWeek: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tableVisible, setTableVisible] = useState(false);
  const curves = useMemo(
    () => standardizedSurvivalCurves(cohort, protocol, endWeek),
    [cohort, endWeek, protocol],
  );
  const rawGrey = useMemo(
    () => kaplanMeier(cohort, "grey", endWeek, endWeek),
    [cohort, endWeek],
  );
  const tableWeeks = useMemo(() => chartTimePoints(endWeek), [endWeek]);
  const rawNotGrey = useMemo(
    () => kaplanMeier(cohort, "not-grey", endWeek, endWeek),
    [cohort, endWeek],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(320, rect.width);
    const height = 270;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const margin = { left: 48, right: 18, top: 16, bottom: 38 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    const x = (week: number) => margin.left + (week / endWeek) * chartWidth;
    const y = (survival: number) => margin.top + (1 - survival) * chartHeight;

    context.font = "11px Arial";
    context.textAlign = "right";
    context.textBaseline = "middle";
    [0, 0.25, 0.5, 0.75, 1].forEach((tick) => {
      const tickY = y(tick);
      context.strokeStyle = "rgba(31, 48, 42, 0.10)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(margin.left, tickY);
      context.lineTo(width - margin.right, tickY);
      context.stroke();
      context.fillStyle = "#617069";
      context.fillText(formatNumber(tick, 2), margin.left - 8, tickY);
    });

    context.textAlign = "center";
    context.textBaseline = "top";
    const endYears = endWeek / WEEKS_PER_YEAR;
    Array.from({ length: 6 }, (_, index) => (endYears * index) / 5).forEach((year) => {
      const tickX = x(year * WEEKS_PER_YEAR);
      context.fillStyle = "#617069";
      context.fillText(formatNumber(year, endYears <= 5 ? 1 : 0), tickX, height - margin.bottom + 10);
    });
    context.fillStyle = "#405048";
    context.fillText("Jaren sinds inclusie", margin.left + chartWidth / 2, height - 12);

    const drawCurve = (
      points: CurvePoint[],
      color: string,
      widthValue: number,
      dash: number[] = [],
      alpha = 1,
    ) => {
      context.save();
      context.strokeStyle = color;
      context.lineWidth = widthValue;
      context.globalAlpha = alpha;
      context.setLineDash(dash);
      context.lineJoin = "round";
      context.beginPath();
      points.forEach((point, index) => {
        if (index === 0) context.moveTo(x(point.week), y(point.survival));
        else context.lineTo(x(point.week), y(point.survival));
      });
      context.stroke();
      context.restore();
    };

    drawCurve(rawGrey, "#a35c43", 2, [5, 5], 0.35);
    drawCurve(rawNotGrey, "#1f4a3d", 2, [5, 5], 0.35);
    drawCurve(curves.grey, "#a35c43", 3.2);
    drawCurve(curves.notGrey, "#1f4a3d", 3.2);
  }, [curves, endWeek, rawGrey, rawNotGrey]);

  return (
    <section className="analysis-section adjusted-curve-panel">
      <div className="report-heading">
        <div>
          <p className="eyebrow">Na correctie</p>
          <h2>Modelgestandaardiseerde overleving</h2>
        </div>
        <p>Gestippeld is de ruwe Kaplan-Meiercurve; doorgetrokken is het modelresultaat.</p>
      </div>
      <div className="curve-legend" aria-hidden="true">
        <span><i className="solid grey" /> Gestandaardiseerd grijs</span>
        <span><i className="solid dark" /> Gestandaardiseerd niet-grijs</span>
        <span><i className="dashed" /> Ruwe KM</span>
      </div>
      <div className="chart-access-bar">
        <button
          aria-controls="adjusted-survival-table"
          aria-expanded={tableVisible}
          onClick={() => setTableVisible((value) => !value)}
          type="button"
        >
          {tableVisible ? "Verberg datatabel" : "Toon datatabel"}
        </button>
      </div>
      <canvas
        aria-label="Ruwe Kaplan-Meiercurves en modelgestandaardiseerde overlevingscurves"
        ref={canvasRef}
        role="img"
      />
      {tableVisible && (
        <div className="table-scroll chart-table-wrap" id="adjusted-survival-table">
          <table className="chart-data-table">
            <caption>Modelgestandaardiseerde overleving per exposurewaarde</caption>
            <thead><tr><th>Jaar</th><th>Grijs</th><th>Niet-grijs</th><th>Verschil</th></tr></thead>
            <tbody>
              {tableWeeks.map((tableWeek) => {
                const greySurvival = curveValueAt(curves.grey, tableWeek);
                const notGreySurvival = curveValueAt(curves.notGrey, tableWeek);
                return (
                  <tr key={tableWeek}>
                    <th>{formatNumber(tableWeek / WEEKS_PER_YEAR, 1)}</th>
                    <td>{formatPercent(greySurvival, 1)}</td>
                    <td>{formatPercent(notGreySurvival, 1)}</td>
                    <td>{formatPercent(greySurvival - notGreySurvival, 1)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="curve-caution">
        De doorgetrokken lijnen zijn voorspellingen uit herhaalde fixed-horizonmodellen.
        Het zijn nadrukkelijk geen gecorrigeerde Kaplan-Meiercurves.
      </p>
    </section>
  );
}

function RunComparison({ runs }: { runs: CompletedRun[] }) {
  const results = useMemo(
    () => runs.map((run) => {
      const grey = groupSummary(run.cohort, "grey", run.endWeek);
      const notGrey = groupSummary(run.cohort, "not-grey", run.endWeek);
      return {
        run,
        grey,
        notGrey,
        crudeRatio: notGrey.risk ? grey.risk / notGrey.risk : Number.NaN,
        adjusted: run.protocol.adjustmentCovariates.length
          ? standardizedSummary(run.cohort, run.protocol, run.endWeek)
          : null,
      };
    }),
    [runs],
  );

  if (results.length < 2) {
    return (
      <section className="comparison-prompt">
        <div>
          <p className="eyebrow">Experimenteer met het ontwerp</p>
          <h2>Maak nu een tweede protocol in dezelfde wereld</h2>
          <p>
            Verander bijvoorbeeld de grijsdrempel, exclusies of leeftijdscorrectie.
            Na de tweede run verschijnt hier een directe vergelijking.
          </p>
        </div>
        <span className="comparison-count">1 / 2</span>
      </section>
    );
  }

  const [first, second] = results;
  const covariateLabels = (ids: CovariateId[]) => ids
    .map((id) => COVARIATE_CATALOG.find((item) => item.id === id)?.label)
    .filter(Boolean)
    .join(", ") || "Geen";
  const baldLabels: Record<StudyProtocol["baldHandling"], string> = {
    exclude: "Kale personen uitgesloten",
    "not-grey": "Kaal als niet-grijs",
    history: "Haargeschiedenis gebruikt",
  };
  const protocolRows = [
    {
      label: "Exposure",
      values: results.map(({ run }) => `${run.protocol.greyThreshold}% · ${run.protocol.exposureMeasure === "natural" ? "natuurlijk" : "zichtbaar"}`),
    },
    { label: "Kaalheid", values: results.map(({ run }) => baldLabels[run.protocol.baldHandling]) },
    { label: "Follow-up", values: results.map(({ run }) => horizonLabel(run.protocol)) },
    { label: "Leeftijd", values: results.map(({ run }) => `${run.protocol.minAge}–${run.protocol.maxAge} jaar`) },
    { label: "Gemeten", values: results.map(({ run }) => covariateLabels(run.protocol.measuredCovariates)) },
    { label: "Correctie", values: results.map(({ run }) => covariateLabels(run.protocol.adjustmentCovariates)) },
  ];

  return (
    <section className="analysis-section comparison-panel">
      <div className="report-heading">
        <div>
          <p className="eyebrow">Protocolvergelijking</p>
          <h2>Zelfde wereld, andere studiekeuzes</h2>
        </div>
        <p>Beide runs gebruiken populatieseed {second.run.protocol.populationSeed}.</p>
      </div>
      <div className="comparison-run-headings">
        {results.map(({ run }, index) => (
          <div key={run.id}>
            <span>{index === 0 ? "Vorige run" : "Huidige run"}</span>
            <strong>Protocol {run.id}</strong>
          </div>
        ))}
      </div>
      <div className="table-scroll">
        <table className="comparison-table">
          <thead>
            <tr><th>Ontwerp</th><th>Vorige run</th><th>Huidige run</th></tr>
          </thead>
          <tbody>
            {protocolRows.map((row) => (
              <tr key={row.label}>
                <th>{row.label}</th>
                {row.values.map((value, index) => (
                  <td className={row.values[0] !== row.values[1] ? "changed" : ""} key={`${row.label}-${results[index].run.id}`}>{value}</td>
                ))}
              </tr>
            ))}
            <tr className="comparison-divider"><th>Geschikt → cohort</th><td>{first.run.eligibleCount} → {first.run.cohort.length}</td><td>{second.run.eligibleCount} → {second.run.cohort.length}</td></tr>
            <tr><th>Grijs / niet-grijs</th><td>{first.grey.n} / {first.notGrey.n}</td><td>{second.grey.n} / {second.notGrey.n}</td></tr>
            <tr><th>Events</th><td>{first.grey.deaths + first.notGrey.deaths}</td><td>{second.grey.deaths + second.notGrey.deaths}</td></tr>
            <tr className="comparison-outcome"><th>Ruwe risicoratio</th><td>{Number.isFinite(first.crudeRatio) ? formatNumber(first.crudeRatio, 2) : "—"}</td><td>{Number.isFinite(second.crudeRatio) ? formatNumber(second.crudeRatio, 2) : "—"}</td></tr>
            <tr className="comparison-outcome"><th>Risicoratio na correctie</th><td>{first.adjusted && Number.isFinite(first.adjusted.riskRatio) ? formatNumber(first.adjusted.riskRatio, 2) : "Niet berekend"}</td><td>{second.adjusted && Number.isFinite(second.adjusted.riskRatio) ? formatNumber(second.adjusted.riskRatio, 2) : "Niet berekend"}</td></tr>
          </tbody>
        </table>
      </div>
      <p className="comparison-lesson">
        Een verschil tussen de kolommen komt door jouw protocol: de onderliggende personen en hun eventtijden zijn niet opnieuw gegenereerd.
      </p>
    </section>
  );
}

function PersonalFeedback({
  source,
  cohort,
  protocol,
}: {
  source: Person[];
  cohort: CohortPerson[];
  protocol: StudyProtocol;
}) {
  const feedback = useMemo(
    () => studyFeedback(source, cohort, protocol),
    [cohort, protocol, source],
  );
  const reflection = !protocol.measuredCovariates.includes("age")
    ? "Welke informatie zou je bij baseline moeten verzamelen om de belangrijkste alternatieve verklaring toetsbaar te maken?"
    : !protocol.adjustmentCovariates.includes("age")
      ? "Wat verwacht je dat er verandert als je dezelfde wereld opnieuw analyseert met leeftijd in het vooraf vastgelegde correctieplan?"
      : "Welke volgende ontwerpkeuze wil je veranderen zonder de leeftijdscorrectie los te laten?";

  return (
    <section className="analysis-section feedback-panel">
      <div className="report-heading">
        <div>
          <p className="eyebrow">Jouw ontwerp, jouw les</p>
          <h2>Persoonlijke protocolfeedback</h2>
        </div>
        <p>Deze feedback is samengesteld uit de keuzes en aantallen van deze run.</p>
      </div>
      <div className="feedback-grid">
        {feedback.map((item) => (
          <article className={`feedback-card ${item.tone}`} key={item.id}>
            <span>{item.tone === "good" ? "Sterke keuze" : item.tone === "warning" ? "Let op" : "Ontwerpinzicht"}</span>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
      <div className="reflection-question">
        <span>Reflectievraag voor je volgende run</span>
        <p>{reflection}</p>
      </div>
    </section>
  );
}

function AnalysisScene({
  source,
  cohort,
  protocol,
  endWeek,
  completedRuns,
  prediction,
  onRestart,
  onRedesign,
}: {
  source: Person[];
  cohort: CohortPerson[];
  protocol: StudyProtocol;
  endWeek: number;
  completedRuns: CompletedRun[];
  prediction: Prediction | null;
  onRestart: () => void;
  onRedesign: () => void;
}) {
  const grey = groupSummary(cohort, "grey", endWeek);
  const dark = groupSummary(cohort, "not-grey", endWeek);
  const comparisonPossible = grey.n > 0 && dark.n > 0;
  const riskDifference = grey.risk - dark.risk;
  const riskRatio = dark.risk ? grey.risk / dark.risk : Number.NaN;
  const rawIntervals = useMemo(() => riskIntervals(cohort, endWeek), [cohort, endWeek]);
  const adjusted = useMemo(
    () => standardizedSummary(cohort, protocol, endWeek),
    [cohort, endWeek, protocol],
  );
  const adjustedIntervals = useMemo(
    () => bootstrapStandardizedIntervals(cohort, protocol, endWeek),
    [cohort, endWeek, protocol],
  );
  const adjustmentLabels = protocol.adjustmentCovariates
    .map((id) => COVARIATE_CATALOG.find((item) => item.id === id)?.label)
    .filter(Boolean)
    .join(", ");

  return (
    <main className="analysis-scene scene-shell" id="main-content">
      <div className="analysis-hero">
        <div>
          <p className="eyebrow">De onthulling</p>
          <h1>De curves verschilden.<br />Het haar deed niets.</h1>
          <p className="lead">
            In deze synthetische wereld heeft grijs haar geen plaats in het
            sterftemodel. Leeftijd verhoogt zowel de kans op grijs haar als de
            kans op overlijden en maakt zo de ruwe associatie.
          </p>
        </div>
        <div className="truth-badge">
          <span>Ingebouwd causaal effect</span>
          <strong>0</strong>
          <small>risicoverschil door alleen haarkleur te veranderen</small>
        </div>
      </div>

      <PopulationFunnel cohort={cohort} protocol={protocol} source={source} />
      <BaselineTable cohort={cohort} protocol={protocol} />

      {!comparisonPossible && (
        <section className="analysis-warning" role="alert">
          <strong>Deze exposuredefinitie leverde maar één vergelijkingsgroep op.</strong>
          <p>
            Zonder zowel grijze als niet-grijze deelnemers kun je geen associatie
            schatten. Dit is zelf een uitkomst van je protocol, niet een softwarefout.
          </p>
        </section>
      )}

      <section className="result-grid">
        <article className="result-card grey-result">
          <span className="result-group"><i /> Grijs haar</span>
          <strong>{grey.n ? formatPercent(grey.risk) : "—"}</strong>
          <small>{grey.deaths} van {grey.n} overleden {outcomeWindow(protocol)}</small>
          {grey.n > 0 && <span className="confidence-interval">95%-BI {formatPercentInterval(rawIntervals.greyRisk.lower, rawIntervals.greyRisk.upper)}</span>}
          <dl><div><dt>Gemiddelde leeftijd</dt><dd>{formatNumber(grey.meanAge, 1)} jaar</dd></div></dl>
        </article>
        <article className="result-card dark-result">
          <span className="result-group"><i /> Niet-grijs haar</span>
          <strong>{dark.n ? formatPercent(dark.risk) : "—"}</strong>
          <small>{dark.deaths} van {dark.n} overleden {outcomeWindow(protocol)}</small>
          {dark.n > 0 && <span className="confidence-interval">95%-BI {formatPercentInterval(rawIntervals.notGreyRisk.lower, rawIntervals.notGreyRisk.upper)}</span>}
          <dl><div><dt>Gemiddelde leeftijd</dt><dd>{formatNumber(dark.meanAge, 1)} jaar</dd></div></dl>
        </article>
        <article className="result-card crude-result">
          <span>Ruwe associatie</span>
          <strong>{Number.isFinite(riskRatio) ? `${formatNumber(riskRatio, 2)}×` : "—"}</strong>
          <small>risicoratio grijs versus niet-grijs</small>
          {comparisonPossible && <span className="confidence-interval">95%-BI {formatRatioInterval(rawIntervals.riskRatio.lower, rawIntervals.riskRatio.upper)}</span>}
          <dl>
            <div><dt>Risicoverschil</dt><dd>{comparisonPossible ? formatPercent(riskDifference, 1) : "—"}</dd></div>
            {comparisonPossible && <div><dt>95%-BI verschil</dt><dd>{formatPercentInterval(rawIntervals.riskDifference.lower, rawIntervals.riskDifference.upper)}</dd></div>}
          </dl>
        </article>
      </section>

      <section className="adjusted-result-panel">
        <div className="adjusted-heading">
          <div>
            <p className="eyebrow">Volgens jouw analyseplan</p>
            <h2>Modelgestandaardiseerd risico</h2>
          </div>
          <p>
            {adjustmentLabels
              ? `Vooraf gecorrigeerd voor: ${adjustmentLabels}.`
              : "Je koos vooraf geen covariaten voor correctie."}
          </p>
        </div>
        {!comparisonPossible ? (
          <div className="no-adjustment-message">
            Correctie kan de ontbrekende vergelijkingsgroep niet reconstrueren.
            Pas de exposuredefinitie of inclusiecriteria in een volgende run aan.
          </div>
        ) : adjusted && protocol.adjustmentCovariates.length > 0 ? (
          <div className="adjusted-comparison">
            <div>
              <span>Gestandaardiseerd grijs</span>
              <strong>{formatPercent(adjusted.greyRisk, 1)}</strong>
              {adjustedIntervals && <small>95%-BI {formatPercentInterval(adjustedIntervals.greyRisk.lower, adjustedIntervals.greyRisk.upper)}</small>}
            </div>
            <div>
              <span>Gestandaardiseerd niet-grijs</span>
              <strong>{formatPercent(adjusted.notGreyRisk, 1)}</strong>
              {adjustedIntervals && <small>95%-BI {formatPercentInterval(adjustedIntervals.notGreyRisk.lower, adjustedIntervals.notGreyRisk.upper)}</small>}
            </div>
            <div className="adjusted-effect">
              <span>Risicoratio na correctie</span>
              <strong>{Number.isFinite(adjusted.riskRatio) ? `${formatNumber(adjusted.riskRatio, 2)}×` : "—"}</strong>
              {adjustedIntervals && <small>95%-BI {formatRatioInterval(adjustedIntervals.riskRatio.lower, adjustedIntervals.riskRatio.upper)}</small>}
            </div>
            <div className="adjusted-effect">
              <span>Risicoverschil na correctie</span>
              <strong>{formatPercent(adjusted.riskDifference, 1)}</strong>
              {adjustedIntervals && <small>95%-BI {formatPercentInterval(adjustedIntervals.riskDifference.lower, adjustedIntervals.riskDifference.upper)}</small>}
            </div>
          </div>
        ) : (
          <div className="no-adjustment-message">
            De ruwe associatie blijft je primaire resultaat. Een niet-gemeten of
            niet-geselecteerde confounder kan achteraf niet alsnog worden toegevoegd.
          </div>
        )}
        {comparisonPossible && protocol.adjustmentCovariates.length > 0 && (
          <small className="model-note">
            Dit is een vooraf gespecificeerd fixed-horizon risicomodel, niet een
            “gecorrigeerde Kaplan-Meiercurve”. {adjustedIntervals
              ? `De onzekerheidsintervallen zijn gebaseerd op ${adjustedIntervals.replicates} reproduceerbare bootstrapsteekproeven.`
              : "Voor deze run kon geen stabiel bootstrapinterval worden berekend."}
          </small>
        )}
      </section>

      {adjusted && protocol.adjustmentCovariates.length > 0 && (
        <AdjustedSurvivalChart cohort={cohort} endWeek={endWeek} protocol={protocol} />
      )}

      <section className="confounding-explainer">
        <div className="causal-node"><span>1</span><strong>Leeftijd</strong><small>neemt toe</small></div>
        <div className="causal-arrows" aria-hidden="true"><span>↘</span><span>↗</span></div>
        <div className="causal-targets">
          <div><i className="hair-icon" /><strong>Grijs haar</strong><small>waarschijnlijker</small></div>
          <div><i className="grave-icon">†</i><strong>Overlijden</strong><small>waarschijnlijker</small></div>
        </div>
        <p>
          De blootgestelde groep was gemiddeld ouder. Daardoor vergeleek de ruwe
          analyse niet alleen haarkleur, maar tegelijk verschillende leeftijden.
        </p>
      </section>

      <PersonalFeedback cohort={cohort} protocol={protocol} source={source} />
      <RunComparison runs={completedRuns} />

      <section className="prediction-recap">
        <div>
          <p className="eyebrow">Jouw voorspelling</p>
          <blockquote>“{prediction ? PREDICTION_LABELS[prediction] : "Geen voorspelling vastgelegd."}”</blockquote>
        </div>
        <div className="next-build-note">
          <span>Wat jouw ontwerp deed</span>
          <p>
            Drempel {protocol.greyThreshold}%, {horizonLabel(protocol)} follow-up,
            n = {cohort.length}, {protocol.measuredCovariates.length} gemeten
            covariaten en {protocol.adjustmentCovariates.length} vooraf gekozen
            correcties.
          </p>
        </div>
      </section>

      <div className="analysis-actions">
        <button className="secondary-button" onClick={onRedesign}>Pas het protocol aan</button>
        <button className="primary-button" onClick={onRestart}>Herhaal hetzelfde protocol</button>
        <a className="text-link" href="#top">Terug naar boven ↑</a>
      </div>
    </main>
  );
}

export function ConfoundingGame() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [protocol, setProtocol] = useState<StudyProtocol>({ ...DEFAULT_PROTOCOL });
  const [criterionStep, setCriterionStep] = useState(-1);
  const [week, setWeek] = useState(0);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [focus, setFocus] = useState<GroupFocus>("both");
  const [selectedPerson, setSelectedPerson] = useState<CohortPerson | null>(null);
  const [completedRuns, setCompletedRuns] = useState<CompletedRun[]>([]);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [teacherMode, setTeacherMode] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [motionOverride, setMotionOverride] = useState<boolean | null>(null);
  const source = useMemo(
    () => generateSourcePopulation(SOURCE_SIZE, protocol.populationSeed),
    [protocol.populationSeed],
  );
  const criteria = useMemo(() => buildCriteria(protocol), [protocol]);
  const cohort = useMemo(() => sampleCohort(source, protocol), [protocol, source]);
  const endWeek = useMemo(() => studyEndWeek(protocol, cohort), [cohort, protocol]);
  const followupCompleted = week >= endWeek;
  const reducedMotion = motionOverride ?? systemReducedMotion;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setSystemReducedMotion(mediaQuery.matches);
    syncPreference();
    mediaQuery.addEventListener("change", syncPreference);
    return () => mediaQuery.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    if (phase !== "followup" || !running || followupCompleted) return;

    let animationFrame = 0;
    let previousTime = performance.now();
    const advance = (currentTime: number) => {
      const elapsedSeconds = Math.min(0.25, (currentTime - previousTime) / 1000);
      previousTime = currentTime;
      setWeek((currentWeek) => {
        const nextWeek = Math.min(endWeek, currentWeek + elapsedSeconds * speed);
        if (nextWeek >= endWeek) setRunning(false);
        return nextWeek;
      });
      animationFrame = requestAnimationFrame(advance);
    };
    animationFrame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(animationFrame);
  }, [endWeek, followupCompleted, phase, running, speed]);

  const repeatProtocol = () => {
    setCriterionStep(-1);
    setWeek(0);
    setRunning(false);
    setSpeed(1);
    setFocus("both");
    setSelectedPerson(null);
    setPhase("eligibility");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const redesignProtocol = () => {
    setCriterionStep(-1);
    setWeek(0);
    setRunning(false);
    setSpeed(1);
    setFocus("both");
    setSelectedPerson(null);
    setPhase("protocol");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startFollowup = () => {
    setWeek(0);
    setSpeed(1);
    setRunning(true);
    setPhase("followup");
  };

  const completeRun = () => {
    const protocolSnapshot: StudyProtocol = {
      ...protocol,
      measuredCovariates: [...protocol.measuredCovariates],
      adjustmentCovariates: [...protocol.adjustmentCovariates],
    };
    const cohortSnapshot = cohort.map((person) => ({ ...person }));
    setCompletedRuns((runs) => [
      ...runs,
      {
        id: (runs.at(-1)?.id ?? 0) + 1,
        protocol: protocolSnapshot,
        cohort: cohortSnapshot,
        endWeek,
        eligibleCount: eligiblePopulation(source, protocol).length,
      },
    ].slice(-2));
    setPhase("analysis");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleFollowup = useCallback(() => {
    setRunning((value) => !value);
  }, []);

  const completeFollowup = useCallback(() => {
    setWeek(endWeek);
    setRunning(false);
  }, [endWeek]);

  return (
    <div className={`app-shell phase-${phase} ${reducedMotion ? "motion-reduced" : ""} ${teacherMode ? "teacher-mode" : ""}`} id="top">
      <a className="skip-link" href="#main-content">Ga naar de inhoud</a>
      <Header
        onOpenGlossary={() => setGlossaryOpen(true)}
        onToggleMotion={() => setMotionOverride(!reducedMotion)}
        onToggleTeacherMode={() => setTeacherMode((value) => !value)}
        phase={phase}
        reducedMotion={reducedMotion}
        teacherMode={teacherMode}
      />
      {glossaryOpen && <GlossaryDrawer onClose={() => setGlossaryOpen(false)} />}

      {phase === "intro" && (
        <IntroScene
          onContinue={() => setPhase("protocol")}
          onPrediction={setPrediction}
          prediction={prediction}
        />
      )}
      {phase === "protocol" && (
        <ProtocolScene
          onChange={setProtocol}
          onStart={() => {
            setCriterionStep(-1);
            setPhase("eligibility");
          }}
          protocol={protocol}
          source={source}
        />
      )}
      {phase === "eligibility" && (
        <SelectionScene
          criteria={criteria}
          criterionStep={criterionStep}
          onNext={() => setCriterionStep((step) => Math.min(step + 1, criteria.length - 1))}
          onSample={() => setPhase("sampling")}
          protocol={protocol}
          source={source}
        />
      )}
      {phase === "sampling" && (
        <SamplingScene cohort={cohort} onFollowup={startFollowup} protocol={protocol} source={source} />
      )}
      {phase === "followup" && (
        <FollowUpScene
          cohort={cohort}
          endWeek={endWeek}
          focus={focus}
          onAnalysis={completeRun}
          onCompleteFollowup={completeFollowup}
          onFocus={setFocus}
          onSelectPerson={setSelectedPerson}
          onSpeed={setSpeed}
          onToggleRunning={toggleFollowup}
          protocol={protocol}
          running={running}
          selectedPerson={selectedPerson}
          speed={speed}
          teacherMode={teacherMode}
          week={week}
        />
      )}
      {phase === "analysis" && (
        <AnalysisScene
          cohort={cohort}
          completedRuns={completedRuns}
          endWeek={endWeek}
          onRedesign={redesignProtocol}
          onRestart={repeatProtocol}
          prediction={prediction}
          protocol={protocol}
          source={source}
        />
      )}

      <footer>
        <span>Grijs Gebied</span>
        <p>Synthetische onderwijsomgeving · geen medisch risicomodel</p>
      </footer>
    </div>
  );
}
