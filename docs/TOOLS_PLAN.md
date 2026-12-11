# Verktøy i GitHub-Tools: vurdering og plan

Mappe: `~/Desktop/GitHub-Tools`. Alle sju repoene er lastet ned som zip-filer, uten git.
Ingenting er installert eller endret. Dette er bare en plan.

På Macen finnes allerede Node 24, npm, Python 3.13 og Playwright. Blender, ffmpeg og uv er ikke installert.

## Kort oversikt

| Repo | Hva det er | Lisens | Bruk i spillet? |
|---|---|---|---|
| mcp-for-blender | Lar Claude styre Blender (modellere, eksportere) | MIT/GPL-3 | Ja, som verktøy for landemerker (fase 4). Ikke kode inn i spillet. |
| pixelfx | 244 pikselkunsteffekter i ren JS | MIT | Delvis: noen få effekter, men pikselstilen passer dårlig |
| lemo-opuscar | Filmstiler for å lage video i kode | Kode MIT, dokumentasjon CC BY-NC | Nei i spillet. Mulig til trailer. |
| video-shotcraft | Reklamefilm fra skjermbilder (Remotion) | Apache-2.0 | Nei i spillet. Mulig til trailer. |
| librosa | Lydanalyse i Python | ISC | Bare som testverktøy for lyden |
| react-three-rapier | Fysikk for React + react-three-fiber | MIT | Nei |
| manim | Matteanimasjoner i Python | MIT | Nei |

## Hvert repo

### mcp-for-blender: mest nyttig

- **Hva:** et Blender-tillegg og en MCP-server. Med dem kan jeg bygge og justere 3D-modeller i Blender og eksportere dem som `.glb`.
- **Nytte:**
  - Landemerkene i fase 4: Kildens bølgevegg i eik, de 30 silosylindrene på Kunstsilo og det runde tårnet på Christiansholm. Slike kurvede former er tungvinte å lage i kode.
  - Bedre biler og båter.
  - Det kan også eksportere mindre detaljerte versjoner (LOD) av modellene.
- **Avhengigheter:**
  - Blender (gratis, cirka 1 GB);
  - `uv` (Python-pakkeverktøy);
  - en MCP-oppføring i Claude Code (`claude mcp add blender uvx mcp-for-blender`);
  - Blender-tillegget.
  
  README foreslår `curl … | sh`. Jeg anbefaler heller den manuelle installasjonen, så vi ser hvert steg.
- **Integrasjon uten å ødelegge noe:**
  - Bare de eksporterte `.glb`-filene kommer inn i spillet, i `assets/landmarks/`. De komprimeres slik figurene er i dag.
  - `build.py` baker dem inn som base64 gjennom den samme patchede GLTFLoader-veien som figurene bruker allerede. Patchene beholdes.
  - Hvert landemerke får fortsatt OSM-polygonet sitt som kollisjon, slik Domkirken gjør i dag.
  - Hvis en modell mangler, faller spillet tilbake til dagens blokk.
- **Varsler:**
  - Tillegget kjører vilkårlig Python inne i Blender.
  - Noen funksjoner (Sketchfab, Hyper3D, Meshy, Tripo, World Labs) bruker eksterne tjenester. Noen av dem krever konto, API-nøkkel eller betaling, og det er punkt 9 og 10 i listen din. Jeg bruker bare egen modellering, og eventuelt Poly Haven (CC0). Ingen nøkler havner i Git.
  - Den har telemetri, som kan slås av. Jeg slår den av.
  - Filstørrelse: hvert landemerke bør holdes under cirka 200 KB komprimert av hensyn til mobil.

### pixelfx: kan brukes litt

- **Hva:** effekter i ren JavaScript uten avhengigheter. De tegnes i en liten pikselbuffer og kan eksporteres som spritesheets.
- **Problem:** spillet har realistisk noir-stil i 3D, og pikselkunst vil se fremmed ut i byen.
- **Mulig nytte:**
  - Overganger i mellomsekvenser, for eksempel CRT-av, iris eller glitch.
  - Fyrverkeri over havna.
  - Konfetti eller mynter når pokeren vinnes.
  - Ildfluer eller regn som spriter.
