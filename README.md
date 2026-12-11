# Operasjon Lumière – Kristiansand 1:1

Agentspill i nettleseren, satt i Kristiansand sentrum bygget fra OpenStreetMap.

**Spill:** https://mikkelstrandbergolsen-cmyk.github.io/Operasjon-Lumi-re/

## Bygge spillet
Krever Python 3 (følger med macOS).

```
python3 tools/build.py index.html
```

Den nye `index.html` er hele spillet i én fil.

## Mapper
| Mappe | Innhold |
|---|---|
| `src/` | Spillkoden (JavaScript) og HTML/CSS |
| `data/` | Bydata (`city.json`) og rå kartfiler fra OpenStreetMap |
| `assets/` | 3D-figurer og animasjoner |
| `vendor/three/` | three.js r128 |
| `tools/` | Byggeskript og kartkonvertering |
| `tests/` | Automatiske tester |

Se `CLAUDE.md` for detaljer.

Kartdata © OpenStreetMap-bidragsytere (ODbL).
