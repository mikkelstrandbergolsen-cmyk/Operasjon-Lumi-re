# Operasjon Lumière – Kristiansand 1:1

Gamblingfri etterforskningsutgave. Lagringen bruker prefikset `lk-fri-`, og lagringer fra den gamle kasino-utgaven kopieres over ved første oppstart. Innlogging og skylagring virker bare på GitHub-adressen. Den gamle utgaven ligger i grenen `kasino-utgave`.

[Sammenlign sju kameravinkler](docs/sammenlign.html) • [Les gjennomgangen](docs/RAPPORT.md) • [Se kilder og verktøy](docs/KILDER.md)

WASD eller piltastene styrer figuren. Bruk E ved dokumentene i Salong Lumière. Telefonen åpnes med Tab eller M.

Spill på https://mikkelstrandbergolsen-cmyk.github.io/Operasjon-Lumi-re/. Bygg `index.html` til GitHub Pages med `python3 tools/build.py index.html` (Three.js fra cdnjs), og `test.html` til testene med `--local` (Three.js inkludert). De interne navnene CAS, casino og casino.js er beholdt for å unngå å bryte koblinger mellom kart, dører, interiør, lyd og oppdrag. I spillet er stedet en salong med arkiv.

## Gjenta kontrollen

Krever Python 3, Playwright og Chromium. Test av overlapp krever i tillegg Shapely 2. Blender-kontrollen kjøres i en egen bakgrunnsprosess.

```sh
python3 tools/build.py test.html --local
python3 tests/csp_check.py
python3 tests/playthrough.py
python3 tests/geo_check.py
python3 tests/overlapp.py
python3 tests/audit.py docs/ny-kontroll
python3 tests/vinkler.py docs/utgangspunkt.html docs/kamera-for
python3 tests/vinkler.py index.html docs/kamera-etter
python3 tests/bildetid.py
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python tools/blender/kontroll_fri.py
```
