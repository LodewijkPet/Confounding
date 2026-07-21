"use client";

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  SOURCE_SIZE,
  WEEKS_PER_YEAR,
  generateSourcePopulation,
  type CurvePoint,
} from "./simulation";
import {
  DEFAULT_OPEN_COHORT_PROTOCOL,
  createOpenCohort,
  openCohortEndWeek,
  openCohortGroupSummary,
  openCohortKaplanMeier,
  openCohortSnapshot,
  type OpenCohortPerson,
  type OpenCohortProtocol,
} from "./openCohortSimulation";

type OpenPhase = "intro" | "protocol" | "followup" | "analysis";
type EntryPrediction = "entered" | "selected" | "uncertain";

const OPEN_PHASES: Array<{ id: OpenPhase; label: string }> = [
  { id: "intro", label: "Vraag" },
  { id: "protocol", label: "Protocol" },
  { id: "followup", label: "Kalendertijd" },
  { id: "analysis", label: "Analyse" },
];

const ENTRY_PREDICTIONS: Record<EntryPrediction, string> = {
  entered: "Alleen wie al is ingestroomd, leeft en nog wordt gevolgd.",
  selected: "Iedereen die voor het cohort geselecteerd is.",
  uncertain: "Ik weet nog niet wanneer iemands bijdrage begint.",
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

function calendarLabel(week: number, endWeek: number) {
  if (week >= endWeek) return `Einde studie · jaar ${formatNumber(endWeek / WEEKS_PER_YEAR, 0)}`;
  const year = Math.floor(week / WEEKS_PER_YEAR);
  const weekInYear = Math.floor(week - year * WEEKS_PER_YEAR) + 1;
  return `Kalenderjaar ${year + 1} · week ${weekInYear}`;
}

function curveValueAt(points: CurvePoint[], week: number) {
  return points.reduce(
    (value, point) => (point.week <= week ? point.survival : value),
    1,
  );
}

function OpenModuleHeader({
  phase,
  reducedMotion,
  teacherMode,
  onToggleMotion,
  onToggleTeacher,
}: {
  phase: OpenPhase;
  reducedMotion: boolean;
  teacherMode: boolean;
  onToggleMotion: () => void;
  onToggleTeacher: () => void;
}) {
  const activeIndex = OPEN_PHASES.findIndex((item) => item.id === phase);
  return (
    <header className="site-header open-module-header">
      <Link className="brand" href="/" aria-label="Terug naar Grijs Gebied">
        <span className="brand-mark" aria-hidden="true">G</span>
        <span><strong>Grijs Gebied</strong><small>Module 2 · open cohort</small></span>
      </Link>
      <ol className="progress-steps" aria-label="Voortgang open-cohortmodule">
        {OPEN_PHASES.map((item, index) => (
          <li className={index <= activeIndex ? "is-reached" : ""} aria-current={item.id === phase ? "step" : undefined} key={item.id}>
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

function OpenIntro({
  prediction,
  onPrediction,
  onContinue,
}: {
  prediction: EntryPrediction | null;
  onPrediction: (prediction: EntryPrediction) => void;
  onContinue: () => void;
}) {
  return (
    <main className="open-intro scene-shell" id="main-content">
      <section>
        <Link className="module-back-link" href="/">← Terug naar de basisroute</Link>
        <p className="eyebrow">Verdiepingsmodule · delayed entry</p>
        <h1>Wanneer begint iemands tijd?</h1>
        <p className="lead">
          In een open cohort komt niet iedereen op dezelfde kalenderdag binnen.
          Toch mag iemand pas person-time en een plaats in de risk set krijgen
          vanaf de eigen inclusiedatum.
        </p>
        <div className="open-learning-goals">
          <strong>Na deze module kun je:</strong>
          <ul>
            <li>kalendertijd onderscheiden van tijd sinds inclusie;</li>
            <li>risk sets met delayed entry correct samenstellen;</li>
            <li>uitleggen waarom wachttijd geen geobserveerde person-time is.</li>
          </ul>
        </div>
        <fieldset className="prediction-fieldset open-prediction">
          <legend>Wie hoort halverwege de wervingsperiode in de risk set?</legend>
          {(Object.keys(ENTRY_PREDICTIONS) as EntryPrediction[]).map((key) => (
            <label className={prediction === key ? "prediction selected" : "prediction"} key={key}>
              <input checked={prediction === key} name="entry-prediction" onChange={() => onPrediction(key)} type="radio" />
              <span className="radio-dot" aria-hidden="true" />
              <span>{ENTRY_PREDICTIONS[key]}</span>
            </label>
          ))}
        </fieldset>
        <button className="primary-button" disabled={!prediction} onClick={onContinue}>
          Ontwerp het open cohort <span aria-hidden="true">→</span>
        </button>
      </section>
      <aside className="entry-story-card" aria-label="Drie deelnemers met verschillende inclusiedata">
        <p className="eyebrow">Eén kalender, drie starts</p>
        <h2>De studie loopt al.<br />Zij nog niet.</h2>
        <div className="entry-story-axis" aria-hidden="true">
          {[0, 1, 2].map((entry) => (
            <div className="entry-story-row" key={entry}>
              <span className="entry-avatar">{String.fromCharCode(65 + entry)}</span>
              <i style={{ left: `${entry * 28}%`, width: `${86 - entry * 28}%` }} />
              <b style={{ left: `${entry * 28}%` }}>in</b>
            </div>
          ))}
          <div className="entry-story-years"><span>jaar 0</span><span>jaar 1</span><span>jaar 2</span><span>jaar 3</span></div>
        </div>
        <p>Het grijze deel vóór <strong>in</strong> is geen geobserveerde tijd van die deelnemer.</p>
      </aside>
    </main>
  );
}

function ProtocolOption<T extends string | number>({
  name,
  value,
  checked,
  label,
  description,
  onChange,
}: {
  name: string;
  value: T;
  checked: boolean;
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

function OpenProtocolBuilder({
  protocol,
  onChange,
  onStart,
}: {
  protocol: OpenCohortProtocol;
  onChange: (protocol: OpenCohortProtocol) => void;
  onStart: () => void;
}) {
  const setProtocol = <K extends keyof OpenCohortProtocol>(key: K, value: OpenCohortProtocol[K]) =>
    onChange({ ...protocol, [key]: value });
  const latestEntryFollowup = protocol.studyYears - protocol.recruitmentYears;

  return (
    <main className="open-protocol scene-shell" id="main-content">
      <div className="scene-heading">
        <div><p className="eyebrow">Open-cohortprotocol</p><h1>Leg vast wanneer tijd begint</h1></div>
        <p>Na de start staat het protocol vast. Alleen afspeelsnelheid verandert nog.</p>
      </div>
      <div className="open-protocol-layout">
        <div className="open-protocol-questions">
          <fieldset>
            <legend>Hoe lang worden deelnemers geworven?</legend>
            <div className="open-option-grid four">
              {([0, 1, 2, 3] as const).map((years) => (
                <ProtocolOption checked={protocol.recruitmentYears === years} label={years === 0 ? "Iedereen direct" : `${years} jaar`} name="recruitment" onChange={(value) => setProtocol("recruitmentYears", value)} value={years} key={years} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Wanneer sluit de studie voor iedereen?</legend>
            <div className="open-option-grid two">
              {([5, 8] as const).map((years) => (
                <ProtocolOption checked={protocol.studyYears === years} description={`Kalenderjaar ${years}, ongeacht inclusiedatum`} label={`Na ${years} jaar`} name="study-end" onChange={(value) => setProtocol("studyYears", value)} value={years} key={years} />
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>Wie zet je op kalenderdag 1 in de risk set?</legend>
            <div className="open-option-grid two">
              <ProtocolOption checked={protocol.riskSetRule === "delayed-entry"} description="Iedere deelnemer telt pas vanaf de eigen inclusiedatum." label="Alleen werkelijk ingestroomd" name="risk-rule" onChange={(value) => setProtocol("riskSetRule", value)} value="delayed-entry" />
              <ProtocolOption checked={protocol.riskSetRule === "selected-from-start"} description="Ook toekomstige deelnemers staan vanaf dag 1 in de noemer." label="Iedere geselecteerde persoon" name="risk-rule" onChange={(value) => setProtocol("riskSetRule", value)} value="selected-from-start" />
            </div>
          </fieldset>
          <fieldset>
            <legend>Welke klok wil je in de eindcurve gebruiken?</legend>
            <div className="open-option-grid two">
              <ProtocolOption checked={protocol.timeScale === "since-entry"} description="Iedere deelnemer begint op de eigen inclusiedag bij t = 0." label="Tijd sinds inclusie" name="time-scale" onChange={(value) => setProtocol("timeScale", value)} value="since-entry" />
              <ProtocolOption checked={protocol.timeScale === "calendar"} description="De x-as volgt de kalender van de studie; entry moet in risk sets worden verwerkt." label="Kalendertijd" name="time-scale" onChange={(value) => setProtocol("timeScale", value)} value="calendar" />
            </div>
          </fieldset>
          <fieldset>
            <legend>Hoeveel personen worden geselecteerd?</legend>
            <div className="open-option-grid two">
              {([100, 200] as const).map((size) => (
                <ProtocolOption checked={protocol.sampleSize === size} label={`n = ${size}`} name="open-sample-size" onChange={(value) => setProtocol("sampleSize", value)} value={size} key={size} />
              ))}
            </div>
          </fieldset>
        </div>
        <aside className="open-protocol-lock">
          <p className="eyebrow">Kalendercheck</p>
          <h2>{protocol.studyYears} studiejaren</h2>
          <div className="protocol-calendar-mini" aria-hidden="true">
            <span style={{ width: `${(protocol.recruitmentYears / protocol.studyYears) * 100}%` }} />
            <i style={{ left: `${(protocol.recruitmentYears / protocol.studyYears) * 100}%` }} />
          </div>
          <dl>
            <div><dt>Wervingsvenster</dt><dd>{protocol.recruitmentYears ? `${protocol.recruitmentYears} jaar` : "één dag"}</dd></div>
            <div><dt>Max. follow-up vroege instroom</dt><dd>{protocol.studyYears} jaar</dd></div>
            <div><dt>Max. follow-up late instroom</dt><dd>{latestEntryFollowup} jaar</dd></div>
            <div><dt>Gekozen risk set</dt><dd>{protocol.riskSetRule === "delayed-entry" ? "vanaf entry" : "vanaf dag 1"}</dd></div>
          </dl>
          {protocol.recruitmentYears === 0 && (
            <p className="open-protocol-hint">Met gelijktijdige inclusie verdwijnt delayed entry. Kies een wervingsperiode om het verschil te kunnen zien.</p>
          )}
          <button className="primary-button full-width" onClick={onStart}>Leg protocol vast <span aria-hidden="true">→</span></button>
        </aside>
      </div>
    </main>
  );
}

function OpenCohortStage({
  cohort,
  week,
  endWeek,
}: {
  cohort: OpenCohortPerson[];
  week: number;
  endWeek: number;
}) {
  return (
    <div className="open-cohort-stage" aria-hidden="true">
      <div className="open-stage-sign">COHORT</div>
      {cohort.map((person) => {
        if (person.entryWeek > week) return null;
        const event = person.eventObserved && person.calendarDeathWeek <= week;
        const censored = week >= endWeek && !person.eventObserved;
        const style = {
          left: `${person.x}%`,
          top: `${person.y}%`,
          "--drift-x": `${person.driftX}px`,
          "--drift-y": `${person.driftY}px`,
          "--walk-duration": `${person.walkDuration}s`,
          "--walk-delay": `${person.walkDelay}s`,
        } as CSSProperties;
        if (event) {
          return <span className={`open-event-marker ${person.group}`} key={person.id} style={style}><b>†</b><small>{person.id}</small></span>;
        }
        if (censored) {
          return <span className={`open-censor-marker ${person.group}`} key={person.id} style={style}><b>|</b><small>{person.id}</small></span>;
        }
        return (
          <span className={`walking-person open-walker ${person.group} ${person.bald ? "bald" : ""}`} key={person.id} style={style}>
            <i className="walker-head"><b /></i><i className="walker-body" /><i className="walker-leg left" /><i className="walker-leg right" />
          </span>
        );
      })}
    </div>
  );
}

function OpenFollowup({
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
  cohort: OpenCohortPerson[];
  protocol: OpenCohortProtocol;
  week: number;
  speed: number;
  running: boolean;
  teacherMode: boolean;
  onToggleRunning: () => void;
  onSpeed: (speed: number) => void;
  onComplete: () => void;
  onAnalysis: () => void;
}) {
  const endWeek = openCohortEndWeek(protocol);
  const snapshot = openCohortSnapshot(cohort, week, protocol);
  const completed = week >= endWeek;
  const speedOptions = useMemo(() => teacherMode ? [1, 4, 16, 64, 256] : [1, 4, 16, 64], [teacherMode]);
  const recentEvents = useMemo(() => {
    const events = cohort.flatMap((person) => {
      const result: Array<{ week: number; type: "entry" | "death"; person: OpenCohortPerson }> = [];
      if (person.entryWeek <= week) result.push({ week: person.entryWeek, type: "entry", person });
      if (person.eventObserved && person.calendarDeathWeek <= week) result.push({ week: person.calendarDeathWeek, type: "death", person });
      return result;
    });
    return events.sort((a, b) => b.week - a.week).slice(0, 6);
  }, [cohort, week]);
  const waitingPreview = cohort.filter((person) => person.entryWeek > week).sort((a, b) => a.entryWeek - b.entryWeek).slice(0, 18);

  useEffect(() => {
    const handleKey = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.matches("button, input, a, summary")) return;
      if (event.code === "Space" && !completed) { event.preventDefault(); onToggleRunning(); }
      if (event.key === "ArrowUp") { event.preventDefault(); onSpeed(speedOptions[Math.min(speedOptions.length - 1, Math.max(0, speedOptions.indexOf(speed) + 1))]); }
      if (event.key === "ArrowDown") { event.preventDefault(); onSpeed(speedOptions[Math.max(0, speedOptions.indexOf(speed) - 1)]); }
      if (event.key === "End" && teacherMode && !completed) { event.preventDefault(); onComplete(); }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [completed, onComplete, onSpeed, onToggleRunning, speed, speedOptions, teacherMode]);

  return (
    <main className="open-followup" id="main-content">
      <section className="open-followup-top">
        <div><p className="eyebrow">Live kalendertijd</p><h1>{calendarLabel(week, endWeek)}</h1></div>
        <div className="open-calendar-progress" aria-label={`${formatPercent(week / endWeek)} voltooid`}>
          <span className="recruitment-window" style={{ width: `${(protocol.recruitmentYears / protocol.studyYears) * 100}%` }} />
          <i style={{ left: `${Math.min(100, (week / endWeek) * 100)}%` }} />
        </div>
        <strong>{completed ? "Studie gesloten" : running ? "Kalender loopt" : "Gepauzeerd"}</strong>
      </section>

      <div className="open-live-grid">
        <section className="open-stage-card">
          <div className="waiting-room">
            <div><span>Wachtrij</span><strong>{snapshot.waiting}</strong><small>nog geen person-time</small></div>
            <div className="waiting-tokens" aria-hidden="true">
              {waitingPreview.map((person) => <i className={person.group} key={person.id} title={`entry week ${person.entryWeek}`} />)}
            </div>
          </div>
          <OpenCohortStage cohort={cohort} endWeek={endWeek} week={week} />
          <div className="open-stage-legend"><span><i className="entry-symbol" /> Instroom</span><span><i className="death-symbol">†</i> Event</span><span><i className="censor-symbol">|</i> Administratief gecensureerd</span></div>
        </section>

        <aside className="open-live-sidebar">
          <div className="open-live-stats">
            <div><span>Werkelijk ingestroomd</span><strong>{snapshot.entered}</strong></div>
            <div className={protocol.riskSetRule === "selected-from-start" && snapshot.chosenAtRisk !== snapshot.actualAtRisk ? "stat-warning" : ""}><span>Jouw risk set</span><strong>{snapshot.chosenAtRisk}</strong><small>werkelijk: {snapshot.actualAtRisk}</small></div>
            <div><span>Events</span><strong>{snapshot.deaths}</strong></div>
            <div><span>Geobserveerde persoonstijd</span><strong>{formatNumber(snapshot.correctPersonYears, 0)}</strong><small>persoonsjaren</small></div>
          </div>
          <div className="open-event-feed">
            <div className="aside-heading"><h2>Kalenderlog</h2><span>{recentEvents.length}</span></div>
            <ol aria-live="polite">
              {recentEvents.map((event) => (
                <li key={`${event.type}-${event.person.id}`}>
                  <i className={event.type} aria-hidden="true">{event.type === "entry" ? "+" : "†"}</i>
                  <div><strong>Deelnemer {event.person.id}</strong><small>{event.type === "entry" ? "ingestroomd" : event.person.deathCause} · jaar {formatNumber(event.week / WEEKS_PER_YEAR, 1)}</small></div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      <section className="open-time-ledger">
        <div><p className="eyebrow">Twee tellers</p><h2>Wachttijd is geen person-time</h2></div>
        <div className="ledger-bars">
          <label>Correct vanaf entry <span><i style={{ width: `${snapshot.naivePersonYears ? (snapshot.correctPersonYears / snapshot.naivePersonYears) * 100 : 0}%` }} /></span><strong>{formatNumber(snapshot.correctPersonYears, 1)} pj</strong></label>
          <label>Als iedereen vanaf dag 1 telt <span><i className="naive" style={{ width: "100%" }} /></span><strong>{formatNumber(snapshot.naivePersonYears, 1)} pj</strong></label>
        </div>
      </section>

      <div className="player-bar open-player-bar">
        <button className="pause-button" disabled={completed} onClick={onToggleRunning}>{running ? "Ⅱ Pauze" : "▶ Verder"}</button>
        <fieldset className="speed-control"><legend>Snelheid</legend>{speedOptions.map((value) => <label className={speed === value ? "active" : ""} key={value}><input checked={speed === value} name="open-speed" onChange={() => onSpeed(value)} type="radio" />{value}×</label>)}</fieldset>
        <p>1× = één week per seconde</p>
        {teacherMode && !completed && <button className="teacher-skip-button" onClick={onComplete}>Naar einde</button>}
        {completed && <button className="primary-button compact-button" onClick={onAnalysis}>Bekijk analyse →</button>}
      </div>
    </main>
  );
}

function OpenCohortChart({
  cohort,
  protocol,
}: {
  cohort: OpenCohortPerson[];
  protocol: OpenCohortProtocol;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const correctGrey = useMemo(() => openCohortKaplanMeier(cohort, "grey", protocol.timeScale, "delayed-entry"), [cohort, protocol.timeScale]);
  const correctDark = useMemo(() => openCohortKaplanMeier(cohort, "not-grey", protocol.timeScale, "delayed-entry"), [cohort, protocol.timeScale]);
  const chosenGrey = useMemo(() => openCohortKaplanMeier(cohort, "grey", protocol.timeScale, protocol.riskSetRule), [cohort, protocol.riskSetRule, protocol.timeScale]);
  const chosenDark = useMemo(() => openCohortKaplanMeier(cohort, "not-grey", protocol.timeScale, protocol.riskSetRule), [cohort, protocol.riskSetRule, protocol.timeScale]);
  const differs = protocol.timeScale === "calendar" && protocol.riskSetRule === "selected-from-start" && protocol.recruitmentYears > 0;
  const axisEnd = openCohortEndWeek(protocol);
  const tableWeeks = useMemo(
    () => [0, 0.25, 0.5, 0.75, 1].map((fraction) => axisEnd * fraction),
    [axisEnd],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const width = Math.max(320, canvas.getBoundingClientRect().width);
    const height = 270;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio; canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0); context.clearRect(0, 0, width, height);
    const margin = { left: 48, right: 18, top: 16, bottom: 38 };
    const chartWidth = width - margin.left - margin.right; const chartHeight = height - margin.top - margin.bottom;
    const x = (value: number) => margin.left + (value / axisEnd) * chartWidth;
    const y = (value: number) => margin.top + (1 - value) * chartHeight;
    context.font = "11px Arial"; context.textAlign = "right"; context.textBaseline = "middle";
    [0, .25, .5, .75, 1].forEach((tick) => { const py = y(tick); context.strokeStyle = "rgba(31,48,42,.1)"; context.beginPath(); context.moveTo(margin.left, py); context.lineTo(width - margin.right, py); context.stroke(); context.fillStyle = "#617069"; context.fillText(formatNumber(tick, 2), margin.left - 8, py); });
    context.textAlign = "center"; context.textBaseline = "top";
    tableWeeks.forEach((tick) => { context.fillStyle = "#617069"; context.fillText(formatNumber(tick / WEEKS_PER_YEAR, 0), x(tick), height - margin.bottom + 10); });
    context.fillStyle = "#405048"; context.fillText(protocol.timeScale === "calendar" ? "Kalenderjaar studie" : "Jaren sinds inclusie", margin.left + chartWidth / 2, height - 12);
    const draw = (points: CurvePoint[], color: string, dashed = false, alpha = 1) => { context.save(); context.strokeStyle = color; context.globalAlpha = alpha; context.lineWidth = dashed ? 2 : 3; context.setLineDash(dashed ? [5, 5] : []); context.beginPath(); points.forEach((point, index) => { if (index === 0) context.moveTo(x(point.week), y(point.survival)); else context.lineTo(x(point.week), y(point.survival)); }); context.stroke(); context.restore(); };
    if (differs) { draw(chosenGrey, "#a35c43", true, .45); draw(chosenDark, "#1f4a3d", true, .45); }
    draw(correctGrey, "#a35c43"); draw(correctDark, "#1f4a3d");
  }, [axisEnd, chosenDark, chosenGrey, correctDark, correctGrey, differs, protocol.timeScale, tableWeeks]);

  return (
    <section className="analysis-section open-curve-panel">
      <div className="report-heading"><div><p className="eyebrow">Definitieve curve</p><h2>{protocol.timeScale === "calendar" ? "Overleving op de studiekalender" : "Overleving sinds inclusie"}</h2></div><p>{protocol.timeScale === "calendar" ? "Entry wordt bij ieder event in de risk set verwerkt." : "Iedere deelnemer krijgt de eigen inclusiedag als t = 0."}</p></div>
      <div className="curve-legend" aria-hidden="true"><span><i className="solid grey" /> Grijs</span><span><i className="solid dark" /> Niet-grijs</span>{differs && <span><i className="dashed" /> Jouw naïeve kalendercurve</span>}</div>
      <canvas aria-label="Overlevingscurves voor het open cohort" ref={canvasRef} role="img" />
      {differs && <p className="curve-caution">De gestippelde lijnen telden toekomstige deelnemers al vóór hun entry. De doorgetrokken lijnen gebruiken de werkelijke kalender-risk set.</p>}
      <div className="table-scroll chart-table-wrap">
        <table className="chart-data-table"><caption>Correct geschatte overleving op gekozen tijdas</caption><thead><tr><th>Jaar</th><th>Grijs</th><th>Niet-grijs</th></tr></thead><tbody>{tableWeeks.map((tableWeek) => <tr key={tableWeek}><th>{formatNumber(tableWeek / WEEKS_PER_YEAR, 0)}</th><td>{tableWeek <= (correctGrey.at(-1)?.week ?? 0) ? formatPercent(curveValueAt(correctGrey, tableWeek), 1) : "—"}</td><td>{tableWeek <= (correctDark.at(-1)?.week ?? 0) ? formatPercent(curveValueAt(correctDark, tableWeek), 1) : "—"}</td></tr>)}</tbody></table>
      </div>
    </section>
  );
}

function EntryTimelineAnalysis({ cohort, endWeek }: { cohort: OpenCohortPerson[]; endWeek: number }) {
  const ordered = [...cohort].sort((a, b) => a.entryWeek - b.entryWeek);
  const examples = [ordered[0], ordered[Math.floor(ordered.length / 2)], ordered.at(-1)].filter(Boolean) as OpenCohortPerson[];
  return (
    <section className="analysis-section individual-time-panel">
      <div className="report-heading"><div><p className="eyebrow">Individuele bijdrage</p><h2>Iedere lijn begint bij entry</h2></div><p>Links van de instroommarkering levert de deelnemer niets aan risk set of person-time.</p></div>
      <div className="individual-time-axis">
        {examples.map((person) => {
          const start = (person.entryWeek / endWeek) * 100;
          const width = ((person.exitWeek - person.entryWeek) / endWeek) * 100;
          return <div className="individual-time-row" key={person.id}><strong>#{person.id}</strong><span><i style={{ left: `${start}%`, width: `${width}%` }} /><b className="entry-pin" style={{ left: `${start}%` }}>in</b><b className={person.eventObserved ? "exit-pin event" : "exit-pin"} style={{ left: `${(person.exitWeek / endWeek) * 100}%` }}>{person.eventObserved ? "†" : "|"}</b></span><small>{formatNumber((person.exitWeek - person.entryWeek) / WEEKS_PER_YEAR, 1)} jaar geobserveerd</small></div>;
        })}
        <div className="individual-axis-labels"><span>studie start</span><span>studie sluit</span></div>
      </div>
    </section>
  );
}

function OpenAnalysis({
  cohort,
  protocol,
  prediction,
  onRepeat,
  onRedesign,
}: {
  cohort: OpenCohortPerson[];
  protocol: OpenCohortProtocol;
  prediction: EntryPrediction | null;
  onRepeat: () => void;
  onRedesign: () => void;
}) {
  const endWeek = openCohortEndWeek(protocol);
  const finalSnapshot = openCohortSnapshot(cohort, endWeek, protocol);
  const grey = openCohortGroupSummary(cohort, "grey");
  const dark = openCohortGroupSummary(cohort, "not-grey");
  const totalEvents = grey.events + dark.events;
  const correctRate = finalSnapshot.correctPersonYears ? totalEvents / finalSnapshot.correctPersonYears * 1000 : 0;
  const naiveRate = finalSnapshot.naivePersonYears ? totalEvents / finalSnapshot.naivePersonYears * 1000 : 0;
  const extraTime = finalSnapshot.naivePersonYears - finalSnapshot.correctPersonYears;
  const correctChoice = protocol.riskSetRule === "delayed-entry" || protocol.recruitmentYears === 0;

  return (
    <main className="open-analysis scene-shell" id="main-content">
      <div className="analysis-hero open-analysis-hero">
        <div><p className="eyebrow">De tijdrekening</p><h1>{correctChoice ? "Je liet tijd beginnen bij entry." : "Je telde tijd vóór entry."}</h1><p className="lead">{correctChoice ? "Iedere deelnemer droeg pas bij nadat deelname werkelijk begon. Dat houdt risk sets en person-time in lijn met wat is geobserveerd." : "Toekomstige deelnemers konden nog geen event krijgen in jouw studie, maar stonden wel al in de noemer. Dat voegt onmogelijke, ‘onsterfelijke’ wachttijd toe."}</p></div>
        <div className={correctChoice ? "entry-truth-badge correct" : "entry-truth-badge"}><span>Wachttijd meegeteld</span><strong>{formatNumber(extraTime, 0)}</strong><small>onjuiste persoonsjaren bij tellen vanaf dag 1</small></div>
      </div>

      <EntryTimelineAnalysis cohort={cohort} endWeek={endWeek} />

      <section className="open-rate-comparison">
        <article><span>Correcte geobserveerde tijd</span><strong>{formatNumber(finalSnapshot.correctPersonYears, 1)} pj</strong><small>{formatNumber(correctRate, 1)} events per 1.000 pj</small></article>
        <div aria-hidden="true">versus</div>
        <article className="naive"><span>Iedereen tellen vanaf dag 1</span><strong>{formatNumber(finalSnapshot.naivePersonYears, 1)} pj</strong><small>{formatNumber(naiveRate, 1)} events per 1.000 pj</small></article>
      </section>

      <section className="analysis-section open-group-results">
        <div className="report-heading"><div><p className="eyebrow">Correcte persoonstijd</p><h2>Incidentie per exposuregroep</h2></div><p>De teller bevat events; de noemer alleen werkelijk geobserveerde tijd.</p></div>
        <div className="open-group-grid">
          <div><span>Grijs haar</span><strong>{formatNumber(grey.incidencePerThousand, 1)}</strong><small>per 1.000 pj · {grey.events} events / {formatNumber(grey.personYears, 1)} pj</small></div>
          <div><span>Niet-grijs haar</span><strong>{formatNumber(dark.incidencePerThousand, 1)}</strong><small>per 1.000 pj · {dark.events} events / {formatNumber(dark.personYears, 1)} pj</small></div>
          <div><span>Administratief gecensureerd</span><strong>{cohort.length - totalEvents}</strong><small>hun curve daalt niet bij sluiting van de studie</small></div>
        </div>
      </section>

      <OpenCohortChart cohort={cohort} protocol={protocol} />

      <section className="open-clock-lesson">
        <div><span>Kalendertijd</span><strong>Wie is nú onder observatie?</strong><p>Geschikt voor live werving, bezetting en risk sets. Entry en event liggen op dezelfde studiekalender.</p></div>
        <div><span>Tijd sinds inclusie</span><strong>Hoe verloopt prognose vanaf start?</strong><p>Iedere deelnemer krijgt een eigen t = 0. Deze as kan pas na afloop voor alle deelnemers worden samengebracht.</p></div>
      </section>

      <section className="prediction-recap open-prediction-recap">
        <div><p className="eyebrow">Jouw eerste antwoord</p><blockquote>“{prediction ? ENTRY_PREDICTIONS[prediction] : "Geen antwoord vastgelegd."}”</blockquote></div>
        <div className="next-build-note"><span>Reflectie</span><p>{protocol.recruitmentYears === 0 ? "Je koos gelijktijdige inclusie. Verleng de werving in een volgende run om delayed entry zichtbaar te maken." : correctChoice ? "Wat verandert er als je dezelfde kalenderrun uitvoert maar iedereen vanaf dag 1 laat meetellen?" : "Herhaal dezelfde wereld met risk sets die pas bij de werkelijke entry beginnen."}</p></div>
      </section>

      <div className="analysis-actions">
        <button className="secondary-button" onClick={onRedesign}>Pas het open-cohortprotocol aan</button>
        <button className="primary-button" onClick={onRepeat}>Herhaal dezelfde kalender</button>
        <Link className="text-link" href="/">Terug naar basisroute ↑</Link>
      </div>
    </main>
  );
}

export function OpenCohortGame() {
  const [phase, setPhase] = useState<OpenPhase>("intro");
  const [prediction, setPrediction] = useState<EntryPrediction | null>(null);
  const [protocol, setProtocol] = useState<OpenCohortProtocol>({ ...DEFAULT_OPEN_COHORT_PROTOCOL });
  const [week, setWeek] = useState(0);
  const [speed, setSpeed] = useState(16);
  const [running, setRunning] = useState(false);
  const [teacherMode, setTeacherMode] = useState(false);
  const [systemReducedMotion, setSystemReducedMotion] = useState(false);
  const [motionOverride, setMotionOverride] = useState<boolean | null>(null);
  const source = useMemo(() => generateSourcePopulation(SOURCE_SIZE, protocol.populationSeed), [protocol.populationSeed]);
  const cohort = useMemo(() => createOpenCohort(source, protocol), [protocol, source]);
  const endWeek = openCohortEndWeek(protocol);
  const reducedMotion = motionOverride ?? systemReducedMotion;
  const completed = week >= endWeek;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setSystemReducedMotion(query.matches);
    sync(); query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (phase !== "followup" || !running || completed) return;
    let frame = 0; let previous = performance.now();
    const advance = (now: number) => {
      const elapsed = Math.min(.25, (now - previous) / 1000); previous = now;
      setWeek((current) => { const next = Math.min(endWeek, current + elapsed * speed); if (next >= endWeek) setRunning(false); return next; });
      frame = requestAnimationFrame(advance);
    };
    frame = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(frame);
  }, [completed, endWeek, phase, running, speed]);

  const toggleRunning = useCallback(() => setRunning((value) => !value), []);
  const completeFollowup = useCallback(() => { setWeek(endWeek); setRunning(false); }, [endWeek]);
  const startFollowup = () => { setWeek(0); setSpeed(16); setRunning(true); setPhase("followup"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const resetTo = (target: "protocol" | "followup") => { setWeek(0); setSpeed(16); setRunning(target === "followup"); setPhase(target); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <div className={`app-shell open-cohort-app phase-${phase} ${reducedMotion ? "motion-reduced" : ""}`} id="top">
      <a className="skip-link" href="#main-content">Ga naar de inhoud</a>
      <OpenModuleHeader phase={phase} reducedMotion={reducedMotion} teacherMode={teacherMode} onToggleMotion={() => setMotionOverride(!reducedMotion)} onToggleTeacher={() => setTeacherMode((value) => !value)} />
      {phase === "intro" && <OpenIntro prediction={prediction} onPrediction={setPrediction} onContinue={() => setPhase("protocol")} />}
      {phase === "protocol" && <OpenProtocolBuilder protocol={protocol} onChange={setProtocol} onStart={startFollowup} />}
      {phase === "followup" && <OpenFollowup cohort={cohort} protocol={protocol} week={week} speed={speed} running={running} teacherMode={teacherMode} onToggleRunning={toggleRunning} onSpeed={setSpeed} onComplete={completeFollowup} onAnalysis={() => { setPhase("analysis"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
      {phase === "analysis" && <OpenAnalysis cohort={cohort} protocol={protocol} prediction={prediction} onRepeat={() => resetTo("followup")} onRedesign={() => resetTo("protocol")} />}
      <footer><span>Grijs Gebied · open cohort</span><p>Synthetische onderwijsomgeving · entry bepaalt het begin van observatie</p></footer>
    </div>
  );
}
