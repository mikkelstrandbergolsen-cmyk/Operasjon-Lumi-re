# Endringslogg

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
