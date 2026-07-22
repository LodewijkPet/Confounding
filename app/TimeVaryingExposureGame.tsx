"use client";

import Link from "next/link";
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  SOURCE_SIZE,
  WEEKS_PER_YEAR,
  generateSourcePopulation,
} from "./simulation";
import {
  DEFAULT_TIME_VARYING_PROTOCOL,
  EXPOSURE_RULE_LABELS,
  compareExposureRules,
  createTimeVaryingCohort,
  exposureGroupAt,
  exposureStateCurve,
  greyPercentageAt,
  summarizeExposureRule,
  timeVaryingEndWeek,
  timeVaryingSnapshot,
  type ExposureAnalysisRule,
  type ExposureAnalysisSummary,
  type TimeVaryingExposureProtocol,
  type TimeVaryingPerson,
} from "./timeVaryingExposureSimulation";

type TimeVaryingPhase = "intro" | "protocol" | "followup" | "analysis";
type TimePrediction = "split" | "ever" | "baseline" | "uncertain";

const PHASES: Array<{ id: TimeVaryingPhase; label: string }> = [
  { id: "intro", label: "Vraag" },
  { id: "protocol", label: "Metingen" },
  { id: "followup", label: "Wissels" },
  { id: "analysis", label: "Persoonstijd" },
];

const PREDICTIONS: Record<TimePrediction, string> = {
  split: "Jaar 0–4 hoort bij niet-grijs; vanaf de gemeten wissel hoort de tijd bij grijs.",
  ever: "Alle zeven jaren horen bij grijs, omdat de persoon ooit grijs werd.",
  baseline: "Alle zeven jaren horen bij niet-grijs, omdat dat de baselinestatus was.",
  uncertain: "Ik weet nog niet hoe ik de tijd moet verdelen.",
};

const RULE_DESCRIPTIONS: Record<ExposureAnalysisRule, string> = {
  "time-updated": "Persoonstijd wisselt van groep bij de eerste meting boven de drempel.",
  "baseline-fixed": "De meting op dag 1 bepaalt de groep voor de hele follow-up.",
  "ever-exposed": "Iedereen die later grijs wordt, krijgt achteraf vanaf dag 1 het label grijs.",
};

