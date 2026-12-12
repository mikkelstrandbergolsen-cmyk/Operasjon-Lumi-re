# Operasjon Lumière – Kristiansand 1:1

Nettleserspill (three.js r128) i James Bond / Casino Royale-stil, satt i Kristiansand sentrum i skala 1:1 fra OpenStreetMap. Tema: «Kristiansand og mørke hemmeligheter». Eier: Mikkel.

## Hovedversjon (fra 12.12.2026)
- Dette repoet er hovedrepoet og publiseres på https://mikkelstrandbergolsen-cmyk.github.io/Operasjon-Lumi-re/.
- Innholdet er den **gamblingfrie utgaven** (tidligere det private repoet Lumiere-Fri). Det finnes ingen bordspill, og kasinoet er **Salong Lumière** med et arkiv i oppdrag 7. Lagringen bruker prefikset `lk-fri-`. Ikke legg pengespill tilbake.
- Den gamle utgaven med kasino ligger urørt i grenen `kasino-utgave`, bare som arkiv. Ikke bygg videre på den.
- Lokal arbeidsmappe er `~/Documents/Lumiere-Fri` med `origin` = dette repoet. GitHub-repoet `Lumiere-Fri` (remote `backup`) er en privat sikkerhetskopi som ikke oppdateres lenger. Mappa `~/Documents/Operasjon-Lumi-re` er en gammel klone.
- Ved første oppstart kopieres gamle `lk-*`-nøkler til `lk-fri-*` (build.py, merket `lk-fri-migr`), så spillere fra kasino-utgaven beholder fremdriften.
- Bygg `index.html` uten `--local` (three.js fra cdnjs) før push.
- `VISUAL_PROGRESS.md` er overleveringsnotatet mellom Claude Code og Codex. Les det først, og oppdater det fortløpende.
- Det som står om kasino, blackjack, rulett og poker lenger ned, gjelder bare `kasino-utgave`.

## Arbeidsregler
- Svar og all tekst i spillet på **norsk bokmål**. Kort og konkret, ingen emojis.
- **Parodinavn** i stedet for ekte merkevarer og firmaer (f.eks. «Sør Kollektiv», «Sør-Taxi», «Casino Lumière»). Historien foregår på offentlige landemerker, ikke i ekte bedrifter.
- Gjør minst mulig nødvendige endringer. Bygg og test etter hver endring.
- Mikkel tester på Mac (Claude-appen og nettleser) og iPhone. Ytelse på mobil betyr mye.

## Bygg
```
python3 tools/build.py index.html           # til GitHub Pages (three.js fra cdnjs)
python3 tools/build.py test.html --local    # alt bakt inn, for lokal testing
```
`index.html` lastes opp til GitHub-repoet `mikkelstrandbergolsen-cmyk/Operasjon-Lumi-re` (GitHub Pages).
Spillet er én selvstendig HTML-fil: build.py limer inn three.js, GLTFLoader (patchet), SkeletonUtils, figurene (base64), bydata og alle skriptene i rekkefølge.

