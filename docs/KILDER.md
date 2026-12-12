# Kilder og verktøy for den lokale utgaven

## Referansefoto

Disse seks bildene ble åpnet og visuelt kontrollert i nettleseren. Bildene inngår ikke i spillet. De dokumenterer utsnitt, ikke alle fasader i en gate. Modellfarger og nøyaktige bygningsmål må verifiseres der det mangler oppmåling.

| Motiv | Detaljer som ble sammenlignet |
|---|---|
| [Kvadraturen fra Lasaretthøyden, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Kvadraturen_fra_Lasaretth%C3%B8yden.JPG) | Variasjon i tak, mørke balkongbånd og trær mellom byggene. |
| [Posebyen, WCSB10](https://wcsb10.com/venue/kristiansand-and-surrounding-area/) | Liggende panel, hvit omramming, hvite og okerfargede vegger, mørke dører. |
| [Markens, Fædrelandsvennen](https://www.fvn.no/nyheter/lokalt/i/25x9bG/dette-skjer-med-butikkene-i-markens-skal-vi-flytte-blir-det-permanent) | Dype butikkvinduer, treverk, frittstående skilt og ulike soner i belegget. Bildet ble kontrollert, artikkelen ble ikke brukt som faktakilde. |
| [Fiskebrygga, Tripadvisor](https://dynamic-media-cdn.tripadvisor.com/media/photo-o/0b/da/e6/20/fiskebrygga.jpg?h=-1&s=1&w=800) | Røde og okergule gavler, båter og brutt speiling i vannet. |
| [Bystranda, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Bystranda-6.jpg) | Mørkere våt sand, krum strandlinje, gress og lave murer. |
| [Odderøya, Ut i skog og mark](https://utiskogogmark.wordpress.com/2015/07/19/odderoya-kristiansand/) | Åpent berg, lave busker, enkelte trær og tydelig helling. |

## Fagstoff

Jeg brukte søkeutdrag og nettbeskrivelser fra disse ressursene. Jeg så ingen video. Ingen av referansene er importert som tekstur eller modell.

- [Visit Norway om Kvadraturen og Posebyen](https://www.visitnorway.no/listings/byvandring-i-kvadraturen-og-posebyen/22775/) og [Fiskebrygga](https://www.visitnorway.no/listings//fiskebrygga-i-kristiansand/19910/) for bymiljø og trehus.
- [Kristiansand kommune om tilpasning til bebyggelsen i Kvadraturen](https://www.kristiansand.kommune.no/contentassets/32030004bd9547799fb69c6e96d9ec63/detaljregulering-kongens-gate-54-og-holbergs-gate-4---oppstartsmoterefe.pdf#page=10) og [Statens vegvesens oversikt over gateutforming](https://www.vegvesen.no/fag/publikasjoner/handboker/handboker-etter-hovedtema/veg-og-gateutforming-rekkverk/). Ingen påstand om samsvar med vegnormalene.
- [Epic Games om City Sample](https://dev.epicgames.com/documentation/unreal-engine/unreal-engine-5.0-release-notes?application_version=5.0) om prosedyregenerering og håndmodellering.
- [Blender om materialer](https://docs.blender.org/manual/en/dev/render/shader_nodes/shader/principled.html) og [fargestyring](https://docs.blender.org/manual/en/5.0/render/color_management/displays_views.html) om ruhet og tonegjengivelse.
- [Blender Hyper-Realistic Forest Tutorial, del 2](https://www.youtube.com/watch?v=kl--2rLn6SM). Bare videobeskrivelsen om lys og spredning av vegetasjon var grunnlag for vurderingen.

## Programmer og lisenser

- Blender 5.3.1 importerte fire eksisterende GLB-filer i bakgrunnen. Skriptet tools/blender/kontroll_fri.py kontrollerte at koordinatene var endelige og beregnet utstrekning og antall trekanter. [Modellrapport](modeller.json). Høydene er modellens totale utstrekning, ikke historiske mål. Ingen av disse modellene ble eksportert på nytt.
- Material Maker startet med versjonsflagget og oppga Godot 4.7. Det verifiserer motoren, ikke en full eksport. Verktøyet er aktuelt for sømløse materialer.
- MeshLab 2025.07 svarte på hjelpekommandoen. Den installerte Qt-utgaven har bare Cocoa, så testen av skjermløs kjøring med offscreen feilet. Aktuelt for kontroll av løse flater. Ingen nett ble endret i MeshLab.
- Modellering og materialendringer i denne runden er utført i JavaScript med Three.js r128 og Canvas. Python, Shapely 2, Playwright og Chromium ble brukt i kontrollen.
- [Eksisterende materialer og opphavspersoner](CREDITS.md) og [figurer og kartdata](../assets/LISENSER.md). Prosjektet oppgir Poly Haven og Quaternius under CC0, Three.js og Xbot under MIT, OpenStreetMap-bidragsytere under ODbL og Kartverket under CC BY 4.0. Ingen nye eksterne spillressurser ble lagt inn.
