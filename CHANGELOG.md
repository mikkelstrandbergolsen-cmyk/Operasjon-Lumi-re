# Endringslogg

## 2026-12-12 (Claude, del 2.9 interiører, biler og folk)
- Mer inventar i butikkene, stasjonsvogn, SUV og pickup, og kontorfolk, anleggsarbeidere og servitører.

## 2026-12-12 (Claude, del 2.8 vann)
- Ekte speiling i vannet på høy grafikk, skum langs kysten og båter som går i ruter med kjølvann.

## 2026-12-12 (Claude, del 2.7 bydeler)
- Stakittgjerder i Posebyen, moderne blokker på Tangen, parasoller, livvaktstårn og volleyballnett på Bystranda.

## 2026-12-12 (Claude, del 2.6 landemerker)
- Rådhuset og stasjonen som teglbygg fra Blender (`tools/blender/teglbygg.py`).

## 2026-12-12 (Claude, del 2.5 Odderøya)
- Svaberg (Poly Haven rock_01) i bratte og lave partier, tettere furuskog i flekker, grusstier.

## 2026-12-12 (Claude, del 2.4 tak og butikkfasader)
- Takrenner, nedløp, pipebeslag, takbokser, beslag på brystninger, utstikkerskilt og variert markisefarge.

## 2026-12-12 (Claude, del 2.3 overlappende bygg)
- `tools/overlap_fix.py`: 27 overlappende grunnflater i byen og ett duplikat på Flekkerøya rettet.

## 2026-12-12 (Claude, del 2.2 kveldslys)
- 653 parklykter langs gangveier og stier i sentrum, mer himmellys om natta.

## 2026-12-12 (Claude, del 2.1 veier)
- Asfalt med Poly Haven-tekstur og normalkart, slitasje langs veien, kantstein med høyde, gangfelt fra kant til kant, linjer som stopper før gangfelt.
- Full gangfelttest (`gangfelt_hele`) i geo_check. Sideoppdragstesten venter lenger på S10 og venter på et ledig øyeblikk i snikesteg.
- Rettet: vaktene i snikesteg kunne få patruljepunkt inne i bygg og stå fast (S7).
- Engangskopi av lagringer fra kasino-utgaven. Publisert på den gamle lenken.

## 2026-12-12 (Claude, etter Codex)
- Git-repo opprettet, Codex sin tilstand lagret uendret som første commit.
- Løvtekstur: bladene tegnes innenfor kortet (radius maks cirka 115 av 128 px), så kronene får færre rette kanter.
- Bjørkebark mørknet fra `d7d3ba` til `a9a596` (var nesten hvit i sol). `kyst.json` bygget på nytt i Blender, bare `bjork0` og `bjork1` endret.
- Nye etterbilder (20 steder x 5 tidspunkt) og ytelsesmåling. Codex sine etterbilder ligger i `docs/visuell/etter_codex`.
- Dokumenter: `VISUAL_PROGRESS.md`, `VISUAL_AUDIT.md`, `PERFORMANCE.md`, `ASSET_LICENSES.md`, `KNOWN_ISSUES.md`, `CHANGELOG.md`.

## 2026-12-12 (Codex)
- Gamblingfri utgave: bordspill fjernet, kasinoet er Salong Lumière med arkiv, egen lagring `lk-fri-`.
- Fortausklipping mot bygg (`src/geometry.js`), fotgjengerruter utenom hus.
- 36 Blender-modeller i `tools/blender/kyst.py`: 16 trær, busker, vinduskarmer, dører, balkong, pullerter, fendere.
- Fasadedetaljer og løv nær kamera (`src/kyst.js`), to bølgeskalaer, justert sol og gatelys.
- `docs/RAPPORT.md`, `docs/KILDER.md`, `docs/sammenlign.html`, testene `geo_check.py`, `overlapp.py`, `vinkler.py`, `visuell.py`, `bildetid.py`.
