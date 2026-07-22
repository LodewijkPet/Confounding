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
  type CohortPerson,
  type DeathCause,
} from "./simulation";
import {
  COMPETING_CAUSES,
  DEFAULT_COMPETING_RISK_PROTOCOL,
  causeSummaries,
  competingRiskEndWeek,
  competingRiskSnapshot,
  createCompetingRiskCohort,
  cumulativeIncidenceCurve,
  naiveOneMinusKaplanMeier,
  type CompetingRiskPoint,
  type CompetingRiskProtocol,
  type NaiveRiskPoint,
} from "./competingRisksSimulation";

type CompetingPhase = "intro" | "protocol" | "followup" | "analysis";
type CompetingPrediction = "competing" | "censor" | "remain" | "uncertain";

const PHASES: Array<{ id: CompetingPhase; label: string }> = [
  { id: "intro", label: "Vraag" },
  { id: "protocol", label: "Estimand" },
  { id: "followup", label: "Events" },
  { id: "analysis", label: "Incidentie" },
];

const PREDICTIONS: Record<CompetingPrediction, string> = {
  competing: "Die persoon kan de doeluitkomst niet meer krijgen; dit is een competing event.",
  censor: "Ik censureer die persoon alsof de observatie alleen is gestopt.",
  remain: "Die persoon blijft at risk voor de doeluitkomst.",
  uncertain: "Ik weet nog niet wat dit voor de kansschatting betekent.",
};

const CAUSE_META: Record<DeathCause, { short: string; symbol: string; className: string }> = {
  Cardiovasculair: { short: "Cardiovasculair", symbol: "♥", className: "cardio" },
  Kanker: { short: "Kanker", symbol: "◆", className: "cancer" },
  Respiratoir: { short: "Respiratoir", symbol: "≈", className: "respiratory" },
  Overig: { short: "Overig", symbol: "●", className: "other" },
};

