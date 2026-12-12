# Kvalitetsrevisjon – Operasjon Lumière (fase 1)

Dato: 11.12.2026. Versjon: commit `6ea04d9` (lyd og bilkjøring).
Skjermbilder: `docs/screenshots/before/` (lages med `python3 tests/audit.py docs/screenshots/before`).
Tall per sted: `docs/screenshots/before/rapport.json`.

## Hvordan det ble testet

- `tests/csp_check.py`: figurene laster under artifact-reglene (`AV.ready = True`).
- `tests/playthrough.py`: alle 7 oppdrag til og med poker, `FERDIG` på 79 s, ingen sidefeil.
- `tests/audit.py` (ny): 13 steder (dag og natt) i fire skjermstørrelser:
  - 1440×900 og 1100×750 (Mac);
  - 393×852 og 430×932 (iPhone, mobil brukeragent, berøring).
  
  Den tar også bilder av pause, kart, leilighet og kasino. Konsollen ble logget, og det var 0 feil og 0 advarsler i alle størrelser.
- Lekkasjetest: fem steder ble besøkt fire ganger. Teller for geometri, teksturer, objekter og JS-minne ble registrert.
- Bildefrekvens på ekte GPU, i den innebygde nettleseren på M4 (fra forrige runde): stabilt 60 FPS, verste bilde 17–18 ms. Med middels grafikk: 219 tegnekall og 466 000 trekanter.
- I hodeløs Chromium (programvare-GPU, høy grafikk) var det 50–708 tegnekall per sted, flest i Markens gate (708) og ved kasinoet (635). Tidstall fra hodeløs modus er ikke pålitelige og er ikke brukt.

## Feil (skal rettes i fase 2)

| # | Alvor | Feil | Årsak | Tiltak |
|---|---|---|---|---|
| F1 | Høy | Minnelekkasje på grafikkortet. Teksturer: 205 → 451 etter fire runder, mens bare 91 er i bruk. Over tid kan det gi krasj eller treghet på iPhone. | `Avatar.dispose()` fjerner bare figuren fra scenen. Skjelettets beintekstur (lages av three.js for hver figur), de klonede materialene og animasjonsmikseren frigis aldri når fotgjengere og oppdragsfigurer forsvinner. | Frigi beintekstur, materialer og mikser i `dispose()`. |
| F2 | Middels | Møtet på «Bystranda» (oppdrag 6) skjer ved en husvegg ca. 120 m fra stranda. | `P.strand = spotNear(470, -40)`, men strandflaten i OSM ligger ved x 558–664, z −9–71. | Flytt punktet til strandflaten. |
| F3 | Middels | Butikkvinduene lyser helt hvitt og flatt om natta (se `mac-natt-havn.jpg`). | Lystesturen fyller hele glassflaten med én lys farge på full styrke. | Tegn et enkelt interiør (hyller, taklys, varm gradient) i lystesturen og senk styrken. |
| F4 | Lav | Hovedmenyen på iPhone er tungt å lese: hvit tekst rett over en lys og travel by. | Ingen mørk bakgrunn bak tekstblokken på smale skjermer. | Mørk gradient bak menyen på smal skjerm. |
| F6 | Høy | Pokerfinalen kunne krasje tilfeldig («reading '0'»), funnet da playthrough ble kjørt flere ganger. | `best()` fjernet alltid 2 kort. På flopen har motstanderen bare 5 kort, så den vurderte 3 kort, og tress ga krasj. Hendene på 6 kort ble også vurdert feil. | Velg alltid de beste 5 av 5, 6 eller 7 kort. Kontrollert mot full gjennomgang på 60 000 tilfeldige hender, 0 avvik. |
| F5 | Lav | «Fortsett» starter alltid oppdraget på nytt hjemme, selv om posisjonen lagres. | `startGame` bruker `HOME.door` i stedet for `s.x/s.z`. | Beholdes. Det er en bevisst og trygg løsning, fordi et oppdrag ikke kan gjenopptas midt i et steg. Lagret posisjon brukes ikke. Endres ikke uten avtale, fordi det berører lagrede spill. |

Ikke gjenskapt:
- Den mørke svevende boksen på en fasade fra forrige runde dukket ikke opp på de 13 stedene. MÅ VERIFISERES ved videre spilling.
- Den mørke «pytten» på Torvet er et vannspeil fra OSM-dataene, tegnet flatt med mørk kant. Om den finnes slik i virkeligheten MÅ VERIFISERES.

## Svakheter i grafikk og innhold (senere faser, ikke feil)

1. **Flat verden.** Alt står på `GROUND = 1.0`. Odderøya, Baneheia og Tangen er flate. Hører til fase 3 (terreng).
2. **Landemerker er vanlige OSM-blokker**, bortsett fra Domkirken:
   - Kilden og Kunstsilo er hvite kasser (`mac-kilden.jpg`, `mac-kunstsilo.jpg`).
   - Christiansholm er en lav, rektangulær bygning uten rundt tårn.
   - Odderøya fyr synes ikke.
   
   Hører til fase 4.
3. **Fasader:**
   - Posebyen-regelen (`cz < -230 && h < 10` gir tre) treffer dårlig. Hjemmet «i Posebyen» står ved en pusset bygård (`mac-posebyen.jpg`).
   - Alle hus av samme type har samme vindusmønster, og om natta lyser de samme vinduene i hvert hus.
   
   Hører til fase 4 og 5.
4. **Lys om natta:** gatelyktene lyser ikke opp bakken, så gatene blir svarte (`mac-natt-sentrum.jpg`). Hører til fase 5.
5. **Vann:** én blank flate med normalkart, uten skum mot kai og uten refleksjon. Hører til fase 5.
6. **Figurer:** fotgjengergrupper ser ofte like ut (samme kvinnemodell med gule bukser), fordi klærne til kvinnemodellen ikke kan farges. Hører til fase 5, og utskifting av figurmodeller krever godkjenning.
7. **Torvet:** brosteinen gir moiré på avstand. Hører til fase 5 (mipmaps og anisotropi på bakketeksturen).
8. **Kasinoet** settes på det største bygget nær Fiskebrygga, uten tilknytning til et bestemt sted. Hører til fase 6.
9. **Ingen FPS-måler eller utviklermeny** i spillet. Hører til fase 7.
10. **Tegnekall:** opptil 700 på høy grafikk i tette gater. Bør ned med instansiering og LOD. Hører til fase 7.

