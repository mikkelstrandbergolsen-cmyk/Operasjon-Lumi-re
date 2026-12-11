# Grafikkrunden – Operasjon Lumière

Til Claude Code. Skrevet 11.12.2026 på vegne av Mikkel.

**Prioritet:** Fullfør fasen du er i i `docs/OPPDRAG_RUNDE3.md`, og gjør så denne runden **før** resten av runde 3. Mikkel vil ha grafikken løftet flere nivåer nå. Reglene i `CLAUDE.md` gjelder.

Målet er at byen skal se ren, rik og troverdig ut, inspirert av hvordan GTA V bygger en by:
- mange detaljer per meter;
- gode materialer;
- lys som gir stemning;
- svært god LOD.

Alt skal gjøres innenfor det som går i nettleseren og på iPhone, med grafikknivåer.

---

## 0. Verktøyene i `~/Desktop/GitHub-Tools`

Mikkel har lastet ned sju repoer (se `docs/TOOLS_PLAN.md`):
- lemo-opuscar
- librosa
- manim
- mcp-for-blender
- pixelfx
- react-three-rapier
- video-shotcraft

Merk: dette er nedlastede kildekoder, ikke installerte Claude-tillegg. For grafikken er det bare **mcp-for-blender** som er nyttig, og den bare som verktøy:
- Sett den opp slik `TOOLS_PLAN.md` beskriver, med manuell installasjon, telemetri av og ingen eksterne tjenester som krever nøkkel.
- Bruk den, eller vanlige Blender-skript som i dag, til biler, gatemøbler, trær og landemerker.

pixelfx kan eventuelt brukes til overganger. De andre er ikke for spillgrafikk.

---

## 1. Feil som skal rettes først (konkrete årsaker funnet)

### 1.1 Busstopp står i veien
`src/engine.js`, løkka `for (const st of C.stops)` i `buildMarkings`:
- Stolpen plasseres riktig på fortauet (`w/2 + 1.0` ut fra midten, på siden `sd`).
- Gruppen roteres med `g.rotation.y = Math.atan2(nr.ux, nr.uz)`, og leskuret (`roof` m.fl.) er forskjøvet `+1.6` langs lokal x.
- Lokal +x peker alltid mot samme side av veien. **På holdeplasser der `sd = -1` bygges skuret derfor innover i kjørebanen.**

Rett slik:
- Snu gruppen med `+ Math.PI` når `sd < 0`, slik at skuret alltid bygges bort fra veien.
- Plasser skuret innenfor fortausbredden (`r.sl` / `r.sr`). Er fortauet smalere enn cirka 2,2 m, skal holdeplassen bare ha skilt og ikke skur.
- Sjekk med `onCarriage` og `insideBldSafe` for **alle fire hjørnene** av skuret, ikke bare stolpen.
- Lag en test som teller holdeplasser der en del står i kjørebanen eller i et hus. Målet er 0.

### 1.2 Fortau blir blokkert av hus
**Årsak:** OSM-midtlinjene ligger ofte ikke midt mellom husrekkene. Fortauet på den ene siden ender derfor inne i husene, og på den andre siden blir det for bredt.

Rett slik:
- Flytt veiens midtlinje mot midten mellom fasadene. Bruk forskyvning per segment ut fra de målte avstandene i `tools/city.py` (`_ray`), glattet og begrenset til ±3 m.
- Behold kryssene: endepunkter som deles med andre veier skal ikke flyttes.
- Regn deretter vei- og fortausbredde på nytt.
- Fortau skal **aldri** tegnes inn under hus. Klipp fortausbåndet mot byggene, for eksempel med en maske eller ved å kutte geometrien.
- Gående (lanes) og gatelys skal følge det nye fortauet.
- Lag en test som sampler hvert fortau hver 2. meter og teller punkter inne i hus. Skriv tallet før og etter i `docs/QUALITY_AUDIT.md`. Målet er under 1 %.

