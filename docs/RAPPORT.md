# Kristiansand – visuell og teknisk kontroll

Lokal arbeidskopi fra 6bab024. [Åpne spillet](../index.html) eller [sammenlign før og etter](sammenlign.html). Ingen publisering. Det opprinnelige prosjektet og dets skylagring er adskilt fra denne utgaven.

## Historien

Alle spillbare bord, innsatsbeløp, utbetalinger fra bordspill, kortmotoren, hjulstyringen og tilhørende brukergrensesnitt er fjernet. Åpningssekvensen, rykter, meldinger, avis, varme og oppdragstekster er oppdatert. Vanlige kjøp og oppdragsbelønninger i spillet er beholdt.

I det sjuende oppdraget leser du havnejournalen til venstre og finner avgangslisten til høyre. Vera har et bilde som motsier Lacroix. Konfronter ham innerst til høyre. Det er tre interaksjoner i fast rekkefølge. Den nye testen sjekker også at de tre tidligere spillmotorene og begge overleggene er borte.

## Visuelle endringer

| Område | Hva som er endret | Hva bildene viser |
|---|---|---|
| Fasader | Vindusfag begynner ved hvert hjørne. Etasjer fordeles over tilgjengelig vegghøyde. Nye karmlister, bredder og offwhite-toner. Eksplisitte bygningsfarger har forrang. | Jevnere avslutninger. Repeterende vinduer og store, flate butikkpartier er fortsatt synlige. |
| Fortau | Ytterkanten trekkes inn ved fasader. Bredden prøves langs tre snitt per segment. Fotgjengere søker ledig plass mot veikanten når ganglinjen havner i bygg. | Færre biter inne i hus. Restfeil i trange passasjer. |
| Vegetasjon | Stammer får feste under bakken. Høyde og bredde varierer. Mykere normaler, busker og ekstra løv nær kamera. Detaljene avtar mellom 80 og 140 m. | Klart rundere kroner i parken. Silhuettene er fremdeles geometriske. |
| Havna | To bevegelige bølgeskalaer på middels og høy, én på lav. Mørkere sjø, mindre hvite høylys. Pullerter og fendere langs deler av Fiskebrygga. | Bølgene synes ved Kilden og Bystranda. Refleksjonen bygger på miljøkart og gir ikke en presis speiling av bygningene. |
| Lys | Lavere solintensitet, justert himmel, kortere vinterdag og additive lysfelt ved gatelykter. Stolper starter på bakken. | Gatebildet er mindre utbrent. Kveldsbildet av parken viser fortsatt svært mørke trær og stier. Lysfeltene er en tilnærming uten fysisk lysspredning på fasadene. |

Førbildene ble tatt etter at spillmekanismene var fjernet og før grafikkendringene. De sju parene bruker de samme innstillingene i [kameratesten](../tests/vinkler.py). Trafikk, fotgjengere og tilfeldige detaljer kan variere. Den bredere skjermtesten følger spilleren og kan vise en annen retning enn stedsnavnet antyder. Bruk de låste vinklene ved visuell sammenligning.

## Feil som ble oppdaget underveis

- En variabel for plassering av trehus ble lest utenfor funksjonsblokken. Den hentes nå direkte fra grunnflaten.
- Tomt detaljlag for løvverk ga svart hovedmeny. Laget holdes skjult til det finnes trær i nærheten.
- Mørke, kullsvarte felt på Markens skyldtes en fargebuffer med null lengde. Bufferen reserveres nå før antall synlige trekroner settes.
- Underveisversjonen med samtlige løvdetaljer synlige ga 813 137 trekanter på Torvet i stor datamaskinvisning. Avstandsbegrensningen reduserte dette. Tall fra enkeltruter påvirkes av skyggene og antall figurer.

## Gjenstående arbeid

1. Det er fortsatt punkter på ganglinjer inne i hus. Ruten kan skifte brått ved trange hjørner. Kontrollen av tegnede biter tester midtpunkter, ikke hele polygonet.
2. Grunnflater med overlapp over 1 m² er registrert i [byen](overlapp-city.json) og [på Flekkerøya](overlapp-flekk.json). 23 par i byen og ett på øya. Størst er 41,76 m² ved x 808,6 og z 6869,8. Dette er kandidater, ikke bekreftede feil i hver modell. Overlapp kan ha en arkitektonisk forklaring. Ingen bygninger ble slettet.
3. Bystranda har for rett vannkant og mangler våt sand. På Odderøya mangler bergdetaljer, stedegen vegetasjon og en troverdig horisont. Trærne er stiliserte varianter, ikke artsbestemte modeller.
4. Tak, balkonger, takrenner, inngangsdører, butikkdybde, brostein og gategjenstander er ikke kontrollert adresse for adresse. Flere sjøhustak blir for mørke. Vegetasjonen trenger mer variasjon i gress og blomster.
5. Ingen fullstendig kontroll av flimring i bevegelse, hull i hvert veikryss, markeringer, alle skilt, overganger mellom detaljnivåer eller lyskilder i hver årstid. Gangfeltprøven tester kontakt med kjørebanen, ikke begge ender mot fortau. Flekkerøya er kontrollert for overlapp, ikke visuelt gjennomspilt.
6. Safari og fysisk iPhone er ikke testet. Et mobilformat i Chromium kan vise plassproblemer, men måler ikke ytelsen på en telefon.