## Det som fungerer bra

- Alle 7 oppdrag kan fullføres. Poker-krasjet fra forrige runde er rettet.
- Ingen konsollfeil i noen skjermstørrelse.
- HUD, joystick, E-knapp, LØP/BREMS og fartsmåler overlapper ikke på 393 og 430 px bredde.
- Pausemenyen og det store kartet er lesbare på iPhone.
- Lyd og bilkjøring fra forrige runde virker. JS-minnet holder seg på 77 MB.

## Plan for fase 2

1. F1: frigi figurressurser i `Avatar.dispose()` (actors.js), og kjør lekkasjetesten igjen.
2. F2: flytt Bystranda-punktet (story.js).
3. F3: nytt nattbilde for butikkvinduer (engine.js).
4. F4: mørk gradient bak menyen på smal skjerm (page.html).
5. Bygg, kjør `csp_check.py`, `playthrough.py` og `audit.py` (etter-bilder i `docs/screenshots/after/`), og commit og push.

Fase 3 (terreng) starter med en undersøkelse av Kartverkets høydedata og et forslag til format. Kartformatet og `city.json` endres ikke før Mikkel har godkjent det.

## Resultat fase 2

Rettet: F1, F2, F3, F4 og F6. F5 er beholdt med vilje.

- F1, lekkasjetest over ti runder:
  - før: teksturer 205 → 451, og stigende;
  - etter: teksturer 102 → 130 og stabile, geometri stabil på 677, JS-minnet 77 MB.
- F6: playthrough kjørt åtte ganger, alle endte med FERDIG og ingen sidefeil. Én kjøring nådde testens tidsgrense på cirka 100 s uten feil.
- `csp_check.py`: `AV.ready = True`.
- `audit.py`: 0 konsollfeil i alle fire skjermstørrelser. Etter-bilder ligger i `docs/screenshots/after/`.

## Runde 3, fase A: Kilden, ny Domkirke og Fiskebrygga (plan)

Oppdrag: `docs/OPPDRAG_RUNDE3.md`, del 1 og fase A. Ett bygg per commit.

1. **Kilden.**
   - Blender-skript `tools/blender/kilden.py`. Omriss fra OSM way 273362400. Vestsiden (93 m) vender mot vannet.
   - Svart hovedvolum, glassfoajé mot sjøen, og en buet eikeflate med bordtekstur laget i kode som henger ut fra takkanten.
   - Glasset lyser om natta.
2. **Domkirken på nytt i Blender.**
   - Grå tegl, skifertak og kobberspir.
   - Mål: 70 × 39 m, tårn 70 m, toppen av tårnmuren på kote 38.
   - Dagens kodemodell i `landmarks.js` blir reserveblokk.
3. **Fiskebrygga.**
   - Modulhus av tre (saltak, panel, store vinduer, uteservering) plassert etter OSM-omrissene på begge sider av Gravane.
   - Bryggegolv i tre og broer.
   - Parodinavn på restaurantene.

For hvert bygg:
- research med kilder i `docs/LANDMARKS.md`;
- bilder fra flere vinkler, dag og natt;
- `csp_check.py`, `playthrough.py` og lekkasjetest;
- bygg av `index.html`, commit og push.

Til slutt i fasen:
- `audit.py` (før: `docs/screenshots/runde3-A-for/`, etter: `runde3-A-etter/`);
- egen spilling på Mac- og iPhone-størrelse.

### Resultat fase A (runde 3)

| Bygg | Commit | Fil | Tester |
|---|---|---|---|
| Kilden | `d403eaf` | `kilden.glb` 77 KB | csp `AV.ready = True`, playthrough 2/2 FERDIG (176 s, 105 s) |
| Domkirken | `ddc3f6a` | `domkirken.glb` 115 KB, med kodemodellen som reserve | csp True, playthrough 2/2 FERDIG (103 s og én til) |
| Fiskebrygga | `c09c3e9` | laget i kode (6 omriss, uteservering, bryggekant, broer) | csp True, playthrough FERDIG (52 s) |

- `audit.py` før (`docs/screenshots/runde3-A-for/`) og etter (`runde3-A-etter/`): 0 feil i alle fire størrelser.
- Tegnekall og trekanter med alle landemerkene: cirka 180–420 kall og 0,49–0,61 mill. trekanter, avhengig av utsikten. Ytelsen på iPhone er ikke målt på en ekte telefon (MÅ VERIFISERES av Mikkel).

## Grafikkrunden, del 1 (feil)

### 1.1 Busstopp
- Før: bare 7 av 41 holdeplasser ble bygget, fordi stolpen ofte havnet i kjørebanen. Der `sd < 0` ble skuret bygget inn i veien.
- Etter: 41 av 41 er bygget, og 33 har skur (de andre står ved for smalt fortau, under 2,2 m, eller nær hus).
  - Skuret står alltid på fortauet og bort fra veien, med gul linje på kantsteinen.
  - Alle hjørner er sjekket mot kjørebane og hus.
- Test: `tests/geo_check.py` gir `feil: 0`.

### 1.2 Fortau under hus
- Før: 2,13 % av fortaupunktene (sampling hver 2. m) lå inne i hus.
- Tiltak:
  - `tools/city.py` flytter midtlinjen på 59 gater mot midten mellom fasadene. Forskyvningen er én fast verdi per gate (median, maks 2,5 m), med myk overgang over 18 m inn mot kryss. Endepunkter som deles med andre veier står fast. Bredder og fortau regnes på nytt etterpå.
  - Fortauet tegnes i biter på 2 m, og biter inne i hus tegnes ikke (`walkStrip` i `engine.js`).