### 1.3 Fontener og den mørke «pytten» på Torvet
- OSM har cirka 10 fontener (`amenity=fountain`) i kartfilene. `tools/city.py` tar dem ikke med i dag. Eksporter dem, og lag ordentlige fontener med kumme, vannstråler (partikler eller animerte plan) og lyd.
- Torvet: et reisebilde beskriver Torvet med brostein, blomster, benker og en stor fontene (https://www.encirclephotos.com/image/kristiansand-cathedral-at-town-square-in-kristiansand-norway/). Finn riktig utforming og plassering, og se på bilder i Wikimedia Commons.
- Den flate, mørke «vannspeil»-flaten skal erstattes med en ekte fontene eller et ekte vannspeil med refleksjon, eller fjernes hvis den ikke finnes i virkeligheten.
- Otterdalsparken ved Strandpromenaden har et fonteneanlegg med granittskulpturer av Kjell Nupen. Modellér det forenklet.
- Wergelandsparken: fontenen der ble flyttet i 1908 til fordel for statuen av Henrik Wergeland av Gustav Vigeland. Legg inn statuen.

### 1.4 Skøytebanen på Torvet
- Den finnes i virkeligheten: kunstisbanen «Kompis» på Øvre torv, med fire store lysstolper som lyser opp banen til kl. 22. Kilde: https://www.visitnorway.no/listings/isbane-pa-torvet-i-kristiansand/201551/
- Lag den med is (blank refleks), vant, de fire lysstolpene, skøyteutleie (parodinavn) og folk som går på skøyter med enkel glideanimasjon.
- **Årstid:** historien foregår om sommeren. Legg til en innstilling for årstid (sommer/vinter), eller et vinterkapittel. Om vinteren vises isbanen, julelys i Markens, snø på tak og bakke og pust som damp.
- Spilleren skal kunne gå på skøyter som en liten aktivitet.

### 1.5 Terreng: Odderøya skal gå oppover
Terrengplanen er godkjent (`docs/TERRAIN_PLAN.md`), så gjør den i denne runden:
- Odderøytoppen skal være 92 moh.
- Baneheia skal stige nord for sentrum.
- Kvadraturen skal være nesten flat, rundt 7–8 m.

Testen skal feile hvis `groundY` på Odderøytoppen er under 85 m, eller hvis noen vei, fortau eller bygg svever eller ligger under bakken mer enn 0,3 m.

---

## 2. Husene skal ikke se like ut: farger og særpreg gate for gate

I dag har bare 3 bygg `building:colour` i OSM-filene, så fargene må hentes andre steder.

**Lovlige kilder:**
1. **Bilder fra Mikkel.** Han bor i byen og kan ta bilder av fasadene med telefonen, gate for gate, og legge dem i `docs/fasadebilder/<gate>/`. Dette er den beste kilden. Be ham om det, og si hvilke gater du trenger først.
2. **Wikimedia Commons:** kategoriene for gatene og byggene i Kristiansand (frie lisenser).
3. **Mapillary:** gatebilder med åpen lisens. API-et krever en gratis nøkkel, så spør Mikkel først. Ingen nøkler i Git.
4. **Norge i bilder / Kartverket:** flyfoto som kan brukes til å hente takfarger per bygg. Sjekk vilkårene før bruk.
5. OSM-tagger der de finnes.

**Google Maps og Apple Maps** sine vilkår tillater ikke at data eller bilder hentes ut automatisk. De kan bare brukes som manuell referanse av Mikkel.

**Lag `data/facades.json`** per bygg-id med:
- veggfarge, listefarge, takfarge og takmateriale;
- stil (trehus, Murbyen-pusset, tegl, jugend, funkis, moderne glass, sjøhus);
- vindustype og rytme;
- butikk i første etasje;
- særtrekk som skal modelleres: hjørnetårn, karnapp, balkonger, kvister, skilt, markiser, takterrasse.

Sett `"kilde"` og `"verifisert": true/false` per bygg. `engine.js` skal bruke denne fila før reglene som gjetter.

**Stiler som skal finnes (Kristiansand-spesifikt):**
- **Posebyen:** lave, hvite trehus i 1–2 etasjer med saltak, liggende panel, sprosser, hvite vindusomramminger, porter inn til bakgårder, staket, syriner og stokkroser.
- **Murbyen** (sør for Mølla, gjenreist etter 1892): pussede og teglede bygårder i 3–4 etasjer i historisme og jugend:
  - gesimser og hjørnetårn;
  - vindusomramminger;
  - farger i oker, gult, lys rosa, grågrønt, hvitt og rød tegl.
- **Strandgatene:** store eldre handels- og embetsgårder.
- **Fiskebrygga:** trehus i gult, rødt og oker langs Gravane.
- **Kanalbyen og Tangen:** moderne leilighetsblokker med glass, tre og balkonger.

**Variasjon i hvert bygg:**
- minst 6 vindusvarianter per stil;
- forskjellige gardiner og lys inne;
- skitt og alder i ulik grad;
- forskjellig sokkel;
- rør og nedløp;
- skilt og postkasser.

Ingen to naboer skal se like ut.

**Ting som skiller seg ut (lag en liste i `docs/LANDMARKS.md`):** hjørnegårder med tårn, markante butikkfronter i Markens, kirker, skoler, Rådhuset (rød tegl, 1864), Tollboden (1827), stasjonen og Kunstsilo. Også de som er nevnt i `OPPDRAG_RUNDE3.md`.

---

## 3. Grafikk flere nivåer opp (inspirert av GTA V)

Lærdom fra analysen av GTA V-motoren (Adrian Courrèges, «GTA V – Graphics Study», https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/):
- HDR-belysning og etterbehandling;
- svært god LOD;
- refleksjoner;
- tett med detaljer (decals og ting på gata).

Vi oversetter dette til three.js i nettleseren:

### 3.1 Lys og bildebehandling
- Bytt de viktige materialene til fysisk basert rendering (`MeshStandardMaterial`): bygg, biler, glass og vann. Bruk et miljøkart (PMREM) laget fra himmelen, slik at glass og billakk reflekterer himmel og by.
- `ACESFilmicToneMapping`, riktig sRGB-utgang og eksponering etter tid på døgnet.
- Etterbehandling, bare på høy grafikk:
  - bloom på lys om natta, med neonskiltene på kasinoet som eksempel;
  - SSAO eller SAO (dybde i hjørner og under tak);
  - SMAA eller FXAA;
  - en svak fargegradering i noir-stil.
  
  Middels grafikk får bare tone mapping og FXAA. Lav får ingenting av dette.
- Skygger:
  - skyggekart som følger spilleren, med tett frustum nær kamera;
  - myke «kontaktskygger» under biler, folk og møbler (billige decals).
- Vurder å oppgradere three.js fra r128 til en nyere versjon, for bedre fargestyring og flere ferdige effekter. Gjør det bare hvis patchene i `build.py` kan overføres og alle tester består, og spør Mikkel før selve byttet.

### 3.2 Byggene
- Ekte dybde i vinduene: innfelt geometri eller et parallaks-«interiør»-skyggeprogram, slik at vinduene viser rom med lys, gardiner og møbler, ulikt fra vindu til vindu.
- Normalkart på puss, tegl, panel og takstein.
- Takrenner, nedløp, piper, takvinduer, takstein med variasjon og antenner.
- God LOD, slik GTA gjør: nær = full detalj, middels = forenklet, langt unna = sammenslått blokk med bakt tekstur.

### 3.3 Gata (det som gjør det levende)
Instansierte gatemøbler, plassert langs fortauene og ikke i veibanen eller foran dører:
- benker, søppelkasser, sykkelstativer, pullerter, blomsterkasser;
- kumlokk, sluk, flekker og lappet asfalt (decals);
- postkasser og parkeringsautomater (parodi);
- gatenavnskilt på hjørnene (de ekte gatenavnene er greit);
- **norske trafikkskilt:** 30-sone, envei, gangfelt, parkering, innkjøring forbudt, busslomme;
- kafébord med parasoll i Markens og på Fiskebrygga.

**Busstopp:** skur med reklameplakat (parodi), rutetabell, sanntidsskjerm og gul linje på kantsteinen.

**Asfalt:**
- slitasje i hjulsporene;
- mørkere ved kantsteinen;
- våt og blank etter regn, hvis vær legges inn.

### 3.4 Biler i GTA-stil
- Modellér 8–10 biltyper i Blender med parodimerker:
  - liten bybil, sedan, stasjonsvogn, SUV;
  - elbil (svært vanlig i Norge);
  - varebil, Sør-Taxi;
  - politi og ambulanse (verifiser utseendet på norske utrykningsbiler).
- Billakk med blank refleks (clearcoat) og flere farger og nyanser per type. Noen biler skal være skitne eller ha bulker.
- Lys:
  - frontlys som lyser på bakken om natta (lyskjegle eller lysflekk);
  - bremselys som tennes når bilen bremser;
  - blinklys før sving.
- Felger og dekk, sidespeil, skilt (norsk utseende med oppdiktede tall) og sjåfør i bilen.
- LOD: nær = full modell, langt unna = boks med bakt tekstur.
- Bussene får egen modell med reklame på siden (parodi), lavgulv-dører og ruteskilt foran.

### 3.5 Vann, himmel og natur
- **Vann:** refleksjon (Reflector eller Water fra three.js-eksemplene), animerte bølger, skum mot kai og fjell, båter i havna og ved gjestehavna, og en ferje.
- **Himmel:** fysisk himmel (Sky.js) med skyer, solnedgang og stjerner. Tåke som følger høyden.
- **Natur:** realistiske trær (bøk, lind, eik, furu på Odderøya) med instansiering, busker, hekker, blomsterbed, plener med variasjon, svaberg ved sjøen og strand med sand.

---

## 4. Ytelse (ikke forhandlingsbart)

- **Tre grafikknivåer:**
  - **Lav:** iPhone eldre enn 2–3 år.
  - **Middels:** ny iPhone eller MacBook.
  - **Høy:** M-serie Mac.
- Mål FPS, tegnekall og trekanter for hvert nivå på de faste stedene i `tests/audit.py`, og skriv tallene i `docs/QUALITY_AUDIT.md`.
- Bruk instansiering for alt som gjentas, slå sammen geometri per flis og bruk LOD overalt. Last og frigi interiører og detaljer etter avstand.
- Filstørrelse: hold `index.html` så liten som mulig. Teksturer skal lages i kode eller komprimeres. Hvis fila blir for stor, foreslå å dele den opp for GitHub Pages, men behold enkeltfil-versjonen for Claude-visningen.

---

## 5. Rekkefølge og test

1. Feilene i del 1: busstopp, fortau, fontener, skøytebane og terreng.
2. Lys og etterbehandling (3.1), fordi det løfter alt med en gang.
3. Gata og gatemøbler (3.3).
4. Fasadedata og husvariasjon (del 2), og spør Mikkel om bilder.
5. Bygg (3.2).
6. Biler (3.4).
7. Vann, himmel og natur (3.5).
8. Ytelse (del 4) hele veien.

**Etter hvert steg:**
- kjør `tests/csp_check.py`, `tests/playthrough.py` og `tests/audit.py`;
- før- og etterbilder i `docs/screenshots/`;
- bygg `index.html`;
- commit med kort norsk melding og push;
- kort oppsummering til Mikkel med bilder av før og etter.
