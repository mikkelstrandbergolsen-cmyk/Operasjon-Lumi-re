# Oppdrag runde 3 – Operasjon Lumière

Til Claude Code. Skrevet 11.12.2026 på vegne av Mikkel.

Les `CLAUDE.md`, `docs/QUALITY_AUDIT.md`, `docs/LANDMARKS.md`, `docs/TERRAIN_PLAN.md` og `docs/TOOLS_PLAN.md` før du endrer noe. Alle regler i `CLAUDE.md` gjelder fortsatt:
- norsk bokmål;
- parodinavn i stedet for ekte firmaer;
- patchene i `build.py` beholdes;
- ingen `logarithmicDepthBuffer`;
- bygg og test etter hver endring.

Målet med runden er at spillet skal føles som et ekte Kristiansand du kan leve i: kjente bygg modellert ordentlig, ren og lekker brukerflate, et hjem du kan bruke, butikker du kan gå inn i og handle i, rolig og troverdig trafikk, og folk som ser forskjellige ut og har egne liv.

---

## 0. Status nå (så du vet hva som finnes)

- 1:1 Kvadraturen, Odderøya, Tangen og Kanalbyen fra OSM, med cirka 1850 bygg, fortau, veistriper, lyskryss, gangfelt, busser på ekte traseer, biler, opptil 34 fotgjengere, grupper som prater og rykter.
- Landemerker:
  - Domkirken er laget i kode i `landmarks.js`.
  - Kunstsilo og Christiansholm er laget i Blender med skript i `tools/blender/`, og bakes inn via `assets/landmarks/*.glb`.
  - Alt annet er vanlige OSM-blokker. Kilden ser ut som en hvit kontorblokk.
- Startleilighet i Posebyen med innredning og seng, men sengen kan ikke brukes.
- Casino Lumière med blackjack, rulett og pokerfinalen. Sju oppdrag kan spilles gjennom.
- Lyd i Web Audio, og spilleren kan kjøre parkerte biler.
- Rettet i fase 2: minnelekkasje, pokerkrasj, plassering av Bystranda, nattvinduer og mobilmeny.
- Terrengplanen (DTM fra Kartverket) er undersøkt.

**Mikkel godkjenner nå terrengplanen i `docs/TERRAIN_PLAN.md`.** Gjør den på egen gren. Slå den sammen først når alle tester består og før- og etterbilder er sjekket.

**Mikkel godkjenner også bytte av figurmodeller** (se del 6), forutsatt at lisensen tillater bruk i et offentlig nettleserspill og at ytelsen på iPhone holder. Dokumenter lisensene i `docs/CREDITS.md`.

---

## 1. Kjente bygg: modellér dem ordentlig (høyest prioritet)

Bruk samme arbeidsflyt som Kunstsilo og Christiansholm: ett Blender-skript per bygg i `tools/blender/`, eksport til `assets/landmarks/<id>.glb`, OSM-blokken brukes bare til kollisjon, og en reserveblokk vises hvis modellen feiler.

Krav til hvert bygg:
- under cirka 200 KB komprimert;
- LOD når det trengs;
- teksturer laget i kode eller med CC0-kilder;
- en rad i `docs/LANDMARKS.md` med mål, farger og kilder, og «MÅ VERIFISERES» på alt som er usikkert.

**Research før du modellerer.** Bruk Wikipedia/Wikimedia Commons, Store norske leksikon (snl.no), lokalhistoriewiki.no, Riksantikvaren/kulturminnesok.no, Norge i bilder, kommunens dokumenter, arkitektsider og OSM-tagger (`building:levels`, `height`, `roof:*`, `building:colour`, `building:material`). Les bildebeskrivelser og bildetekster for farger og detaljer. Lag ikke bygg ut fra gjetning når fakta kan finnes.

### Fakta funnet så langt (verifiser og bruk)

