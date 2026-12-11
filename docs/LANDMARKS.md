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

## Christiansholm festning

| Hva | Verdi | Kilde |
|---|---|---|
| Omriss | rundt, diameter 36,8 m (sirkeltilpasning) | OSM way 172698773 (civic, 2 etasjer, stein, pyramideformet tegltak) |
| Bredde | cirka 35 m | Mikkel. Stemmer med OSM. |
| Høyde på yttervegg | 7,6 m | OSM-regel (2 etasjer × 3,2 + 1,2). MÅ VERIFISERES |
| Indre tårn | 13,6 m (6 m over ytterveggen), diameter 14 m | Høyden fra Mikkel. Diameteren MÅ VERIFISERES |
| Tak | tegl: slakt over ringen, kjegle på tårnet | OSM roof:material og roof:shape. Høyder og vinkler MÅ VERIFISERES |
| Skyteskår | 16 i ytterveggen, 8 vinduer i tårnet | MÅ VERIFISERES |
| Inngangsbygg | utstikker mot nordvest, 4,5 m | OSM-omriss. Høyden MÅ VERIFISERES |
| Ytre mur | 0,9 m over bakken, åpning ved porten | OSM way 172698770 og gate-node. Høyden MÅ VERIFISERES |
| Kanoner | 4 stykker | OSM-noder historic=cannon. Utformingen er generisk |
| Farger | stein `#d3cdc1`, tegl `#8c4a34` | MÅ VERIFISERES |
| Filstørrelse | 92 KB (`.glb`), 123 KB inne i HTML | målt |
| Tegnetid | 11,4 ms per bilde ved festningen (M4, høy grafikk, med full GPU-synk), mot cirka 16 ms ved Torvet | målt |

Kollisjon: festningens omriss fra `city.json`, pluss tynne murbiter langs den ytre muren. Den eneste gangveien i OSM som krysser muren går gjennom porten, og der er det åpning.

Rettet samtidig: toalettbygg uten høyde i OSM fikk 10,8 m (tre etasjer) og så ut som boligblokker. Ett av dem står rett ved festningen. `tools/city.py` gir dem nå 1 etasje, og spillet retter de fem byggene i minnet til 4,4 m. `city.json` er ikke endret.

## Kilden teater- og konserthus

| Hva | Verdi | Kilde |
|---|---|---|
| Omriss | 6 punkter, vestsiden 93 m mot vannet | OSM way 273362400 (civic, 8 etasjer) og landrasteret i spillet |
| Arkitekter og år | ALA Architects med SMS Arkitekter, åpnet januar 2012 | kilden.com, Wikipedia |
| Areal | 16 500 m² | kilden.com |
| Eikeveggen | lokal eik i kileformede bord. Stålkonstruksjonen er cirka 100 m lang med 40 m utkrager, og eikeflaten er cirka 4000 m² | kilden.com, designboom |
| Bord | 21 mm tykke og 3 m lange | Architect Magazine |
| Støttearealer | svarte industrifasader | kilden.com |
| Høyde | 26,8 m | OSM-regel (8 etasjer). MÅ VERIFISERES |
| Bølgens form | buet flate fra takkanten med fri underkant 4–14 m ut. Nordenden går nesten ned til bakken, og sørenden står cirka 14 m høyt | MÅ VERIFISERES (ingen kilde oppgir formen i tall) |
| Foajé | glass, 9 m dyp, lyser om natta | dybden MÅ VERIFISERES |
| Farger | svart `#1e1f22`, eik `#b07f52` (bordtekstur laget i kode), glass `#33424f` | MÅ VERIFISERES |
| Filstørrelse | 77 KB (`.glb`) | målt |

