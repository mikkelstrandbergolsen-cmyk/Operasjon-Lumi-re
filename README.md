# Operasjon Lumière – lokal etterforskningsutgave

Åpne [index.html](index.html) i nettleseren. Spillet har egen lokal lagring med prefikset `lk-fri-`. Innlogging og skytilkobling er slått av. Originalens lagringer blir ikke importert. Det er ingen publiseringsjobb i denne mappen.

[Sammenlign sju kameravinkler](docs/sammenlign.html) • [Les gjennomgangen](docs/RAPPORT.md) • [Se kilder og verktøy](docs/KILDER.md)

WASD eller piltastene styrer figuren. Bruk E ved dokumentene i Salong Lumière. Telefonen åpnes med Tab eller M.

Bygg fra denne mappen med `python3 tools/build.py index.html --local`. Flagget inkluderer Three.js i filen. De interne navnene CAS, casino og casino.js er beholdt for å unngå å bryte koblinger mellom kart, dører, interiør, lyd og oppdrag. I spillet er stedet en salong med arkiv.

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