| Bygg | Det som er kjent | Kilder |
|---|---|---|
| **Kilden teater- og konserthus** (Sjølystveien 2, Odderøya) | Arkitekter: ALA Architects (Helsinki) med SMS Arkitekter (Kristiansand). Kjennetegn: en stor bølgende vegg i eik som bryter gjennom glassfasaden mot sjøen («the undulating oak underbelly of four auditoriums bursts through the glazed facade»). Konsertsal med 1200 plasser, teater/opera med 750, flerbrukssal og liten sal. Fire parallelle soner, der foajésonen ligger mot vannet. Åpnet januar 2012. | https://en.wikipedia.org/wiki/Kilden_Performing_Arts_Centre · https://www.archdaily.com/225522/kilden-ala-architects · https://www.dezeen.com/?p=201441 · https://kilden.com/en/bygget-og-arkitekturen/ |
| **Domkirken** (Torvet) | Nygotisk korskirke fra 1885, arkitekt Henrik Thrap-Meyer. **Grå tegl**, ikke hvit puss som i dagens modell. 70 m lang og 39 m bred, tårnet er 70 m høyt. Korsarmer nær koret i vest, tårnet ved inngangen mot Torvet i øst. Kommunen oppgir at toppen av tårnmuren ligger på kote 38 før spiret. Bygg den om i Blender med riktig grå tegl, skifertak, kobberspir og flere detaljer. | https://snl.no/Kristiansand_domkirke · https://en.wikipedia.org/wiki/Kristiansand_Cathedral · https://lokalhistoriewiki.no/wiki/Kristiansand_domkirke |
| **Kunstsilo** (Sjølystveien 8) – finnes, forbedres | Funkis kornsilo fra 1935 av Arne Korsmo og Sverre Aasland, 30 siloer, ombygd til museum (åpnet 11. mai 2024) av Mestres Wåge, BAX og Mendoza Partida. Takterrassen har glassylindre som følger siloformen. Rå betong. Legg til glassylindrene på taket. | https://www.dezeen.com/2024/05/09/kunstsilo-museum-grain-silo-norway/ · https://arquitecturaviva.com/works/kunstsilo-en-kristiansand · https://snl.no/Kunstsilo_-_kunstsenter |
| **Christiansholm festning** – finnes, forbedres | Tårnfestning bygget 1667–1672. Det ytre kanontårnet («Kongens batteri») har 5 m tykke vegger og 35 m diameter. Inni står et kruttårn med 1,25 m tykke vegger. Holmen er omgitt av en **tenaljert** mur, altså en mur med takker og spisse vinkler, ikke rund, som følger kanten mot sjøen. Bronsekanoner på vollen. Gjør den ytre muren riktig. | https://snl.no/Kristiansholm_festning_-_Kristiansand · https://en.wikipedia.org/wiki/Christiansholm_Fortress |
| **Rådhuset** (Øvre torv / Rådhusgata) | Bygget 1864, arkitekt Carl Emil Kaurin, **rød teglstein**. Rådhuskvartalet ligger i bygningene mot Øvre torv. | https://no.wikipedia.org/wiki/Kristiansand_rådhus |
| **Tollboden** (Vestre Strandgate 21) | 1825–27, Chr. H. Grosch sitt første bygg, pakkhus i mur fra 1895–96. Fredet. | https://riksantikvaren.no/content/uploads/2019/12/Vestre-Strandgate-21-Kristiansand-tollsted.pdf |
| **Kristiansand stasjon** (Vestre Strandgate 43) | Stasjonsbygning fra 1895–96. Tegninger fra cirka 1893–95 er knyttet til Paul Due (MÅ VERIFISERES). Endestasjon. | https://lokalhistoriewiki.no/wiki/Kristiansand_stasjon · https://en.wikipedia.org/wiki/Kristiansand_Station |
| **Fiskebrygga** (Gravane) | Trebygninger i gult, rødt og oker på begge sider av Gravanekanalen, bryggegolv i tre og broer over kanalen som gir et nesten venetiansk preg. Bygg sjøhusene som et sett av modulhus (saltak, panel, store vinduer, uteservering), plassert etter OSM-omrissene. Bruk parodinavn på restaurantene. | https://en.wikipedia.org/wiki/Fiskebrygga,_Kristiansand |
| **Odderøya** | 0,75 km², høyeste punkt Odderøytoppen 92 moh., fire broer til sentrum, festning fra 1686. **Odderøya fyr**: et lite trefyr med tårn og lykt i gavlen på bolighuset, opprettet 1832, bygningene hovedsakelig fra 1874 (tårn 8,7 m). **Krutthuset** ved Lasarettet er sirkelformet og bygget rett før 1700. Søndre og Vestre batteri med kanonstillinger. | https://snl.no/Odderøya · https://lokalhistoriewiki.no/wiki/Odderøya_fyrstasjon · https://en.wikipedia.org/wiki/Odderøya |
| **Posebyen** | En av Nord-Europas største samlinger av lav, gammel trehusbebyggelse, og den eneste bydelen som sto igjen etter bybrannen i 1892. Hvitmalte hus. «Mølla» markerer grensen mellom trehusene i nord (Posebyen) og **Murbyen** i sør, som ble gjenreist i mur etter 1892. Kjente hus: Bentsens hus (Kronprinsens gate 59, 1855) og Ekserserhuset (Tordenskjolds gate 64, 1807–08). Bruk denne grensen i stedet for dagens regel `cz < -230`. | https://www.visitnorway.no/listings/posebyen-i-kristiansand/21938/ · https://snl.no/Kristiansand |
| **Torvet** | Christian IV-statue i bronse (sjekk plassering og om den står på Torvet i dag). Sjekk også om vannspeilet i OSM finnes i virkeligheten. Wergelandsparken ligger ved siden av. | MÅ VERIFISERES |

