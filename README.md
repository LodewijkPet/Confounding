# Grijs Gebied

Een interactieve onderwijsapp waarin studenten een synthetische cohortstudie zien gebeuren. Het tutorialscenario vergelijkt grijs haar met overlijden binnen tien jaar. Grijs haar heeft zelf geen causaal effect; leeftijd veroorzaakt de ruwe associatie.

Het volledige ontwerp staat in [PLAN.md](./PLAN.md).

## Huidige bouwfase

Fase 6 bevat nu drie speelbare verdiepingsmodules. De complete basisroute bevat:

- voorspelling vóór de studie;
- interactieve exposuredefinitie met instelbare grijsheidsdrempel;
- natuurlijke of zichtbare haarkleur;
- keuzes voor kaalheid en geverfd haar;
- 1, 5, 10 of 20 jaar follow-up, of geen eindtijd;
- instelbare leeftijdsgrenzen en exclusiecriteria;
- aselecte steekproeven van 50–300 personen;
- meetbudget en apart meet- en adjustmentplan voor acht covariaten;
- bronpopulatie van 420 personen;
- protocolafhankelijke zichtbare exclusierondes;
- reproduceerbare aselecte steekproef;
- follow-up op dagresolutie;
- één week per seconde, met 1×, 4× en 16×;
- lopende deelnemers, eventanimatie en aanklikbare grafstenen;
- live risk set, events, persoonstijd en incidentiedichtheid;
- ruwe Kaplan-Meiercurves per haargroep;
- vooraf gekozen zichtbaarheid van doodsoorzaken;
- ruwe én modelgestandaardiseerde fixed-horizon risico’s;
- een volledige populatiefunnel van bronpopulatie tot steekproef;
- Table 1 met uitsluitend de werkelijk gemeten covariaten;
- gestandaardiseerde verschillen als signaal voor baseline-imbalance;
- 95%-betrouwbaarheidsintervallen voor de ruwe risico’s, het risicoverschil en de risicoratio;
- reproduceerbare bootstrapintervallen voor modelgestandaardiseerde resultaten;
- duidelijk onderscheiden ruwe Kaplan-Meier- en modelgestandaardiseerde survivalcurves;
- een waarschuwing wanneer een protocol geen twee vergelijkbare exposuregroepen oplevert;
- zij-aan-zijvergelijking van twee protocolruns in dezelfde synthetische wereld;
- expliciete leerdoelen en verwachte speelduur op het startscherm;
- een centrale Nederlandstalige begrippenlijst;
- rustige modus, naast automatische ondersteuning van de systeemvoorkeur;
- toetsenbordbediening voor follow-up en focusbeheer in dialoogvensters;
- docentmodus met hogere versnelling en een veilige sprong naar het studie-einde;
- uitklapbare datatabellen bij ruwe en gestandaardiseerde survivalcurves;
- exposurecodering met kleur, vorm én letter;
- persoonlijke feedback die reageert op het werkelijk uitgevoerde protocol;
- Monte Carlo-kalibratie over meerdere reproduceerbare synthetische werelden;
- afsluitende onthulling van leeftijd als confounder.

Daarnaast staat op `/open-cohort` een zelfstandige route over inclusie over de
tijd en delayed entry. Studenten kunnen daar:

- gelijktijdige inclusie of een wervingsvenster van 1–3 jaar kiezen;
- de studie na vijf of acht kalenderjaren laten sluiten;
- 100 of 200 deelnemers volgen;
- vooraf kiezen of toekomstige deelnemers onterecht vanaf dag 1 meetellen;
- kalendertijd of tijd sinds inclusie als analyse-as kiezen;
- de wachtrij live zien instromen in de werkelijke risk set;
- correcte en naïeve persoonstijd naast elkaar zien groeien;
- entry-, event- en administratieve censoringsmarkeringen volgen;
- correcte delayed-entrycurves vergelijken met een naïeve kalendercurve;
- de analyse afsluiten met incidentierates en individuele tijdlijnen.

Op `/competing-risks` staat nu ook een zelfstandige route over meerdere
wederzijds uitsluitende eerste events. Studenten kunnen daar:

- cardiovasculaire, oncologische, respiratoire of overige sterfte als doelevent kiezen;
- 5, 10 of 20 jaar follow-up en n = 100 of n = 200 instellen;
- vooraf kiezen tussen cumulatieve incidentie en `1 − Kaplan-Meier`;
- target- en competing events live met afzonderlijke vormen volgen;
- zien dat doelevent, competing events en eventvrij samen 100% vormen;
- de Aalen–Johansencurve rechtstreeks met de naïeve KM-transformatie vergelijken;
- alle oorzaaksspecifieke cumulatieve incidenties als cohortbalans bekijken;
- optioneel ruwe cumulatieve-incidentiecurves per haargroep vergelijken;
- competing events onderscheiden van gewone administratieve censoring.

Op `/time-varying-exposure` staat een vierde route waarin de exposure tijdens
follow-up kan veranderen. Studenten kunnen daar:

- een grijsheidsdrempel van 40%, 50% of 60% kiezen;
- jaarlijkse, tweejaarlijkse of vijfjaarlijkse herhaalmetingen plannen;
- vooraf kiezen voor time-updated, baseline-fixed of ooit-blootgesteld analyse;
- natuurlijke vergrijzing en geregistreerde exposurewissels afzonderlijk volgen;
- persoonstijd live tussen niet-grijs en grijs zien verschuiven;
- zien hoe een langere meetinterval registratiedelay veroorzaakt;
- dezelfde events onder alle drie analyseregels vergelijken;
- een individuele tijdlijn auditen op verkeerd toegewezen persoonstijd;
- immortal-time bias herkennen als toekomstinformatie die het verleden kleurt;
- correcte tijdtoewijzing onderscheiden van correctie voor confounding.

## Lokaal starten

Vereist Node.js 22.13 of nieuwer.

### Dubbelklikken op Windows

1. Dubbelklik op `START Grijs Gebied.cmd` in deze map.
2. Bij het eerste gebruik worden de benodigde onderdelen automatisch klaargezet.
3. Zodra de app gereed is, opent de standaardbrowser vanzelf.

Opnieuw dubbelklikken opent de al draaiende app. Gebruik `STOP Grijs Gebied.cmd`
wanneer de lokale server niet meer nodig is. De gebruiker hoeft hiervoor geen
terminalcommando's te kennen.

### Handmatig starten

```bash
npm ci
npm run dev
```

Open daarna de lokale URL die in de terminal verschijnt.

## Controleren

```bash
npm test
```

Dit bouwt de applicatie en voert dertig controles uit op alle vier routes,
architectuur, toegankelijkheidsstructuur, sampling, populatiestroom, Table 1,
onzekerheidsintervallen, standaardisatie, persoonlijke feedback, delayed-entry
risk sets, person-time, Kaplan-Meier, Aalen–Johansen, competing-risksbalansen,
time-updated exposure, immortal-time-toewijzing, Monte Carlo-kalibratie en
reproduceerbaarheid.

## Belangrijkste bestanden

- `app/ConfoundingGame.tsx`: scènes, interactie, animatie en grafiek;
- `app/simulation.ts`: seedbare populatie, mortaliteit, sampling, Kaplan-Meier en standaardisatie;
- `app/OpenCohortGame.tsx`: scènes en interactie van de open-cohortmodule;
- `app/openCohortSimulation.ts`: entrytijden, kalender-risk sets en open-cohortstatistiek;
- `app/CompetingRisksGame.tsx`: scènes en visualisaties van de competing-risksmodule;
- `app/competingRisksSimulation.ts`: cumulatieve incidentie, 1 − KM en oorzaaksspecifieke balansen;
- `app/TimeVaryingExposureGame.tsx`: scènes, exposurewissels en tijdaudit;
- `app/timeVaryingExposureSimulation.ts`: herhaalmetingen, exposurestatus en persoonstijd per analyseregel;
- `app/globals.css`: vormgeving, responsive gedrag en reduced motion;
- `tests/`: build-, structuur- en statistische controles;
- `CONTENT_REVIEW.md`: inhoudelijke keuzes, kalibratie en bekende grenzen;
- `PLAN.md`: het volledige functionele en technische masterplan.