function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat("nl-NL", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function studyTime(week: number, endWeek: number) {
  if (week >= endWeek) {
    return `Einde follow-up · ${formatNumber(endWeek / WEEKS_PER_YEAR)} jaar`;
  }
  const year = Math.floor(week / WEEKS_PER_YEAR);
  const weekInYear = Math.floor(week - year * WEEKS_PER_YEAR) + 1;
  return `Jaar ${year + 1} · week ${weekInYear}`;
}

function TimeVaryingHeader({
  phase,
  reducedMotion,
  teacherMode,
  onToggleMotion,
  onToggleTeacher,
}: {
  phase: TimeVaryingPhase;
  reducedMotion: boolean;
  teacherMode: boolean;
  onToggleMotion: () => void;
  onToggleTeacher: () => void;
}) {
  const active = PHASES.findIndex((item) => item.id === phase);
  return (
    <header className="site-header tv-header">
      <Link className="brand" href="/" aria-label="Terug naar Grijs Gebied">
        <span className="brand-mark" aria-hidden="true">G</span>
        <span><strong>Grijs Gebied</strong><small>Module 4 · tijdsafhankelijke exposure</small></span>
      </Link>
      <ol className="progress-steps" aria-label="Voortgang tijdsafhankelijke-exposuremodule">
        {PHASES.map((item, index) => (
          <li className={index <= active ? "is-reached" : ""} aria-current={item.id === phase ? "step" : undefined} key={item.id}>
            <span>{index + 1}</span>{item.label}
          </li>
        ))}
      </ol>
      <div className="header-tools">
        <button aria-pressed={reducedMotion} className="utility-button" onClick={onToggleMotion} type="button">
          <span aria-hidden="true">{reducedMotion ? "◼" : "≈"}</span> Rustige modus
        </button>
        <button aria-pressed={teacherMode} className="utility-button" onClick={onToggleTeacher} type="button">
          <span aria-hidden="true">⌁</span> Docentmodus
        </button>
      </div>
    </header>
  );
}

function TimeVaryingIntro({
  prediction,
  onPrediction,
  onContinue,
}: {
  prediction: TimePrediction | null;
  onPrediction: (prediction: TimePrediction) => void;
  onContinue: () => void;
}) {
  return (
    <main className="tv-intro scene-shell" id="main-content">
      <section>
        <Link className="module-back-link" href="/">← Terug naar de basisroute</Link>
        <p className="eyebrow">Verdiepingsmodule · exposure verandert</p>
        <h1>Een baselinefoto is geen film.</h1>
        <p className="lead">
          Mensen kunnen tijdens follow-up grijs worden. Dan moet ook hun
          blootgestelde persoonstijd op het juiste moment beginnen — niet jaren
          eerder en niet helemaal nooit.
        </p>
        <div className="tv-learning-goals">
          <strong>Na deze module kun je:</strong>
          <ul>
            <li>een tijdsafhankelijke exposure als opeenvolgende toestanden lezen;</li>
            <li>persoonstijd bij een exposurewissel correct splitsen;</li>
            <li>herkennen hoe “ooit blootgesteld” immortal-time bias veroorzaakt.</li>
          </ul>
        </div>
        <fieldset className="prediction-fieldset tv-prediction">
          <legend>Iemand wordt in jaar 4 grijs en overlijdt in jaar 7. Waar hoort de tijd vóór de wissel?</legend>
          {(Object.keys(PREDICTIONS) as TimePrediction[]).map((key) => (
            <label className={prediction === key ? "prediction selected" : "prediction"} key={key}>
              <input checked={prediction === key} name="time-prediction" onChange={() => onPrediction(key)} type="radio" />
              <span className="radio-dot" aria-hidden="true" />
              <span>{PREDICTIONS[key]}</span>
            </label>
          ))}
        </fieldset>
        <button className="primary-button" disabled={!prediction} onClick={onContinue}>
          Ontwerp de herhaalde metingen <span aria-hidden="true">→</span>
        </button>
      </section>
      <aside className="tv-story-card" aria-label="Tijdlijn van een deelnemer die tijdens follow-up grijs wordt">
        <p className="eyebrow">Dezelfde persoon, twee exposities</p>
        <h2>De tijd heeft een knip nodig.</h2>
        <div className="tv-story-person" aria-hidden="true">
          <span className="tv-story-avatar dark">A</span>
          <i>→</i>
          <span className="tv-story-avatar grey">A</span>
        </div>
        <div className="tv-story-timeline" aria-hidden="true">
          <span className="dark-time" /><span className="grey-time" />
          <b>meting: grijs</b>
          <div><em>niet-grijze tijd</em><em>grijze tijd</em></div>
        </div>
        <p>De persoon blijft dezelfde. De exposurestatus — en dus de teller voor persoonstijd — verandert.</p>
      </aside>
    </main>
  );
}

function ProtocolOption<T extends string | number>({
  checked,
  name,
  value,
  label,
  description,
  onChange,
}: {
  checked: boolean;
  name: string;
  value: T;
  label: string;
  description?: string;
  onChange: (value: T) => void;
}) {
  return (
    <label className={checked ? "open-protocol-option selected" : "open-protocol-option"}>
      <input checked={checked} name={name} onChange={() => onChange(value)} type="radio" />
      <span aria-hidden="true" />
      <strong>{label}</strong>
      {description && <small>{description}</small>}
    </label>
  );
}

function TimeVaryingProtocolBuilder({
  protocol,
  onChange,
  onStart,
}: {
  protocol: TimeVaryingExposureProtocol;
  onChange: (protocol: TimeVaryingExposureProtocol) => void;
  onStart: () => void;
}) {
  const setProtocol = <K extends keyof TimeVaryingExposureProtocol>(key: K, value: TimeVaryingExposureProtocol[K]) =>
    onChange({ ...protocol, [key]: value });
  return (
    <main className="tv-protocol scene-shell" id="main-content">
      <div className="scene-heading">
        <div><p className="eyebrow">Meet- en analyseprotocol</p><h1>Wanneer mag het label veranderen?</h1></div>
        <p>Na de start staat het protocol vast. De natuurlijke haarkleur verandert door, maar je dataset ziet alleen geplande metingen.</p>
      </div>
      <div className="open-protocol-layout">
        <div className="open-protocol-questions">
          <fieldset>
            <legend>Wanneer noemen we iemand grijs?</legend>
            <div className="open-option-grid compact-three">
              {([40, 50, 60] as const).map((threshold) => (
                <ProtocolOption checked={protocol.greyThreshold === threshold} label={`≥ ${threshold}% grijs`} name="tv-threshold" onChange={(value) => setProtocol("greyThreshold", value)} value={threshold} key={threshold} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Hoe vaak meet je de natuurlijke haarkleur?</legend>
            <div className="open-option-grid compact-three">
              {([1, 2, 5] as const).map((years) => (
                <ProtocolOption checked={protocol.measurementEveryYears === years} description={years === 1 ? "Korte registratiedelay" : years === 5 ? "Veel verandering tussen meetmomenten" : "Praktisch compromis"} label={years === 1 ? "Elk jaar" : `Elke ${years} jaar`} name="tv-measurement" onChange={(value) => setProtocol("measurementEveryYears", value)} value={years} key={years} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Welke analyseregel leg je vooraf vast?</legend>
            <div className="tv-rule-options">
              {(["time-updated", "baseline-fixed", "ever-exposed"] as const).map((rule) => (
                <ProtocolOption checked={protocol.analysisRule === rule} description={RULE_DESCRIPTIONS[rule]} label={EXPOSURE_RULE_LABELS[rule]} name="tv-rule" onChange={(value) => setProtocol("analysisRule", value)} value={rule} key={rule} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Follow-upduur en onderzoeksgrootte</legend>
            <div className="tv-double-choice">
              <div className="open-option-grid compact-three">
                {([5, 10, 20] as const).map((years) => (
                  <ProtocolOption checked={protocol.followupYears === years} label={`${years} jaar`} name="tv-followup" onChange={(value) => setProtocol("followupYears", value)} value={years} key={years} />
                ))}
              </div>
              <div className="open-option-grid two">
                {([100, 200] as const).map((size) => (
                  <ProtocolOption checked={protocol.sampleSize === size} label={`n = ${size}`} name="tv-size" onChange={(value) => setProtocol("sampleSize", value)} value={size} key={size} />
                ))}
              </div>
            </div>
          </fieldset>
        </div>
        <aside className="open-protocol-lock tv-protocol-lock">
          <p className="eyebrow">Vastgelegde tijdregel</p>
          <div className={`tv-rule-seal ${protocol.analysisRule}`} aria-hidden="true">
            <span>donker</span><i>→</i><span>grijs</span>
          </div>
          <h2>{EXPOSURE_RULE_LABELS[protocol.analysisRule]}</h2>
          <p>{RULE_DESCRIPTIONS[protocol.analysisRule]}</p>
          <dl>
            <div><dt>Drempel</dt><dd>{protocol.greyThreshold}%</dd></div>
            <div><dt>Herhaalmeting</dt><dd>elke {protocol.measurementEveryYears} {protocol.measurementEveryYears === 1 ? "jaar" : "jaar"}</dd></div>
            <div><dt>Follow-up</dt><dd>{protocol.followupYears} jaar</dd></div>
            <div><dt>Cohort</dt><dd>n = {protocol.sampleSize}</dd></div>
          </dl>
          <button className="primary-button full-width" onClick={onStart}>Start de veranderende exposure <span aria-hidden="true">→</span></button>
        </aside>
      </div>
    </main>
  );
}

function TimeVaryingStage({
  cohort,
  protocol,
  week,
}: {
  cohort: TimeVaryingPerson[];
  protocol: TimeVaryingExposureProtocol;
  week: number;
}) {
  return (
    <div className="tv-cohort-stage" aria-label="Synthetisch cohort waarin natuurlijke haarkleur en gemeten exposurestatus veranderen">
      <div className="tv-measurement-board" aria-hidden="true">
        <span>volgende meting</span>
        <strong>
          {Math.min(
            protocol.followupYears,
            (Math.floor(week / (protocol.measurementEveryYears * WEEKS_PER_YEAR)) + 1) * protocol.measurementEveryYears,
          )} jaar
        </strong>
      </div>
      {cohort.map((person) => {
        const dead = person.eventObserved && person.deathWeek <= week;
        const biologicalGrey = person.biologicalSwitchWeek !== null && person.biologicalSwitchWeek <= week;
        const recordedGrey = person.recordedSwitchWeek !== null && person.recordedSwitchWeek <= week;
        const group = exposureGroupAt(person, week, protocol.analysisRule);
        const greyPercentage = greyPercentageAt(person, Math.min(week, person.exitWeek));
        const style = {
          left: `${person.x}%`,
          top: `${person.y}%`,
          "--grey-pct": `${greyPercentage}%`,
          "--walk-duration": `${person.walkDuration}s`,
          "--walk-delay": `${person.walkDelay}s`,
        } as CSSProperties;
        if (dead) {
          return (
            <button className={`tv-grave ${group}`} key={person.id} style={style} type="button" aria-label={`Deelnemer ${person.id}, overleden in jaar ${formatNumber(person.deathWeek / WEEKS_PER_YEAR, 1)}, analysegroep ${group === "grey" ? "grijs" : "niet-grijs"}`}>
              <i aria-hidden="true">†</i><small>{group === "grey" ? "G" : "N"}</small>
            </button>
          );
        }
        return (
          <div className={`tv-person ${biologicalGrey ? "bio-grey" : ""} ${recordedGrey ? "recorded" : ""} assigned-${group}`} key={person.id} style={style} aria-hidden="true">
            <i className="tv-hair" /><span className="tv-head" /><span className="tv-body" />
            {recordedGrey && person.recordedSwitchWeek === week && <b>gemeten</b>}
          </div>
        );
      })}
    </div>
  );
}

function ExposureStateChart({
  cohort,
  protocol,
  week,
}: {
  cohort: TimeVaryingPerson[];
  protocol: TimeVaryingExposureProtocol;
  week: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const endWeek = timeVaryingEndWeek(protocol);
  const points = useMemo(
    () => exposureStateCurve(cohort, protocol, protocol.analysisRule, week),
    [cohort, protocol, week],
  );
  const checkpoints = useMemo(
    () => [0, .25, .5, .75, 1].map((fraction) => endWeek * fraction).filter((value) => value <= week),
    [endWeek, week],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const width = Math.max(320, canvas.getBoundingClientRect().width);
    const height = 250;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const margin = { left: 45, right: 18, top: 16, bottom: 36 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;
    const x = (value: number) => margin.left + (value / endWeek) * chartWidth;
    const y = (value: number) => margin.top + (1 - value / cohort.length) * chartHeight;
    context.font = "10px Arial";
    context.textAlign = "right";
    [0, .25, .5, .75, 1].forEach((fraction) => {
      const py = y(cohort.length * fraction);
      context.strokeStyle = "rgba(31,48,42,.1)";
      context.beginPath(); context.moveTo(margin.left, py); context.lineTo(width - margin.right, py); context.stroke();
      context.fillStyle = "#617069"; context.fillText(formatNumber(cohort.length * fraction), margin.left - 7, py + 3);
    });
    const area = (
      upper: (point: (typeof points)[number]) => number,
      lower: (point: (typeof points)[number]) => number,
      fill: string,
    ) => {
      context.beginPath();
      points.forEach((point, index) => {
        const px = x(point.week); const py = y(upper(point));
        if (index === 0) context.moveTo(px, py); else context.lineTo(px, py);
      });
      [...points].reverse().forEach((point) => context.lineTo(x(point.week), y(lower(point))));
      context.closePath(); context.fillStyle = fill; context.fill();
    };
    area((point) => point.notGreyAtRisk, () => 0, "rgba(31,74,61,.82)");
    area((point) => point.notGreyAtRisk + point.greyAtRisk, (point) => point.notGreyAtRisk, "rgba(176,167,155,.92)");
    context.fillStyle = "#405048"; context.textAlign = "center";
    context.fillText("Jaren follow-up", margin.left + chartWidth / 2, height - 10);
  }, [cohort.length, endWeek, points]);

  const valueAt = (checkpoint: number) => points.reduce(
    (value, point) => point.week <= checkpoint ? point : value,
    points[0],
  );
  return (
    <section className="tv-state-chart">
      <div className="report-heading">
        <div><p className="eyebrow">Levende risk set</p><h2>De exposuremix verandert over tijd</h2></div>
        <p>De kleurvlakken volgen jouw analyseregel; overlijden verkleint de totale risk set.</p>
      </div>
      <div className="curve-legend" aria-hidden="true"><span><i className="solid dark" /> Niet-grijs</span><span><i className="solid tv-grey-line" /> Grijs</span></div>
      <canvas aria-label={`Aantal levende deelnemers per exposurestatus volgens ${EXPOSURE_RULE_LABELS[protocol.analysisRule]}`} ref={canvasRef} role="img" />
      <details className="chart-data-details">
        <summary>Bekijk aantallen in een tabel</summary>
        <div className="table-scroll"><table className="chart-data-table"><caption>Risk set per exposurestatus</caption><thead><tr><th>Jaar</th><th>Niet-grijs</th><th>Grijs</th><th>Overleden</th></tr></thead><tbody>
          {checkpoints.map((checkpoint) => { const point = valueAt(checkpoint); return <tr key={checkpoint}><th>{formatNumber(checkpoint / WEEKS_PER_YEAR)}</th><td>{point.notGreyAtRisk}</td><td>{point.greyAtRisk}</td><td>{point.cumulativeDeaths}</td></tr>; })}
        </tbody></table></div>
      </details>
    </section>
  );
}

type TimelineEvent = {
  id: string;
  week: number;
  kind: "biological" | "recorded" | "death";
  person: TimeVaryingPerson;
};

function TimeVaryingFollowup({
  cohort,
  protocol,
  week,
  speed,
  running,
  teacherMode,
  onToggleRunning,
  onSpeed,
  onComplete,
  onAnalysis,
}: {
  cohort: TimeVaryingPerson[];
  protocol: TimeVaryingExposureProtocol;
  week: number;
  speed: number;
  running: boolean;
  teacherMode: boolean;
  onToggleRunning: () => void;
  onSpeed: (speed: number) => void;
  onComplete: () => void;
  onAnalysis: () => void;
}) {
  const endWeek = timeVaryingEndWeek(protocol);
  const snapshot = timeVaryingSnapshot(cohort, protocol, week);
  const summary = summarizeExposureRule(cohort, protocol, protocol.analysisRule, week);
  const completed = week >= endWeek;
  const speeds = useMemo(() => teacherMode ? [1, 4, 16, 64, 256] : [1, 4, 16, 64], [teacherMode]);
  const recent = useMemo(() => {
    const events: TimelineEvent[] = [];
    cohort.forEach((person) => {
      if (person.biologicalSwitchWeek && person.biologicalSwitchWeek <= week && person.biologicalSwitchWeek <= person.exitWeek) events.push({ id: `b-${person.id}`, week: person.biologicalSwitchWeek, kind: "biological", person });
      if (person.recordedSwitchWeek && person.recordedSwitchWeek <= week) events.push({ id: `r-${person.id}`, week: person.recordedSwitchWeek, kind: "recorded", person });
      if (person.eventObserved && person.deathWeek <= week) events.push({ id: `d-${person.id}`, week: person.deathWeek, kind: "death", person });
    });
    return events.sort((a, b) => b.week - a.week || a.id.localeCompare(b.id)).slice(0, 7);
  }, [cohort, week]);

  useEffect(() => {
    const handleKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("button, input, a, summary")) return;
      if (event.code === "Space" && !completed) { event.preventDefault(); onToggleRunning(); }
      if (event.key === "ArrowUp") { event.preventDefault(); onSpeed(speeds[Math.min(speeds.length - 1, Math.max(0, speeds.indexOf(speed) + 1))]); }
      if (event.key === "ArrowDown") { event.preventDefault(); onSpeed(speeds[Math.max(0, speeds.indexOf(speed) - 1)]); }
      if (event.key === "End" && teacherMode && !completed) { event.preventDefault(); onComplete(); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [completed, onComplete, onSpeed, onToggleRunning, speed, speeds, teacherMode]);

  return (
    <main className="tv-followup" id="main-content">
      <section className="followup-topline tv-topline">
        <div><p className="eyebrow">Live veranderende exposure</p><h1>{studyTime(week, endWeek)}</h1></div>
        <div className="time-track"><span style={{ width: `${Math.min(100, (week / endWeek) * 100)}%` }} /></div>
        <div className="live-indicator"><span className={running ? "pulse" : ""} />{completed ? "Follow-up voltooid" : running ? "Studie loopt" : "Gepauzeerd"}</div>
      </section>
      <div className="tv-live-layout">
        <section className="tv-stage-card">
          <div className="tv-stage-toolbar">
            <div><span className="tv-analysis-label">Analyse: {EXPOSURE_RULE_LABELS[protocol.analysisRule]}</span></div>
            <div className="tv-stage-legend" aria-hidden="true"><span><i className="hair-swatch" /> natuurlijke kleur</span><span><i className="ring-swatch" /> analysegroep grijs</span><span><i className="measure-swatch">✓</i> gemeten</span></div>
          </div>
          <TimeVaryingStage cohort={cohort} protocol={protocol} week={week} />
        </section>
        <aside className="tv-live-sidebar">
          <div className="open-live-stats tv-live-stats">
            <div><span>At risk</span><strong>{snapshot.atRisk}</strong></div>
            <div><span>Biologisch grijs</span><strong>{snapshot.biologicallyGrey}</strong></div>
            <div><span>Als grijs gemeten</span><strong>{snapshot.recordedGrey}</strong></div>
            <div><span>Overleden</span><strong>{snapshot.deaths}</strong></div>
          </div>
          <div className="tv-person-time-meter">
            <div className="aside-heading"><h2>Persoonstijd</h2><span>{formatNumber(summary.grey.personYears + summary.notGrey.personYears)} pj</span></div>
            <div><span style={{ width: `${summary.notGrey.personYears + summary.grey.personYears > 0 ? (summary.notGrey.personYears / (summary.notGrey.personYears + summary.grey.personYears)) * 100 : 100}%` }} /><i /></div>
            <dl><div><dt>Niet-grijs</dt><dd>{formatNumber(snapshot.notGreyPersonYears)} pj</dd></div><div><dt>Grijs</dt><dd>{formatNumber(snapshot.greyPersonYears)} pj</dd></div></dl>
          </div>
          <div className="open-event-feed tv-event-feed">
            <div className="aside-heading"><h2>Wissel- en eventlog</h2><span>{recent.length}</span></div>
            <ol aria-live="polite">
              {recent.map((event) => {
                const label = event.kind === "biological" ? "Drempel gepasseerd" : event.kind === "recorded" ? "Exposure gemeten" : "Overleden";
                const symbol = event.kind === "biological" ? "≈" : event.kind === "recorded" ? "✓" : "†";
                return <li className={event.kind} key={event.id}><i aria-hidden="true">{symbol}</i><div><strong>{label}</strong><small>deelnemer {event.person.id} · jaar {formatNumber(event.week / WEEKS_PER_YEAR, 1)}</small></div></li>;
              })}
            </ol>
          </div>
        </aside>
      </div>
      <ExposureStateChart cohort={cohort} protocol={protocol} week={week} />
      <div className="player-bar tv-player-bar">
        <button className="pause-button" disabled={completed} onClick={onToggleRunning}>{running ? "Ⅱ Pauze" : "▶ Verder"}</button>
        <fieldset className="speed-control"><legend>Snelheid</legend>{speeds.map((value) => <label className={speed === value ? "active" : ""} key={value}><input checked={speed === value} name="tv-speed" onChange={() => onSpeed(value)} type="radio" />{value}×</label>)}</fieldset>
        <p>1× = één week per seconde</p>
        {teacherMode && !completed && <button className="teacher-skip-button" onClick={onComplete}>Naar einde</button>}
        {completed && <button className="primary-button compact-button" onClick={onAnalysis}>Controleer de tijd →</button>}
      </div>
    </main>
  );
}

function RuleComparison({
  summaries,
  chosenRule,
}: {
  summaries: ExposureAnalysisSummary[];
  chosenRule: ExposureAnalysisRule;
}) {
  const maximum = Math.max(1, ...summaries.flatMap((summary) => [summary.grey.incidencePerThousand, summary.notGrey.incidencePerThousand]));
  return (
    <section className="analysis-section tv-rule-comparison">
      <div className="report-heading"><div><p className="eyebrow">Dezelfde events, andere tijdtoewijzing</p><h2>Drie analyseregels naast elkaar</h2></div><p>De teller met overlijdens én de noemer met persoonstijd kunnen van groep veranderen.</p></div>
      <div className="tv-rate-chart" aria-label="Incidentierates per analyseregel">
        {summaries.map((summary) => (
          <article className={summary.rule === chosenRule ? "selected" : ""} key={summary.rule}>
            <header><strong>{EXPOSURE_RULE_LABELS[summary.rule]}</strong>{summary.rule === chosenRule && <span>jouw keuze</span>}</header>
            <div className="tv-rate-row"><label>Grijs</label><i><span className="grey" style={{ width: `${(summary.grey.incidencePerThousand / maximum) * 100}%` }} /></i><b>{formatNumber(summary.grey.incidencePerThousand, 1)}</b></div>
            <div className="tv-rate-row"><label>Niet-grijs</label><i><span className="dark" style={{ width: `${(summary.notGrey.incidencePerThousand / maximum) * 100}%` }} /></i><b>{formatNumber(summary.notGrey.incidencePerThousand, 1)}</b></div>
            <small>overlijdens per 1.000 persoonsjaren · rate ratio {formatNumber(summary.rateRatio, 2)}</small>
          </article>
        ))}
      </div>
      <div className="table-scroll"><table className="baseline-table"><caption>Volledige vergelijking van analyseregels</caption><thead><tr><th>Regel</th><th>Grijze events / pj</th><th>Niet-grijze events / pj</th><th>Rate ratio</th><th>Verschoven persoonstijd</th></tr></thead><tbody>
        {summaries.map((summary) => <tr className={summary.rule === chosenRule ? "selected-row" : ""} key={summary.rule}><th>{EXPOSURE_RULE_LABELS[summary.rule]}</th><td>{summary.grey.deaths} / {formatNumber(summary.grey.personYears, 1)}</td><td>{summary.notGrey.deaths} / {formatNumber(summary.notGrey.personYears, 1)}</td><td>{formatNumber(summary.rateRatio, 2)}</td><td>{formatNumber(summary.misallocatedPersonYears, 1)} pj</td></tr>)}
      </tbody></table></div>
    </section>
  );
}

function TimelineAudit({
  person,
  protocol,
}: {
  person: TimeVaryingPerson | undefined;
  protocol: TimeVaryingExposureProtocol;
}) {
  if (!person || person.recordedSwitchWeek === null) return null;
  const endWeek = timeVaryingEndWeek(protocol);
  const observedEnd = person.exitWeek;
  const pct = (week: number) => `${Math.min(100, Math.max(0, (week / endWeek) * 100))}%`;
  const switchPct = Math.min(100, (person.recordedSwitchWeek / observedEnd) * 100);
  const chosenAtBaseline = exposureGroupAt(person, 0, protocol.analysisRule);
  return (
    <section className="analysis-section tv-timeline-audit">
      <div className="report-heading"><div><p className="eyebrow">Tijdaudit · deelnemer {person.id}</p><h2>Volg één wisselaar zonder tijdreizen</h2></div><p>Deze persoon was bij inclusie {formatNumber(person.baselineGreyPercentage)}% grijs en werd later boven de gekozen drempel gemeten.</p></div>
      <div className="tv-audit-clock">
        <div className="tv-clock-axis"><span>start</span><span>jaar {protocol.followupYears}</span></div>
        <div className="tv-clock-track actual"><i style={{ left: pct(person.biologicalSwitchWeek ?? 0) }}><b>biologische drempel</b></i><i className="measurement" style={{ left: pct(person.recordedSwitchWeek) }}><b>meting</b></i>{person.eventObserved && <i className="death" style={{ left: pct(person.deathWeek) }}><b>overlijden</b></i>}</div>
      </div>
      <div className="tv-allocation-rows">
        <div><strong>Tijd-geüpdatet</strong><span className="allocation"><i className="dark" style={{ width: `${switchPct}%` }}>niet-grijs</i><i className="grey" style={{ width: `${100 - switchPct}%` }}>grijs</i></span></div>
        <div><strong>{EXPOSURE_RULE_LABELS[protocol.analysisRule]}</strong><span className="allocation">{protocol.analysisRule === "time-updated" ? <><i className="dark" style={{ width: `${switchPct}%` }}>niet-grijs</i><i className="grey" style={{ width: `${100 - switchPct}%` }}>grijs</i></> : <i className={chosenAtBaseline} style={{ width: "100%" }}>{chosenAtBaseline === "grey" ? "alle tijd als grijs" : "alle tijd als niet-grijs"}</i>}</span></div>
      </div>
      {protocol.analysisRule === "ever-exposed" && <p className="tv-immortal-warning"><strong>Immortal time:</strong> de tijd vóór de meting wordt achteraf grijs genoemd, terwijl de deelnemer die meting alleen kon bereiken door tot dat moment te overleven.</p>}
    </section>
  );
}

function TimeVaryingAnalysis({
  cohort,
  protocol,
  prediction,
  onRepeat,
  onRedesign,
}: {
  cohort: TimeVaryingPerson[];
  protocol: TimeVaryingExposureProtocol;
  prediction: TimePrediction | null;
  onRepeat: () => void;
  onRedesign: () => void;
}) {
  const summaries = compareExposureRules(cohort, protocol);
  const chosen = summaries.find((summary) => summary.rule === protocol.analysisRule) ?? summaries[0];
  const correct = summaries[0];
  const switchers = cohort.filter((person) => person.recordedSwitchWeek !== null && person.recordedSwitchWeek > 0);
  const biologicalSwitchers = cohort.filter((person) => person.biologicalSwitchWeek !== null && person.biologicalSwitchWeek > 0 && person.biologicalSwitchWeek <= person.exitWeek);
  const unrecorded = biologicalSwitchers.filter((person) => person.recordedSwitchWeek === null).length;
  const averageDelay = switchers.length ? switchers.reduce((sum, person) => sum + ((person.recordedSwitchWeek ?? 0) - (person.biologicalSwitchWeek ?? 0)), 0) / switchers.length / WEEKS_PER_YEAR : 0;
  const representative = switchers.find((person) => person.eventObserved && person.deathWeek > (person.recordedSwitchWeek ?? 0)) ?? switchers[0];
  const correctChoice = protocol.analysisRule === "time-updated";
  const everChoice = protocol.analysisRule === "ever-exposed";
  return (
    <main className="tv-analysis scene-shell" id="main-content">
      <div className="analysis-hero tv-analysis-hero">
        <div><p className="eyebrow">De tijdaudit</p><h1>{correctChoice ? "Je liet persoonstijd met de exposure meebewegen." : everChoice ? "Je analyse kende de toekomst al op dag 1." : "Je baselinefoto miste latere wissels."}</h1><p className="lead">{correctChoice ? "Voor iedere deelnemer stopt niet-grijze tijd bij de eerste geregistreerde meting boven de drempel. Vanaf dat moment begint grijze tijd." : everChoice ? "Wie later grijs werd, stond achteraf al vanaf inclusie in de grijze groep. Die pre-exposuretijd kon alleen bestaan doordat de persoon de latere meting bereikte." : "Wie tijdens follow-up grijs werd, bleef in de analyse niet-grijs. Daardoor kwamen gebeurtenissen en tijd na de wissel in de baselinegroep terecht."}</p></div>
        <div className={correctChoice ? "tv-time-badge correct" : "tv-time-badge"}><span>Verschoven versus time-updated</span><strong>{formatNumber(chosen.misallocatedPersonYears, 0)}</strong><small>persoonsjaren in een andere exposuregroep</small></div>
      </div>
      <section className="tv-analysis-stats">
        <article><span>Bij baseline grijs</span><strong>{cohort.filter((person) => person.recordedSwitchWeek === 0).length}</strong><small>van {cohort.length} deelnemers</small></article>
        <article><span>Geregistreerde wissels</span><strong>{switchers.length}</strong><small>tijdens follow-up</small></article>
        <article><span>Gemiddelde meetvertraging</span><strong>{formatNumber(averageDelay, 1)} jaar</strong><small>na biologische drempel</small></article>
        <article><span>Drempel niet meer gemeten</span><strong>{unrecorded}</strong><small>vóór overlijden of studie-einde</small></article>
      </section>
      <RuleComparison summaries={summaries} chosenRule={protocol.analysisRule} />
      <TimelineAudit person={representative} protocol={protocol} />
      <section className="tv-method-lessons">
        <article><span>Baseline-fixed</span><h2>Geen immortal-time bias, wel misclassificatie</h2><p>De groep is vanaf dag 1 bekend, maar latere exposurewissels worden genegeerd. De onderzoeksvraag wordt daarmee een andere: risico naar baselinestatus.</p></article>
        <article><span>Ooit blootgesteld</span><h2>Toekomstinformatie kleurt het verleden</h2><p>Pre-exposuretijd verhuist naar de blootgestelde groep. Om ooit blootgesteld te worden, moest iemand die eerdere periode eventvrij overleven.</p></article>
        <article><span>Tijd-geüpdatet</span><h2>Tijd en events volgen dezelfde klok</h2><p>Iedere tijdseenheid en ieder overlijden krijgt de laatst gemeten exposurestatus. Dat repareert de tijdtoewijzing, maar niet automatisch confounding.</p></article>
      </section>
      <section className="analysis-section tv-confounding-reminder">
        <div><p className="eyebrow">Belangrijke scheiding</p><h2>Correcte tijdtoewijzing is nog geen causale correctie.</h2></div>
        <p>Leeftijd beïnvloedt zowel vergrijzing als sterfte. Daarom blijft ook de time-updated rate ratio van {formatNumber(correct.rateRatio, 2)} een ruwe associatie. Deze module repareert de klok; de basisroute behandelt de confounding.</p>
      </section>
      <section className="prediction-recap">
        <div><p className="eyebrow">Jouw eerste antwoord</p><blockquote>“{prediction ? PREDICTIONS[prediction] : "Geen antwoord vastgelegd."}”</blockquote></div>
        <div className="next-build-note"><span>Volgend experiment</span><p>{protocol.measurementEveryYears > 1 ? "Meet jaarlijks en kijk hoe de vertraging tussen biologische en geregistreerde exposure kleiner wordt." : protocol.analysisRule !== "ever-exposed" ? "Herhaal met ‘ooit grijs’ en inspecteer welke pre-exposuretijd naar de toekomstgroep verhuist." : "Herhaal time-updated met dezelfde synthetische levenslopen en vergelijk de persoonstijd rechtstreeks."}</p></div>
      </section>
      <div className="analysis-actions"><button className="secondary-button" onClick={onRedesign}>Pas het meetprotocol aan</button><button className="primary-button" onClick={onRepeat}>Herhaal dezelfde levenslopen</button><Link className="text-link" href="/">Terug naar basisroute ↑</Link></div>
    </main>
  );
}

export function TimeVaryingExposureGame() {
  const [phase, setPhase] = useState<TimeVaryingPhase>("intro");
  const [prediction, setPrediction] = useState<TimePrediction | null>(null);
  const [protocol, setProtocol] = useState<TimeVaryingExposureProtocol>({ ...DEFAULT_TIME_VARYING_PROTOCOL });
  const [week, setWeek] = useState(0);
  const [speed, setSpeed] = useState(16);
  const [running, setRunning] = useState(false);
  const [teacherMode, setTeacherMode] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  const [motionOverride, setMotionOverride] = useState<boolean | null>(null);
  const source = useMemo(() => generateSourcePopulation(SOURCE_SIZE, protocol.populationSeed), [protocol.populationSeed]);
  const cohort = useMemo(() => createTimeVaryingCohort(source, protocol), [protocol, source]);
  const endWeek = timeVaryingEndWeek(protocol);
  const completed = week >= endWeek;
  const reducedMotion = motionOverride ?? systemReduced;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setSystemReduced(query.matches);
    sync(); query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (phase !== "followup" || !running || completed) return;
    let frame = 0; let previous = performance.now();
    const advance = (now: number) => {
      const elapsed = Math.min(.25, (now - previous) / 1000); previous = now;
      setWeek((current) => {
        const next = Math.min(endWeek, current + elapsed * speed);
        if (next >= endWeek) setRunning(false);
        return next;
      });
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [completed, endWeek, phase, running, speed]);

  const toggleRunning = useCallback(() => setRunning((value) => !value), []);
  const complete = useCallback(() => { setWeek(endWeek); setRunning(false); }, [endWeek]);
  const start = () => { setWeek(0); setSpeed(16); setRunning(true); setPhase("followup"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const reset = (target: "protocol" | "followup") => { setWeek(0); setSpeed(16); setRunning(target === "followup"); setPhase(target); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <div className={`app-shell tv-app phase-${phase} ${reducedMotion ? "motion-reduced" : ""}`} id="top">
      <a className="skip-link" href="#main-content">Ga naar de inhoud</a>
      <TimeVaryingHeader phase={phase} reducedMotion={reducedMotion} teacherMode={teacherMode} onToggleMotion={() => setMotionOverride(!reducedMotion)} onToggleTeacher={() => setTeacherMode((value) => !value)} />
      {phase === "intro" && <TimeVaryingIntro prediction={prediction} onPrediction={setPrediction} onContinue={() => setPhase("protocol")} />}
      {phase === "protocol" && <TimeVaryingProtocolBuilder protocol={protocol} onChange={setProtocol} onStart={start} />}
      {phase === "followup" && <TimeVaryingFollowup cohort={cohort} protocol={protocol} week={week} speed={speed} running={running} teacherMode={teacherMode} onToggleRunning={toggleRunning} onSpeed={setSpeed} onComplete={complete} onAnalysis={() => { setPhase("analysis"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
      {phase === "analysis" && <TimeVaryingAnalysis cohort={cohort} protocol={protocol} prediction={prediction} onRepeat={() => reset("followup")} onRedesign={() => reset("protocol")} />}
      <footer><span>Grijs Gebied · tijdsafhankelijke exposure</span><p>Synthetische onderwijsomgeving · iedere persoonstijdeenheid volgt de exposureklok</p></footer>
    </div>
  );
}