function formatNumber(value: number, digits = 0) {
  return new Intl.NumberFormat("nl-NL", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(value);
}

function formatPercent(value: number, digits = 0) {
  return new Intl.NumberFormat("nl-NL", {
    style: "percent",
    maximumFractionDigits: digits,
  }).format(value);
}

function studyTime(week: number, endWeek: number) {
  if (week >= endWeek) return `Einde follow-up · ${formatNumber(endWeek / WEEKS_PER_YEAR, 0)} jaar`;
  const year = Math.floor(week / WEEKS_PER_YEAR);
  const weekInYear = Math.floor(week - year * WEEKS_PER_YEAR) + 1;
  return `Jaar ${year + 1} · week ${weekInYear}`;
}

function latestCompetingPoint(points: CompetingRiskPoint[], week: number) {
  return points.reduce((value, point) => point.week <= week ? point : value, points[0]);
}

function latestNaivePoint(points: NaiveRiskPoint[], week: number) {
  return points.reduce((value, point) => point.week <= week ? point : value, points[0]);
}

function CompetingHeader({
  phase,
  reducedMotion,
  teacherMode,
  onToggleMotion,
  onToggleTeacher,
}: {
  phase: CompetingPhase;
  reducedMotion: boolean;
  teacherMode: boolean;
  onToggleMotion: () => void;
  onToggleTeacher: () => void;
}) {
  const active = PHASES.findIndex((item) => item.id === phase);
  return (
    <header className="site-header competing-header">
      <Link className="brand" href="/" aria-label="Terug naar Grijs Gebied">
        <span className="brand-mark" aria-hidden="true">G</span>
        <span><strong>Grijs Gebied</strong><small>Module 3 · competing risks</small></span>
      </Link>
      <ol className="progress-steps" aria-label="Voortgang competing-risksmodule">
        {PHASES.map((item, index) => (
          <li className={index <= active ? "is-reached" : ""} aria-current={item.id === phase ? "step" : undefined} key={item.id}>
            <span>{index + 1}</span>{item.label}
          </li>
        ))}
      </ol>
      <div className="header-tools">
        <button aria-pressed={reducedMotion} className="utility-button" onClick={onToggleMotion} type="button"><span aria-hidden="true">{reducedMotion ? "◼" : "≈"}</span> Rustige modus</button>
        <button aria-pressed={teacherMode} className="utility-button" onClick={onToggleTeacher} type="button"><span aria-hidden="true">⌁</span> Docentmodus</button>
      </div>
    </header>
  );
}

function CompetingIntro({
  prediction,
  onPrediction,
  onContinue,
}: {
  prediction: CompetingPrediction | null;
  onPrediction: (prediction: CompetingPrediction) => void;
  onContinue: () => void;
}) {
  return (
    <main className="competing-intro scene-shell" id="main-content">
      <section>
        <Link className="module-back-link" href="/">← Terug naar de basisroute</Link>
        <p className="eyebrow">Verdiepingsmodule · competing risks</p>
        <h1>Niet elk overlijden is hetzelfde event.</h1>
        <p className="lead">
          Als cardiovasculaire sterfte je doeluitkomst is, voorkomt overlijden
          aan kanker dat die doeluitkomst later nog kan optreden. Die gebeurtenis
          concurreert om dezelfde persoon.
        </p>
        <div className="competing-learning-goals">
          <strong>Na deze module kun je:</strong>
          <ul>
            <li>een competing event onderscheiden van gewone censoring;</li>
            <li>cumulatieve incidentie als absolute kans interpreteren;</li>
            <li>uitleggen waarom 1 − KM de kans kan overschatten.</li>
          </ul>
        </div>
        <fieldset className="prediction-fieldset competing-prediction">
          <legend>Wat doe je als iemand eerst aan kanker overlijdt?</legend>
          {(Object.keys(PREDICTIONS) as CompetingPrediction[]).map((key) => (
            <label className={prediction === key ? "prediction selected" : "prediction"} key={key}>
              <input checked={prediction === key} name="competing-prediction" onChange={() => onPrediction(key)} type="radio" />
              <span className="radio-dot" aria-hidden="true" /><span>{PREDICTIONS[key]}</span>
            </label>
          ))}
        </fieldset>
        <button className="primary-button" disabled={!prediction} onClick={onContinue}>Kies de doeluitkomst <span aria-hidden="true">→</span></button>
      </section>
      <aside className="competing-story-card" aria-label="Drie mogelijke toestanden aan het einde van follow-up">
        <p className="eyebrow">Eén persoon, één eerste uitkomst</p>
        <h2>Drie bestemmingen</h2>
        <div className="competing-doors" aria-hidden="true">
          <div className="event-free"><i>●</i><strong>Eventvrij</strong><small>blijft onder observatie</small></div>
          <div className="target"><i>♥</i><strong>Doelevent</strong><small>cardiovasculair</small></div>
          <div className="competing"><i>◆</i><strong>Competing</strong><small>andere doodsoorzaak</small></div>
        </div>
        <p>De drie kansen horen samen op te tellen tot 100%.</p>
      </aside>
    </main>
  );
}

function RiskProtocolOption<T extends string | number>({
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
      <span aria-hidden="true" /><strong>{label}</strong>{description && <small>{description}</small>}
    </label>
  );
}

function CompetingProtocolBuilder({
  protocol,
  onChange,
  onStart,
}: {
  protocol: CompetingRiskProtocol;
  onChange: (protocol: CompetingRiskProtocol) => void;
  onStart: () => void;
}) {
  const setProtocol = <K extends keyof CompetingRiskProtocol>(key: K, value: CompetingRiskProtocol[K]) => onChange({ ...protocol, [key]: value });
  const target = CAUSE_META[protocol.targetCause];
  return (
    <main className="competing-protocol scene-shell" id="main-content">
      <div className="scene-heading"><div><p className="eyebrow">Protocol en estimand</p><h1>Welke absolute kans wil je schatten?</h1></div><p>De gekozen doodsoorzaak is het doelevent. Alle andere oorzaken concurreren ermee.</p></div>
      <div className="open-protocol-layout">
        <div className="open-protocol-questions">
          <fieldset>
            <legend>Kies de doeluitkomst</legend>
            <div className="cause-option-grid">
              {COMPETING_CAUSES.map((cause) => {
                const meta = CAUSE_META[cause];
                return <label className={protocol.targetCause === cause ? `cause-option selected ${meta.className}` : `cause-option ${meta.className}`} key={cause}><input checked={protocol.targetCause === cause} name="target-cause" onChange={() => setProtocol("targetCause", cause)} type="radio" /><i aria-hidden="true">{meta.symbol}</i><strong>{meta.short}</strong><small>als doelevent</small></label>;
              })}
            </div>
          </fieldset>
          <fieldset>
            <legend>Hoe lang volg je de deelnemers?</legend>
            <div className="open-option-grid four compact-three">
              {([5, 10, 20] as const).map((years) => <RiskProtocolOption checked={protocol.followupYears === years} label={`${years} jaar`} name="competing-followup" onChange={(value) => setProtocol("followupYears", value)} value={years} key={years} />)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Hoe wil je de doelkans berekenen?</legend>
            <div className="open-option-grid two">
              <RiskProtocolOption checked={protocol.estimator === "cumulative-incidence"} description="Iedere doodsoorzaak verwijdert iemand definitief uit de eventvrije toestand." label="Cumulatieve incidentie" name="estimator" onChange={(value) => setProtocol("estimator", value)} value="cumulative-incidence" />
              <RiskProtocolOption checked={protocol.estimator === "one-minus-km"} description="Andere oorzaken worden behandeld als censoring in een oorzaaksspecifieke KM-curve." label="1 − Kaplan-Meier" name="estimator" onChange={(value) => setProtocol("estimator", value)} value="one-minus-km" />
            </div>
          </fieldset>
          <fieldset>
            <legend>Onderzoeksgrootte</legend>
            <div className="open-option-grid two">
              {([100, 200] as const).map((size) => <RiskProtocolOption checked={protocol.sampleSize === size} label={`n = ${size}`} name="competing-size" onChange={(value) => setProtocol("sampleSize", value)} value={size} key={size} />)}
            </div>
          </fieldset>
          <fieldset>
            <legend>Wil je de doelkans ook per haargroep zien?</legend>
            <div className="open-option-grid two">
              <RiskProtocolOption checked={protocol.stratifyByHair} label="Ja, grijs versus niet-grijs" name="competing-stratify" onChange={() => setProtocol("stratifyByHair", true)} value="yes" />
              <RiskProtocolOption checked={!protocol.stratifyByHair} label="Nee, alleen het hele cohort" name="competing-stratify" onChange={() => setProtocol("stratifyByHair", false)} value="no" />
            </div>
          </fieldset>
        </div>
        <aside className="open-protocol-lock competing-protocol-lock">
          <p className="eyebrow">Vastgelegd estimand</p>
          <div className={`target-cause-seal ${target.className}`}><i aria-hidden="true">{target.symbol}</i><span>{target.short}</span></div>
          <h2>Kans binnen {protocol.followupYears} jaar</h2>
          <dl>
            <div><dt>Doelevent</dt><dd>{protocol.targetCause}</dd></div>
            <div><dt>Competing events</dt><dd>alle andere doodsoorzaken</dd></div>
            <div><dt>Estimator</dt><dd>{protocol.estimator === "cumulative-incidence" ? "cumulatieve incidentie" : "1 − KM"}</dd></div>
            <div><dt>Cohort</dt><dd>n = {protocol.sampleSize}</dd></div>
          </dl>
          <button className="primary-button full-width" onClick={onStart}>Start competing-risksfollow-up <span aria-hidden="true">→</span></button>
        </aside>
      </div>
    </main>
  );
}

function StateProbabilityChart({
  cohort,
  protocol,
  week,
}: {
  cohort: CohortPerson[];
  protocol: CompetingRiskProtocol;
  week: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const endWeek = competingRiskEndWeek(protocol);
  const curve = useMemo(() => cumulativeIncidenceCurve(cohort, protocol.targetCause, week, endWeek), [cohort, endWeek, protocol.targetCause, week]);
  const checkpoints = useMemo(() => {
    const fixed = [0, .25, .5, .75, 1].map((fraction) => endWeek * fraction).filter((value) => value <= week);
    const last = fixed.at(-1) ?? 0;
    return week > last + .01 ? [...fixed, week] : fixed;
  }, [endWeek, week]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const width = Math.max(320, canvas.getBoundingClientRect().width); const height = 250; const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio; canvas.height = height * ratio; context.setTransform(ratio, 0, 0, ratio, 0, 0); context.clearRect(0, 0, width, height);
    const margin = { left: 45, right: 18, top: 12, bottom: 34 }; const chartWidth = width - margin.left - margin.right; const chartHeight = height - margin.top - margin.bottom;
    const x = (value: number) => margin.left + value / endWeek * chartWidth; const y = (value: number) => margin.top + (1 - value) * chartHeight;
    context.fillStyle = "rgba(226,235,226,.7)"; context.fillRect(margin.left, margin.top, Math.max(0, x(week) - margin.left), chartHeight);
    const expanded = (selector: (point: CompetingRiskPoint) => number) => curve.map((point) => ({ week: point.week, value: selector(point) }));
    const target = expanded((point) => point.targetCif); const total = expanded((point) => point.targetCif + point.competingCif);
    context.beginPath(); context.moveTo(x(0), y(0)); target.forEach((point) => context.lineTo(x(point.week), y(point.value))); context.lineTo(x(week), y(0)); context.closePath(); context.fillStyle = "rgba(163,92,67,.78)"; context.fill();
    context.beginPath(); total.forEach((point, index) => { if (index === 0) context.moveTo(x(point.week), y(point.value)); else context.lineTo(x(point.week), y(point.value)); }); [...target].reverse().forEach((point) => context.lineTo(x(point.week), y(point.value))); context.closePath(); context.fillStyle = "rgba(213,169,60,.72)"; context.fill();
    context.strokeStyle = "#a35c43"; context.lineWidth = 2; context.beginPath(); target.forEach((point, index) => { if (index === 0) context.moveTo(x(point.week), y(point.value)); else context.lineTo(x(point.week), y(point.value)); }); context.stroke();
    context.strokeStyle = "#1f4a3d"; context.lineWidth = 1; [0,.25,.5,.75,1].forEach((tick) => { const py = y(tick); context.globalAlpha = .12; context.beginPath(); context.moveTo(margin.left, py); context.lineTo(width - margin.right, py); context.stroke(); context.globalAlpha = 1; context.fillStyle = "#617069"; context.font = "10px Arial"; context.textAlign = "right"; context.fillText(formatPercent(tick), margin.left - 7, py + 3); });
    context.fillStyle = "#405048"; context.textAlign = "center"; context.fillText("Jaren follow-up", margin.left + chartWidth / 2, height - 10);
  }, [curve, endWeek, week]);

  return (
    <section className="cr-live-chart">
      <div className="survival-heading"><div><p className="eyebrow">Toestandskansen</p><h2>Waar is het cohort gebleven?</h2></div><p>Doelevent + competing event + eventvrij = 100%.</p></div>
      <div className="cr-state-legend" aria-hidden="true"><span><i className="event-free" /> Eventvrij</span><span><i className="target" /> {protocol.targetCause}</span><span><i className="competing" /> Alle competing events</span></div>
      <canvas aria-label={`Cumulatieve incidentie van ${protocol.targetCause}, competing events en eventvrije kans`} ref={canvasRef} role="img" />
      <details className="cr-data-details"><summary>Toon datatabel</summary><div className="table-scroll"><table className="chart-data-table"><caption>Toestandskansen tijdens follow-up</caption><thead><tr><th>Jaar</th><th>Doelevent</th><th>Competing</th><th>Eventvrij</th></tr></thead><tbody>{checkpoints.map((checkpoint) => { const point = latestCompetingPoint(curve, checkpoint); return <tr key={checkpoint}><th>{formatNumber(checkpoint / WEEKS_PER_YEAR, 1)}</th><td>{formatPercent(point.targetCif, 1)}</td><td>{formatPercent(point.competingCif, 1)}</td><td>{formatPercent(point.eventFree, 1)}</td></tr>; })}</tbody></table></div></details>
    </section>
  );
}

function CompetingStage({
  cohort,
  protocol,
  week,
  endWeek,
}: {
  cohort: CohortPerson[];
  protocol: CompetingRiskProtocol;
  week: number;
  endWeek: number;
}) {
  return (
    <div className="competing-stage" aria-label="Geanimeerd cohort met doel- en competing events">
      {cohort.map((person) => {
        const dead = person.deathWeek <= week && person.deathWeek <= endWeek;
        const censored = week >= endWeek && person.deathWeek > endWeek;
        const meta = CAUSE_META[person.deathCause];
        const style = { left: `${person.x}%`, top: `${person.y}%`, "--drift-x": `${person.driftX}px`, "--drift-y": `${person.driftY}px`, "--walk-duration": `${person.walkDuration}s`, "--walk-delay": `${person.walkDelay}s` } as CSSProperties;
        if (dead) return <span aria-label={`${person.deathCause} na ${formatNumber(person.deathWeek / WEEKS_PER_YEAR, 1)} jaar`} className={`cr-event-token ${meta.className} ${person.deathCause === protocol.targetCause ? "target-event" : "competing-event"}`} key={person.id} role="img" style={style}><i aria-hidden="true">{meta.symbol}</i><small>{person.id}</small></span>;
        if (censored) return <span aria-label={`Deelnemer ${person.id} administratief gecensureerd`} className="cr-censor-token" key={person.id} role="img" style={style}><b>|</b><small>{person.id}</small></span>;
        return <span aria-hidden="true" className={`walking-person cr-walker ${person.group} ${person.bald ? "bald" : ""}`} key={person.id} style={style}><i className="walker-head"><b /></i><i className="walker-body" /><i className="walker-leg left" /><i className="walker-leg right" /></span>;
      })}
    </div>
  );
}

function CompetingFollowup({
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
  cohort: CohortPerson[];
  protocol: CompetingRiskProtocol;
  week: number;
  speed: number;
  running: boolean;
  teacherMode: boolean;
  onToggleRunning: () => void;
  onSpeed: (speed: number) => void;
  onComplete: () => void;
  onAnalysis: () => void;
}) {
  const endWeek = competingRiskEndWeek(protocol);
  const snapshot = competingRiskSnapshot(cohort, protocol, week);
  const completed = week >= endWeek;
  const speedOptions = useMemo(() => teacherMode ? [1, 4, 16, 64, 256] : [1, 4, 16, 64], [teacherMode]);
  const recent = cohort.filter((person) => person.deathWeek <= week && person.deathWeek <= endWeek).sort((a, b) => b.deathWeek - a.deathWeek).slice(0, 6);

  useEffect(() => {
    const handleKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("button, input, a, summary")) return;
      if (event.code === "Space" && !completed) { event.preventDefault(); onToggleRunning(); }
      if (event.key === "ArrowUp") { event.preventDefault(); onSpeed(speedOptions[Math.min(speedOptions.length - 1, Math.max(0, speedOptions.indexOf(speed) + 1))]); }
      if (event.key === "ArrowDown") { event.preventDefault(); onSpeed(speedOptions[Math.max(0, speedOptions.indexOf(speed) - 1)]); }
      if (event.key === "End" && teacherMode && !completed) { event.preventDefault(); onComplete(); }
    };
    window.addEventListener("keydown", handleKey); return () => window.removeEventListener("keydown", handleKey);
  }, [completed, onComplete, onSpeed, onToggleRunning, speed, speedOptions, teacherMode]);

  return (
    <main className="competing-followup" id="main-content">
      <section className="followup-topline cr-topline"><div><p className="eyebrow">Live competing risks</p><h1>{studyTime(week, endWeek)}</h1></div><div className="time-track"><span style={{ width: `${Math.min(100, week / endWeek * 100)}%` }} /></div><div className="live-indicator"><span className={running ? "pulse" : ""} />{completed ? "Follow-up voltooid" : running ? "Studie loopt" : "Gepauzeerd"}</div></section>
      <div className="cr-live-layout">
        <section className="cr-stage-card">
          <div className="cr-stage-toolbar"><div><span className="target-label">Doel: {CAUSE_META[protocol.targetCause].symbol} {protocol.targetCause}</span></div><div className="cr-cause-legend">{COMPETING_CAUSES.map((cause) => <span key={cause}><i className={CAUSE_META[cause].className}>{CAUSE_META[cause].symbol}</i>{cause}</span>)}</div></div>
          <CompetingStage cohort={cohort} endWeek={endWeek} protocol={protocol} week={week} />
        </section>
        <aside className="cr-live-sidebar">
          <div className="open-live-stats"><div><span>At risk</span><strong>{snapshot.atRisk}</strong></div><div className="cr-target-stat"><span>Doelevents</span><strong>{snapshot.targetEvents}</strong></div><div><span>Competing events</span><strong>{snapshot.competingEvents}</strong></div><div><span>Persoonsjaren</span><strong>{formatNumber(snapshot.personYears, 0)}</strong></div></div>
          <div className="open-event-feed"><div className="aside-heading"><h2>Eventlog</h2><span>{recent.length}</span></div><ol aria-live="polite">{recent.map((person) => { const meta = CAUSE_META[person.deathCause]; return <li key={person.id}><i className={meta.className} aria-hidden="true">{meta.symbol}</i><div><strong>{person.deathCause}</strong><small>deelnemer {person.id} · jaar {formatNumber(person.deathWeek / WEEKS_PER_YEAR, 1)} · {person.deathCause === protocol.targetCause ? "doelevent" : "competing"}</small></div></li>; })}</ol></div>
        </aside>
      </div>
      <StateProbabilityChart cohort={cohort} protocol={protocol} week={week} />
      <div className="player-bar cr-player-bar"><button className="pause-button" disabled={completed} onClick={onToggleRunning}>{running ? "Ⅱ Pauze" : "▶ Verder"}</button><fieldset className="speed-control"><legend>Snelheid</legend>{speedOptions.map((value) => <label className={speed === value ? "active" : ""} key={value}><input checked={speed === value} name="cr-speed" onChange={() => onSpeed(value)} type="radio" />{value}×</label>)}</fieldset><p>1× = één week per seconde</p>{teacherMode && !completed && <button className="teacher-skip-button" onClick={onComplete}>Naar einde</button>}{completed && <button className="primary-button compact-button" onClick={onAnalysis}>Bekijk analyse →</button>}</div>
    </main>
  );
}