### Flere bygg som skal researches og modelleres (prioriter i denne rekkefølgen)
1. Kilden (største mangel)
2. Domkirken på nytt i grå tegl
3. Fiskebrygga-settet
4. Rådhuset
5. Odderøya fyr og krutthuset
6. Kristiansand stasjon
7. Tollboden
8. Christiansholm-muren
9. Kunstsilo-taket
10. Bentsens hus og Ekserserhuset
11. Broene over Gravane og Otra (Lundsbroa)
12. Bystranda med badeanlegget (parodinavn)
13. Kanalbyen-blokkene
14. Ferjeterminalen og en stor ferje (parodirederi)
15. Christian IV-statuen
16. Kristiansand katedralskole Gimle og Kvadraturen vgs
17. Børsparken med blodbøken

### Hele byen, ikke bare landemerker
- **Murbyen** (sør for Mølla): pussede og teglede bygårder i 3–4 etasjer fra etter 1892. Bruk historisme- og jugenddetaljer: gesimser, vindusomramminger og hjørnetårn på noen hjørnegårder.
- **Fasadefarger:** gå gjennom Markens gate, Dronningens gate, Kirkegata, Rådhusgata, Tollbodgata, Vestre og Østre Strandgate og Kongens gate. Bruk OSM `building:colour` der det finnes. Ellers bruker du bilder med åpen lisens (Wikimedia Commons-kategorier for gatene) til å lage en fargetabell per kvartal i `data/`, og sett «MÅ VERIFISERES» der du er usikker.
- **Variasjon:** ikke samme vindusmønster i hvert hus, og ikke de samme vinduene som lyser i hvert hus om natta.
- **Trærne** er lavpoly og tegneserieaktige, og det passer ikke med resten. Lag mer realistiske trær med instansiering: løvtrær, bøk, lind og noen bartrær på Odderøya.

---

## 2. Terreng (godkjent)

