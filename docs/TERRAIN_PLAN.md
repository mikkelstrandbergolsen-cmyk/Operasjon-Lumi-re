# Forslag: ekte terreng (fase 3)

Status: bygget på grenen `terreng` (grafikkrunden 1.5). Se QUALITY_AUDIT.md for resultat.

## Datakilde

- Kartverket, Nasjonal høydemodell DTM (bakken uten hus og trær), via den åpne WCS-tjenesten `wcs.geonorge.no/skwms1/wcs.hoyde-dtm-nhm-25833`. Den krever ingen nøkkel og ingen betaling.
- Lisens: CC BY 4.0. Kreditering i spillet: «Høydedata © Kartverket», ved siden av «Kartdata © OpenStreetMap-bidragsytere».
- Testnedlasting for hele bykartet (x −830…930, z −665…2120) med 4 m rutenett: 440 × 696 punkter, 1,2 MB GeoTIFF.

## Kontroll mot kjente høyder

| Sted | DTM | Kjent verdi |
|---|---|---|
| Torvet | 8,4 m | 8,22 m (Kartverkets punkttjeneste, DTM1) |
| Høyeste punkt på Odderøya | 91,9 m | 92 moh. (fra Mikkel) |
| Bakken ved Odderøya fyr | 11,9 m | Lys 19,1 m over høyvann minus tårn 7,8 m gir cirka 11,3 m. Stemmer godt. |
| Christiansholm | 4,0 m | MÅ VERIFISERES |
| Fiskebrygga, Kunstsilo | 1,6–1,9 m | Kaihøyde, rimelig |

## Hvordan det bygges (uten å endre city.json)

1. Nytt verktøy `tools/terrain.py` henter DTM én gang og lagrer `data/terrain.bin`. Det er et eget rutenett med høyder i centimeter (Uint16), og havet settes til 0. `city.json` og koordinatsystemet endres ikke: x og z er de samme, bare høyden (y) kommer i tillegg.
2. `build.py` baker fila inn som base64, slik figurene bakes inn i dag. Det gir rundt 0,6–0,8 MB ekstra i HTML-fila, og mindre hvis havflatene pakkes. MÅ MÅLES.
3. Ny funksjon `groundY(x, z)` med bilineær interpolasjon erstatter konstanten `GROUND` der den brukes, i engine, actors, life, story, drive og landmarks. Kystlinja og vannflaten blir som før.
4. Følgende må følge terrenget:
   - bakkenettet: et eget terrengnett i stedet for én flat plate, med høyere oppløsning i sentrum;
   - veier, fortau og markeringer: hevet etter `groundY` per punkt;
   - hus: grunnmuren følger laveste hjørne, og det legges til sokkel ned til bakken;
   - trær, lykter, spiller, fotgjengere, biler og busser.
5. Kamera og bil: kameraet holdes over terrenget, og bilen tipper etter bakken.

## Risiko

- Dette er den største endringen så langt, fordi nesten alle y-verdier i spillet berøres. Den gjøres på egen gren, med etter-bilder og alle tester før noe slås sammen.
- Bakkelag kan flimre i skråninger. Reglene med `depthWrite: false` og `renderOrder` beholdes, og `logarithmicDepthBuffer` brukes ikke.
- Mobil: terrengnettet får lavere oppløsning på grafikknivå «Lav».
- Lagrede spill påvirkes ikke, fordi lagringen bare har x og z.