function EstimatorComparisonChart({
  cohort,
  protocol,
}: {
  cohort: CohortPerson[];
  protocol: CompetingRiskProtocol;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const endWeek = competingRiskEndWeek(protocol);
  const correct = useMemo(() => cumulativeIncidenceCurve(cohort, protocol.targetCause, endWeek, endWeek), [cohort, endWeek, protocol.targetCause]);
  const naive = useMemo(() => naiveOneMinusKaplanMeier(cohort, protocol.targetCause, endWeek, endWeek), [cohort, endWeek, protocol.targetCause]);
  const checkpoints = useMemo(() => [0, .25, .5, .75, 1].map((fraction) => endWeek * fraction), [endWeek]);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return; const context = canvas.getContext("2d"); if (!context) return;
    const width = Math.max(320, canvas.getBoundingClientRect().width); const height = 270; const ratio = window.devicePixelRatio || 1; canvas.width = width * ratio; canvas.height = height * ratio; context.setTransform(ratio,0,0,ratio,0,0); context.clearRect(0,0,width,height);
    const margin = { left: 48, right: 18, top: 16, bottom: 38 }; const cw = width-margin.left-margin.right; const ch=height-margin.top-margin.bottom; const maxRisk = Math.max(.1, Math.ceil(Math.max(correct.at(-1)?.targetCif ?? 0, naive.at(-1)?.risk ?? 0)*10)/10); const x=(v:number)=>margin.left+v/endWeek*cw; const y=(v:number)=>margin.top+(1-v/maxRisk)*ch;
    context.font="10px Arial"; context.textAlign="right"; [0,.25,.5,.75,1].map(v=>v*maxRisk).forEach(tick=>{const py=y(tick);context.strokeStyle="rgba(31,48,42,.1)";context.beginPath();context.moveTo(margin.left,py);context.lineTo(width-margin.right,py);context.stroke();context.fillStyle="#617069";context.fillText(formatPercent(tick),margin.left-7,py+3);});
    const draw=(points:Array<{week:number;value:number}>,dashed=false)=>{context.save();context.strokeStyle=dashed?"#d5a93c":"#a35c43";context.lineWidth=3;context.setLineDash(dashed?[6,5]:[]);context.beginPath();points.forEach((point,index)=>{if(index===0)context.moveTo(x(point.week),y(point.value));else context.lineTo(x(point.week),y(point.value));});context.stroke();context.restore();};
    draw(correct.map(point=>({week:point.week,value:point.targetCif}))); draw(naive.map(point=>({week:point.week,value:point.risk})),true); context.fillStyle="#405048";context.textAlign="center";context.fillText("Jaren follow-up",margin.left+cw/2,height-10);
  }, [correct, endWeek, naive]);
  return <section className="analysis-section cr-estimator-chart"><div className="report-heading"><div><p className="eyebrow">Methodenvergelijking</p><h2>Aalen–Johansen versus 1 − KM</h2></div><p>De lijnen gaan uit elkaar zodra competing events zich opstapelen.</p></div><div className="curve-legend" aria-hidden="true"><span><i className="solid grey" /> Cumulatieve incidentie</span><span><i className="dashed cr-naive-line" /> 1 − Kaplan-Meier</span></div><canvas aria-label={`Correcte en naïeve schatting van de kans op ${protocol.targetCause}`} ref={canvasRef} role="img" /><div className="table-scroll chart-table-wrap"><table className="chart-data-table"><caption>Doelkans volgens beide methoden</caption><thead><tr><th>Jaar</th><th>Cumulatieve incidentie</th><th>1 − KM</th><th>Overschatting</th></tr></thead><tbody>{checkpoints.map(checkpoint=>{const a=latestCompetingPoint(correct,checkpoint).targetCif;const b=latestNaivePoint(naive,checkpoint).risk;return <tr key={checkpoint}><th>{formatNumber(checkpoint/WEEKS_PER_YEAR,0)}</th><td>{formatPercent(a,1)}</td><td>{formatPercent(b,1)}</td><td>{formatPercent(b-a,1)}</td></tr>;})}</tbody></table></div></section>;
}