- Etter: 0,14 % av de tegnede fortausbitene ligger inne i hus (målet var under 1 %).
- Kjent rest: gående følger fortsatt midten av det beregnede fortauet. Ved de få stedene der fortauet er kuttet, kan de gå tett inntil en vegg.

### 1.3 Fontener (ferdig)
- Seks fontener fra OSM (`amenity=fountain`) blir nå eksportert av `tools/city.py` som poi med `k: 'fountain'`. Spillet leser dem derfra.
- Den mørke «pytten» på Torvet var fontenebassenget, som ble tegnet som sjøvann. Nå er det en kumme i granitt med vannflate, søyle, to skåler og vannstråler (partikler). Nupen-fontenene er forenklede krukker. Plasking lyder nær fontenene.
- Wergeland-statuen står på sokkel i Wergelandsparken.
- Strålene vises bare innenfor 140 m fra kameraet. Lav grafikk har maks 500 dråper per fontene.

### 1.4 Skøytebane og vinter (ferdig)
- Ny innstilling Årstid (Sommer/Vinter) i menyen, lagret i `lk-season` (ikke i lagringen). Sommer er standard, og da er ingenting endret.
- Vinter gir:
  - isbanen «Kompis» (44 × 22,5 m) med vant, port og fire lysmaster (15–22);
  - skøyteutleie (50 kr) og seks skøyteløpere (tre på lav grafikk);
  - snø på tak, bakke og trær, snøfall rundt kameraet;
  - julelys over Markens og pust som damp.
- Spilleren kan leie skøyter og gli: farten bygger seg opp og avtar sakte, og vantet spretter deg tilbake. Uten skøyter er isen glatt og du går sakte. Vantet stopper deg utenfor porten.
- Testet med skript: leie, vant, fart og gliing.
- Kjent rest: himmel og sollys følger fortsatt sommertidene. Det er ikke mørkt kl. 16 om vinteren ennå.

### 1.5 Terreng (grenen `terreng`)
- Høydedata: Kartverket DTM, hentet med `tools/terrain.py` til `data/terrain.png` (188 KB, høyde i cm i R·256+G) og `data/terrain.json`. Høydemodellen har 4 m ruter. Spillet bruker et trekantnett (TIN) med noder hver 8. meter.
- Slik det virker:
  - Alt bygges flatt som før, og shaderen løfter hvert punkt med `terrD(x, z)`. Dermed følger figurer, biler, skygger, lykter og trær bakken uten at spillogikken er endret.
  - Hus står på laveste bakke langs veggene (`TERR.anchor`), og bruer går rett mellom endene (`TERR.comp`). Landemerkene flyttes som én blokk.
  - Kameraet løftes med bakken under spilleren og holdes over terrenget.
  - Bakkelagene deles langs terrengtrekantene: ruter helt inne i en flate blir firkanter (32 m der bakken er flat), og bare kantene klippes. Et usynlig bunnlag 2 m under skriver dybde, så bakketopper skjuler det som ligger bak.
  - Inne i hjemmet og kasinoet er terrenget av.
- Høyder: Odderøytoppen 91,8 m, Torvet 8,4 m. Nord i kartet stiger det mot cirka 18 m. Kartet slutter før selve Baneheia.
- Test (`tests/geo_check.py`): Toppen er 91,79 m (krav ≥ 85). Bakke, vei, fortau og oppmerking: 243 922 trekanter er målt, 0 avviker over 0,3 m, og største avvik er 0,19 m. Bygg: 1828, 0 svever og 0 under bakken.
- Kostnad: scenen har 678k trekanter, mot 442k før. Audit viser cirka 50 % flere trekanter tegnet per bilde. Eksempel iPhone Torvet: 594k mot 439k. Draw calls er omtrent uendret. Dette må prøves på ekte iPhone før grenen slås sammen.
- Kreditering i spillet: «Høydedata © Kartverket».

### Ytelse etter terrenget (Odderøya hakket)
- Bakkelagene er delt i ruter på 200 m, så ruter utenfor bildet hoppes over. Synsfelt-sjekken tar hensyn til terrengløftet (`Frustum.intersectsObject`), og terrenghøyden regnes én gang per hjørne i stedet for to.
- Audit, trekanter tegnet (iPhone): Odderøya 469k → 209k, Torvet 594k → 382k (før terrenget: 439k). Draw calls øker med cirka 100 på grunn av rutene.