Følg `docs/TERRAIN_PLAN.md`:
- DTM fra Kartverket (CC BY 4.0), lagret i `data/terrain.bin`;
- en `groundY(x, z)`-funksjon;
- veier, fortau, bygg (med sokkel), trær, lykter, figurer, biler, busser, kamera og bil skal alle følge terrenget.

Odderøya skal bli den 92 m høye kollen den er, med stier og utsikt. Baneheia nord for sentrum skal stige som en skogkledd heis ved kanten av kartet.

Legg «Høydedata © Kartverket» til krediteringen. Lav grafikk skal få grovere terreng.

---

## 3. Ren og lekker brukerflate (HUD og UI)

Dagens UI er funksjonelt, men generisk. Lag ett gjennomført designsystem i noir/Bond-stil:
- én skrifttype med to vekter;
- fast fargepalett: mørk bakgrunn, varm gullaksent og rødt kun for fare;
- avrundede hjørner med samme radius overalt;
- like knapper overalt;
- myke overganger på 150–200 ms.

**HUD:**
- Bare det som trengs: minikart, oppdrag, penger, klokke.
- Knapper vises bare når de kan brukes, for eksempel «Snakk», «Gå inn», «Kjøp» og «Sov».
- Skjul HUD-en under dialog og mellomsekvenser.
- Ingen elementer skal overlappe i 393, 430, 1100 og 1440 px bredde. Respekter `safe-area` på iPhone.

**Telefonen** blir hovedmenyen i spillet: et mobilgrensesnitt som skyves opp (tast **Tab** eller **M**, og en egen knapp på mobil). Det har apper for:
- kart;
- meldinger fra Ingrid og informanter (historien fortelles også her);
- oppdragslogg;
- kontakter;
- bank/lommebok;
- inventar;
- kamera (for fotooppdrag);
- innstillinger.

**Innstillinger:**
- grafikknivå (lav, middels, høy);
- lyd og musikk hver for seg;
- følsomhet og invertering for kamera;
- FOV;
- undertekster;
- FPS-måler (av som standard).

**Andre skjermer:**
- **Laste- og startskjerm:** filmatisk, med kort logo, meny til venstre og byen bak. Innlogging og karakterredigering skal ligge pent i samme stil.
- **Varsler:** én stabel øverst, med kø og ikke overlapp.

Lag før- og etterbilder i alle fire størrelsene med `tests/audit.py`.

---

## 4. Hjemmet: ting du kan gjøre

Leiligheten skal være et sted du vil tilbake til:
- **Sove i sengen:** trykk E ved sengen og velg «Sov til morgenen» eller «Sov 2 timer». Skjermen tones ut, tiden går fram, spillet lagres og staminaen fylles. Hvis du ikke har sovet på lenge, får du en svak «trøtt»-effekt (litt tregere løping).
- **Garderobe:** bytt antrekk mellom klærne du eier (kjøpes i butikk, se del 5).
- **Kjøleskap og kjøkken:** spis og drikk det du har kjøpt.
- **Dusj og speil:** speilet åpner karakterredigeringen (hår og skjegg).
- **TV:** nyheter som endrer seg med historien («Mystisk yacht observert i Vestergapet …»).
- **Etterforskningstavla:** interaktiv. Se spor du har funnet, med bilder og notater fra oppdragene.
- **Laptop:** e-post med sideoppdrag.
- **Postkassen** ved døra: brev og ledetråder.
- **Platespiller:** jazz.
- **Balkong eller vindu:** utsikt.
- **Parkeringsplass utenfor:** din egen bil når du har kjøpt en.

---

## 5. Butikker du kan gå inn i og handle i

Alle bygg med butikkfront mot gata, særlig i Markens gate og Dronningens gate, skal ha en dør du kan gå inn gjennom.

**Interiør:**
- Lag et system med interiørmaler per butikktype, satt sammen i kode slik leiligheten og kasinoet er.
- Hver butikk skal ha egen variasjon i farger, plassering og navn (parodinavn), og en ekspeditør (NPC) bak disken.
- Bruk det eksisterende interiørsystemet i `home.js` (`enterInterior` og `exitInterior`).
- Bygg interiøret først når du går inn, og frigi det når du går ut (minne på iPhone).