function HairGroupCifChart({ cohort, protocol }: { cohort: CohortPerson[]; protocol: CompetingRiskProtocol }) {
  const canvasRef = useRef<HTMLCanvasElement>(null); const endWeek=competingRiskEndWeek(protocol);
  const grey=useMemo(()=>cumulativeIncidenceCurve(cohort,protocol.targetCause,endWeek,endWeek,"grey"),[cohort,endWeek,protocol.targetCause]); const dark=useMemo(()=>cumulativeIncidenceCurve(cohort,protocol.targetCause,endWeek,endWeek,"not-grey"),[cohort,endWeek,protocol.targetCause]);
  useEffect(()=>{const canvas=canvasRef.current;if(!canvas)return;const ctx=canvas.getContext("2d");if(!ctx)return;const width=Math.max(320,canvas.getBoundingClientRect().width),height=250,ratio=window.devicePixelRatio||1;canvas.width=width*ratio;canvas.height=height*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);const m={left:45,right:18,top:14,bottom:34},cw=width-m.left-m.right,ch=height-m.top-m.bottom,max=Math.max(.1,Math.ceil(Math.max(grey.at(-1)?.targetCif??0,dark.at(-1)?.targetCif??0)*10)/10),x=(v:number)=>m.left+v/endWeek*cw,y=(v:number)=>m.top+(1-v/max)*ch;const draw=(points:CompetingRiskPoint[],color:string)=>{ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();points.forEach((p,i)=>{if(i===0)ctx.moveTo(x(p.week),y(p.targetCif));else ctx.lineTo(x(p.week),y(p.targetCif));});ctx.stroke();};draw(grey,"#a35c43");draw(dark,"#1f4a3d");ctx.fillStyle="#405048";ctx.font="10px Arial";ctx.textAlign="center";ctx.fillText("Jaren follow-up",m.left+cw/2,height-9);},[dark,endWeek,grey]);
  return <section className="analysis-section cr-group-chart"><div className="report-heading"><div><p className="eyebrow">Vooraf gekozen stratificatie</p><h2>Cumulatieve incidentie per haargroep</h2></div><p>Dit blijft een ruwe vergelijking; leeftijdsconfounding uit de basisroute is nog aanwezig.</p></div><div className="curve-legend" aria-hidden="true"><span><i className="solid grey" /> Grijs haar</span><span><i className="solid dark" /> Niet-grijs</span></div><canvas aria-label={`Cumulatieve incidentie van ${protocol.targetCause} per haargroep`} ref={canvasRef} role="img" /><p className="curve-caution">De juiste competing-risksmethode maakt een vergelijking nog niet causaal. Voor confounding blijven ontwerp en correctie nodig.</p></section>;
}

