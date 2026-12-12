# Fremdrift

Hovedrepo: `mikkelstrandbergolsen-cmyk/Operasjon-Lumi-re` (offentlig, GitHub Pages). Grenen `kasino-utgave` er bare et arkiv av den gamle versjonen. `Lumiere-Fri` på GitHub er en privat sikkerhetskopi.

Sist oppdatert 2026-12-12 av Claude etter at Codex stoppet midt i arbeidet.

## Status for hver fase

| Fase | Status |
|---|---|
| Gjenopprettingspunkt | Ferdig. Hovedrepo `Operasjon-Lumi-re`, sikkerhetskopi i det private `Lumiere-Fri`. Første commit er Codex sin tilstand uendret. `startpunkt.tgz` ligger lokalt (ikke i git), kontrollsum i `startpunkt.sha256`. |
| 1 Geometri | Delvis (gangfelt ferdig i del 2.1). Ganglinjer: 0 av 27 107 punkter i hus. Tegnede fortausbiter: 0 av 28 841. Bygg: 0 svever, 0 under bakken av 1 828. Gangfelt: 0 feil av 194 i den fulle testen. Overlappende grunnflater: 23 kandidater i byen, ikke rettet. |
| 2 Vegetasjon | Delvis. 16 tremodeller (8 arter x 2) og 3 busker fra `tools/blender/kyst.py`, med løvkort i nærheten (80-140 m). Bjørkebarken er mørknet, og løvteksturen holder seg innenfor kortet. Gress, blomster, lyng, mose: ikke gjort. |
| 3 Fjell og terreng | Ikke gjort. Odderøya mangler svaberg og skog (se «Skog» og «Bakke» i `docs/visuell/etter`). |
| 4 Modulbygg | Påbegynt. Vinduskarmer (4 typer), dører (4 typer) og balkong fra Blender, plassert av `fronts()` i `src/kyst.js`. Takrenner, pipebeslag, takbokser, utstikkerskilt og markiser i kode (2.4). Ingen egne Blender-modeller for tak ennå. |
| 5 Bydeler | Ikke gjort ut over fargejusteringer. |
| 6 Landemerker | Domkirken og Kilden uendret fra originalen (Poly Haven-teksturer). Ingen nye landemerker. |
| 7 Veier | Del 2.1 ferdig (se under). |
| 8 Vann | Delvis. To bølgeskalaer, mørkere sjø, pullerter og fendere ved Fiskebrygga. Ingen båter eller skum. |
| 9 Lys | Delvis. Lavere sol, lysfelt under gatelykter, parklykter (2.2). |
| 10-16 | Ikke gjort, bortsett fra lyd i `src/audio.js` som fantes fra før. |
| 17 Ytelse | Målt, se `PERFORMANCE.md`. |
| 18 Kvalitetssikring | Bilder fra 20 steder x 5 tidspunkt i `docs/visuell/for` og `docs/visuell/etter`. |
| 19 Referansekvartal | Påbegynt (Torvet, Markens, Domkirken, Park). |
| 20 Dokumentasjon | Denne fila, `VISUAL_PLAN.md`, `VISUAL_AUDIT.md`, `PERFORMANCE.md`, `ASSET_LICENSES.md`, `KNOWN_ISSUES.md`, `CHANGELOG.md`, `docs/RAPPORT.md`, `docs/sammenlign.html`. |

## Del 2 (oppdrag fra Mikkel 2026-12-12)

Rekkefølge: 1 veier, 2 kveldslys, 3 overlappende bygg, 4 tak og butikkfasader, 5 Odderøya og Baneheia, 6 landemerker (Christiansholm, rådhuset, stasjonen), 7 bydeler (Posebyen, Tangen, Bystranda), 8 vann, 9 butikkinteriør, biler og folk, 10 vær, lyd, kamera, fotomodus og grafikkprofiler. Commit og push etter hvert punkt. Bilder i `docs/del2/<punkt>/for|etter`, tatt med `tests/punkt_bilder.py`, ytelse med `tests/ytelse.py`.