- **Avhengigheter:** ingen ved kjøring. `esbuild` trengs bare én gang for å samle effektene, fordi de er ES-moduler og `build.py` limer sammen vanlige skript.
- **Integrasjon:**
  - Lag en ferdig samlet fil `src/vendor/pixelfx.js` (IIFE, globalt `PIXELFX`) med bare de 3–5 effektene vi velger, pluss `NOTICE.md`-kreditering i `docs/CREDITS.md`.
  - Legg den inn i skriptlisten i `build.py` før `story.js`.
  - Den tegner på et eget 2D-lerret over spillet, så den rører ikke three.js-scenen.
- **Anbefaling:** test én overgangseffekt først. Den beholdes bare hvis den passer stilen.

### lemo-opuscar og video-shotcraft: til trailer, ikke inn i spillet

- **Hva:** begge lager video med kode. lemo-opuscar har stiler som `spy-titles`, `map-explainer` og `lidar-survey`, som passer godt til en Bond-aktig trailer om Kristiansand. video-shotcraft klipper reklamefilm av skjermbilder med Remotion.
- **Avhengigheter:**
  - lemo-opuscar: Node, `three@0.170`, `playwright-core`, Python-pakker (`requirements*.txt`) og ffmpeg.
  - video-shotcraft: Node, Remotion og ffmpeg.
- **Lisens:**
  - lemo-opuscar: dokumentasjon og stiler er CC BY-NC, mens filmer du lager er dine.
  - video-shotcraft er Apache-2.0. Remotion har egne lisensvilkår for firmaer, og om de gjelder deg MÅ VERIFISERES.
- **Integrasjon:** ingen i spillrepoet. Lages i en egen mappe, for eksempel `~/Documents/Lumiere-trailer`. Bare den ferdige videoen, eller en lenke til den, legges i README.

### librosa: bare testverktøy

- **Hva:** lydanalyse i Python.
- **Nytte:** spille inn lyden fra spillet i Playwright og måle nivå og frekvenser per sone. Da sjekker vi at havna, kasinoet og trafikken ikke klipper og ikke er for svake. I dag gjør jeg dette med en enkel RMS-måling.
- **Avhengigheter:** numpy, scipy og numba (Python 3.13 finnes).
- **Integrasjon:** valgfritt testskript `tests/audio_levels.py`. Ingenting i spillet endres.

### react-three-rapier: kan ikke brukes

- Det krever React og react-three-fiber v9 og en ny three.js-versjon. Spillet er ren three.js r128 uten React.
- Selve fysikkmotoren (Rapier) kunne vært brukt direkte, men den er WebAssembly på cirka 2 MB. Den kan bli stoppet av sikkerhetsreglene i Claude-visningen, og den er en utskifting av arkitekturen (punkt 4 i listen din).
- Dagens enkle bilfysikk holder for spillet.

### manim: ikke relevant

Matteanimasjoner i Python, med cairo, pango og ffmpeg. Gir ingenting til spillet.

## Forslag til rekkefølge (ingenting gjøres før du sier ja)

1. **Blender-verktøy til fase 4.** Installer Blender og uv, legg til MCP-serveren og slå av telemetri. Lag Kunstsilo først som prøve, ettersom silosylindrene er enkle å kontrollere mot fakta. Den blir en `.glb` med fallback. Mål filstørrelse og bildefrekvens på iPhone før flere landemerker lages.
2. **pixelfx, én effekt.** Prøv en overgang i mellomsekvensene. Den beholdes bare hvis den ser riktig ut.
3. **librosa som testverktøy.** Kan tas samtidig med lydsonene i fase 5.
4. **Trailer.** Når byen ser ferdig ut, eventuelt med lemo-opuscar `spy-titles` i en egen mappe.

Kan ikke brukes: react-three-rapier og manim.
