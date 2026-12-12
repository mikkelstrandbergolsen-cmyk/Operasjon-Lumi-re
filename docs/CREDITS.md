# Kreditering av ressurser

Alle ressurser som er brukt i spillet, med kilde og lisens. Se også `assets/LISENSER.md` for figurer og kartdata.

## Teksturer fra Poly Haven (CC0)

Hentet med MCP for Blender (`import_asset`, 1k JPEG) og skalert ned til 512 px i Blender. Noen er farget om, og der står den nye fargen. Filene ligger i `assets/textures/` og er bakt inn i landemerke-modellene i `assets/landmarks/`.

Lisens: CC0 1.0 (fri bruk, kreditering ikke påkrevd, men gitt her).

| Fil i spillet | Poly Haven-ressurs | Laget av | Endring |
|---|---|---|---|
| `eik_farge.jpg`, `eik_normal.jpg` | [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) | Dimitrios Savva | Ingen |
| `svartmetall_farge.jpg`, `svartmetall_normal.jpg` | [Box Profile Metal Sheet](https://polyhaven.com/a/box_profile_metal_sheet) | Amal Kumar | Rød lakk gjort mørk grå, og ribbeskygge fra normalkartet bakt inn i fargen |
| `tegl_farge.jpg`, `tegl_normal.jpg` | [Brick Wall 08](https://polyhaven.com/a/brick_wall_08) | Amal Kumar | Farget til grå tegl (#8e8f8b) med bakt fugeskygge |
| `rodtegl_farge.jpg` | [Brick Wall 08](https://polyhaven.com/a/brick_wall_08) | Amal Kumar | Farget fra `tegl_farge.jpg` til rød tegl med lyse fuger. Rådhuset og stasjonen (bruker `tegl_normal.jpg`) |
| `skifer_farge.jpg`, `skifer_normal.jpg` | [Roof Slates 03](https://polyhaven.com/a/roof_slates_03) | Rob Tuytel | Farget til skifergrå (#4a4f56) |
| `stein_farge.jpg`, `stein_normal.jpg` | [Sandstone Blocks 08](https://polyhaven.com/a/sandstone_blocks_08) | Rob Tuytel | Farget til lys grå stein (#b8b4aa) |
| `kobber_farge.jpg` | [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) | Rob Tuytel | Farget til irret kobber (#5f9c82) |
| `asfalt_farge.jpg`, `asfalt_normal.jpg` | [Asphalt 02](https://polyhaven.com/a/asphalt_02) | Rob Tuytel | Nesten avfarget til grå (sRGB-snitt 0,33), 512 px. Brukes direkte i motoren for alle bilveier (3 x 3 m per gjentak) |
| `berg_farge.jpg` | [Rock 01](https://polyhaven.com/a/rock_01) | Rob Tuytel | Fargen dempet 45 %, sRGB-snitt 0,36, 512 px. Svaberg på Odderøya og Flekkerøya (`rockify` i engine.js, 3,5 x 3,5 m per gjentak) |

Prøvd, men ikke brukt i spillet: [Corrugated Iron 02](https://polyhaven.com/a/corrugated_iron_02) (Jenelle van Heerden, Sergej Majboroda).

## Andre kilder (fra før)

- Figurer: Quaternius «Universal Base Characters» (CC0). Animasjoner: Xbot fra three.js-eksemplene (MIT). Se `assets/LISENSER.md`.
- Kartdata: © OpenStreetMap-bidragsytere (ODbL).
- Høydedata: © Kartverket (CC BY 4.0).
