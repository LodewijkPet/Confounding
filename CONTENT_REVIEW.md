# Inhoudelijke review en kalibratie

Datum: 22 juli 2026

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

## Competing-risksmodule

De derde route behandelt meerdere wederzijds uitsluitende eerste
overlijdensoorzaken. De student kiest vooraf welke oorzaak het doelevent is;
een overlijden door een andere oorzaak verhindert daarna dat dit doelevent nog
kan optreden en is dus een competing event, geen gewone censoring.

- De cumulatieve incidentie wordt met de Aalen–Johansenlogica opgebouwd: bij
  ieder eventtijdstip wordt de kansmassa verdeeld over het doelevent, competing
  events en nog eventvrij zijn.
- De oorzaaksspecifieke cumulatieve incidenties en de eventvrije kans tellen op
  ieder tijdstip samen op tot 100%.
- De vergelijking `1 − Kaplan-Meier` behandelt andere doodsoorzaken alsof zij
  onafhankelijke censoring zijn. Daardoor blijft hun latere, feitelijk
  onmogelijke doeleventkans in de risk set en wordt het absolute risico op het
  doelevent overschat.
- Stratificatie naar haargroep toont ruwe cumulatieve-incidentiecurves. Dit is
  geen correctie voor confounding en wordt in de interface expliciet zo
  benoemd.

Met het standaardprotocol (n = 200, twintig jaar follow-up en cardiovasculaire
sterfte als doelevent) is de correcte cumulatieve incidentie 22,0%. De
naïve `1 − Kaplan-Meier`-schatting is 26,6%, een overschatting van 4,6
procentpunt. De simulatie gebruikt synthetische doodsoorzaakcategorieën en
doet geen uitspraak over de betrouwbaarheid van oorzaakadjudicatie in echte
data.

Deze module introduceert nog geen oorzaaksspecifieke regressie of Fine–Gray-
model. De focus ligt op het descriptieve estimandum, de risk-setlogica en het
verschil tussen een competing event en administratieve censoring.

## Tijdsafhankelijke-exposuremodule

De vierde route laat de natuurlijke grijsheid tijdens follow-up geleidelijk
toenemen. De grijsheidsdrempel kan biologisch tussen twee geplande metingen
worden overschreden; de analyse kent de nieuwe exposurestatus pas bij de eerst
volgende meting zolang de deelnemer dan nog onder observatie is.

- Bij de time-updated regel blijft persoonstijd vóór de geregistreerde wissel
  niet-grijs en wordt alleen de tijd erna grijs.
- Bij baseline-fixed analyse blijft de status op inclusie voor de gehele
  follow-up staan. Dat gebruikt geen toekomstinformatie, maar negeert latere
  veranderingen en beantwoordt dus een andere onderzoeksvraag.
- Bij ooit-blootgesteld wordt iedereen die later grijs wordt achteraf vanaf dag
  1 als grijs geclassificeerd. De tijd vóór de wissel verhuist zo naar de
  blootgestelde groep, terwijl de persoon die latere meting eerst eventvrij
  moest bereiken. Dit is de geïllustreerde immortal-time bias.
- Een langere meetinterval geeft meer vertraging tussen de biologische drempel
  en de geregistreerde exposurestatus. Een drempeloverschrijding vlak vóór
  overlijden of studiesluiting kan helemaal ongemeten blijven.

Met het standaardprotocol (n = 200, twintig jaar follow-up, 50%-drempel en
tweejaarlijkse metingen) zijn 97 deelnemers al grijs bij baseline en worden 74
latere wissels geregistreerd. De gemiddelde registratiedelay is 1,16 jaar.
Baseline-fixed deelt 617,0 persoonsjaren anders in dan time-updated;
ooit-blootgesteld verplaatst 766,0 persoonsjaren. De ruwe rate ratio is 6,93
bij time-updated, 4,49 bij baseline-fixed en 1,80 bij ooit-blootgesteld. Die
verschillen illustreren tijdtoewijzing, niet een causaal effect van grijs haar.

De mortaliteitsmotor bevat nog steeds geen term voor haarkleur. Leeftijd
veroorzaakt zowel meer vergrijzing als hogere sterfte. Time-updated analyse
repareert daarom de exposureklok, maar verwijdert de leeftijdsconfounding niet.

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
- In de basis-, open-cohort- en competing-risksroute blijven exposure en
  covariaten op baseline vast; alleen de aparte tijdsafhankelijke route modelleert
  herhaalde exposuremetingen.
- De competing-risksroute bevat nog geen oorzaaksspecifieke regressie of
  Fine–Gray-model; alleen cumulatieve incidentie en de naïve vergelijking
  worden behandeld.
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
- Aalen–Johansenstappen, oorzaaksspecifieke incidentiebalansen en het verschil
  met `1 − Kaplan-Meier`: automatisch getest met handberekende voorbeelden.
- Splitsing van persoonstijd bij een exposurewissel, behoud van totale
  persoonstijd en retrospectieve ooit-blootgesteldtoewijzing: automatisch getest
  met handberekende voorbeelden.
- Ruwe en gestandaardiseerde resultaten over meerdere seeds: automatisch gekalibreerd.
- Alleen gemeten informatie zichtbaar in Table 1 en grafstenen: automatisch en structureel gecontroleerd.
- Reduced motion, dialoogsemantiek, toetsenbordshortcuts en grafiektabellen: structureel getest.
- Externe vakinhoudelijke review en gebruikerstest: nog uit te voeren vóór publicatie als definitieve onderwijsversie.
