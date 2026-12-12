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
| 4 Modulbygg | Påbegynt. Vinduskarmer (4 typer), dører (4 typer) og balkong fra Blender, plassert av `fronts()` i `src/kyst.js`. Tak, renner, piper, butikkfasader: ikke gjort. |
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

## Neste steg (forslag i prioritert rekkefølge)

2. Odderøya: svaberg (helningsbasert materiale i terrengshaderen), furuskog med `furu0/1` fra kyst.json.
3. Løvkort som står på skrå mot kameraet gir fortsatt striper. Vurder kryssede kort eller å vri kortene mot kameraet.
4. Tak og takrenner i `kyst.py`, deretter butikkfasader i Markens.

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
