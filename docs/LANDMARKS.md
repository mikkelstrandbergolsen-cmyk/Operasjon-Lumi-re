# Landemerker modellert i Blender

Arbeidsflyt: et Python-skript per landemerke i `tools/blender/` bygger modellen i spillets koordinater og eksporterer `assets/landmarks/<id>.glb`. `build.py` baker alle `.glb`-filene i den mappa inn i HTML-fila (`LM_DATA`). `landmarks.js` laster dem, gjør materialene om til Lambert slik resten av byen bruker, og viser en enkel blokk hvis en modell mangler eller feiler. OSM-blokkene på samme sted tegnes ikke, men beholdes til kollisjon.

```
blender --background --factory-startup --python tools/blender/kunstsilo.py
python3 tools/build.py test.html --local
```

Krever Blender (installert med `brew install --cask blender`). MCP-tillegget for Blender er ikke installert: skriptene kjøres direkte og trenger det ikke.

## Kunstsilo

| Hva | Verdi | Kilde |
|---|---|---|
| Omriss | 9 punkter, 37 × 70 m | OSM way 109879084 (building=civic, 8 etasjer) |
| Silodelen | 10 × 51 m midtbånd | OSM building:part 938171722 |
| Antall siloer | 30 | Mikkel |
| Silohøyde | 37,5 m | Mikkel (cirka 37–38 m) |
| Plassering | 3 rader × 10, sylinderdiameter cirka 5 m | MÅ VERIFISERES |
| Østre, lavere bygg | 26,8 m | OSM-regel (8 etasjer × 3,2 + 1,2). MÅ VERIFISERES |
| Vindusbånd på østre bygg | 7 bånd | MÅ VERIFISERES |
| Farge | lys betong `#dcd8cf`, kant `#bdb8ad` | MÅ VERIFISERES |
| Filstørrelse | 110 KB (`.glb`), 147 KB inne i HTML | målt |
| Ytelse | 60 FPS, verste bilde 17,7 ms (M4, høy grafikk) | målt |

Merk: omrisset til hele bygget manglet i `city.json`, fordi `tools/city.py` dropper bygg som har bygningsdeler. Bare silodelen var med, og den var bare 10,8 m høy. Omrisset legges nå til i minnet fra `landmarks.js`. `city.json` er ikke endret.