### 3.1 Lys og bildebehandling (src/post.js)
- Miljøkart fra himmelen (kubekart, 128 px på middels og 256 px på høy; PMREM kolliderer med Phong-materialene i r128). Lages på nytt hver halvtime i spillet. Vinduer (maske laget fra fasadeteksturen), glassbygg, butikkvinduer, vann og billakk speiler himmelen.
- Høy grafikk: renderkjede med MSAA, egen enkel bloom (halv oppløsning, to uskarpe runder; three.js' UnrealBloomPass ga svart bilde), svak noir-gradering i sRGB og vignett. Bloom er svak om dagen og sterk om natta og i kasinoet.
- Middels: miljøkart og tone mapping, ingen renderkjede. Lav: som før.
- Kontaktskygger: myke flekker under folk, biler og busser (ikke på lav).
- Himmelen skriver rå farge, så i renderkjeden får den en lineær utgang (`lin`) for å se lik ut.
- Synsfelt-sjekken for terrenget hopper over ShaderMaterial (fullskjermflater og himmel løftes ikke).
- Ikke gjort ennå: SSAO (for dyrt på mobil, vurderes på høy senere), skyggekart som følger spilleren tettere, three.js-oppgradering (spør Mikkel først).
- Bilder: `docs/screenshots/grafikk-3.1-for/` og `grafikk-3.1-etter/`.

### 3.3 Gata (src/street.js)
- Gatemøbler: benker, blomsterkasser, søppelkasser og sykkelstativ langs gågatene. Pullerter der gågater møter bilveier. Kafébord med parasoll ved kafeer og restauranter i gågatene og på Fiskebrygga. Langs bilveiene står søppelkasser, sykkelstativ ved butikker, p-automater og postkasser i møbelsonen ved kantsteinen.
- Plassering: aldri i kjørebanen, inne i hus eller i sjøen, og med avstand til lykter, holdeplasser, lyskryss, trær, fotgjengerfelt, fontener, statuen og skøytebanen. Spilleren kolliderer med møblene (`propPush`).
- Trafikkskilt (høyrekjøring, skiltet vender mot trafikken): fotgjengerfelt, 30-sone inn i boliggater, envei ved inngangen og innkjøring forbudt ved utgangen av enveiskjørte gater (bare der gata virkelig begynner og slutter, ikke ved skjøter mellom OSM-biter), parkering og busslomme.
- Gatenavnskilt i kryssene med de ekte gatenavnene. Utforming (blå plate, hvit tekst) MÅ VERIFISERES mot Kristiansands skilt.
- Holdeplasser: rutetabell og sanntidsskjerm på stolpen, og parodireklame (Sør-Taxi, Brusland, Casino Lumière) på sideveggen i skuret.
- Asfalt: slitte hjulspor og mørkere kant ved kantsteinen (egen tekstur for veibåndene). Kumlokk, sluk, lappet asfalt og oljeflekker som markeringer. Ikke på lav grafikk.
- Ytelse: alt slås sammen per rute på 200 m (farger, skilttekstur, markeringer), altså maks tre tegnekall per rute. Rutene skjules etter avstand (230/320/420 m for lav/middels/høy). Omtrent 50k trekanter totalt. Audit på iPhone: +30–50 tegnekall og +20–40k trekanter på de faste stedene.
- Ikke gjort: våt asfalt (venter på vær), sanntidsskjermen er statisk.
- Bilder: `docs/screenshots/grafikk-3.3-for/` og `grafikk-3.3-etter/`.

## OPPDRAG_RUNDE3 fase B: brukerflate og telefon
Plan: felles designsystem i CSS-variabler, ryddig HUD, telefon som hovedmeny, varselkø, innstillinger.
- Designsystem: én skrifttype (systemfonten) med to vekter (400 og 700), mørk bakgrunn, gull (`--acc`) som aksent og rødt (`--danger`) bare for fare (lav stamina, uleste meldinger). Samme radius (`--r` = 8 px) og overgang (`--t` = 180 ms) overalt.
- HUD: minikart, oppdrag, penger og klokke, pluss telefon- og menyknapp. HUD og kontroller tones ut under dialog og mellomsekvenser. Ingen overlapp i 393, 430, 1100 og 1440 px (målt med et eget skript), og safe-area brukes på iPhone.
- Telefonen (`src/phone.js`): Tab eller M, eller knappen øverst til høyre. Apper: Kart, Meldinger (Ingrid sender en beskjed når hvert oppdrag starter), Oppdrag (logg), Kontakter (Sør-Taxi kan ringes), Lommebok (saldo og alle bevegelser), Inventar (fylles av butikkene i fase D), Kamera (fritt fotomodus med galleri i økta) og Innstillinger.
- Innstillinger: grafikknivå, lydeffekter og musikk hver for seg, kameramodus, følsomhet, invertering, FOV, undertekster (biter av samtalene når du går forbi grupper som prater), FPS-måler og årstid.
- Varsler: én stabel, maks tre synlige, resten i kø, ingen like varsler samtidig.
- Lagring: telefonen lagres som det nye feltet `ph` i `lk-save`. Gamle lagringer uten feltet virker (meldingene fylles ut for oppdragene du har vært gjennom).
- Pausemenyen er forenklet. Innstillingene ligger nå i telefonen.
- Ikke gjort: ny startskjerm. Den eksisterende er beholdt, men har fått de nye fargene.
- Bilder: `docs/screenshots/ui-for/` og `ui-etter/` (audit i fire størrelser og telefonen).

## OPPDRAG_RUNDE3 fase C: hjemmet
Hjemmet er nå et sted med ting å gjøre (`src/homelife.js`). Gå bort til tingene og trykk E:
- **Seng**: sov til morgenen eller i 2 timer. Søvn fyller staminaen, fjerner trøttheten og lagrer spillet. Det går ikke midt i en skygging eller jakt.
- **Trøtthet**: etter 18 timer i spilltid uten søvn løper du saktere (6,2 i stedet for 7,4 m/s), og kantene på skjermen blir mørkere.
- **Garderobe**: antrekk du eier (fylles fra klesbutikkene i fase D).
- **Kjøleskap**: mat og drikke fra inventaret. Nye spill starter med kaffe og et smørbrød.
- **Speil og dusj**: skjegg, hatt og dusj.
- **TV**: Sør-TV med nyheter og nyhetsrulle som følger historien.
- **Etterforskningstavla**: kort for hvert oppdrag du har løst, spor og dine egne bilder fra kameraet.
- **Laptop**: e-post og fem sidejobber (to leveringer på tid og tre fotojobber). Målet vises grønt på minikartet og storkartet, og betalingen kommer i lommeboka.
- **Platespiller**: jazz hjemme.
- **Vindu**: utsikt over gata fra huset. E avbryter.
- **Postkassen** ved døra ute: et nytt brev for hvert kapittel.

Lagring: alt lagres i telefonfeltet `ph.x` i `lk-save`. Gamle lagringer uten feltet virker fortsatt.
Bilder: `docs/screenshots/hjem-for/` og `hjem-etter/`.

## OPPDRAG_RUNDE3 fase D: butikker og handel
`src/shop.js`. 63 butikker med dør, lysende skilt med parodinavn og åpningstider:
- Butikkene kommer fra OSM-butikkene (kafé, dagligvare, kiosk, apotek, frisør, bokhandel, klær, blomster, megler, elektronikk) og fra butikkfronter langs Markens gate, Dronningens gate, Rådhusgata, Kirkegata, Gyldenløves gate og Skippergata.
- Tre er oppdiktet: Q-verkstedet (spionutstyr), Sør-Bil (bilforhandler) og en megler hvis OSM ikke har noen. Alle navnene er parodier, og de ekte bedriftsnavnene fra OSM brukes ikke.
- Interiør: en mal per butikktype, med variasjon i størrelse, farger og plassering. Det bygges når du går inn og frigis når du går ut. Lekkasjetest med seks besøk: geometrier og teksturer er stabile.
- Ekspeditør bak disken. E ved disken åpner kjøpsmenyen med ikon, navn, beskrivelse, pris og en Kjøp-knapp. Det du ikke har råd til, eller allerede eier, er grått.
- Varetyper:
  - mat og drikke (stamina, kaffe mot trøtthet);
  - kafémåltid du spiser på stedet;
  - antrekk til garderoben;
  - frisør (skjegg og hatt);
  - ledetråder som havner på tavla;
  - avisen Sør-Posten (lesbar i telefonen);
  - utstyr: kikkert (hold Z for zoom, eller Bruk i telefonen), sporingsbrikke (40 % lengre snor når du skygger), telelinse (fotojobber på 220 m i stedet for 120 m), dirk (til senere oppdrag) og blomster;
  - egen bil, som står utenfor hjemmet ditt.
- Stengt om natta, unntatt kioskene. Skilt og dører lyser når det er mørkt.
- Lagring: alt ligger i `ph.inv` og `ph.x` i `lk-save` (bakoverkompatibelt). «Bruk»-knappen i inventaret virker nå.
- Ikke gjort ennå: folk som går inn og ut av butikkene (det kommer i fase F), fast lønn og kjøp av leilighet (megleren sier «kom tilbake senere»).

## OPPDRAG_RUNDE3 fase E: trafikk
Målt ved Torvet i 40 sekunder, med farten til alle biler hvert sekund (cirka 800 målinger):

| | Før | Etter |
|---|---|---|
| Median | 7,6 m/s (27 km/h) | 4,9 m/s (18 km/h) |
| 90-persentil | 9,4 m/s | 7,3 m/s |
| Maks | 9,9 m/s | 7,9 m/s (28 km/h) |
| Andel som står stille | 8 % | 18 % (rødt lys, gangfelt, kø) |

- Fart etter gate: smale gater 4–6,5 m/s, brede hovedgater (kjørebane minst 9 m) 6,5–8 m/s.
- Myk kjøring: akselerasjon maks 1,8 m/s², nedbremsing maks 7 m/s². Saktere i svinger (vinkelen 10 m fram) og de siste 12 m inn mot kryss.
- Vikeplikt: bilene stopper når spilleren eller en fotgjenger står ved eller går over et gangfelt 1,5–13 m foran (366 gangfelt fra OSM). Grupper som står og prater, teller ikke, slik at ingen blir stående fast.
- De lengste stoppene i målingen (opptil 23 s) var alle ved rødt lys.
- Buss for spilleren: stå ved en holdeplass og trykk E. Velg mellom 26 holdeplasser, betal 42 kr (spillpris, ikke ekte takst) og spol fram. Tida går, og spillet lagres.
- Ikke gjort: NPC-er som går av og på bussen (fase F).

## OPPDRAG_RUNDE3 fase F: folk med roller og rutiner
`src/people.js`. Hver fotgjenger får en rolle når den dukker opp. Rollen styrer klær, fart, oppførsel og replikker.

Rollene: pendler, handlende, turist, jogger, hundelufter (med hund), pensjonist, skoleelever (i flokk), politi (to og to, i mørkeblått med lue), uteliv og bud. I tillegg står fiskere med stang på bryggene om dagen.

**Når og hvor:** rush morgen og ettermiddag gir flere pendlere. Handlende er ute kl. 10–19 og flest i Markens. Uteliv er ute fra kl. 19, og elever og pensjonister på dagtid. Langs sjøen er det flere turister og joggere. Tettheten går fra 25 % om natta til 100 % midt på dagen. Målt antall folk i nærheten:

| Sted | Antall | Viktigste roller |
|---|---|---|
| Torvet kl. 08 | 27 | 9 pendlere og 5 elever |
| Markens kl. 13 | 34 | 14 handlende og 4 politi |
| Markens kl. 21:30 | 26 | 13 uteliv |
| Torvet kl. 02 | 9 | |

**Oppførsel:**
- Folk går til side når du kommer mot dem.
- Løper du inn i noen, stopper de, snur seg og sier fra (som undertekst).
- Turister stopper og ser på landemerker.
- Handlende går inn i åpne butikker.
- Pensjonister stopper ofte og lenge.

**Samtaler:** replikkene passer rollen, og pendlere, handlende og pensjonister kan ha rykter om historien. Andre gang du snakker med noen, husker de deg («Du igjen?»).

**Ytelse:** uendret innenfor målestøyen (iPhone Torvet 318 tegnekall og 363k trekanter). Hunden er én delt geometri.

**Ikke gjort, og krever en beslutning:** nye figurer med flere kroppstyper, frisyrer og klær som kan farges for seg. Det krever nye modellfiler, for eksempel CC0 fra Quaternius eller Kenney. De må lastes ned, og lisensen må sjekkes. Kvinnemodellen kan fortsatt ikke farges.

## LORE_OG_OPPDRAG: systemene (del 8, punkt 1–4)
`src/lore.js`. Alt lagres i `ph.x.lore` i `lk-save`, så gamle lagringer virker.
1. **Fyrlykta-meldinger.** «Ukjent nummer» sender kryptiske meldinger, aldri midt i action. De tre første er stemning («Hvorfor tror du leiligheten sto tom i seks år?»). Hver melding etter det er en gåte som peker på det nærmeste lysmerket du ikke har funnet. Meldingene kommer hver 8. minutt, og hver 3. minutt hvis det er lenge siden du kom videre i historien, som en invitasjon.
2. **Lysmerker og Brannboka 1892.** 24 messingplater med fyrsymbol ved ekte steder: Domkirken, Gravane, Christiansholm, Odderøytoppen (høyeste punkt i terrengdataene, 90,9 m), Posebyen, Kunstsiloen, Kilden, stasjonen, Tollbodgata, Rådhuset, Bystranda, Børsparken, Torvet, Wergelandsparken, Fiskebrygga, Otterdalsparken, gjestehavna, Tangen, Kanalbyen, Odderøya fyr, Hovedbatteriet, biblioteket, teateret og Vestre Strandgate.
   - Platene vises når du er under 40 m unna. De Fyrlykta har pekt på, har en svak lysstråle.
   - Hver plate åpner en side i Brannboka, en oppdiktet dagbok fra en tjenestepike natta byen brant. Teksten bruker ingen datoer eller detaljer om den ekte brannen.
   - Hvert sjette merke gir en belønning: 2 000 kr, Byarkivets kart (soner på storkartet), +1 tillit hos alle informanter, og til slutt 10 000 kr.
3. **Informanter og tillit.** 12 personer på faste steder om dagen, blant dem Arne, Kjell «Kiosken», en bussjåfør, en Sør-Taxi-sjåfør, pensjonisten i Wergelandsparken, en elev, bartenderen, vakta på Kunstsiloen, kirketjeneren og havnebetjenten.
   - Tillit 1–5: +0,34 for å snakke med dem én gang per spilldag, og +1 for å gi dem det de liker (kaffe, avis, pølse, blomster, sjokolade, brus eller brød fra butikkene).
   - Tipsene blir bedre på nivå 3 og 5. På nivå 3 forteller de om et lysmerke.
   - Informantene du har møtt, havner i kontaktene og i Fyrlykta-appen med stjerner.
4. **Avisa Sør-Posten** (oppdiktet). Ny utgave hver morgen i spilltid, i telefonappen Avis og fra kiosken.
   - Hovedsaken speiler det du har gjort det siste døgnet: lysmerker funnet, råkjøring over 80 km/h, storgevinst på kasinoet, fullførte sidejobber og bilkjøp.
   - Avisa har også nyheten fra historien og en rubrikkannonse for en ledig sidejobb.
   - Spilldager telles, og ukedagen vises i avisa.

Fyrlykta-appen i telefonen viser antall lysmerker, hvor Fyrlykta har pekt, informantene med tillit og alle sidene i Brannboka.

**MÅ VERIFISERES:** hvor Mølla i Posebyen og Tollboden ligger. De er ikke i OSM-dataene, så merkene står «i Posebyen» og «i Tollbodgata» foreløpig.

**Ikke gjort ennå (neste punkter i del 8):** krokene i akt 1, sideoppdragene, akt 2, varme, akt 3 og de faste hendelsene i kalenderen (konsert, gatemarked, fyrmønsteret kl. 02:14).

## LORE del 8 punkt 5: krokene i akt 1
- **Kald åpning** ved nytt spill: et kort glimt fram i tid til pokerrommet. Lacroix smiler, lysene går, det smeller, og så kommer «Tre uker tidligere». Det er et svart overlegg med tekst og et kort smell, som tar cirka 8 sekunder og ikke stopper spillet.
- **Etter oppdrag 2:** Fyrlykta skriver «Hvorfor tror du leiligheten sto tom i seks år?».
- **Etter oppdrag 4:** kommer du i nærheten av Tollbodgata om natta, ser du Ingrid gå inn en dør. Det havner som spor på tavla. Når oppdrag 6 starter, skriver hun at hun var hjemme og sov.
- **Oppdrag 5 og senere:** en jerndør med fyrsymbol inn til det indre kruttårnet på Christiansholm. Den er låst, og skal åpnes i akt 3.
- **Etter finalen:** et gammelt fotografi av et barn ved Odderøya fyr i 1983 (oppdiktet) havner i inventaret og på tavla. Fyrlykta sier at kapittel 2 begynner på Flekkerøya.

## Figurer: Quaternius-figurer (CC0) med klær som kan farges

**Hva:** De gamle figurene (readyplayer.me-mann og Michelle) er byttet med «Universal Base Characters» fra Quaternius (CC0). Pakken ble lastet ned fra quaternius.itch.io med Mikkels ja. `tools/chars.py` pakker dem til `assets/ubc_m.glb` og `assets/ubc_f.glb`.

Pakkeverktøyet gjør dette:
- skalerer teksturene ned til 1024 px (JPEG);
- kvantiserer hjørnedataene (KHR_mesh_quantization);
- binder frisyrene til samme skjelett;
- regner ut klessoner fra beinvektene;
- glatter kroppen under klærne (Taubin), så musklene ikke tegnes gjennom stoffet.

Animasjonene er de samme som før (Xbot). De retargetes til UE-skjelettet gjennom en navnetabell (`UE2MX`).

**Nytt i spillet:**
- Begge kjønn kan farges: overdel, bukse, sko og korte eller lange ermer.
- Dress med skjorte, slips og krage. Jakken dekker hoftene.
- To hudtoner, frisyrer (mann 2, kvinne 3), åtte hårfarger og skjegg.
- Fedora på hodebeinet, for både menn og kvinner.
- Karakterredigereren har nye rader for frisyre, hår og hud. Raden for kvinnefiguren er ikke lenger grå.
- Folk på gata trekker hud, frisyre, sko og ermer tilfeldig. Pendlere og pensjonister går ofte i dress, og politiet har uniform.

**Ytelse:** Markens kl. 13 med 37 fotgjengere, headless:

| | Tegnekall | Trekanter |
|---|---|---|
| Før | 1115 | 1,29 mill. |
| Etter | 798 | 0,99 mill. |

Bildetiden er 16,7 ms både før og etter. Øyne og bryn skjules lenger unna enn 24 m, og skyggene slås av lenger unna enn 34 m. Figurdataene er 1,4 MB mot 1,1 MB før.

**Kjent:**
- Den gratis utgaven har bare Superhero-proporsjoner. Armer og lår er slanket med beinskala, men kroppene er fortsatt kraftige.
- Kantene på skjorteåpningen er litt hakkete på nært hold.
- Redigereren i hovedmenyen viser bare hatten i headless-testen, også med den gamle versjonen. Det må sjekkes på ekte maskin.

Bilder: `docs/screenshots/figurer-for/` og `figurer-etter/`.


## Flekkerøya som egen region (12.12.2026)

Flekkerøya er lagt inn som en egen region med samme origo som byen. Byrastrene er på 1 m per rute innenfor byens ramme. Én felles fil ville gitt en ramme på rundt 10 km, så øya har fått egne filer.

**Data:**
- OSM-utdrag fra Overpass (ODbL) er lagret i `data/osm-raw/flekkeroy-overpass.osm`.
- `data/flekk.json` er laget med `tools/city.py --flekk` og har 2658 bygg, 565 veier, 34 holdeplasser og buss M1.
- Utsnittet er 2,6 × 2,1 km over den nordre delen av øya. Det tar med Christiansø festning, Flekkerøy fort, Skålevik, Lindebø og kirken.
- Fastlandet og den søndre delen av øya er ikke med. Tunnelen er ikke med.
- Terreng fra Kartverket DTM (CC BY 4.0) med 4 m oppløsning. Høyeste punkt er 57 m.

**I spillet:**
- Sjøtaxi (180 kr) går fra gjestehavna og fra brygga øst for Flekkerøy sentrum. Den lagrer spillet, bytter region og laster siden på nytt.
- Oppdragene i akt 1 står på pause på Flekkerøya. Målet viser «Oppdraget fortsetter i byen».
- Du har en leid hytte nær kirken, med samme interiør som leiligheten.
- Fotgjengere, biler, busser og butikker virker som i byen.

**Ytelse:** Flekkerøy sentrum har mange småhus. Headless på Mac:

| Sted | Tegnekall | Trekanter |
|---|---|---|
| Sentrum | 1078–1259 | 1,4–1,7 mill. |
| Skålevik | ca. 500 | 1,1 mill. |
| Fortet | ca. 160 | 1,0 mill. |

Dette er høyere enn Torvet. Det må måles på iPhone, og husene bør trolig slås sammen per rute.

**Kjent:**
- Akt 2 har ingen oppdrag ennå. De kommer i LORE-planen.
- Skylagringen husker ikke regionen. Fortsetter du på en annen enhet, starter du i byen.
- Turen tar 27 minutter spilltid. Det er ikke en ekte rutetid.

Bilder: `docs/screenshots/flekkeroya/`.


## Ytelse: Odderøya og Flekkerøya (12.12.2026)

**Funn:** I headless bruker Odderøya bare 3–4 ms CPU per bilde. En rute på fire minutter over øya hadde ett hakk på 48 ms. Laggen kunne ikke gjenskapes her. Trolig er det GPU-en på maskinen som ikke henger med. Det meste av trekantene kom fra figurene: hver kropp hadde 12 600 trekanter, og skyggene tegnet dem en gang til.

**Tiltak:**
- **Forenklet kropp (`BodyLo`, 2 600 trekanter)** for figurer lenger unna enn 10 m. Den bruker de samme punktene, klessonene og vektene som hele kroppen, så klær og farger er like. Forenklingen er skrevet selv i `tools/decimate.py` (QEM, bare numpy).
- **Dynamisk oppløsning:**
  - Pikselforholdet senkes i trinn på 0,25 når snittet er under 45 fps, ned til 0,75.
  - Det heves igjen når snittet er over 57 fps.
  - Et nivå som var for tungt, sperres i 30 s, så oppløsningen ikke pendler.
- **Avstandskulling:**
  - Bygg og store bakkelag bak tåka tegnes ikke.
  - Veier stopper ved 900 m og markeringer ved 500 m.
- **Flekkerøya:** Byggrutene er 420 m og bakkerutene 400 m, fordi småhusene ga mange små tegnekall.

**Målt (headless, kl. 13):**

| Sted | Før | Etter |
|---|---|---|
| Torvet, Mac | 942 kall / 1,29 mill. | 946 / 0,78 mill. |
| Markens, Mac | 567 / 0,97 mill. | 514 / 0,55 mill. |
| Odderøya, Mac | 136 / 0,77 mill. | 144 / 0,42 mill. |
| Flekkerøy sentrum, Mac | 1214 / 1,59 mill. | 735 / 1,12 mill. |
| Flekkerøy sentrum, iPhone | 426 kall | 266 kall |

**Ikke testet:** ekte iPhone og Claude-appen på Mac. Den dynamiske oppløsningen merkes bare på maskiner som faktisk er trege.

Bilder: `docs/screenshots/ytelse-for/` og `ytelse-etter/`. `kropp_full_mot_forenklet.jpg` viser hel og forenklet kropp på 5 m.


## Sideoppdrag S1–S12 (12.12.2026)

Alle de 12 sideoppdragene fra LORE-planen (del 7) er laget i `src/side.js`.

**Slik virker det:**
- Hver av de 12 informantene gir ett oppdrag når tilliten er minst ★★ (tre dager med prat, eller én gave).
- Oppdraget vises som en knapp i samtalepanelet, sammen med en kort beskrivelse.
- Hovedoppdraget står på vent mens sideoppdraget pågår. Det fortsetter på samme steg, med samme mål og figurer.
- Feiler du, starter bare sideoppdraget på nytt.
- Sideoppdrag kan ikke startes mens hovedoppdraget er midt i skygging, jakt, eskorte, sniking, foto eller poker.
- Ved fullføring får du penger og ett nivå mer tillit. Avisa får en egen overskrift. Noen oppdrag peker ut lysmerker:
  - S2: Gravane;
  - S8: Domkirken og Otterdalsparken.

**Nye stegtyper:**

| Steg | Hva det gjør |
|---|---|
| `choice` | Valg med følger, kan koste penger |
| `when` | Vent til et klokkeslett, med [E] for å hoppe fram |
| `nextday` | Kom tilbake en annen spilldag |
| `drive` / `cargo` | Sett deg i en bil og kjør til et sted, eventuelt på tid |
| `need` | Skaff en ting, for eksempel kikkert |
| `look` | Sikt på et punkt, eventuelt med kikkert |

Steg kan kreve et flagg fra et valg (`if`/`not`).

**Også endret:**
- Kikkerten skjuler spillerens figur mens du ser gjennom den.
- Målboksen viser «SIDEOPPDRAG» mens et sideoppdrag pågår.

**Test:** `tests/side_check.py` spiller gjennom alle 12. Alle fikk `done: true`, og hovedoppdraget sto på samme steg før og etter. S10 tar lengst tid, fordi skyggingen går fra Domkirken til teateret.

**Kjent:**
- Et sideoppdrag som er i gang, lagres ikke. Laster du spillet på nytt, startes det på nytt fra informanten.
- Lysmerket på Bystranda tar [E]-tasten hvis du står rett på det i S12.

Bilder: `docs/screenshots/sideoppdrag/`.


## Varme (12.12.2026)

Varmesystemet fra LORE-planen (del 3.5) er laget i `src/heat.js`. Når du roter i hemmelighetene, legger ordenen merke til deg.

**Hva gir varme:**

| Kilde | Varme |
|---|---|
| Lysmerke funnet | +6 |
| Hovedoppdrag fullført | +8 |
| Sideoppdrag | +5 (S5, S7, S9, S10 og S12 gir 8–12) |
| Fartsbot | +3 |
| Storgevinst på kasinoet | +4 |

**Hva senker varmen:**
- Tid: 3 per spilltime ute, 8 hjemme, men bare 1 hjemme hvis bilen står utenfor.
- Trygt hus ved Kunstsiloen: 14 per time. Det finnes bare hvis du lot Tobias være i fred i S7.
- Nytt antrekk i garderoben: −15, én gang per spilldag.
- Riste av deg skyggen: −8. Konfrontere ham: −12.

**Nivåer:**

| Nivå | Varme | Hva skjer |
|---|---|---|
| Lagt merke til | 25 | Varsel i HUD |
| Skygget | 50 | En mann i grå frakk følger etter deg på 14–22 m. Avisa skriver om grå frakker. |
| Jaktet | 75 | Meldinger kommer 40–100 s forsinket, og en svart bil med en mann venter utenfor hjemmet |

Skyggen dukker bare opp i byen, ute, til fots og når du ikke er midt i skygging, jakt, sniking eller eskorte. Varmen lagres i `PHONE.extra.heat`. Det er et nytt felt, så gamle lagringer virker som før og starter på 0.

**Test:** `tests/heat_check.py` gikk gjennom alle nivåene, risting og konfrontasjon, forsinket melding, bil ved hjemmet, antrekk (bare én gang per dag), nedkjøling og lagring, uten sidefeil.

**Fikset underveis:** En kommentar i `side.js` slukte resten av linja, så sideoppdragene sluttet å betale ut. Det ble oppdaget av `side_check` og rettet.

**Kjent:** Skyggen går rett mot deg langs fortauet og bruker ikke A*-stien. I trange bakgårder kan han sette seg fast og blir da ristet av.

Bilder: `docs/screenshots/varme/`.


## Kilden og Domkirken med Poly Haven-materialer (12.12.2026)

Grafikkrunden del 1 (busstopp, fortau, fontener, skøytebane, terreng) var allerede gjort og er dokumentert over. `tests/geo_check.py` er ikke kjørt på nytt, fordi ingen av de filene er endret.

**Hva er gjort:**
- Begge modellene er bygget på nytt i Blender, styrt direkte gjennom MCP for Blender. Hvert steg ble sjekket med `look` fra flere vinkler før eksport.
- Ekte PBR-teksturer fra Poly Haven (CC0) erstatter teksturene som før ble tegnet i kode:
  - Kilden: eikebord på bølgen, og svarte profilerte metallplater på hovedvolumet. Det svarte volumet hadde ingen tekstur før.
  - Domkirken: grå tegl, skifertak, lys stein i hjørner og lister, og irret kobber på spiret.
- Teksturene er 512 px JPEG, med farge og normalkart, til sammen cirka 400 kB.
- Normalkart virker bare på lyssiden. Derfor er skyggen fra ribbene og fugene også bakt inn i fargeteksturen, slik at de syns i skyggen og på avstand.
- `tools/blender/pbr.py` lager materialer og UV-er i meter. Skriptene for Kilden og Domkirken bruker den.
- I spillet (`lmPbr` i `landmarks.js`):
  - middels og høy grafikk: Phong med normalkart og anisotropisk filtrering;
  - lav grafikk: Lambert med bare farge (normalkartet frigis).

**Feil som ble funnet og rettet underveis:**
- Eiketeksturen viste et tydelig rutenett der den gjentok seg. Den strekkes nå 3 ganger langs bordene.
- Den svarte fasaden ble helt svart i spillet. Fargen var satt i sRGB, men regnet som lineær. Den er nå 0,2 sRGB.
- Kobberspiret ble hvitt av glansen. Glansen er tonet ned.

**Kostnad:**

| | Før | Etter |
|---|---|---|
| `index.html` | 5,93 MB | 6,48 MB |
| `kilden.glb` | 77 kB | 190 kB |
| `domkirken.glb` | 115 kB | 411 kB |

Antall draw calls og trekanter er uendret.

**Tester:** csp True, playthrough FERDIG 1, og audit uten feil (mac, mac-liten, iphone, iphone-stor).

**Ærlig vurdering:** På avstand er forskjellen liten. Nærme er den tydelig: du ser tegl med fuger, skiferrader, eikebord og platefalser. Formen på byggene er den samme som før. Det som mangler mest på Kilden, er de trinnvise svarte volumene (scenetårn og sal). Høydene på dem MÅ VERIFISERES, så de er ikke lagt inn.

Bilder: `docs/screenshots/landemerker-pbr/` (`for/`, `etter/` og to sammenstillinger).
