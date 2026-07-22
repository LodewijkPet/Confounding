# Masterplan minigame confounding

## Werktitel

**Grijs Gebied — bouw een cohortstudie en zie confounding ontstaan**

Documentstatus: functioneel, onderwijskundig en technisch ontwerp voor de eerste versie. De map bevat bij aanvang nog geen applicatiecode.

**Implementatiestatus 21 juli 2026:** de verticale slice en de protocolgestuurde
studie zijn gebouwd. Exposuredefinitie, follow-up, selectiecriteria,
steekproefgrootte, covariaten, adjustmentplan en eventzichtbaarheid sturen nu de
selectie, simulatie, curves en eindanalyse aan. De volgende bouwstap is de
uitgebreide analyse- en replayfase.

---

## 1. Kernidee

De student krijgt de rol van onderzoeker en wil de vraag beantwoorden:

> Hebben mensen met grijs haar een grotere kans om binnen tien jaar te overlijden dan mensen zonder grijs haar?

De student ontwerpt eerst een cohortstudie. Daarbij kiest die onder andere:

- de bronpopulatie;
- de definitie van grijs haar;
- hoe kale mensen en mensen met geverfd haar worden behandeld;
- de follow-upduur;
- inclusie- en exclusiecriteria;
- de steekproefgrootte;
- welke covariaten worden gemeten;
- welke covariaten vooraf in de analyse worden opgenomen;
- welke groepen tijdens de simulatie afzonderlijk zichtbaar zijn;
- welke uitkomst- en effectmaten na afloop worden getoond.

Daarna wordt het protocol vergrendeld. De student ziet de studie letterlijk gebeuren: eerst wordt een grote bronpopulatie gefilterd, vervolgens wordt een aselecte steekproef genomen en daarna loopt de onderzoekspopulatie door de follow-up. Deelnemers lopen over het scherm. Bij overlijden vallen ze om, verschijnt een klein grijs “plof”-wolkje en blijft een grafsteen achter. Tegelijk groeien de ongecorrigeerde Kaplan-Meiercurves en de live statistieken mee.

Het standaardscenario is zo gekalibreerd dat grijs haar zelf **geen causaal effect** op sterfte heeft. Leeftijd veroorzaakt zowel grijs haar als sterfte en wekt daardoor een overtuigende observationele associatie. De speler ziet dus eerst iets dat echt lijkt en ontdekt pas in de analyse en nabespreking waarom dat niet hetzelfde is als een causaal effect.

---

## 2. Onderwijskundig doel

### 2.1 Hoofddoel

De student ervaart dat een onderzoeksresultaat niet alleen wordt bepaald door wat er in de wereld gebeurt, maar ook door keuzes over populatie, meting, selectie, follow-up, stratificatie en analyse.

### 2.2 Concrete leerdoelen

Na een volledige speelronde kan de student:

1. uitleggen waarom leeftijd een confounder is voor de relatie tussen grijs haar en sterfte;
2. onderscheid maken tussen associatie, prognose en causaliteit;
3. herkennen dat een ruwe Kaplan-Meiercurve niet voor confounders corrigeert;
4. uitleggen waarom een gecorrigeerde overlevingscurve geen gewone Kaplan-Meiercurve is;
5. beredeneren wat inclusie- en exclusiecriteria doen met interne validiteit en generaliseerbaarheid;
6. uitleggen waarom het uitsluiten van kale of geverfde personen niet alleen een praktisch meetprobleem oplost, maar ook selectie kan introduceren;
7. het verschil zien tussen “niet gemeten”, “wel gemeten” en “vooraf opgenomen in het analysemodel”;
8. herkennen dat meer covariaten niet automatisch een betere analyse opleveren;
9. zien hoe steekproefgrootte en toevalsvariatie de vorm van curves en effectschattingen beïnvloeden;
10. begrijpen waarom een onbeperkte follow-up voor de uitkomst “ooit overlijden” uiteindelijk bij iedereen tot een event leidt;
11. person-time, een risk set, administratieve censoring en een Kaplan-Meierschatting op hoofdlijnen interpreteren;
12. uitleggen waarom een vooraf vastgelegd protocol andere informatie oplevert dan achteraf blijven proberen tot een gewenst resultaat ontstaat.

### 2.3 Didactisch principe

De game geeft niet direct aan welke keuze “goed” is. Eerst wordt de consequentie zichtbaar, daarna volgt de verklaring. De leerlus is:

**voorspellen → kiezen → vastleggen → observeren → analyseren → verklaren → opnieuw proberen.**

### 2.4 Geen doel van de eerste versie

De eerste versie is geen volledige statistieksoftware, geen realistisch klinisch risicomodel en geen vervanging voor onderwijs over causale diagrammen. Alle personen en uitkomsten zijn synthetisch. Epidemiologische plausibiliteit is belangrijker dan een exacte nabootsing van Nederlandse sterftecijfers.

---

## 3. Aanbevolen productscope

### 3.1 Versie 1: gesloten cohort, baselineblootstelling

De eerste speelbare versie bevat één complete route:

- deelnemers zitten allemaal op dag 0 in de studie;
- haarkleur wordt op baseline geclassificeerd en blijft voor de primaire analyse vast;
- de primaire uitkomst is sterfte door alle oorzaken;
- het standaardvenster is tien jaar;
- overlevenden worden aan het einde administratief gecensureerd;
- tijdens de studie zijn ongecorrigeerde Kaplan-Meiercurves zichtbaar;
- na afloop verschijnen ruwe en vooraf gespecificeerde gecorrigeerde analyses;
- de ware data-genererende structuur wordt pas in de nabespreking onthuld.

Dit is groot genoeg om het kernconcept sterk neer te zetten en klein genoeg om statistisch correct en goed testbaar te blijven.

### 3.2 Latere routes

De technische structuur reserveert ruimte voor:

1. **Open cohort / instroom over tijd** — deelnemers hebben verschillende entry-datums en leveren person-time vanaf hun eigen start;
2. **Competing risks** — bijvoorbeeld cardiovasculaire, oncologische, respiratoire en overige sterfte;
3. **Veranderende blootstelling** — haar wordt tijdens follow-up grijs, wordt geverfd of wordt niet meer observeerbaar door kaalheid;
4. **Loss to follow-up** — informatieve en niet-informatieve uitval;
5. **Meetfout** — zelfrapportage, beoordelaarsverschil en imperfecte haarkleurclassificatie;
6. **Selectiebiasroute** — bijvoorbeeld een onderzoek dat alleen bezoekers van een gezondheidscheck includeert;
7. **Scenario-editor voor docenten** — eigen populatieverdelingen, causale verbanden, standaardprotocol en reflectievragen.

Deze uitbreidingen worden niet half in versie 1 gebouwd. Alleen de event- en datamodellen worden er alvast geschikt voor gemaakt.

---

## 4. Het verhaal in zes bedrijven

### Bedrijf 1 — De opvallende observatie

De game opent niet met een dashboard, maar met een korte scène. In een fictieve stad valt op dat bij begrafenissen veel portretten van mensen met grijs haar te zien zijn. Een krantenkop of collega stelt de vraag: “Is grijs haar dodelijk?”

De speler krijgt drie korte voorspellingen voorgelegd:

- “Grijs haar verhoogt waarschijnlijk zelf het risico.”
- “De relatie wordt waarschijnlijk door andere kenmerken verklaard.”
- “Met alleen deze observatie kan ik dat nog niet zeggen.”

De keuze is geen toetsvraag met onmiddellijk goed/fout-signaal. Ze wordt bewaard en komt terug in de reflectie.

### Bedrijf 2 — Bouw het protocol

De speler doorloopt een stapsgewijze protocolbouwer. Elke stap gebruikt gewone onderzoekstaal, met een uitklapbare epidemiologische toelichting. Bovenaan ontstaat gaandeweg één leesbare onderzoeksvraag, bijvoorbeeld:

> Bij inwoners van 40–85 jaar zonder terminale ziekte vergelijken we mensen met ten minste 50% zichtbaar grijs haar met mensen met minder dan 50% zichtbaar grijs haar voor overlijden door alle oorzaken binnen tien jaar.

Aan het einde verschijnt een “protocolkaart” met alle keuzes. De speler moet de studie vervolgens expliciet starten. Vanaf dat moment zijn inhoudelijke onderzoekskeuzes vergrendeld.