## Struktur
- `src/page.html` – HTML/CSS, HUD, meny, pause, kart, editor. `<!--SCRIPTS-->` erstattes ved bygging.
- `src/engine.js` – renderer, teksturer, bakke/veier/fortau/markeringer, bygninger (fasader, tak), kollisjon, masker, lys, tid på døgnet.
- `src/landmarks.js` – landemerker fra `assets/landmarks/*.glb` (Blender-skript i `tools/blender/`). Materialer med tekstur i GLB-filen blir Phong med normalkart på middels og høy grafikk, og Lambert med bare farge på lav (`lmPbr`). Domkirken: OSM-delene med `t === 'cathedral'` brukes bare til kollisjon, og den gamle kodemodellen er reserve.
- `assets/textures/` – PBR-teksturer fra Poly Haven (CC0), 512 px JPEG, brukt av `tools/blender/pbr.py` (`tex_mat`, `uv_box`). Kreditering i `docs/CREDITS.md`. Blender styres med MCP for Blender. Skriptene kan kjøres i den åpne Blender-økta eller med `blender --background --python tools/blender/<navn>.py`.
- `src/actors.js` – figurer (Avatar, retargeting av animasjoner), input, spiller, kamera, fotgjengere.
- `src/life.js` – biler, busser, grupper som prater, snakk med folk (rykter). Overstyrer enkelte funksjoner fra actors.js.
- `src/story.js` – A*-stifinner, steder, 7 oppdrag, oppdragsmotor, poker, UI (kart, dialog, mål, pauselogg).
- `src/home.js` – startleiligheten + generelt interiørsystem (`G.inside = 'home' | 'casino'`, `enterInterior`, `exitInterior`).
- `src/casino.js` – Salong Lumière: fasade, interiør og havnearkivet (finalen i oppdrag 7). Ingen spillbord.
- `src/season.js` – årstid (`lk-season`): vinter med skøytebane på Torvet, snø og julelys. Sommer er standard.
- `src/street.js` – gatemøbler, trafikkskilt, gatenavnskilt, holdeplassdetaljer og markeringer i veibanen, slått sammen per rute på 200 m.
- `src/post.js` – lys og bildebehandling: miljøkart (speiling), renderkjede på høy grafikk (bloom, gradering), kontaktskygger. Dynamisk oppløsning (`dynRes`) senker pikselforholdet under ca. 45 fps. Tegn med `renderFrame(scene)`, ikke `renderer.render`.
- `src/lobby.js` – hovedmeny, karakterredigering (`lk-look`), Firebase-innlogging og skylagring.
- `src/main.js` – oppstart og hovedløkke.
- `src/phone.js` – telefonen (Tab/M): meldinger, oppdragslogg, kontakter, lommebok, inventar, kamera, innstillinger (`SET`). Lastes etter main.js og pakker inn `startGame`, `startMission` og `storySave`.
- `src/homelife.js` – ting å gjøre hjemme (seng, garderobe, kjøleskap, speil, TV, tavle, laptop med sidejobber, platespiller, vindu, postkasse), trøtthet og infopanelet `infoPanel()`.
- `src/shop.js` – butikker: dører og skilt (parodinavn), åpningstider, interiørmaler som bygges ved inngang og frigis ved utgang, kjøpsmeny, varer og utstyr (kikkert, sporingsbrikke, telelinse), egen bil.
- `src/people.js` – roller for fotgjengere (`ROLE`, `roleMix`), tetthet etter klokka, politi i par, elever i flokk, hunder, fiskere på bryggene, vike for spilleren, replikker etter rolle og hukommelse. Overstyrer `npcSpawn` og `npcUpdate`.
- `src/lore.js` – Fyrlykta-meldinger, 24 lysmerker og Brannboka 1892, 12 informanter med tillit, avisa Sør-Posten, spilldag og ukedag. Tilstand i `PHONE.extra.lore` (`lo()`).
- `data/city.json` – bydata generert av `tools/city.py` fra `data/osm-raw/*.osm` (bare de to første filene brukes nå: Kvadraturen og Odderøya).
- `data/flekk.json` + `data/terrain_flekk.*` – Flekkerøya (nordre del), laget med `tools/city.py --flekk` og `tools/terrain.py --flekk` fra `data/osm-raw/flekkeroy-overpass.osm`. Fastlandet i utsnittet vises som sjø.
- `src/side.js` – 12 sideoppdrag (S1–S12), ett per informant når tilliten er minst ★★. Kjører på samme motor via `curM()` i story.js. Hovedoppdraget står på vent og fortsetter der det slapp. Nye stegtyper: `choice`, `when`, `nextday`, `drive`, `cargo`, `need` og `look`, og steg kan ha `if`/`not` (flagg fra valg). Ferdige oppdrag ligger i `PHONE.extra.side.done`.
- `src/heat.js` – varme (0–100, `PHONE.extra.heat`). Stiger av lysmerker, sideoppdrag, hovedoppdrag, fartsbøter og storgevinst (via `evAdd`). Synker over tid, raskere hjemme og i det trygge huset (S7, valget «quiet»), og med nytt antrekk én gang per spilldag. Nivå 25: varsel i HUD. Nivå 50: skygge i grå frakk som kan ristes av (over 75 m i 12 s) eller konfronteres [E]. Nivå 75: meldinger kommer forsinket (avlytting), og en svart bil står utenfor hjemmet.
- `src/region.js` – regioner. `REGION` ('by' eller 'flekk') settes i build.py fra `localStorage` `lk-region`, og `CITY`/`TERR_META` velges etter den. Sjøtaxi fra gjestehavna og fra brygga på Flekkerøya lagrer, bytter `lk-region` og laster siden på nytt. Oppdragene i akt 1 står på pause på Flekkerøya (`nextStep`, `spawnList`, `storyUpdate` og banneret gjør ingenting der). Landemerker, Fiskebrygga, kasino og spesialbutikker finnes bare i byen. Nytt spill starter alltid i byen.
- `assets/ubc_m.glb`, `ubc_f.glb` – figurer fra Quaternius «Universal Base Characters» (CC0), pakket av `tools/chars.py` (kropp, øyne, bryn, frisyrer, glattet kropp og klessoner `_ZONE`). `BodyLo` er en forenklet kropp (2 600 trekanter, laget med `tools/decimate.py`) med samme punkter som `Body`, og den brukes lenger unna enn 10 m. `ubc_skin.json` er mørk hudtekstur. `anims.glb` er Xbot-animasjoner fra three.js-eksemplene, retargetet til UE-skjelettet via `UE2MX`. Se `assets/LISENSER.md`.
- Figurenes utseende (`look`): `top`, `bot`, `shoe`, `sleeve` (0 = korte ermer), `jacket` (dress med skjorte), `tie`/`tieC`, `skin` (0/1), `hair` (indeks), `hairC`, `beard`, `hat`/`hatC`, `height`, `wide`. Klærne farges i shaderen (`avBodyMat`), hatten er en fedora på hodebeinet.