function CompetingAnalysis({
  cohort,
  protocol,
  prediction,
  onRepeat,
  onRedesign,
}: {
  cohort: CohortPerson[];
  protocol: CompetingRiskProtocol;
  prediction: CompetingPrediction | null;
  onRepeat: () => void;
  onRedesign: () => void;
}) {
  const endWeek=competingRiskEndWeek(protocol); const correctCurve=cumulativeIncidenceCurve(cohort,protocol.targetCause,endWeek,endWeek); const naiveCurve=naiveOneMinusKaplanMeier(cohort,protocol.targetCause,endWeek,endWeek); const correct=correctCurve.at(-1)?.targetCif??0; const competing=correctCurve.at(-1)?.competingCif??0; const eventFree=correctCurve.at(-1)?.eventFree??1; const naive=naiveCurve.at(-1)?.risk??0; const excess=naive-correct; const summaries=causeSummaries(cohort,endWeek); const chosenCorrect=protocol.estimator==="cumulative-incidence"; const targetEvents=summaries.find(item=>item.cause===protocol.targetCause)?.events??0; const competingEvents=summaries.filter(item=>item.cause!==protocol.targetCause).reduce((sum,item)=>sum+item.events,0); const eventFreePeople=cohort.length-targetEvents-competingEvents;
  return <main className="competing-analysis scene-shell" id="main-content"><div className="analysis-hero cr-analysis-hero"><div><p className="eyebrow">De kansrekening</p><h1>{chosenCorrect?"Je liet de risico’s werkelijk concurreren.":"1 − KM hield een onmogelijk alternatief open."}</h1><p className="lead">{chosenCorrect?`Na een andere doodsoorzaak kan ${protocol.targetCause.toLowerCase()} niet meer volgen. De cumulatieve incidentie verwerkt die definitieve overgang in de absolute kans.`:`Competing events werden gecensureerd alsof vergelijkbare personen later nog ${protocol.targetCause.toLowerCase()} konden krijgen. Daardoor wordt de doelkans overschat.`}</p></div><div className={chosenCorrect?"cr-truth-badge correct":"cr-truth-badge"}><span>Overschatting door 1 − KM</span><strong>{formatPercent(excess,1)}</strong><small>{formatPercent(correct,1)} correct versus {formatPercent(naive,1)} naïef</small></div></div>
    <section className="cr-three-states"><article className="event-free"><span>Eventvrij / gecensureerd</span><strong>{formatPercent(eventFree,1)}</strong><small>{eventFreePeople} personen zonder overlijden</small></article><article className="target"><span>{protocol.targetCause}</span><strong>{formatPercent(correct,1)}</strong><small>{targetEvents} doelevents</small></article><article className="competing"><span>Alle competing events</span><strong>{formatPercent(competing,1)}</strong><small>{competingEvents} events</small></article></section>
    <section className="cr-estimator-cards"><article className={chosenCorrect?"selected":""}><span>Cumulatieve incidentie</span><strong>{formatPercent(correct,1)}</strong><p>Werkelijke kans op het doelevent vóór de gekozen horizon, in aanwezigheid van andere doodsoorzaken.</p></article><div aria-hidden="true">≠</div><article className={!chosenCorrect?"selected naive":"naive"}><span>1 − Kaplan-Meier</span><strong>{formatPercent(naive,1)}</strong><p>Hypothetische kans wanneer competing events als niet-informatieve censoring worden behandeld.</p></article></section>
    <EstimatorComparisonChart cohort={cohort} protocol={protocol} />
    <section className="analysis-section cr-cause-breakdown"><div className="report-heading"><div><p className="eyebrow">Alle eerste events</p><h2>De cumulatieve incidenties sluiten de cohortbalans</h2></div><p>Iedere deelnemer eindigt bij maximaal één eerste doodsoorzaak.</p></div><div className="cr-cause-stack" aria-label="Gestapelde cumulatieve incidentie per doodsoorzaak">{summaries.map(item=><i className={CAUSE_META[item.cause].className} key={item.cause} style={{width:`${item.cumulativeIncidence*100}%`}} title={`${item.cause}: ${formatPercent(item.cumulativeIncidence,1)}`} />)}<i className="surviving" style={{width:`${eventFree*100}%`}} title={`Eventvrij: ${formatPercent(eventFree,1)}`} /></div><div className="table-scroll"><table className="baseline-table"><thead><tr><th>Eerste event</th><th>Aantal</th><th>Cumulatieve incidentie</th><th>Rol in jouw analyse</th></tr></thead><tbody>{summaries.map(item=><tr key={item.cause}><th><span className={`cause-table-symbol ${CAUSE_META[item.cause].className}`}>{CAUSE_META[item.cause].symbol}</span>{item.cause}</th><td>{item.events}</td><td>{formatPercent(item.cumulativeIncidence,1)}</td><td>{item.cause===protocol.targetCause?"Doelevent":"Competing event"}</td></tr>)}<tr><th>Eventvrij bij einde follow-up</th><td>{cohort.length-summaries.reduce((sum,item)=>sum+item.events,0)}</td><td>{formatPercent(eventFree,1)}</td><td>Administratief gecensureerd</td></tr></tbody></table></div></section>
    {protocol.stratifyByHair&&<HairGroupCifChart cohort={cohort} protocol={protocol}/>}<section className="cr-method-lesson"><div><span>Competing event</span><strong>Maakt het doelevent onmogelijk</strong><p>De persoon verlaat de eventvrije toestand definitief en krijgt een eigen cumulatieve incidentie.</p></div><div><span>Gewone censoring</span><strong>Laat de latere uitkomst onbekend</strong><p>Bij verlies van observatie weten we niet wat daarna zou zijn gebeurd; dat is conceptueel iets anders.</p></div></section>
    <section className="prediction-recap"><div><p className="eyebrow">Jouw eerste antwoord</p><blockquote>“{prediction?PREDICTIONS[prediction]:"Geen antwoord vastgelegd."}”</blockquote></div><div className="next-build-note"><span>Volgende experiment</span><p>{protocol.followupYears<20?"Verleng de follow-up: hoe meer competing events zich opstapelen, hoe verder 1 − KM van de echte doelkans af kan raken.":chosenCorrect?"Herhaal dezelfde wereld met 1 − KM en zie welke personen impliciet een onmogelijk toekomstig doelevent behouden.":"Herhaal met cumulatieve incidentie en vergelijk de cohortbalans van de drie toestanden."}</p></div></section>
    <div className="analysis-actions"><button className="secondary-button" onClick={onRedesign}>Pas het competing-risksprotocol aan</button><button className="primary-button" onClick={onRepeat}>Herhaal dezelfde events</button><Link className="text-link" href="/">Terug naar basisroute ↑</Link></div>
  </main>;
}