### Bedrijf 3 — Van bronpopulatie naar onderzoekspopulatie

Een grote menigte vult het centrale scherm. Standaard bestaat de onderliggende bronpopulatie uit circa 2.000 personen. Ze hoeven niet allemaal groot en individueel leesbaar te zijn; het gevoel van schaal is belangrijk.

Elk inclusie- of exclusiecriterium wordt in de gekozen volgorde toegepast:

1. het criterium verschijnt groot boven de populatie;
2. boven ieder hoofd verschijnt kort een vinkje of kruisje;
3. uitgesloten personen verbleken, stappen uit de groep of verdwijnen via een duidelijke animatie;
4. een teller toont hoeveel personen dit criterium uitsluit en hoeveel er overblijven;
5. een klein stroomdiagram aan de zijkant bouwt de populatiefunnel op.

De volgorde verandert normaal gesproken niet wie uiteindelijk aan alle criteria voldoet, maar wel welk criterium in het sequentiële overzicht “de uitsluiting krijgt toegeschreven”. Dat is op zichzelf een nuttig lespunt.

### Bedrijf 4 — De steekproeftrekking

Uit alle geschikte personen wordt een echte, door een seed reproduceerbare aselecte steekproef getrokken. De standaardgrootte is 100.

De trekking mag spectaculair zijn:

- alle geschikte personen krijgen heel kort een nummer of lichtpunt;
- een snelle “loting” selecteert deelnemers zonder dat de selectie individueel minuten duurt;
- geselecteerden bewegen naar het studieveld;
- niet-geselecteerden blijven zichtbaar als context en vervagen daarna;
- de game toont: geschikt, gevraagd/getrokken, geïncludeerd en niet geselecteerd.

Als de gewenste steekproef groter is dan de geschikte populatie, wordt dit vóór het vergrendelen van het protocol gemeld. Na de start wordt de steekproefgrootte nooit stilzwijgend aangepast.

### Bedrijf 5 — De follow-up

De deelnemers lopen in een rustig patroon over het scherm. De standaardtijd is één studieweek per echte seconde. Een follow-up van tien jaar duurt daardoor ongeveer 8 minuten en 41 seconden. De game heeft pauze, 1×, 4× en 16× als **weergavebediening**; versnellen verandert de studie of uitkomsten niet.

Een overlijden wordt op de exacte gesimuleerde dag afgehandeld. Binnen de seconde die een week representeert wordt het event op de juiste fractie van die seconde afgespeeld. De animatie is:

1. deelnemer vertraagt of struikelt;
2. deelnemer valt eenvoudig om;
3. een klein grijs wolkje met “plof” verschijnt;
4. een grafsteen blijft achter;
5. boven de grafsteen staat het icoon van de vooraf gekozen exposuregroep;
6. live tellers en de curve worden op dezelfde eventtijd bijgewerkt.

De grafsteen is aanklikbaar. Het detailpaneel toont uitsluitend informatie die volgens het protocol gemeten is, plus de bekende uitkomstinformatie. Niet-gemeten kenmerken worden niet ongemerkt verklapt.

### Bedrijf 6 — Analyse en onthulling

Na de einddatum, of zodra iedereen overleden is bij onbeperkte follow-up, stopt de animatie. De speler krijgt achtereenvolgens:

1. de populatiefunnel;
2. baselinekenmerken per exposuregroep;
3. de ruwe Kaplan-Meiercurves;
4. het vooraf gekozen ruwe effect op het gekozen tijdstip;
5. de vooraf gespecificeerde gecorrigeerde analyse;
6. een vergelijking met de ware causale structuur van de simulatie;
7. feedback op opvallende ontwerpkeuzes;
8. de oorspronkelijke voorspelling van de speler;
9. de mogelijkheid om met hetzelfde populatie-seed één ontwerpkeuze te veranderen en opnieuw te spelen.

De laatste optie maakt een eerlijke A/B-vergelijking mogelijk: dezelfde onderliggende wereld, ander onderzoeksontwerp.

---

## 5. Speltoestand en protocolvergrendeling

De applicatie volgt een expliciete toestandmachine:

```mermaid
flowchart LR
    A["Introductie"] --> B["Protocol ontwerpen"]
    B --> C["Protocol controleren"]
    C -->|"Terug"] B
    C -->|"Studie starten"] D["Criteria toepassen"]
    D --> E["Aselecte steekproef"]
    E --> F["Follow-up"]
    F --> G["Analyse"]
    G --> H["Reflectie en vergelijking"]
    H -->|"Nieuw protocol"] B
```

Na “Studie starten” mogen alleen bedieningskeuzes veranderen:

- pauzeren en versnellen;
- geluid aan/uit;
- eventtoelichting aan/uit, als de gekozen route dit toestaat;
- focus op groep 1, groep 2 of beide;
- een grafsteen of deelnemer selecteren;
- informatieve panelen openen en sluiten.

Niet meer veranderbaar tijdens de run:

- exposure- en uitkomstdefinitie;
- follow-upduur;
- criteria;
- steekproefgrootte;
- gemeten covariaten;
- adjustment set;
- primaire stratificatie;
- analysemethode.

Dat onderscheid moet zichtbaar zijn: displayknoppen staan in een spelerbalk, onderzoekskeuzes staan op de vergrendelde protocolkaart.

---

## 6. De protocolbouwer

### 6.1 Stap A — Onderzoeksvraag en doelpopulatie

Keuzes:

- doelpopulatiepreset: algemene volwassen bevolking, 40-plussers, 65-plussers of aangepaste leeftijdsrange;
- minimale en maximale leeftijd;
- eventueel verdeling stedelijk/landelijk of algemene bevolking/klinische populatie in latere scenario’s;
- gesloten cohort in versie 1;
- onderzoeksvraag als associatievraag of expliciete causale vraag.

De game corrigeert onduidelijke taal. “Grijs haar en overlijden” wordt omgezet in een populatie, exposure, comparator, uitkomst en tijdshorizon.

### 6.2 Stap B — Exposure definiëren

Onderliggende personen hebben een continue waarheid: het percentage natuurlijk vergrijsd haar op baseline. De speler kiest hoe dit wordt omgezet in onderzoeksgroepen.

Mogelijke definities:

- binair: grijs versus niet-grijs;
- drempel instelbaar, bijvoorbeeld ≥25%, ≥50% of ≥75% grijs;
- drie categorieën: niet/nauwelijks, gedeeltelijk en overwegend grijs;
- oorspronkelijke haarkleur als aanvullende categorie of kenmerk;
- zichtbaar haar of natuurlijke haarkleur;
- geverfd haar classificeren als zichtbaar, als onbekend of uitsluiten;
- kale personen als aparte categorie, als niet-classificeerbaar of uitsluiten.

Didactische consequenties:

- een extreme drempel maakt groepen klein en verhoogt toevalsvariatie;
- brede menggroepen verdunnen contrasten;
- zichtbaar haar veroorzaakt misclassificatie bij haarverf;
- kaalheid als “geen grijs haar” classificeren is een inhoudelijke fout;
- kaalheid uitsluiten kan leeftijds- en sekseverdelingen veranderen;
- drie of meer exposuregroepen leveren meer curves op en vragen grotere aantallen.

De interface toont vóór de start een **verwachte** groepsverdeling op basis van de bronpopulatie, maar niet alvast de uitkomsten.

### 6.3 Stap C — Uitkomst en follow-up

Standaard:

- uitkomst: overlijden door alle oorzaken;
- tijdshorizon: tien jaar;
- tijdresolutie: één dag;
- afspeelsnelheid: één week per seconde.

Instelbaar:

- 1, 5, 10, 20 jaar of een eigen duur;
- “ooit overlijden” zonder administratieve eindtijd;
- in latere routes: specifieke doodsoorzaak, eerste cardiovasculaire gebeurtenis of samengestelde uitkomst.

Bij “ooit overlijden” geeft de protocolkaart vooraf een neutrale waarschuwing: “Zonder administratieve einddatum blijft de studie lopen totdat iedereen een event heeft.” De game verhindert de keuze niet. De snelheid mag tijdens het kijken omhoog, zodat de les niet onnodig lang vastloopt.

### 6.4 Stap D — Inclusie- en exclusiecriteria

Criteria worden als geordende kaarten opgebouwd. Mogelijke criteria in versie 1:

| Criterium | Instelling | Potentiële les |
|---|---|---|
| Leeftijd | minimum en maximum | beperking van leeftijdsvariatie, generaliseerbaarheid |
| Woonachtig in studiegebied | ja/nee | definitie bron- en doelpopulatie |
| Toestemming | verplicht | praktische inclusie, potentiële non-participatie |
| Terminale ziekte op baseline | includeren/uitsluiten | vroeg overlijden, doelgroepbeperking |
| Prevalente kanker | includeren/uitsluiten | prognostische selectie |
| Prevalente hart-vaatziekte | includeren/uitsluiten | prognostische selectie |
| Kaalheid | includeren, aparte groep of uitsluiten | meetbaarheid versus selectie |
| Geverfd haar | zichtbaar classificeren, onbekend of uitsluiten | misclassificatie versus selectie |
| Volledige covariaatdata | wel/geen complete-case-eis | selectie door ontbrekende data |
| Bezoek aan gezondheidscheck | wel/geen vereiste | mogelijke collider-/selectiebias |

Bij elk criterium krijgt de speler vooraf alleen een korte praktische omschrijving. De causale rol en eventuele valkuil worden pas in de nabespreking expliciet benoemd.

### 6.5 Stap E — Steekproef

Keuzes:

- aselecte steekproefgrootte, standaard 100;
- aanbevolen bereik in versie 1: 40–500;
- random seed zichtbaar onder “reproduceerbaarheid”;
- tutorialseed of nieuwe willekeurige seed;
- later: gestratificeerde sampling en oversampling.

De primaire route gebruikt simple random sampling zonder replacement. Een grotere bronpopulatie blijft onder de motorkap volledig beschikbaar, ook wanneer niet ieder bronpopulatie-icoon individueel wordt gerenderd.

### 6.6 Stap F — Covariaten meten

“Meten” en “corrigeren” zijn twee afzonderlijke beslissingen.

De speler kiest eerst welke kenmerken in het onderzoek worden vastgelegd. Elk kenmerk heeft:

- een begrijpelijke naam;
- meetkosten in budgetpunten;
- een meetkwaliteit;
- eventueel een keuze tussen goedkope grove en dure nauwkeurige meting;
- een korte inhoudelijke reden waarom een onderzoeker het zou kunnen willen meten.

Aanbevolen spelmechaniek: een beperkt meetbudget in de tutorial en een optioneel onbeperkt budget in de sandbox. Zonder enige beperking is “alles aanklikken” te aantrekkelijk en verdwijnt een belangrijk ontwerpvraagstuk.

Voorbeeldcatalogus:

| Kenmerk | Onderliggende rol in standaardsimulatie | Meetopties | Didactisch nut |
|---|---|---|---|
| Exacte leeftijd | sterke gemeenschappelijke oorzaak | exacte datum of brede categorieën | hoofdconfounder en residuele confounding |
| Sekse | beïnvloedt haarpatronen en sterfte | register of zelfrapportage | mogelijke confounder en groepsbalans |
| Roken | vroegtijdig grijs worden en sterfte | huidig/ooit/nooit of pack-years | tweede confounder in sandbox |
| Sociaaleconomische positie | beïnvloedt gedrag, zorg en sterfte | opleiding, inkomen of samengestelde index | proxykeuze en onvolledige correctie |
| Lichamelijke activiteit | vooral prognostisch | korte vragenlijst of sensor | precisie, meetfout |
| BMI | prognostisch en leeftijdsgerelateerd | zelfrapportage of gemeten | voorspeller is niet automatisch confounder |
| Bloeddruk | prognostisch | één meting of gemiddelde | meetfout en prognose |
| Diabetes | prognostisch | dossier of test | sterke uitkomstvoorspeller |
| Hart-vaatziekte | prognostisch | zelfrapportage of dossier | baseline-risico en selectie |
| Kanker | prognostisch | zelfrapportage of dossier | vroege events en selectie |
| COPD | gekoppeld aan roken en sterfte | dossier | proxy voor rookschade |
| Familiegeschiedenis lang leven | sterfte en genetische achtergrond | zelfrapportage | imperfecte proxy |
| Pigmentgenetica | bepaalt vooral vergrijzing | dure test | exposurevoorspeller, geen noodzakelijke confounder |
| Percentage natuurlijk grijs | ware exposure | visuele schaal of foto-algoritme | categorisatie en meetfout |
| Haarverfgebruik | beïnvloedt zichtbare classificatie | vraag of niet meten | differentiële zichtbaarheid |
| Kaalheidsgraad | beïnvloedt classificeerbaarheid | grove of precieze schaal | missingness en selectie |
| Zorggebruik | beïnvloed door gezondheid en context | dossier | mogelijke selectie/colliderstructuur |
| Geboortemaand | geen relevant causaal verband | goedkoop | irrelevante covariaat |
| Favoriete kleur | ruisvariabele | gratis vraag | “meer variabelen” is niet “meer validiteit” |

In de tutorial is leeftijd de dominante confounder en zijn overige verbanden bewust zwakker. In de sandbox is de structuur rijker en is alleen leeftijd meten niet altijd voldoende.

### 6.7 Stap G — Analyse vooraf specificeren

Uit de gemeten variabelen kiest de speler vóór de start:

- primaire ruwe vergelijking;
- covariaten in het adjustment set;
- exacte of gecategoriseerde leeftijd;
- effectmaat op de gekozen horizon: risicoverschil, risicoratio en eventueel hazardratio;
- één primaire stratificatie voor de live curves;
- maximaal aantal getoonde groepen, aanbevolen twee tot vier.

Een niet-gemeten variabele kan niet in de analyse worden opgenomen. Een gemeten variabele hoeft niet automatisch in het model. Bij te veel parameters ten opzichte van het verwachte aantal events verschijnt vooraf een melding over instabiele schattingen; de game blokkeert dit niet per se, omdat instabiliteit zelf leerzaam kan zijn.

### 6.8 Stap H — Visuele groepen kiezen

De student kiest wat de twee belangrijkste visuele groepen zijn. Standaard zijn dit grijs en niet-grijs. Als de student een andere stratificatie kiest, blijft haarkleur wel op individuele avatars zichtbaar wanneer meetbaar, maar ontstaan er niet automatisch aparte grijze/niet-grijze curves.

Tijdens de follow-up is er een focusregeling:

- **Beide groepen** — beide volledig zichtbaar;
- **Groep 1** — groep 1 volledig, groep 2 op circa 15–20% opacity;
- **Groep 2** — groep 2 volledig, groep 1 op circa 15–20% opacity.

Dezelfde focus wordt toegepast op deelnemers, grafstenen, legenda en curvelijnen. De niet-geselecteerde groep verdwijnt niet uit de risk set of statistiek. Dit is uitsluitend een visueel filter.

### 6.9 Stap I — Protocolcheck

Voor de start controleert de game automatisch:

- is iedere exposurecategorie gedefinieerd;
- kunnen kale en geverfde personen eenduidig worden behandeld;
- is de gewenste steekproef haalbaar;
- zijn er naar verwachting voldoende deelnemers per groep;
- is de uitkomsthorizon duidelijk;
- zijn adjustmentvariabelen daadwerkelijk gemeten;
- is er een primaire stratificatie;
- zijn criteria niet logisch tegenstrijdig;
- is de analyse waarschijnlijk overgespecificeerd.

Meldingen hebben drie niveaus:

- fout: protocol kan technisch niet worden uitgevoerd;
- waarschuwing: protocol kan, maar heeft een duidelijke consequentie;
- reflectie: legitieme keuze waarover de student later terugkoppeling krijgt.

---

## 7. De synthetische wereld

### 7.1 Causale kern

In het standaardscenario heeft grijs haar geen directe pijl naar overlijden.

```mermaid
flowchart LR
    A["Leeftijd"] --> G["Natuurlijk grijs haar"]
    A --> D["Ziekten en kwetsbaarheid"]
    A --> Y["Overlijden"]
    D --> Y
    S["Roken"] --> G
    S --> D
    S --> Y
    X["Sekse"] --> G
    X --> B["Kaalheid"]
    X --> Y
    E["Sociaaleconomische positie"] --> S
    E --> Y
    P["Pigmentgenetica"] --> G
    V["Haarverf"] --> M["Gemeten haarkleur"]
    G --> M
    B --> M
```