### 2.1 Veier – ferdig
- Asfalt: Poly Haven Asphalt 02 (CC0) i verdenskoordinater, 3 x 3 m, normalkart på middels og høy (`asphaltMat` i engine.js). Slitasje (hjulspor, skitne kanter, lapper, sprekker, midtfuge) i egen tekstur langs veien, 24 m per gjentak, multiplisert i shaderen. Teksturene bakes inn som data-URL-er (`TEXJ` i build.py).
- Kantstein: granitt med høyde 13 cm og bredde 22 cm (`buildCurbs`). Senket ved gangfelt, åpen i kryss, innkjørsler og ved hus. Ruter på 200 m, skjules etter 500 m.
- Gangfelt: kuttes nå ved asfaltkanten (`crossEdges` i geometry.js) og forlenges der de stoppet i veien. Punkt-gangfelt ved kryss prøver alle veier gjennom punktet (før lå mange av dem på langs i veien). Midt- og kantlinjer stopper 1 m før gangfeltet.
- Ny test `gangfelt_hele` i `tests/geo_check.py`: hver halve meter langs stripen, og begge ender mot fortau. Før: 89 feil av 200. Etter: 0 feil av 194 (6 tegnes ikke fordi de ikke krysser en bilvei, ender i en annen vei, i sjøen eller i et hus).
- Ytelse: uendret (60 fps i alle moduser, `docs/del2/vei/ytelse_*.json`).
- Funnet underveis i sideoppdragstesten:
  - S10: testen ga opp skyggingen (444 m, ca. 5 min) før gjesten kom fram. Samme i kasino-utgaven. Testen venter nå lenger.
  - S7 (Codex-feil): vakt 2 fikk et patruljepunkt inne i et bygg og sto fast og snudde seg. Patruljepunkter i snikesteg velges nå med `spotNear` (story.js). Testen går nå inn først når ingen vakt ser målet, slik en spiller ville gjort. Før gikk den inn i samme øyeblikk som vaktene startet og ble sett hver gang.

### 2.2 Kveldslys – ferdig
- 653 parklykter (3,6 m, mørkegrønn stolpe med varm lanterne) langs gangveier og stier i sentrum (x -700 til 800, z -650 til 700), hver 16. m, ikke nærmere enn 12 m fra en gatelykt. 32 i Wergelandsparken. De lager lysfelt på bakken og glød som gatelyktene, og står i `W.lampPos` (kollisjon og geometritest).
- Litt mer himmellys om natta (hemi 0,53 mot 0,40, blåere og lysere bakkefarge), så trær og plener ikke blir svarte. Ingen ekstra tåke.
- Ytelse: 60 fps i alle moduser, cirka 4 % flere trekanter (`docs/del2/lys/ytelse_*.json`).
- Gjenstår: lysfeltene er fortsatt teksturer på bakken, ikke ekte lys på fasader og trær.

### 2.3 Overlappende bygg – ferdig
- `tools/overlap_fix.py` (ren Python, ingen Shapely) retter grunnflatene i `data/city.json` og `data/flekk.json`. Kjør den etter `tools/city.py`. `--sjekk` teller bare.
- Det laveste bygget (ved lik høyde det minste) får punkter hver 20. cm langs kanten. Punkter inne i nabobygget skyves ut til kanten (+3 cm), og så forenkles kanten igjen.
- Byen: 27 par over 1 m² (målt i et rutenett på 10 cm; Shapely-testen fant 23) → 0. 24 bygg endret, til sammen 54 m² mindre grunnflate.
- Flekkerøya: én «garasje» var et OSM-duplikat rundt et bolighus (41,8 m² overlapp). Garasjen er fjernet.
- Formatet er uendret. Ingen kode bruker byggnumre.
- Synlig forskjell er liten, fordi overlappene var smale striper inne i kvartalene (`docs/del2/bygg/`). Ytelsen er uendret, 60 fps.