[Kilder, programmer og lisenser](KILDER.md) · [Modellkontroll](modeller.json)

## Kontroll av den leverte filen

Bygget er lokalt og inneholder Three.js. Testfil og index.html er identiske. [Førkontrollen](for/rapport.json) og [sluttkontrollen](kontroll/rapport.json) viser null registrerte feil i 1440 × 900, 1100 × 750, 393 × 852 og 430 × 932. Testen filtrerer bort enkelte drivermeldinger om lesing av skjermbuffer. Den oppdager ikke visuelle feil som svarte trekroner.

| Visning og sted | Tegnekall før → etter | Trekanter før → etter |
|---|---:|---:|
| 1440, Torvet | 859 → 839 | 606 367 → 601 368 |
| 1440, Markens | 1 255 → 1 252 | 628 203 → 613 448 |
| 1440, Odderøya | 88 → 86 | 290 634 → 278 795 |
| 393, Torvet | 326 → 325 | 341 276 → 320 427 |
| 393, Markens | 556 → 499 | 383 963 → 366 141 |
| 393, Odderøya | 37 → 46 | 148 594 → 174 218 |

Mobilutsnittet på Odderøya kostet omtrent 17 % flere trekanter. Dette er enkeltbilder med varierende antall personer, trafikk og skyggeoppdateringer. De gir ikke grunnlag for å hevde en generell ytelsesgevinst. Markens er fortsatt den mest krevende av disse tre scenene målt i tegnekall.

Automatisk gjennomspilling kom til FERDIG etter 30 sekunder og besøkte alle tre arkivstegene. Testen flytter spilleren direkte til delmål og hopper over enkelte aktiviteter, så den bekrefter progresjon og dialogflyt, ikke en full manuell gjennomspilling. [Logg](gjennomspilling.txt).

På mobil opptar karakteren mye av bildet i leiligheten og arkivet. Standardvinkelen ved Fiskebrygga viser en gate. Bruk den låste havnevinkelen i sammenligningen for å se bryggekanten.

### Målinger av geometri

[Geometritesten](geometri.txt) og [CSP-kontrollen](csp.txt) besto. Figurene ble lastet under begrensningene i testen.

- Ingen av 28 841 midtpunkter på tegnede fortausbiter lå inne i hus. Den rå linjen før tilpasning hadde 593 treff av 27 882. Etter justering av fotgjengernes rute har den separate ganglinjetesten 489 treff av 27 902. Disse prøvene bruker litt ulike målepunkter.
- Ingen feil i plasseringsprøven for 1 589 stammer, 538 lyktestolper eller 41 holdeplasser. 33 har leskur. Alle 168 kontrollerte gangfeltlinjer har minst ett prøvepunkt i kjørebanen.
- 244 266 terrengtrekanter hadde høyst 19 cm avvik i testpunktet. Ingen av 1 828 kontrollerte grunnmurer avvek over 30 cm fra laveste veggpunkt. At én vegg har god kontakt, garanterer ikke at alle hjørner har det.
- Blender leste de fire hovedmodellene uten ugyldige koordinater. Domkirken og Kilden bruker fremdeles de opprinnelige håndmodellene.

### Bildetid på Mac

[Synlig Google Chrome på Apple M4 via ANGLE Metal](vindu.json) ga 60,0 FPS ved både Torvet og Odderøytoppen, med høy profil, pikselforhold 1 og vindu 1100 × 750. Medianen var 16,7 ms, og 95 prosent av bildene tok høyst 17,6 ms begge steder. Målingen omfatter henholdsvis 330 og 331 bilder med stillestående spiller, etter tre sekunders oppvarming. Den måler ikke kjøring, lengre økter eller full Retina-oppløsning.

[Skjermløs Chromium](bildetid.json) ga henholdsvis 5,18 og 5,21 FPS ved pikselforhold 0,75. Driveren ble ikke registrert i den første målingen. Årsaken til forskjellen er ikke fastslått. Bruk den synlige testen for sammenligning på denne Macen. Kjør den separat med `python3 tests/bildetid.py --vindu`.