De kernboodschap is zichtbaar in twee contrasterende uitkomsten:

- observationeel: grijs haar hangt vaak sterk samen met sterfte;
- causaal in de simulatie: het veranderen van alleen haarkleur verandert de sterftekans niet.

### 7.2 Tutorial versus sandbox

**Tutorialwereld**

- leeftijd is veruit de belangrijkste gemeenschappelijke oorzaak;
- de standaardseed levert meestal een duidelijk ruwe associatie op;
- nauwkeurige leeftijdscorrectie brengt de schatting in een voldoende grote steekproef dicht bij het nul-effect;
- overige covariaten zorgen voor realistische variatie maar vertroebelen de hoofdles niet.

**Sandboxwereld**

- roken, sekse en sociaaleconomische positie kunnen ook beide zijden beïnvloeden;
- proxies en meetfout spelen een grotere rol;
- toevalsvariatie kan resultaten omkeren of juist versterken;
- correctie voor alleen brede leeftijdscategorieën laat residuele confounding over.

### 7.3 Generatievolgorde per persoon

Om causale fouten in de code te voorkomen worden kenmerken in een vaste volgorde gegenereerd:

1. exogene toevalscomponenten en seed;
2. leeftijd, sekse en contextkenmerken;
3. leefstijl en sociaaleconomische kenmerken;
4. natuurlijke haarpigmentatie, vergrijzing, kaalheid en haarverf;
5. ziekten en kwetsbaarheid op baseline;
6. deelname, ontbrekende waarden en eligibilitykenmerken;
7. gemeten waarden met eventuele meetfout;
8. oorzaaksspecifieke eventtijden en uiteindelijke overlijdensdatum;
9. administratieve censoring op de gekozen einddatum.

### 7.4 Vergrijzing

De ware exposure is een percentage van 0 tot 100. De kans op en mate van vergrijzing neemt sterk en niet-lineair toe met leeftijd. Pigmentgenetica, roken en individuele variatie verschuiven dit patroon. Zichtbare grijsheid kan afwijken door haarverf of doordat onvoldoende haar aanwezig is om betrouwbaar te beoordelen.

De exacte coëfficiënten worden pas na simulatiekalibratie vastgelegd. Doelpatronen zijn belangrijker dan schijnprecisie, bijvoorbeeld:

- nauwelijks grijs haar in jonge volwassenen;
- een brede mix op middelbare leeftijd;
- overwegend grijs in de oudste groepen;
- nooit een perfecte één-op-éénrelatie tussen leeftijd en haar.

### 7.5 Sterftemodel

Sterfte wordt als tijd-tot-event gegenereerd. De dagelijkse hazard neemt toe met de actuele leeftijd en wordt vermenigvuldigd door prognostische factoren zoals roken, ernstige baselineziekten en kwetsbaarheid. Een Gompertz-achtige leeftijdscomponent is hiervoor geschikt.

Belangrijke regels:

- grijs haar zelf staat niet in het sterftemodel van de tutorial;
- eventtijden zijn continu en worden daarna op een dag vastgelegd;
- de gekozen follow-upduur kapt events administratief af;
- de persoonstijd wordt uit event- en censoringdatums berekend, nooit uit het aantal gerenderde frames;
- “ooit overlijden” gebruikt een eindige latente overlijdensdatum voor iedereen en geen administratieve censoring;
- de generator moet bij identieke seed en identiek protocol exact reproduceerbaar zijn.

### 7.6 Doodsoorzaak en “waarom gebeurde dit event?”

Ook wanneer de primaire uitkomst all-cause mortality is, kan de motor intern meerdere oorzaaksspecifieke hazards gebruiken:

- cardiovasculair;
- kanker;
- respiratoir;
- overige natuurlijke oorzaken.

De vroegste latente oorzaak bepaalt het event. Daardoor kan het eventpaneel zeggen:

> Gesimuleerde doodsoorzaak: cardiovasculair. Belangrijke risicobijdragen in het model: hoge leeftijd, roken en hypertensie.

De game zegt bewust niet: “Deze persoon stierf door leeftijd.” Een risicobijdrage is geen individueel bewijs van causaliteit. In de tutorial kan de route-instelling bepalen of de doodsoorzaak direct, pas na afloop of helemaal niet zichtbaar is. Deze interne structuur maakt een latere competing-risksroute mogelijk zonder het hele model te vervangen.

---

## 8. Populatiefilter en steekproefvisualisatie

### 8.1 Schaal

Aanbevolen standaard:

- 2.000 synthetische personen in de bronpopulatie;
- alle 2.000 bestaan als echte records;
- 1.000–2.000 eenvoudige avatarvormen kunnen in de populatiescène worden getekend;
- standaard worden 100 personen gevolgd;
- bij grotere onderzoekspopulaties kan de motor alle personen analyseren terwijl het loopveld visueel wordt begrensd of geclusterd.

### 8.2 Toepassing van criteria

Ieder criterium levert per persoon een resultaat met:

- `eligible` of `excluded`;
- reden;
- criteriumvolgorde;
- teller vóór toepassing;
- aantal nieuw uitgesloten;
- teller na toepassing.

Personen die al door een eerder criterium zijn uitgesloten, worden bij latere criteria niet opnieuw geteld. Het eindrapport kan daarnaast tonen hoeveel personen aan ieder criterium voldeden als de criteria onafhankelijk zouden zijn bekeken. Zo wordt duidelijk waarom sequentiële aantallen van de volgorde afhangen.

### 8.3 Spectakel zonder vertraging

De scène gebruikt groepsgewijze golven. Vinkjes en kruisjes verschijnen niet als 2.000 losse trage animaties, maar in korte patronen over het veld. Een criteriumstap duurt ongeveer 2–4 seconden, met de mogelijkheid om door te gaan zodra de kerninformatie zichtbaar is.

### 8.4 Steekproeftrekking

Sampling gebeurt uitsluitend uit de definitief geschikte records. Het randomisatie-algoritme gebruikt een aparte seedstream, zodat een gewijzigde animatie geen andere steekproef veroorzaakt. De animatie representeert de vooraf berekende trekking; zij bepaalt de trekking niet.

---

## 9. Follow-upscène

### 9.1 Schermindeling

Op laptop/desktop:

- boven: compacte vergrendelde protocolsamenvatting en studietijd;
- midden: groot populatieveld met lopende deelnemers en grafstenen;
- rechts of links: live tellers, legenda, groepsfocus en geselecteerde persoon;
- onder: Kaplan-Meierpaneel met risk set en person-time;
- onderrand: pauze en snelheid.

De onderste curve mag circa 25–35% van de hoogte innemen, zodat zowel de populatie als de statistiek gelijktijdig te zien zijn.

### 9.2 Deelnemerweergave

Een avatar hoeft geen gedetailleerd mensfiguur te zijn. Een vlakke, vriendelijke vorm met hoofd, romp, benen en een duidelijke haarzone volstaat. Minimaal zichtbaar:

- exposuregroep via haar en een tweede redundante codering, bijvoorbeeld randvorm of klein symbool;
- huidige toestand: lopend, eventanimatie, overleden of gecensureerd;
- focusstatus via opacity;
- selectie via duidelijke omlijning.

Kleur alleen is niet voldoende. Patronen of symbolen onderscheiden groepen ook bij kleurenblindheid.

### 9.3 Bewegingsmodel

Deelnemers lopen in langzame, pseudo-willekeurige banen. Ze botsen niet hard tegen elkaar en blijven binnen het veld. Beweging is decoratief en heeft geen relatie met lichamelijke activiteit of sterfterisico, tenzij een latere route dit expliciet maakt. Dit wordt in de legenda duidelijk gemaakt om verkeerde inferentie te voorkomen.

### 9.4 Eventanimatie

De death-state machine is:

`walking → alerted → falling → puff → tombstone`.

De totale animatie duurt bij 1× ongeveer 0,8–1,2 seconde. Bij hoge snelheid wordt zij verkort en worden gelijktijdige events netjes gequeued of geclusterd. De statistiek wordt op de ware eventtijd bijgewerkt, onafhankelijk van de lengte van de animatie.

### 9.5 Grafsteeninteractie

Klik of toetsenbordselectie opent een detailkaart met:

- participant-ID;
- exposuregroep en classificatieregel;
- inclusieleeftijd;
- tijd tot event;
- doodsoorzaak als deze zichtbaar mag zijn;
- alle gemeten baselinecovariaten;
- “niet gemeten” bij bewust niet verzamelde kenmerken, zonder de ware waarde te tonen;
- een korte toelichting dat kenmerken van één persoon de groepsassociatie niet bewijzen.

In de nabespreking kan een aparte “achter de schermen”-modus de latente waarden onthullen.

### 9.6 Administratieve censoring

Op de gekozen einddatum verlaten overlevenden niet alsof zij overlijden. Zij stoppen, krijgen een neutraal eindvlaggetje of lopen door een uitgang “einde follow-up”. De KM-curve daalt daar niet. De interface benoemt het aantal administratief gecensureerden.

### 9.7 Geen eindtijd

Bij onbeperkte follow-up blijft de studie lopen totdat het laatste event is opgetreden. Het dashboard toont duidelijk:

- iedereen blijft at risk totdat die overlijdt;
- cumulatief risico nadert uiteindelijk 100%;
- tijd tot overlijden en survivalpatronen kunnen nog wel tussen groepen verschillen;
- snelheid verhogen is toegestaan zonder het protocol te wijzigen.

---

## 10. Live statistiek

### 10.1 Altijd zichtbaar

- huidige studiedag, week en jaar;
- aantal geïncludeerd;
- aantal at risk totaal en per zichtbare groep;
- aantal events totaal en per groep;
- aantal gecensureerd;
- geaccumuleerde persoonstijd in persoonsjaren;
- incidentiedichtheid per 1.000 persoonsjaren;
- overlevingskans op het huidige tijdstip.

### 10.2 Kaplan-Meier

De curve wordt eventgedreven bijgewerkt. Op ieder eventtijdstip wordt de risk set vlak vóór het event gebruikt. Ties worden correct als gezamenlijke stap verwerkt. Censoring verandert de risk set, maar veroorzaakt geen daling.

Aanbevolen curvefuncties:

- 1–4 ruwe curves, afhankelijk van de vooraf gekozen stratificatie;
- aantallen at risk onder de grafiek;
- eventmarkeringen optioneel;
- censoringsmarkeringen aan het einde;
- focusknoppen die lijn en populatie synchroon benadrukken;
- duidelijke x-as in jaren en y-as van 0 tot 1;
- geen automatische afgeknotte y-as die verschillen spectaculairder maakt;
- een toegankelijke tabelweergave naast of onder de grafiek.

### 10.3 Belangrijk statistisch onderscheid

De live lijnen zijn **ongecorrigeerde Kaplan-Meiercurves**. Een gewone Kaplan-Meierschatter kan niet simpelweg “voor leeftijd corrigeren”. Na afloop kan de game modelmatig gestandaardiseerde survivalcurves tonen. Die krijgen een andere titel, stijl en uitleg:

- “Ruwe Kaplan-Meiercurve”;
- “Voor leeftijd gestandaardiseerde overlevingscurve”.

Dit voorkomt een veelvoorkomende maar inhoudelijk belangrijke verwarring.

### 10.4 Primaire effectmaten

Bij een vaste horizon, standaard tien jaar:

- overlevingskans per groep;
- cumulatief risico per groep;
- risicoverschil;
- risicoratio;
- mediane overleving alleen als die binnen follow-up bereikt is;
- hazardratio als secundaire, gevorderde optie.

Het risicoverschil en de risicoratio op een vast tijdstip zijn voor de hoofdles begrijpelijker dan de hazardratio. P-waarden zijn niet de primaire feedback. Onzekerheidsintervallen en toevalsvariatie worden wel zichtbaar gemaakt.

### 10.5 Open cohort in een latere route

Bij instroom over tijd rekent de motor risk sets vanaf de individuele entrydatum en houdt zij person-time correct bij. Tijdens kalenderfollow-up worden live aantallen, events en person-time getoond. De definitieve vergelijking op de as “tijd sinds inclusie” wordt na afloop opgebouwd. Zo worden kalenderdatum en follow-uptijd niet visueel door elkaar gehaald.

---

## 11. Analyse en debrief

### 11.1 Analysevolgorde

De resultaten worden niet als één overvol dashboard getoond, maar als een verhaal:

1. **Wat heb je onderzocht?** — protocol en estimand;
2. **Wie kwam in de studie?** — bronpopulatie, exclusions en sample;
3. **Waren de groepen vergelijkbaar?** — baselineverschillen, vooral leeftijd;
4. **Wat zag je ruw?** — KM en effect op de gekozen horizon;
5. **Wat had je vooraf besloten te corrigeren?** — adjustment set;
6. **Wat verandert na standaardisatie?** — gecorrigeerde schatting en curve;
7. **Hoe werd de wereld werkelijk gegenereerd?** — causale onthulling;
8. **Welke keuzes deden ertoe?** — persoonlijke feedback;
9. **Wat zou je in een volgende studie veranderen?** — reflectie en replay.

### 11.2 Baselinevergelijking

De game toont een compacte Table 1 voor uitsluitend gemeten kenmerken. Voor leeftijd worden gemiddelde, standaarddeviatie, mediaan en bereik vereenvoudigd weergegeven. Een grafische leeftijdsverdeling per exposuregroep is didactisch waarschijnlijk sterker dan alleen een tabel.

### 11.3 Gecorrigeerde analyse

Aanbevolen primaire methode voor de game:

- een vooraf gespecificeerd survivalmodel;
- directe standaardisatie/g-computation naar de totale onderzoekspopulatie;
- gestandaardiseerde risico’s en survivalcurves onder beide exposureclassificaties;
- uncertainty via bootstrap of een snelle analytische benadering, afhankelijk van performance.

De exacte modellering moet statistisch worden gevalideerd. De interface presenteert niet alsof één regressiemodel automatisch een causaal resultaat oplevert. Zij controleert of de gekozen adjustment set de bekende backdoorpaden in de simulatie afdekt en legt uit wanneer meetfout, categorisatie of selectie correctie beperkt.

### 11.4 De ware vergelijking

Omdat de game de data-genererende wereld kent, kan zij na afloop drie niveaus naast elkaar tonen:

| Niveau | Betekenis |
|---|---|
| Geobserveerd ruw | wat de studie zonder correctie vond |
| Geobserveerd volgens protocol gecorrigeerd | wat de vooraf gekozen analyse vond |
| Ware simulatiecontrasten | wat er in deze synthetische wereld zou gebeuren als alleen de exposurestatus werd veranderd |

In het tutorialscenario is het laatste contrast nul. Dit is de krachtigste visualisatie van confounding: dezelfde data kunnen een duidelijke ruwe scheiding laten zien terwijl het ingebouwde causale effect afwezig is.

### 11.5 Replayvergelijking

Na de debrief mag de speler:

- dezelfde seed behouden;
- één of meerdere protocolkeuzes aanpassen;
- opnieuw uitvoeren;
- maximaal twee runs naast elkaar vergelijken.

Vergelijkbare elementen:

- wie werd geïncludeerd;
- groepsgrootten en leeftijdsverdeling;
- aantal events en persoonstijd;
- ruwe curves;
- gecorrigeerde effecten;
- afstand tot de ware simulatieparameter.

---

## 12. Bewuste valkuilen en feedback