### 2.4 Tak og butikkfasader – ferdig
- Saltak: takrenner langs begge takfotene og nedløp ned til sokkelen (mørk grå, svart på trehus).
- Piper: beslag på toppen og fire farger (tegl og grå puss). Fargen velges fra posisjonen, så tilfeldighetene for resten av byen ikke forskyves.
- Flate tak over 90 m²: én til fire takbokser (trapperom i fasadefargen på store tak, ventilasjon og vifter i grått). De har egen tilfeldighetsgenerator. Brystningen har fått et lyst beslag.
- Butikker: markisefargen var nesten alltid rød, fordi første tall fra den seedede generatoren er for likt for nabofasader. Det er rettet. 28 % av butikkene har ingen markise, og 45 % av butikkene over 7 m har et utstikkerskilt med jernarm. Skiltene bruker de samme generiske navnene som før (`SHOPN`: KAFFEBAREN, URMAKER, BAKERI osv.), ingen ekte merkevarer.
- Bilder i `docs/del2/tak/`.

### 2.5 Odderøya – ferdig (Baneheia gjenstår, se under)
- Svaberg: `rockify()` i engine.js blander Poly Haven rock_01 (Rob Tuytel, CC0, `assets/textures/berg_farge.jpg`) inn i gress, skog og bakke der terrenget er bratt, lavt ved sjøen (under ca. 4 m) og i flekker. Gjelder bare Odderøya (z > 880) og hele Flekkerøya. Teksturen leses i verdens-xz, så bratte skrenter får striper. Triplanar mapping er neste steg hvis det blir for synlig.
- Furuskog: skogflaten på Odderøya har 2400 trær på høy grafikk (1500 på middels og 600 på lav), mot 900 før. De står i flekker med lysninger, ikke i bratte svaberg, ikke under ca. 2,5 m over havet og ikke nær stier. 80 % er furu med høy rødbrun stamme og krone høyt oppe. Nært kameraet brukes Blender-furua fra `kyst.json`. Taket på antall trær er hevet til 1100/2800/4800.
- Stier: `path` og `track` overalt, og gangveier på Odderøya og Flekkerøya, har fått grus (tegnet i kode) i stedet for heller. Stiene følger terrenget som før.
- Skogbunnen er tonet mørkere i skogmaterialet. Det synes lite, fordi gresspolygonene fra OSM ligger over skogflaten.
- **Baneheia er ikke gjort.** Den ligger nord for kartet. Bydataene går til 58,1525 N (ca. 690 m nord for Torvet), og ingen av OSM-filene i `data/osm-raw` dekker Baneheia. Den krever nye OSM-data og ny terrengmodell fra Kartverket. Avventer Mikkels svar.

### 2.6 Landemerker – ferdig
- `tools/blender/teglbygg.py` lager `assets/landmarks/raadhus.glb` (0,30 MB) og `stasjon.glb` (0,36 MB). Kjør: `blender --background --factory-startup --python tools/blender/teglbygg.py`.
- Rådhuset: tegnet av Carl Emil Kaurin, bygget 1863–64 og innviet 15. september 1864, rød teglstein (no.wikipedia.org). OSM-omriss, to etasjer, valmet skifertak, rundbuede vinduer, lyse etasjebånd, gesims og sokkel, inngang midt på langsiden. Etasjehøyde, vindusform og takvinkel: MÅ VERIFISERES.
- Stasjonen: tegnet av Paul Due og åpnet 1895 med Setesdalsbanen (banenor.no). Murt i tegl, fordi det kom murtvang etter bybrannen i 1892 (lokalhistoriewiki.no). Tre etasjer i den vestre delen og to i den østre, valmede skifertak. Teglfarge, vinduer og etasjetall: MÅ VERIFISERES mot foto.
- Rød tegl: `assets/textures/rodtegl_farge.jpg` er farget fra den samme Poly Haven-filen som den grå teglen (Brick Wall 08) og bruker `tegl_normal.jpg`.
- Christiansholm hadde allerede en Blender-modell (`tools/blender/christiansholm.py`) og er ikke endret.
- OSM-omrissene står i `LM.list` (landmarks.js), så OSM-blokkene ikke tegnes, men de brukes fortsatt til kollisjon.