export function CompetingRisksGame() {
  const [phase,setPhase]=useState<CompetingPhase>("intro"); const [prediction,setPrediction]=useState<CompetingPrediction|null>(null); const [protocol,setProtocol]=useState<CompetingRiskProtocol>({...DEFAULT_COMPETING_RISK_PROTOCOL}); const [week,setWeek]=useState(0); const [speed,setSpeed]=useState(16); const [running,setRunning]=useState(false); const [teacherMode,setTeacherMode]=useState(false); const [systemReduced,setSystemReduced]=useState(false); const [motionOverride,setMotionOverride]=useState<boolean|null>(null);
  const source=useMemo(()=>generateSourcePopulation(SOURCE_SIZE,protocol.populationSeed),[protocol.populationSeed]); const cohort=useMemo(()=>createCompetingRiskCohort(source,protocol),[protocol,source]); const endWeek=competingRiskEndWeek(protocol); const completed=week>=endWeek; const reducedMotion=motionOverride??systemReduced;
  useEffect(()=>{const query=window.matchMedia("(prefers-reduced-motion: reduce)");const sync=()=>setSystemReduced(query.matches);sync();query.addEventListener("change",sync);return()=>query.removeEventListener("change",sync);},[]);
  useEffect(()=>{if(phase!=="followup"||!running||completed)return;let frame=0,previous=performance.now();const advance=(now:number)=>{const elapsed=Math.min(.25,(now-previous)/1000);previous=now;setWeek(current=>{const next=Math.min(endWeek,current+elapsed*speed);if(next>=endWeek)setRunning(false);return next;});frame=requestAnimationFrame(advance);};frame=requestAnimationFrame(advance);return()=>cancelAnimationFrame(frame);},[completed,endWeek,phase,running,speed]);
  const toggleRunning=useCallback(()=>setRunning(value=>!value),[]); const complete=useCallback(()=>{setWeek(endWeek);setRunning(false);},[endWeek]); const start=()=>{setWeek(0);setSpeed(16);setRunning(true);setPhase("followup");window.scrollTo({top:0,behavior:"smooth"});}; const reset=(target:"protocol"|"followup")=>{setWeek(0);setSpeed(16);setRunning(target==="followup");setPhase(target);window.scrollTo({top:0,behavior:"smooth"});};
  return <div className={`app-shell competing-app phase-${phase} ${reducedMotion?"motion-reduced":""}`} id="top"><a className="skip-link" href="#main-content">Ga naar de inhoud</a><CompetingHeader phase={phase} reducedMotion={reducedMotion} teacherMode={teacherMode} onToggleMotion={()=>setMotionOverride(!reducedMotion)} onToggleTeacher={()=>setTeacherMode(value=>!value)}/>{phase==="intro"&&<CompetingIntro prediction={prediction} onPrediction={setPrediction} onContinue={()=>setPhase("protocol")}/>} {phase==="protocol"&&<CompetingProtocolBuilder protocol={protocol} onChange={setProtocol} onStart={start}/>} {phase==="followup"&&<CompetingFollowup cohort={cohort} protocol={protocol} week={week} speed={speed} running={running} teacherMode={teacherMode} onToggleRunning={toggleRunning} onSpeed={setSpeed} onComplete={complete} onAnalysis={()=>{setPhase("analysis");window.scrollTo({top:0,behavior:"smooth"});}}/>} {phase==="analysis"&&<CompetingAnalysis cohort={cohort} protocol={protocol} prediction={prediction} onRepeat={()=>reset("followup")} onRedesign={()=>reset("protocol")}/>}<footer><span>Grijs Gebied · competing risks</span><p>Synthetische onderwijsomgeving · iedere eerste eventsoort krijgt een eigen kans</p></footer></div>;
}