## Viktige fakta
- Koordinater: meter, x øst, z sør, origo ved Torvet (58.14628 N, 7.99695 E).
- Lagring: `localStorage` `lk-save` (fremdrift), `lk-look` (karakter) og `lk-region` (hvor du er). Skylagring i Firestore `saves/{uid}` bare på github.io-adressen.
- Claude-artifactvisningen blokkerer `fetch()` og blob-URL-er: GLTFLoader er patchet til data-URL-er og vanlig TextureLoader. Ikke fjern disse patchene i build.py.
- Terreng (`data/terrain.png`, `tools/terrain.py`): geometri bygges flatt på GROUND, og shaderen (patchet `Material.prototype.onBeforeCompile` i engine.js) løfter alt med `terrD(x, z)`. Ekte bakkehøyde er `groundY(x, z)`. Logikk som projiserer 3D-punkter til skjermen må bruke `groundY`. Materialer som ikke skal løftes, får `noTerrain(m)`.
- Avstandskulling (`cullAdd`/`cullTick` i engine.js): bygg og store bakkelag skjules bak tåka, veier etter 900 m og markeringer etter 500 m. På Flekkerøya er byggrutene 420 m og bakkerutene 400 m (220/200 i byen).
- Bakkelagene bruker `depthWrite: false` + `renderOrder` (groundLayer) mot flimring. Ikke slå på logarithmicDepthBuffer (gir gjennomsiktige hus på iPhone).

## Testing (Playwright)
```
pip3 install playwright && python3 -m playwright install chromium
python3 tools/build.py test.html --local
python3 tests/csp_check.py          # figurene laster under artifact-sikkerhetsregler (skal si AV.ready = True)
python3 tests/playthrough.py        # jukser seg gjennom alle 7 oppdrag til poker – skal ende med FERDIG
python3 tests/side_check.py         # spiller gjennom sideoppdragene S1–S12 (alle skal få done: true)
python3 tests/heat_check.py         # varmesystemet: nivåer, skygge, avlytting, bil, antrekk
python3 tests/screenshots.py "navn=JS-uttrykk" ...   # skjermbilder til tests/shots/
```

## Ønsker fra Mikkel som ikke er gjort ennå
- Lyd (skritt, trafikk, havn, kasinomusikk, oppdragsmusikk).
- Kjøre bil/scooter/båt/helikopter selv (eldre versjoner hadde helikopter og scooter).
- Mer varierte oppdrag; kapittel 2 på Flekkerøya (reise med båt/helikopter).
- Flere klestyper på figurene (frakk, skjørt, ekte jakkeslag) og vanlige kroppsproporsjoner (bare Superhero-kroppene er gratis).
- Flere landemerker bygget for hånd: Kilden, Fiskebrygga, Christiansholm, Markens gate.
- Butikker og leiligheter på ekte adresser.