### 2.7 Bydelenes særpreg – ferdig
- Posebyen: hvite stakittgjerder der trehusene har forhage mellom vegg og fortau (153 m, 29 stykker), og mest teglrøde tak. Gjerdene ligger i gatesystemet (`streetDistricts` i street.js) og slås sammen per rute på 200 m.
- Tangen: boliger og kontorer på minst 3 etasjer øst for Otra (omtrentlig avgrensning, x 470–900, z −260–90, MÅ VERIFISERES) blir lyse eller mørke funkisblokker med balkonger og glassrekkverk.
- Bystranda: 16 parasoller med solsenger (6 på lav grafikk), livvaktstårn og volleyballnett om sommeren. Om vinteren er stranda tom.
- Bilder: `docs/del2/bydel/for|etter` og `for_etter.jpg`. Kamerasettet heter 'bydel' i `tests/punkt_bilder.py`.

### 2.8 Vann – ferdig
- Ekte speiling på høy grafikk (`vannSpeil` i kyst.js): scenen tegnes speilvendt om vannflaten (y = 0) til et rendermål på en tredjedel av skjermoppløsningen, med klippeplan, og vannet blander inn bildet etter vinkelen (fresnel, 16–76 %), litt forskjøvet av bølgenormalene. Middels og lav beholder miljøkartet.
- Skum langs kysten (`vannSkum`, middels og høy): en brutt hvit stripe innenfor ca. 5 m fra land. Kystavstanden regner nå strendene i OSM som land, fordi de ofte går lenger ut enn landmasken (det gjelder også den eksisterende kyststripen).
- Båter i fart (`vannBaater`): 2, 4 eller 6 båter (lav, middels, høy) går i faste ruter mellom punkter på åpent vann, minst 24 m fra land, og har kjølvann. Rutene lages med fast frø, så de er like hver gang.
- Kostnad: speilpasset tegner scenen én gang til (ca. 1,6 ganger så mange tegnekall på høy).
- Bilder: `docs/del2/vann/for|etter` og `for_etter.jpg`. Kamerasettet heter 'vann'.

### 2.9 Butikkinteriører, biler og folk – ferdig
- Butikkinteriører (`buildShop` i shop.js): alle butikker har fått navneskilt over disken, taklys, sokkel, aksentstripe og matte ved døra, og noen har potteplanter. Inventar etter type: kjøledisk og fruktkasser (dagligvare), drikkekjøler og bladhylle (kiosk), lesebord og lenestol (bokhandel), skjermbord og stor skjerm (elektronikk), blomsterbøtter (blomster), bakstmonter (kafé). Midthylla er flyttet bakover og fjernet der den sto i veien. Bilder: `tests/interior_bilder.py`, `docs/del2/int/`.
- Biler (`carModel` i life.js): nye typer stasjonsvogn (`stv`), SUV (`suv`) og pickup (`pickup`), bygget av de samme delene. De brukes både i trafikken og blant parkerte biler (drive.js).
- Folk (`ROLE` i people.js): kontorfolk i dress og slips (mest i rushtida), anleggsarbeidere i refleksfarger (07–16) og servitører (10–23, flest rundt Markens), med egne replikker.
- Bilder: `docs/del2/int/for_etter.jpg` og `docs/del2/int/biler_folk_for_etter.jpg`.

## Neste steg (forslag i prioritert rekkefølge)

1. Del 2.10 vær/lyd/kamera/fotomodus/grafikkprofiler.
2. Baneheia ligger utenfor kartutsnittet (bydataene slutter ca. 690 m nord for Torvet) og trenger nye OSM-data og terreng. Venter på svar fra Mikkel.
3. Løvkort som står på skrå mot kameraet gir fortsatt striper. Vurder kryssede kort eller å vri kortene mot kameraet.

## Slik fortsetter du

```
python3 tools/build.py test.html --local   # til testene
python3 tools/build.py index.html           # til GitHub Pages
python3 tests/csp_check.py            # AV.ready = True
python3 tests/playthrough.py          # skal ende med FERDIG
python3 tests/geo_check.py
python3 tests/audit.py /tmp/audit     # errors: []
python3 tests/visuell.py etter        # 20 steder x 5 tidspunkt + bildetid (synlig Chrome)
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/blender/kyst.py
```
`kyst.py` skriver `assets/kyst.blend` og `assets/kyst.json` og gir samme resultat hver gang.