**Butikktyper:**
- klær (nye antrekk til garderoben);
- dagligvare og kiosk (mat og drikke som gir stamina);
- bakeri og kafé (sett deg og spis);
- apotek (helse);
- elektronikk eller «Q-verkstedet» (spionutstyr som låser opp nye måter å løse oppdrag på: kikkert, dirk, sporingsbrikke, bedre kamera);
- frisør (hår og skjegg);
- blomster (gave i et oppdrag);
- bokhandel (ledetråder);
- bilforhandler (kjøp egen bil);
- eiendomsmegler (kjøp en bedre leilighet senere).

**Handelsflyt:**
- Gå til disken, trykk E, og en ren kjøpsmeny åpnes (bilde, navn, pris, beskrivelse og «Kjøp»).
- Pengene trekkes, og varen havner i inventaret i telefonen.
- Kjøp lagres i `lk-save` på en måte som er bakoverkompatibel med gamle lagringer.

**Penger skal ha mening:**
- belønning for oppdrag;
- sideoppdrag (levering, fotojobber, skygging for et detektivbyrå);
- kasinoet;
- fast lønn hvis du tar en jobb (valgfritt).

Utenfor skal man kunne se at butikkene er åpne: lys i vinduene, folk som går inn og ut, og åpningstider (stengt om natta, med unntak av kiosken).

---

## 6. Folk som ser forskjellige ut og har egne mål

**Utseende.** I dag ser mange like ut, fordi kvinnemodellen ikke kan farges og har samme gule bukser.

- Finn bedre figurer med lisens som tillater bruk. Sjekk vilkårene selv for alternativene:
  - Quaternius (CC0);
  - Kenney (CC0);
  - MakeHuman-eksporter;
  - Mixamo (sjekk vilkårene nøye).
- Del opp klær, hår og hud i egne materialer eller meshes, slik at alt kan farges for seg.
- Kombiner minst 8 kroppstyper (kjønn, alder, høyde, bygning), mange frisyrer og hårfarger, hudtoner, klær etter årstid og rolle, og tilbehør: veske, ryggsekk, handlenett, briller, caps, paraply, hund i bånd, barnevogn, sykkel som trilles.
- Ingen to fotgjengere innen synsvidde skal ha samme kombinasjon.
- Mann og hatt skal ikke henge sammen med håret.
- Animasjonene skal ikke virke stive: variert ganghastighet og -stil, ventepose og gester i samtale.
- Bruk instansiering, LOD (forenklet figur langt unna) og et fast budsjett for antall figurer per grafikknivå.

**Mål og rutiner.** Hver NPC får en rolle og en dagsplan som henger sammen med klokka i spillet:

| Rolle | Hva de gjør |
|---|---|
| Pendler | går til jobb om morgenen og hjem om ettermiddagen, venter på buss og går på |
| Handlende | går fra butikk til butikk og går inn og ut av dører med handleposer |
| Turist | stopper og tar bilder ved Domkirken, Fiskebrygga, Kilden og Christiansholm, og ser på kart |
| Jogger | løper langs Strandpromenaden og ut til Odderøya |
| Hundelufter | går i parker, stopper ved trær |
| Fisker | står med stang på bryggene |
| Kafégjest | sitter ved bord ute og inne |
| Pensjonist | sitter på benker i Wergelandsparken og på Torvet |
| Skoleelever | ferdes i grupper på dagtid |
| Ansatte | står i butikkene |
| Politi | patruljerer to og to |
| Uteliv | samles i Markens og ved barer på kvelden |
| Bud | på sykkel |