| Keuze of val | Wat de speler ziet | Feedback na afloop |
|---|---|---|
| Leeftijd niet meten | sterke scheiding van ruwe curves | belangrijkste backdoorpad kon niet worden beoordeeld of gesloten |
| Leeftijd meten maar niet corrigeren | leeftijdsverschil in Table 1, ruwe analyse blijft | meten is niet hetzelfde als gebruiken in het plan |
| Alleen brede leeftijdscategorieën | effect neemt af maar blijft deels bestaan | residuele confounding door grove categorisatie |
| Onbeperkte follow-up | uiteindelijk is iedereen overleden | “ooit” is geen bruikbare eindhorizon voor cumulatief risico zonder tijdsdimensie |
| Grijsheidsdrempel extreem hoog | zeer kleine blootgestelde groep, grillige curve | categorisatie bepaalt contrast én precisie |
| Grijs en niet-grijs niet als strata gekozen | geen aparte live KM-curves | een gemeten exposure wordt niet automatisch gevisualiseerd |
| Kale personen als niet-grijs | verkeerde exposureclassificatie | niet observeerbaar is niet hetzelfde als niet blootgesteld |
| Kale personen uitsluiten | ander leeftijds-/sekseprofiel | beter meetbaar, maar andere onderzoekspopulatie |
| Geverfd haar als zichtbare kleur | misclassificatie van natuurlijke vergrijzing | operationalisatie wijkt af van de causale exposurevraag |
| Geverfd haar uitsluiten | geselecteerde populatie | oplossen van meetfout kan selectie introduceren |
| Alleen deelnemers gezondheidscheck | mogelijk verrassende of omgekeerde associatie | selectie op een gemeenschappelijk gevolg kan bias veroorzaken |
| Zeer kleine steekproef | toevalsfluctuaties, brede intervallen | afwezig patroon is niet automatisch afwezig effect; sterk patroon is niet automatisch stabiel |
| Zeer veel covariaten corrigeren | instabiel model bij weinig events | datagedreven “alles meenemen” kan precisie en interpretatie schaden |
| Irrelevante variabelen meten | budget op, geen minder bias | kosten en datavolume zijn geen garantie voor validiteit |
| Sterke prognostische factor meten | betere voorspelling, niet per se minder confounding | een uitkomstvoorspeller is niet automatisch een confounder |
| Alleen een proxy voor leeftijd | onvolledige correctie | kwaliteit van de meting bepaalt hoeveel confounding overblijft |
| Alleen hazardratio bekijken | minder intuïtieve conclusie | effectmaat en tijdshorizon bepalen welke vraag wordt beantwoord |

Feedback gebruikt geen moraliserende “fout”-toon. Formulering: “Deze keuze beantwoordt een smallere/andere vraag en had de volgende consequentie.”

---

## 13. Visuele en narratieve stijl

### 13.1 Richting

De stijl mag speels en theatraal zijn, maar niet kinderachtig of macaber. Aanbevolen:

- warme, iets gedempte kleuren;
- duidelijke wetenschappelijke grafiekstijl;
- eenvoudige platte personages;
- grijs haar als visueel motief;
- lichte humor in “plof” en grafstenen;
- serieuze taal rond doodsoorzaken en causaliteit;
- geen realistische lichamen, bloed of schokkende beelden.

### 13.2 Interfacekarakter

De protocolfase voelt als het opzetten van een expeditie of onderzoeksmissie. De simulatiefase voelt als een levend diorama. De analysefase verandert geleidelijk in een onderzoeksnotitie waarin de visuele wereld en de statistiek naast elkaar staan.

### 13.3 Microcopyvoorbeelden

- “Je ziet een verband. Maar heb je ook een oorzaak gevonden?”
- “Niet gemeten betekent: later niet meer terughalen.”
- “Het protocol is vastgelegd. Vanaf nu kijk je wat jouw keuzes opleveren.”
- “Deze deelnemer bereikte het einde van de follow-up zonder waargenomen overlijden.”
- “De ruwe groepen verschilden gemiddeld sterk in leeftijd.”
- “Grijs haar was in deze wereld een klok, geen doodsoorzaak.”

---

## 14. Toegankelijkheid en klasgebruik

Minimale eisen:

- alle keuzes zijn met toetsenbord te bedienen;
- hoverinformatie is ook met focus en klik beschikbaar;
- groepstoewijzing gebruikt kleur plus vorm/patroon/icoon;
- er is een modus met verminderde beweging;
- in reduced-motion worden lopende personen vervangen door rustige statusbeweging en duidelijke eventkaarten;
- animaties kunnen worden gepauzeerd;
- geluid staat standaard uit en is nooit de enige eventmelding;
- grafieken hebben een tekstuele tabelweergave;
- voldoende kleurcontrast en schaalbare tekst;
- een eventlog maakt snelle of gemiste events terugleesbaar;
- docentmodus kan animaties versnellen zonder de onderliggende tijd te veranderen;
- resultaten zijn via een seed reproduceerbaar.

Op mobiel kan de protocolbouwer goed werken, maar de volledige populatie-plus-KM-ervaring wordt primair ontworpen voor laptop, desktop en klasscherm. Op smalle schermen wisselt de gebruiker tussen populatie en curve in plaats van beide te klein naast elkaar te persen.

---

## 15. Technische architectuur

### 15.1 Aanbevolen basis

- React en TypeScript;
- client-side applicatie zonder verplichte backend;
- deterministische pseudo-random generator met benoemde seedstreams;
- één centrale `StudyProtocol` en een expliciete reducer/state machine;
- Canvas voor de grote populatie- en loopanimaties;
- Canvas of een goed toegankelijke chartcomponent voor de KM-curves;
- HTML-panelen voor formulieren, statistiek, details en toegankelijkheid;
- lokaal bewaren van protocol, seed en runresultaat voor replay;
- geen persoonsgegevens of externe medische data.

De applicatie kan later als statische onderwijswebsite worden gepubliceerd. Persistente accounts, een database en docentlogin zijn niet nodig voor de eerste versie.

### 15.2 Voorgestelde modules

```text
src/
  app/
    App.tsx
    studyMachine.ts
    routes.ts
  domain/
    types.ts
    protocol.ts
    variables.ts
    scenarios.ts
  simulation/
    rng.ts
    generatePopulation.ts
    hairModel.ts
    mortalityModel.ts
    measurementModel.ts
    eligibility.ts
    sampling.ts
    eventScheduler.ts
  analysis/
    riskSets.ts
    kaplanMeier.ts
    personTime.ts
    effectMeasures.ts
    standardization.ts
    diagnostics.ts
  scenes/
    IntroScene.tsx
    ProtocolBuilder/
    EligibilityScene/
    SamplingScene/
    FollowUpScene/
    AnalysisScene/
    DebriefScene/
  visualization/
    PopulationCanvas.tsx
    FollowUpCanvas.tsx
    SurvivalChart.tsx
    hitTesting.ts
    animationStates.ts
  content/
    nl.ts
    glossary.ts
    feedbackRules.ts
  accessibility/
    EventLog.tsx
    SurvivalTable.tsx
  tests/
```

De uiteindelijke mapstructuur mag aansluiten op het gekozen projectframework; belangrijk is de scheiding tussen simulatie, analyse, weergave en inhoud.

### 15.3 Kernobjecten

`StudyProtocol`

- scenario en seed;
- doelpopulatie;
- exposuredefinitie;
- uitkomst en horizon;
- geordende criteria;
- steekproefplan;
- meetplan;
- adjustment set;
- stratificatie;
- zichtbaarheid van eventredenen;
- entrymodus;
- protocolversie.

`PersonTruth`

- ware baselinekenmerken;
- ware natuurlijke grijsheid;
- haarverf en kaalheid;
- ziekten en risicofactoren;
- latente oorzaaksspecifieke eventtijden;
- latente overlijdensdatum.

`PersonObserved`

- alleen de volgens het protocol gemeten waarden;
- meetfout en missingness;
- afgeleide exposurecategorie;
- eligibility per criterium;
- samplingstatus;
- entry-, event- en censoringdatum.

`StudyRun`

- bevroren protocol;
- bronpopulatie-ID of afgeleide seed;
- flowcounts;
- geselecteerde cohortrecords;
- chronologische events;
- live/finale analyses;
- persoonlijke feedbackregels;
- replayreferentie.

### 15.4 Eventmotor

De eventmotor werkt met een gesorteerde queue, niet met één sterftekans per animatieframe. Events hebben minimaal:

- studie- of kalenderdag;
- participant-ID;
- eventtype;
- oorzaak;
- status vóór en na het event;
- zichtbaarheid per scenario.

Eventtypen worden voorbereid voor:

- entry;
- exposurechange;
- overlijden per oorzaak;
- loss to follow-up;
- administratieve censoring.

Versie 1 gebruikt vooral overlijden en administratieve censoring. Daardoor kunnen latere routes worden toegevoegd zonder de centrale tijdlijn te herschrijven.

### 15.5 Scheiding van waarheid en observatie

De UI mag nooit direct uit `PersonTruth` lezen tijdens de studie. Zij gebruikt `PersonObserved`. Alleen de debrief krijgt gecontroleerde toegang tot de ware structuur. Dit is een harde architectuurregel en voorkomt dat niet-gemeten informatie per ongeluk op een grafsteen of in Table 1 verschijnt.

### 15.6 Performance

