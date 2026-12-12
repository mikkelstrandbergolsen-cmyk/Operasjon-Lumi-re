# Fremdrift

Hovedrepo: `mikkelstrandbergolsen-cmyk/Operasjon-Lumi-re` (offentlig, GitHub Pages). Grenen `kasino-utgave` er bare et arkiv av den gamle versjonen. `Lumiere-Fri` på GitHub er en privat sikkerhetskopi.

Sist oppdatert 2026-12-12 av Claude etter at Codex stoppet midt i arbeidet.

## Status for hver fase

| Fase | Status |
|---|---|
| Gjenopprettingspunkt | Ferdig. Hovedrepo `Operasjon-Lumi-re`, sikkerhetskopi i det private `Lumiere-Fri`. Første commit er Codex sin tilstand uendret. `startpunkt.tgz` ligger lokalt (ikke i git), kontrollsum i `startpunkt.sha256`. |
| 1 Geometri | Delvis. Ganglinjer: 0 av 27 107 punkter i hus. Tegnede fortausbiter: 0 av 28 841. Bygg: 0 svever, 0 under bakken av 1 828. Gangfelt: testen krever fortsatt bare ett punkt i kjørebanen, ikke begge ender mot fortau. Overlappende grunnflater: 23 kandidater i byen, ikke rettet. |
| 2 Vegetasjon | Delvis. 16 tremodeller (8 arter x 2) og 3 busker fra `tools/blender/kyst.py`, med løvkort i nærheten (80-140 m). Bjørkebarken er mørknet, og løvteksturen holder seg innenfor kortet. Gress, blomster, lyng, mose: ikke gjort. |
| 3 Fjell og terreng | Ikke gjort. Odderøya mangler svaberg og skog (se «Skog» og «Bakke» i `docs/visuell/etter`). |
| 4 Modulbygg | Påbegynt. Vinduskarmer (4 typer), dører (4 typer) og balkong fra Blender, plassert av `fronts()` i `src/kyst.js`. Tak, renner, piper, butikkfasader: ikke gjort. |
| 5 Bydeler | Ikke gjort ut over fargejusteringer. |
| 6 Landemerker | Domkirken og Kilden uendret fra originalen (Poly Haven-teksturer). Ingen nye landemerker. |
| 7 Veier | Ikke gjort. |
| 8 Vann | Delvis. To bølgeskalaer, mørkere sjø, pullerter og fendere ved Fiskebrygga. Ingen båter eller skum. |
| 9 Lys | Delvis. Lavere sol, lysfelt under gatelykter. Kveldsbildene i parken er fortsatt svært mørke. |
| 10-16 | Ikke gjort, bortsett fra lyd i `src/audio.js` som fantes fra før. |
| 17 Ytelse | Målt, se `PERFORMANCE.md`. |
| 18 Kvalitetssikring | Bilder fra 20 steder x 5 tidspunkt i `docs/visuell/for` og `docs/visuell/etter`. |
| 19 Referansekvartal | Påbegynt (Torvet, Markens, Domkirken, Park). |
| 20 Dokumentasjon | Denne fila, `VISUAL_PLAN.md`, `VISUAL_AUDIT.md`, `PERFORMANCE.md`, `ASSET_LICENSES.md`, `KNOWN_ISSUES.md`, `CHANGELOG.md`, `docs/RAPPORT.md`, `docs/sammenlign.html`. |

## Neste steg (forslag i prioritert rekkefølge)

1. Gangfelttesten: krev kontakt med fortau i begge ender, rett feilene.
2. Odderøya: svaberg (helningsbasert materiale i terrengshaderen), furuskog med `furu0/1` fra kyst.json.
3. Løvkort som står på skrå mot kameraet gir fortsatt striper. Vurder kryssede kort eller å vri kortene mot kameraet.
4. Tak og takrenner i `kyst.py`, deretter butikkfasader i Markens.
5. Kveldslys i parken.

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