Kilder: [kilden.com – bygget og arkitekturen](https://kilden.com/en/bygget-og-arkitekturen/), [Wikipedia](https://en.wikipedia.org/wiki/Kilden_Performing_Arts_Centre), [designboom](https://www.designboom.com/architecture/ala-architects-kilden-performing-arts-center/), [Architect Magazine](https://www.architectmagazine.com/?p=167467), [Blumer Lehmann](https://www.blumer-lehmann.com/en/references/referencetimber-kristiansand-kilden-performing-arts-center.html).

## Kristiansand domkirke (ny modell, runde 3)

| Hva | Verdi | Kilde |
|---|---|---|
| Stil, år, arkitekt | nygotisk korskirke, vigslet 18. mars 1885, Henrik Thrap-Meyer, 700 000 teglstein | snl.no, lokalhistoriewiki.no |
| Materiale | grå tegl («The gray, brick church») | Wikipedia (en) |
| Mål | 70 × 39 m og tårn 70 m (snl), men Wikipedia sier 60 m lang. Modellen følger OSM-delene (cirka 60 m) | snl.no, Wikipedia, OSM |
| Retning | alter i vest, tårn og hovedinngang i øst mot Torvet, korsarmer nær koret | snl.no, lokalhistoriewiki.no |
| Plan | skip 26 × 23 m, korsarm 14 × 39 m, kor og apsis, fire runde trappetårn, forhall 7 × 22,5 m | OSM building:part i `data/city.json` |
| Høyder | mønet på 19 m, trappetårnene 19 m, tårnmuren 38 m og spiret til cirka 70 m | OSM og OPPDRAG_RUNDE3 (kote 38) |
| Tak og spir | skifer, åttekantet kobberspir med fire spirgavler og fire småspir, kule og kors | MÅ VERIFISERES (følger den forrige modellen og oppdraget) |
| Vinduer | spissbuer, rosevinduer i korsarmgavlene og på tårnet, klokkestue med to åpninger per side | antall og plassering MÅ VERIFISERES |
| Farger | tegl laget i kode (grå, cirka `#6a6b67`–`#86877f`), stein `#b3afa5`, skifer `#474c53`, kobber `#5f9c82` | MÅ VERIFISERES |
| Reserve | den gamle kodemodellen (`buildCathedral`) vises hvis `.glb`-fila ikke laster | |
| Filstørrelse | cirka 116 KB (`.glb`) | målt |

## Fiskebrygga (modulhus, runde 3)

| Hva | Verdi | Kilde |
|---|---|---|
| Sted | begge sider av Gravane, kanalen mellom Kvadraturen og Odderøya. Bygget om på 1990-tallet | Wikipedia (en), «Fiskebrygga, Kristiansand» |
| Hus | trehus i gammel stil, malt i gult, oker og rødt, med boliger, butikker og restauranter | Wikipedia (en), OPPDRAG_RUNDE3 |
| Brygger og broer | trebrygger på begge sider av kanalen og broer over den | Wikipedia (en) |
| Omriss | 6 OSM-bygg rundt bassenget. Hvert fylles med en rekke smale saltakhus på 6,5–8,5 m. Omrissene brukes fortsatt til kollisjon | `data/city.json`. Inndelingen i hus MÅ VERIFISERES |
| Høyder | raft 4,6–6,4 m og takvinkel cirka 37–48° (OSM oppgir 7,6–10,8 m for byggene) | MÅ VERIFISERES |
| Detaljer | store vinduer og uteservering (bord, stoler og parasoll) på sidene mot vannet, vindskier og hjørnebord, bryggekant på 2,4 m med påler, og gangbroer med tregulv og rekkverk | antall og plassering MÅ VERIFISERES |
| Restaurantnavn | parodinavn: Rekebua, Tante Torsk, Måkeskrik, Fiskern & Søn, Sjøsprøyt, Kaia 7, Gravane Grill, Østers & Lyst | oppdiktet |
| Farger | gul `#d9a83a`, rød `#a8382c`, oker `#c68a3c`, lys gul `#e3c98a`, hvit `#efe9dc`. Tak i brunt, grått og teglrødt | MÅ VERIFISERES |
| Teknikk | lages i kode (`buildFiskebrygga` i `src/landmarks.js`) med spillets trefasade, så vinduene lyser om kvelden. Ingen `.glb` | |

## Fontener og Wergeland-statuen (grafikkrunden 1.3)

| Hva | Verdi | Kilde |
|---|---|---|
| Fontener | 6 steder fra OSM `amenity=fountain`, eksportert av `tools/city.py` som poi med `k: 'fountain'` | OSM |
| Torvet | rundt basseng på cirka 8,5 m (way 614232292, `natural=water`, `water=fountain`). Den mørke «pytten» var dette bassenget, som ble tegnet som sjøvann. Nå er det en kumme i granitt med vannflate, søyle, to skåler og 39 stråler | OSM. Utformingen MÅ VERIFISERES |
| Otterdalsparken | tre fontener i Nupen-anlegget, forenklet som granittkrukker med vann som renner over og en liten stråle | OSM (Nupenanlegget, Kjell Nupen). Utformingen MÅ VERIFISERES |
| Andre | to små fontener med én stråle | OSM. Utformingen MÅ VERIFISERES |
| Lyd | plasking (filtrert støy) som blir sterkere nær fontenene | |
| Wergeland-statuen | bronse på granittsokkel, Gustav Vigeland, 1908. Fontenen i parken ble flyttet for den | GRAFIKK_RUNDE.md. Plassering i parken og positur MÅ VERIFISERES |

## Skøytebanen «Kompis» på Torvet (grafikkrunden 1.4, bare om vinteren)

| Hva | Verdi | Kilde |
|---|---|---|
| Navn og sted | kunstisbanen «Kompis» på Øvre torv | visitnorway.no («Isbane på Torvet i Kristiansand») |
| Størrelse | 44 × 22,5 m | visitnorway.no (eldre oppføring) |
| Plassering i spillet | midt på Torvet, sentrum (-42, -14), langs plassens lengderetning | MÅ VERIFISERES |
| Lysmaster | fire, lyser fra 15 til 22 | GRAFIKK_RUNDE.md. Høyde og antall MÅ VERIFISERES |
| Skøyteutleie | «Glid & Grei» (parodinavn), 50 kr | oppdiktet |
