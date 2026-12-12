# Project Renaissance på Windows

## Avgrensning og Git

Kontrollen ble kjørt på Mac med M4. **Windows, AMD-driveren og RX 7900 XTX er ikke verifisert.** Målet oppgitt av eier er Ryzen 9 7900X, Radeon RX 7900 XTX med 24 GB, 32 GB DDR5 og 1 TB SSD. Ingen av disse spesifikasjonene er målt fra denne økten.

Utviklingsgrenen `project-renaissance` bygger på `a285361` og ligger på samme GitHub-repo. Macens lokale `main` ble stående på `6bab024`. En ekstra usporet HTML-fil på Macen ble utelatt fra grenen.

Kildekode og brukerflate ligger i `src/`, kart og terreng i `data/`, modeller og teksturer i `assets/`, Three.js i `vendor/`, produksjonsskript i `tools/` og nettlesertester i `tests/`. Oppsettet endrer ingen av spillets moduler, kart, figurer, historie, grafikkvalg eller eksisterende HTML-filer. Dagens utgave har også Ultra. Valget om tre fremtidige nivåer er utsatt til grafikkarbeidet.

## Hent grenen på Windows

Åpne prosjektet i GitHub Desktop. Klikk **Fetch origin**, åpne **Current branch**, og velg `project-renaissance`. Grenen inneholder koden, kartene, modellene, teksturene og det lokale utviklingsoppsettet.

## Verktøykontroll

På Mac ble Git 2.54.0, system-Python 3.9.6, Anaconda Python 3.13.9 med Playwright 1.66.0, Chromium, Chrome og Node 24.16.0 funnet. System-Python manglet Playwright. NumPy, Pillow og tifffile finnes i Anaconda, Shapely mangler der. Blender, Material Maker og MeshLab finnes under Applications. Ingen verktøy ble installert. PowerShell var ikke tilgjengelig på Mac.

På Windows trengs Git for Windows, 64-bit Python med venv og pip, Playwright med Chromium for testene og Chrome for den sammenlignbare ytelsesmålingen. Alt kan brukes gratis. Kartbygging fra rådata krever Shapely 2, høydeverktøyet NumPy, Pillow og tifffile. Disse, Blender og Node trengs ikke for det vanlige HTML-bygget. Ikke regenerer kart eller modeller som del av oppsettet.

```powershell
Get-Command git,py,python,node,blender -ErrorAction SilentlyContinue
py -3 -X utf8 tools/renaissance.py check
```

Kontroller også installerte apper. Chrome og Blender kan være installert uten å stå i PATH. Bruk Python 3.13 hvis tilgjengelig. Der Windows mangler `py`, bruk `python` i stedet for `py -3`. Opprett et eget miljø dersom det ikke finnes fra før.

```powershell
py -3 -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install playwright
& $py -m playwright install chromium
& $py -X utf8 tools/renaissance.py check
& $py -X utf8 tools/renaissance.py serve
```

Åpne [det lokale spillet](http://127.0.0.1:8787/test.html). Serveren lytter bare på loopback og deler bare `.renaissance/public/`. Stopp med Ctrl+C. Kommandoen `build` kan brukes uten server. Bygget inkluderer Three.js og leser tekst som UTF-8. Testene bruker Path.as_uri for stasjonsbokstaver, mellomrom og norske tegn.

## Test og måling

Kjør i et annet PowerShell-vindu i samme prosjektmappe mens serveren kjører. Vent til testene er ferdige før måling. Lukk andre tunge programmer og la målevinduet ligge øverst.

```powershell
$py = ".\.venv\Scripts\python.exe"
& $py -X utf8 tools/renaissance.py test
& $py -X utf8 tools/renaissance.py bench
Get-Content .renaissance\gpu.json
Get-Content .renaissance\profil.json
```

Testene skrives til en egen arbeidsmappe. Se `.renaissance/*.log` og `.renaissance/audit/rapport.json`. Kontroller spesielt alle tolv `done`-verdiene i sideoppdragene og siste feilliste i varmetesten. Hovedtesten flytter spilleren programmessig og hopper over enkelte handlinger. Den dokumenterer progresjon, ikke en manuell gjennomspilling.

Målingen leser WebGL fra spillets faktiske renderer. På Windows må resultatet identifisere RX 7900 XTX. Se også `chrome://gpu` for maskinvareakselerert WebGL 2. Ved SwiftShader, WARP, integrert grafikk eller skjult adapter er målet ikke bekreftet. Sjekk skjermtilkobling, Windows-grafikkvalg for Chrome, nettleserens maskinvareakselerasjon og AMD-driver før ny måling. Ingen grafikkflagg som tvinger SwiftShader på Windows er nødvendige.

## Lokale resultater

På Mac nådde hovedtesten `FERDIG`, CSP-testen viste `AV.ready = True` og geometritesten viste `STOPP OK` og `TERRENG OK` før oppsettet ble flyttet til nyere kildekode. Varmetesten rapporterte ingen feil. Skjermstørrelses- og sideoppdragstestene ble avbrutt. RX 7900 XTX og Windows-ytelse må måles på PC-en.