- bronpopulatie genereren vóór de animatie;
- mortaliteitstijden vooraf genereren;
- statische personen in batches tekenen;
- alleen bewegende of veranderde delen opnieuw tekenen waar praktisch;
- eventupdates loskoppelen van render-FPS;
- bij grote samples visueel clusteren, maar statistisch alle personen blijven gebruiken;
- eventueel later een Web Worker voor zeer grote populaties of Monte Carlo-analyses.

---

## 16. Kalibratie en wetenschappelijke kwaliteitscontrole

### 16.1 Kalibratiedoelen

Voor grote synthetische populaties moet gelden:

- grijsheid neemt sterk toe met leeftijd;
- sterfte neemt sterk toe met leeftijd;
- zonder correctie is grijs haar duidelijk geassocieerd met sterfte;
- in de tutorial verdwijnt het grootste deel van die associatie na juiste leeftijdsstandaardisatie;
- de ingebouwde interventie op alleen haarkleur heeft geen effect op sterfte;
- geverfd haar en kaalheid leveren geloofwaardige classificatieproblemen;
- de standaardsteekproef van 100 toont zichtbare toevalsvariatie, maar de tutorialseed is pedagogisch leesbaar;
- verschillende seeds geven niet altijd hetzelfde spectaculaire resultaat;
- extreme protocolkeuzes kunnen kleine of lege groepen opleveren.

### 16.2 Monte Carlo-controle

Voor elke release wordt een grote reeks onzichtbare testruns uitgevoerd. Te controleren:

- gemiddelde ruwe en gecorrigeerde effecten over seeds;
- coverage of ten minste redelijke uncertainty-eigenschappen;
- verdeling van groepsgrootten;
- eventaantallen per horizon;
- frequentie van lege strata;
- mate van residuele confounding bij leeftijdscategorieën;
- impact van selectiecriteria;
- totale rekentijd.

De game mag een demonstratieseed hebben die de kernles goed laat zien, maar de uitkomst mag niet door de animatie worden “gerigged”. De seed en het scenario staan daarom transparant in het eindrapport.

### 16.3 Terminologie

Het Nederlandse hoofdlabel wordt steeds gecombineerd met de gangbare term waar nuttig:

- vertekening door confounding;
- bronpopulatie;
- onderzoekspopulatie;
- risk set / risicoset;
- persoonstijd;
- administratieve censoring;
- ruwe Kaplan-Meiercurve;
- gestandaardiseerde overlevingscurve;
- causaal effect versus observationele associatie.

---

## 17. Testplan

### 17.1 Unit tests simulatie

- identiek protocol + identieke seed geeft identieke populatie en events;
- verschillende seedstreams beïnvloeden niet onbedoeld andere onderdelen;
- alle personen hebben valide leeftijden en eventvolgorden;
- grijs haar heeft in de tutorial geen directe invloed op de overlijdensdatum;
- “ooit overlijden” levert voor iedereen een eindige eventdatum;
- administratieve censoring treedt exact op de gekozen einddag op;
- geen event kan na overlijden of censoring de primaire toestand veranderen.

### 17.2 Unit tests eligibility en sampling

- ieder criterium wordt in de ingestelde volgorde toegepast;
- flowcounts sluiten rekenkundig aan;
- eerder uitgesloten personen worden niet dubbel geteld;
- steekproef bevat alleen geschikte personen;
- sampling is zonder replacement;
- gevraagde N wordt exact gehaald wanneer voldoende eligible personen bestaan.

### 17.3 Unit tests statistiek

- KM-uitkomsten tegen handmatig berekende kleine datasets;
- correcte verwerking van ties;
- censoring laat de curve niet dalen;
- risk sets zijn vlak vóór events correct;
- person-time is exact op basis van dagen;
- incidentierates gebruiken de juiste noemer;
- effectmaten bij lege groepen of nul events geven begrijpelijke statussen;
- gestandaardiseerde analyse gebruikt alleen vooraf gekozen en gemeten variabelen;
- delayed entry-tests worden toegevoegd vóór de open-cohortroute.

### 17.4 Integratietests

- volledig standaardprotocol van intro tot debrief;
- protocol blijft na start immutable;
- focusknoppen veranderen geen data of statistiek;
- grafsteen toont geen niet-gemeten waarden;
- einde follow-up censureert overlevenden;
- replay met dezelfde seed houdt de onderliggende wereld gelijk;
- gewijzigde criteria veranderen eligibility en analyse consequent.

### 17.5 Visuele en toegankelijkheidstests

- 100 deelnemers bij 1×, 4× en 16×;
- meerdere events binnen één gesimuleerde week;
- bronpopulatie van 2.000 zonder merkbare hapering;
- reduced-motionroute;
- toetsenbordnavigatie;
- kleurenblindheidscontrole;
- bruikbaarheid op klasscherm en gemiddelde laptop;
- leesbaarheid van curve en at-risktabel.

### 17.6 Inhoudelijke review

Minimaal één epidemioloog/statisticus controleert:

- DAG en data-genererend model;
- confounder-, proxy-, predictor- en selectierollen;
- KM en standaardisatie;
- interpretatie van hazardratio, risico en person-time;
- feedbackteksten;
- het vermijden van causale claims op individueel niveau.

---

## 18. Bouwfasen

### Fase 0 — Onderwijsspecificatie vastzetten

Deliverables:

- definitieve doelgroep en voorkennis;
- tutorial-DAG;
- lijst met instelbare en verborgen variabelen;
- standaardprotocol;
- gewenste effectmaten;
- eerste feedbackregels;
- acceptatie van de toon rond overlijden.

Exitcriterium: met een papieren voorbeeld kan iemand uitleggen wat de student per scène leert.

### Fase 1 — Technische basis en verticale slice

Deliverables:

- projectbasis;
- state machine;
- seedbare populatie van 100 personen;
- vaste grijs/niet-grijsindeling;
- vaste tienjaarsfollow-up;
- eenvoudige loop-, death- en grafsteenanimatie;
- één groeiende KM-curve per exposuregroep;
- basale live tellers.

Exitcriterium: één hard-coded maar volledige studie kan van start tot eind lopen.

### Fase 2 — Bronpopulatie, criteria en sampling

Deliverables:

- populatie van circa 2.000;
- sequentiële criteriumanimatie;
- flowcounts;
- instelbare criteria;
- reproduceerbare aselecte sample;
- protocolcheck op onmogelijke of zeer kleine groepen.

Exitcriterium: verschillende criteria leiden aantoonbaar tot de juiste onderzoekspopulatie.

### Fase 3 — Volledige protocolbouwer

Deliverables:

- exposuredefinities;
- kaalheid en haarverf;
- follow-upkeuzes inclusief onbeperkt;
- meetbudget en covariaatselectie;
- vooraf gekozen adjustment set;
- stratificatie en groepsfocus;
- vergrendelde protocolkaart.

Exitcriterium: alle inhoudelijke keuzes zijn vóór start te maken en tijdens de run immutable.

### Fase 4 — Statistische analyse en debrief

Deliverables:

- gevalideerde KM en risk sets;
- person-time en incidentierates;
- ruwe risico’s en verschillen/ratio’s;
- Table 1;
- vooraf gespecificeerde standaardisatie;
- ware simulatiecontrasten;
- persoonlijke feedbackregels;
- replay met dezelfde seed.

Exitcriterium: de standaardroute demonstreert aantoonbaar het verschil tussen ruwe associatie en nul causaal effect.

### Fase 5 — Polish, toegankelijkheid en onderwijsgebruik

Deliverables:

- definitieve visuele stijl en microcopy;
- reduced motion;
- toetsenbordbediening;
- eventlog en toegankelijke curvetabel;
- performance-optimalisatie;
- docentversnelling;
- introductie en woordenlijst;
- inhoudelijke review en Monte Carlo-kalibratie.

Exitcriterium: bruikbaar in een onderwijssetting zonder mondelinge technische instructie.

### Fase 6 — Latere modules

Voorgestelde volgorde:

1. open cohort met delayed entry;
2. competing risks;
3. veranderende exposure;
4. loss to follow-up en missing data;
5. scenario-editor voor docenten.

Elke module krijgt een eigen route en leerdoelen. De basisroute blijft compact en begrijpelijk.

---

## 19. Acceptatiecriteria voor versie 1

Versie 1 is inhoudelijk gereed wanneer:

1. de speler een volledige studie kan ontwerpen, vastleggen, uitvoeren en nabespreken;
2. de bronpopulatie groot en levend aanvoelt;
3. elk exclusiecriterium zichtbaar en correct aantallen verwijdert;
4. de steekproef aselect, exact en reproduceerbaar is;
5. standaard 100 deelnemers gedurende tien jaar kunnen worden gevolgd op één week per seconde;
6. events op dagresolutie op het juiste moment verschijnen;
7. overlijden, grafsteen, exposure-icoon en detailkaart betrouwbaar werken;
8. alleen gemeten kenmerken tijdens de studie zichtbaar zijn;
9. de KM-curves exact overeenkomen met de gesimuleerde events;
10. focus op groepen niets aan de analyse verandert;
11. censoring correct en visueel anders dan overlijden wordt weergegeven;
12. ruwe KM en gecorrigeerde gestandaardiseerde curves duidelijk van elkaar worden onderscheiden;
13. het standaardscenario een duidelijke ruwe associatie en een nul causaal effect laat zien;
14. debrieffeedback verwijst naar de werkelijk gemaakte keuzes;
15. een replay met dezelfde seed een eerlijke ontwerpvergelijking mogelijk maakt;
16. de game met toetsenbord en reduced motion te gebruiken is;
17. alle kernberekeningen geautomatiseerd getest zijn;
18. een epidemiologische inhoudsreview is afgerond.

---

## 20. Aanbevolen standaardinstellingen

| Onderdeel | Standaard |
|---|---|
| Scenario | Tutorial: leeftijd als dominante confounder |
| Bronpopulatie | 2.000 personen |
| Leeftijd | 40–85 jaar |
| Exposure | ≥50% natuurlijk grijs versus <50% |
| Kaalheid | aparte status; niet automatisch als niet-grijs |
| Haarverf | meten en classificeren op natuurlijke kleur indien bekend |
| Uitkomst | overlijden door alle oorzaken |
| Follow-up | 10 jaar |
| Tijdresolutie | 1 dag |
| Speelsnelheid | 1 week per seconde, 1× standaard |
| Sample | simple random sample, N=100 |
| Gemeten covariaten | leeftijd, sekse, roken en enkele door speler gekozen kenmerken |
| Primaire live stratificatie | grijs versus niet-grijs |
| Live curve | ruwe KM |
| Primair effect | 10-jaarsrisicoverschil en risicoratio |
| Gecorrigeerd resultaat | direct gestandaardiseerd over leeftijd, indien vooraf gekozen |
| Causaal effect grijs haar | 0 |
| Geluid | uit |
| Eventreden | oorzaak zichtbaar; modelbijdragen optioneel |
| Protocol na start | volledig vergrendeld, behalve displaybediening |

---

## 21. Beslissingen vóór de daadwerkelijke bouw

De volgende punten hoeven het masterplan niet te blokkeren, maar moeten vóór of tijdens fase 0 worden bevestigd:

1. primaire doelgroep: bachelor, master, artsen in opleiding of gemengd;
2. gewenste voertaal: volledig Nederlands of Nederlandse interface met Engelse epidemiologische termen;
3. gewenste speelduur in een les: circa 10, 20 of 30 minuten;
4. hoeveel statistische modellering studenten al kennen;
5. of het meetbudget in de tutorial hard of alleen adviserend is;
6. of doodsoorzaken tijdens de run zichtbaar zijn of pas na afloop;
7. of de tutorial altijd een vaste pedagogische seed gebruikt;
8. of resultaten geëxporteerd moeten kunnen worden als afbeelding/rapport;
9. of de eerste release uitsluitend lokaal blijft of als deelbare onderwijswebsite wordt gepubliceerd.

Aanbevolen startpunt: Nederlandstalige bachelor/masterinterface, tutorial van 15–20 minuten, vaste leesbare seed, hard meetbudget, directe doodsoorzaak maar geen volledige latente risicobijdragen tijdens de run, en een later publiceerbare browserapp zonder login.

---

## 22. Samenvattende productbeslissing

De kern van de game is niet alleen de grappige death-animatie of een groeiende curve. Het centrale ontwerpprincipe is dat de speler eerst een **onherroepelijk onderzoeksprotocol** bouwt en daarna moet leven met wat dat protocol zichtbaar, meetbaar en analyseerbaar maakt.

De sterkste eerste versie bestaat daarom uit:

- één uitstekend gekalibreerde causale wereld;
- een grote, visueel overtuigende bronpopulatie;
- transparante sequentiële exclusie;
- reproduceerbare sampling;
- een relatief trage maar versnelbare levende follow-up;
- statistiek die exact meeloopt met events;
- een scherpe scheiding tussen ruwe KM en gecorrigeerde survival;
- een persoonlijke debrief die laat zien hoe leeftijd de schijnrelatie heeft gemaakt;
- replay met dezelfde onderliggende wereld.

Wanneer deze verticale ervaring inhoudelijk en visueel klopt, kunnen competing risks, instroom over tijd en veranderende exposures als zelfstandige nieuwe verhalen worden toegevoegd zonder de hoofdles te vertroebelen.

---

## 23. Implementatiestatus — 22 juli 2026

De verticale tutorial omvat nu de technische basis, de volledige
protocolbouwer en de statistische analyse/debrief uit dit plan. De huidige
implementatie bevat:

- een vaste, reproduceerbare causale wereld en aselecte steekproef;
- sequentiële exclusie, populatiefunnel en protocolafhankelijke flowcounts;
- interactieve exposure-, follow-up-, exclusie-, meet- en correctiekeuzes;
- live follow-up met events, persoonstijd en ruwe Kaplan-Meiercurves;
- Table 1 die uitsluitend vooraf gemeten kenmerken toont;
- ruwe risico’s en effectmaten met 95%-betrouwbaarheidsintervallen;
- vooraf gespecificeerde modelstandaardisatie met reproduceerbare bootstrapintervallen;
- apart gelabelde modelgestandaardiseerde survivalcurves;
- debrief over leeftijd als confounder;
- replay en vergelijking van twee protocollen in dezelfde onderliggende wereld;
- geautomatiseerde tests van de centrale simulatie- en analysefuncties.

Fase 5 is nu eveneens geïmplementeerd. De basisroute bevat expliciete
leerdoelen, een begrippenlijst, rustige modus, docentversnelling,
toetsenbordbediening, toegankelijke grafiektabellen, persoonlijke feedback en
een geautomatiseerde Monte Carlo-kalibratie. De inhoudelijke keuzes en bekende
grenzen zijn vastgelegd in `CONTENT_REVIEW.md`.

Fase 6 bevat een zelfstandige route op `/open-cohort`. Deze module
bevat een eigen protocolbouwer, reproduceerbare entrydatums, live instroom,
kalender-risk sets, entrybegrensde person-time, administratieve censoring,
correcte en naïeve tijdrekeningen, delayed-entry Kaplan-Meiercurves en een
nabespreking van kalendertijd versus tijd sinds inclusie. Handberekende kleine
datasets en de volledige route worden geautomatiseerd getest.

De tweede zelfstandige Fase 6-route staat op `/competing-risks`. Studenten
leggen daar het doelevent, de follow-up, steekproefgrootte en estimator vooraf
vast. De live simulatie onderscheidt target events, competing events en
administratieve censoring. De analyse zet de correcte cumulatieve incidentie
volgens Aalen–Johansen naast de naïve `1 − Kaplan-Meier`-transformatie,
toont de volledige oorzaaksspecifieke kansbalans en kan ruwe curves per
haargroep tonen. Handberekende kleine datasets en de volledige route worden
geautomatiseerd getest.

De derde zelfstandige Fase 6-route staat op `/time-varying-exposure`. Daar
kiezen studenten een grijsheidsdrempel, meetinterval en analyseregel voordat de
follow-up begint. De live route onderscheidt biologische vergrijzing van de
eerstvolgende geregistreerde meting en verdeelt persoonstijd volgens het
vastgelegde protocol. De analyse vergelijkt time-updated, baseline-fixed en
ooit-blootgesteld op exact dezelfde levenslopen, met een individuele tijdaudit
die immortal-time bias zichtbaar maakt. Handberekende persoonstijdsdelingen en
de volledige route worden geautomatiseerd getest.

Daarmee zijn de drie oorspronkelijk voorziene zelfstandige Fase 6-verhalen
gebouwd zonder de basisles over confounding te vermengen.