I tillegg:
- **Tetthet:** antall og blanding følger tid og sted. Rolig om natta, travelt på lørdag formiddag i Markens.
- **Reaksjoner:** folk går til side, ser på deg hvis du løper inn i dem, blir redde for biler som kjører på fortauet, og trekker seg unna under action i oppdrag.
- **Samtaler:** replikkene passer rollen. Noen er informanter med rykter knyttet til historien. NPC-er husker at du har snakket med dem.

---

## 7. Trafikk: roligere og mer troverdig

- **Biler skal kjøre saktere.** I dag kjører de 6,5–10 m/s, som er 23–36 km/h, i `life.js`. Nye mål:
  - 4–6,5 m/s (15–23 km/h) i trange gater i Kvadraturen og Posebyen;
  - opptil cirka 8 m/s (30 km/h) på hovedgatene;
  - myk akselerasjon og bremsing, og saktere i svinger og kryss.
- Biler stopper for fotgjengere i gangfelt, holder avstand og venter bak busser ved holdeplass.
- **Variasjon:** flere biltyper og farger, noen varebiler og drosjer (Sør-Taxi), og parkerte biler langs gatene.
- **Busser:** følger rutene, stopper ved holdeplasser, og NPC-er går av og på.
- Spilleren skal også kunne ta bussen: betal og spol fram til en annen holdeplass.

---

## 8. Ytelse og kvalitet

- **Budsjetter for iPhone:** mål tegnekall, trekanter og FPS på lav, middels og høy grafikk. Skriv tallene i `docs/QUALITY_AUDIT.md`.
- Reduser antallet tegnekall med instansiering av trær, lykter, folk og biler, LOD på landemerker og sammenslåtte bygningsfliser.
- **Minne:** interiører og figurer skal frigis når de ikke brukes. Lekkasjetesten skal være stabil.
- Fiks moiré på brosteinen (mipmaps og anisotropi).
- **Natt:**
  - gatelys som lyser på bakken (falske lysflekker eller lyskart, ikke hundrevis av ekte lys);
  - opplyste vinduer;
  - refleksjoner i havna.
- **Vann:** bølger, skum mot kai og båter i havna (fritidsbåter i gjestehavna, ferje ved terminalen).

---

## 9. Rekkefølge og arbeidsmåte

| Fase | Innhold |
|---|---|
| A | Kilden, ny Domkirke, Fiskebrygga-settet. Ett bygg per commit. |
| B | Ren UI og telefonen, så alt nytt bygges i samme stil. |
| C | Hjemmet: sove og de andre tingene. |
| D | Butikker og handel. |
| E | Saktere og bedre trafikk. |
| F | Variert folk med roller og rutiner, eventuelt nye figurmodeller. |
| G | Terreng (egen gren). |
| H | Resten av de kjente byggene, fasadefarger og trær. |
| I | Ytelse, natt og vann. |

**For hver fase:**
1. Kort plan i en egen seksjon i `docs/QUALITY_AUDIT.md`.
2. Gjør jobben i små, testbare steg.
3. Bygg, og kjør `tests/csp_check.py` (skal si `AV.ready = True`), `tests/playthrough.py` (alle 7 oppdrag til FERDIG) og `tests/audit.py`. Ta før- og etterbilder.
4. Spill selv som Mikkel ville gjort, på Mac-størrelse og iPhone-størrelse. Se etter feil, stygge ting og ting som føles dårlig.
5. Bygg `index.html`, commit med en kort norsk melding, og push.
6. Gi Mikkel en kort oppsummering: hva som er gjort, hva han bør prøve, og hva som er usikkert.

**Ikke ødelegg det som virker:**
- Alle 7 oppdrag skal kunne spilles.
- Gamle lagringer skal kunne lastes.
- Spillet skal fortsatt virke i Claude-artifactvisningen (CSP) og på GitHub Pages.

**Spør Mikkel før:**
- du endrer formatet på `city.json` eller lagringsformatet på en måte som ikke er bakoverkompatibel;
- du legger inn noe som koster penger eller krever kontoer eller API-nøkler;
- du fjerner noe han har bedt om.
