# Inhoudelijke review en kalibratie

Datum: 21 juli 2026

## Onderwijsclaim

De tutorial demonstreert dat een sterke ruwe associatie niet bewijst dat de
exposure de uitkomst veroorzaakt. In de synthetische wereld heeft grijs haar
geen plaats in het mortaliteitsmodel. Leeftijd beïnvloedt zowel vergrijzing als
sterfte en is daardoor de dominante confounder.

De app claimt niet dat leeftijd de enige mogelijke confounder is. Sekse en
roken beïnvloeden in de simulatie eveneens haarpatronen en mortaliteit. Een
analyse die alleen voor leeftijd corrigeert hoort de ruwe associatie daarom
sterk te verkleinen, maar hoeft niet bij iedere steekproef exact op een
risicoratio van 1,00 uit te komen.

## Statistische keuzes

- De live curves zijn ongecorrigeerde Kaplan-Meiercurves.
- De primaire effectmaten zijn fixed-horizon risico, risicoverschil en
  risicoratio.
- Ruwe groepsrisico's krijgen Wilson-intervallen; risicoverschil en
  risicoratio gebruiken didactisch eenvoudige benaderingen.
- Gecorrigeerde risico's zijn modelgestandaardiseerde voorspellingen uit een
  geregulariseerd logistisch model met uitsluitend vooraf gekozen én gemeten
  covariaten.
- Onzekerheid voor gestandaardiseerde uitkomsten wordt met reproduceerbare
  bootstrapsteekproeven getoond.
- De gestandaardiseerde curvelijnen zijn herhaalde fixed-horizonvoorspellingen,
  geen gecorrigeerde Kaplan-Meiercurves. Dit staat expliciet bij de grafiek.
- Bij lifetime follow-up wordt zichtbaar gemaakt dat het eindrisico in beide
  groepen uiteindelijk 100% wordt.

Deze methoden zijn bedoeld voor conceptueel onderwijs. Ze vervangen geen
volwaardig analyseplan voor echte cohortdata.

## Open-cohortmodule

De tweede route is gericht op instroom over de tijd en gebruikt dezelfde
synthetische personen, exposure en eventmotor. Iedere geselecteerde deelnemer
krijgt een reproduceerbare entrydatum binnen het gekozen wervingsvenster.

- Op de studiekalender telt iemand pas vanaf `entryWeek` mee in de risk set.
- Geobserveerde person-time loopt van entry tot event of administratieve
  studiesluiting.
- De naïeve vergelijking telt geselecteerde toekomstige deelnemers al vanaf
  kalenderdag 1 en voegt daardoor niet-geobserveerde wachttijd toe.
- Een kalender-Kaplan-Meiercurve gebruikt bij ieder event alleen personen die
  toen al waren ingestroomd en nog onder observatie waren.
- Op de as tijd sinds inclusie krijgt iedere deelnemer de eigen entry als
  `t = 0`; de risk-setregels vallen daar samen.
- Later ingestroomde deelnemers worden eerder administratief gecensureerd op
  de tijd-sinds-inclusie-as. Censoring veroorzaakt geen daling van de curve.

Met het standaardprotocol (n = 100, twee jaar werving, sluiting na acht jaar)
worden 17 events gezien. De correcte geobserveerde tijd is 634,7 persoonsjaar;
iedereen vanaf kalenderdag 1 tellen levert ten onrechte 733,3 persoonsjaar.
Dit verschil is groot genoeg om in de live route zichtbaar te zijn zonder de
basismodule over confounding te vermengen met de nieuwe tijdsles.

## Interne Monte Carlo-kalibratie

Een ontwikkelcontrole over 120 vooraf bepaalde combinaties van populatie- en
steekproefseeds leverde 119 analyseerbare runs op:

| Maat | Resultaat |
|---|---:|
| Gemiddelde ruwe risicoratio | 5,18 |
| Mediane ruwe risicoratio | 4,14 |
| Gemiddelde leeftijdsgecorrigeerde risicoratio | 1,18 |
| Mediane leeftijdsgecorrigeerde risicoratio | 1,15 |
| Runs waarin correctie dichter bij 1 kwam | 100% |

De geautomatiseerde releasetest gebruikt 60 deterministische werelden en eist
dat de mediane ruwe risicoratio duidelijk verhoogd is, dat de mediane
gecorrigeerde risicoratio rond de nulwaarde ligt en dat correctie in ten minste
90% van de analyseerbare runs dichter bij 1 uitkomt.

## Terminologie en microcopy

- “Correctie” en “modelstandaardisatie” worden onderscheiden van Kaplan-Meier.
- “Doodsoorzaak” betekent de gesimuleerde eventcategorie en wordt niet
  gepresenteerd als bewijs waarom een individueel persoon overleed.
- “Gestandaardiseerd verschil” wordt als aandachtssignaal voor groepsverschil
  uitgelegd, niet als hypothesetoets.
- Een 95%-betrouwbaarheidsinterval wordt als statistische onzekerheid benoemd,
  zonder de onjuiste claim dat er 95% kans is dat de vaste parameter erin ligt.
- Een ontbrekende exposuregroep wordt als gevolg van het protocol uitgelegd en
  niet stilzwijgend als nulrisico weergegeven.
- Alle personen, events en oorzaken worden consequent als synthetisch benoemd.

## Bekende grenzen

- Alleen administratieve censoring aan het gekozen studie-einde is aanwezig;
  loss to follow-up is nog geen onderdeel van deze route.
- Baseline-exposure en covariaten veranderen tijdens follow-up niet.
- Competing risks worden nog niet als afzonderlijk estimandum geanalyseerd.
- De bootstrap gebruikt een beperkt aantal replicaties om de interface snel te
  houden; intervallen zijn illustratief.
- Het tutorialscenario heeft een pedagogisch leesbare seed. Andere seeds tonen
  bewust meer toevalsvariatie.
- Een externe epidemiologische en didactische review door docenten/studenten
  blijft aanbevolen vóór breed onderwijsgebruik.

## Reviewstatus

- Causale structuur en afwezigheid van een haarterm in mortaliteit: automatisch getest.
- Reproduceerbare populatie, sampling en analyse: automatisch getest.
- Delayed-entry risk sets, entrybegrensde person-time en handberekende
  kalender-Kaplan-Meier: automatisch getest.
- Ruwe en gestandaardiseerde resultaten over meerdere seeds: automatisch gekalibreerd.
- Alleen gemeten informatie zichtbaar in Table 1 en grafstenen: automatisch en structureel gecontroleerd.
- Reduced motion, dialoogsemantiek, toetsenbordshortcuts en grafiektabellen: structureel getest.
- Externe vakinhoudelijke review en gebruikerstest: nog uit te voeren vóór publicatie als definitieve onderwijsversie.