Alle personen en gebeurtenissen zijn synthetisch. De app is geen medisch risicomodel.

## Projectgrens en bronbestanden

Deze repository bevat de zelfstandige onderwijsapp Grijs Gebied met vier routes.
De bovenliggende Epi-skills-map is een lokale verzamelmap voor afzonderlijke
projecten. Cursusjaren, andere lessen en presentaties vallen buiten deze repository.
De bestaande GitHub-repository is publiek; die bestaande zichtbaarheid blijft behouden.

De huidige bron is de code in `app/`, samen met de tests, deze README en
`CONTENT_REVIEW.md`. `PLAN.md` blijft het doorlopende ontwerpdocument: het bevat
ook oorspronkelijke voorstellen en eerdere fasestatussen, die geen bewijs zijn
dat een functie al is geïmplementeerd. Het gedrag van de geteste code en de
actuele routebeschrijvingen hierboven zijn daarvoor leidend. In deze projectmap
zijn geen afzonderlijke Word-, PowerPoint- of PDF-bronversies aanwezig.

## Reproduceerbare setup en lokale opslag

Gebruik Node.js 22.13 of nieuwer en npm. Voer vanuit een schone clone `npm ci`
uit; `package-lock.json` legt de afhankelijkheden vast. `npm test` bouwt de app
opnieuw en controleert alle vier routes met synthetische data en gemockte
Worker-bindings. `npm run lint` voert de bestaande broncodecontrole uit.
Voor een lokale server zonder desktopinteractie kan ook
`npm run dev -- --hostname 127.0.0.1 --port <vrije-poort>` worden gebruikt.
Er zijn voor deze onderwijsroutes geen accounts, API-sleutels, echte deelnemersdata
of externe database nodig.

`build/sites-vite-plugin.ts` is noodzakelijke broncode en blijft in Git.
`dist/` wordt door `npm run build` opnieuw gemaakt. `node_modules/`, `.vinext/`,
`.wrangler/`, eventuele `.next/`-bestanden, launcherlogs en PID-bestanden blijven
lokaal. De lege databaseschema's en het optionele D1-voorbeeld zijn broncode;
de onderwijsroutes gebruiken ze niet als gegevensbron. `.openai/hosting.json`
bevat een bestaande, niet-geheime projectreferentie en uitgeschakelde D1/R2-bindings;
de build verpakt die configuratie, maar publiceert niets. Lokaal testen vereist
geen deployment of cloudlogin. Gebruik voor toekomstige integratiecontroles
uitsluitend synthetische gegevens en mocks of dry-runs.

Bewaar persoonlijke administratie, echte onderzoeksgegevens, credentials,
mail-/agendaexports en onzekere documentversies lokaal, bijvoorbeeld in `.local/`.
Lokale controleverslagen en hashmanifesten horen in het genegeerde `local-state/`.
Oude versies blijven op hun bestaande plek; voor toekomstige archivering is
`90_Archive/` gereserveerd en genegeerd. Verplaats historisch materiaal pas na
een actuele, afzonderlijk geverifieerde backup en herstelcontrole. GitHub is
geen backup van uitgesloten lokale bestanden.

## Selectieve GitHub-controle

Lees `project-policy.json`, de beleidsverwijzing in `AGENTS.md` en de gedeelde
`_Admin/project-standards/POLICY.md` in de werkruimte. De uploadlijst bestaat uit
expliciet beoordeelde bestanden. Nieuwe bestanden vereisen inhoudelijke beoordeling
en een passende beleidswijziging; stage alleen de concrete goedgekeurde paden.
Voer vóór upload de gedeelde `scripts/project_audit.py audit --root <projectmap>`
uit vanuit de project-standards-checkout, met `--base <opgehaalde-remote-SHA>`
voor deze bestaande repository. Controleer de staged inhoud en uitgaande commits,
voer de projectchecks uit en lees na de push de exacte remote-SHA en zichtbaarheid terug.
Een opslagupload rondt de externe vakinhoudelijke review of het onderwijs zelf niet af.
