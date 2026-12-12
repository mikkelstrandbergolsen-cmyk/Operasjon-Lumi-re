'use strict';
/* ====================== LORE-systemer (LORE_OG_OPPDRAG del 3 og 8) ======================
   1. Fyrlykta-meldinger: kryptiske meldinger fra et ukjent nummer, hver leder til et lysmerke.
   2. 24 lysmerker (messingplater med fyrsymbol) ved ekte steder. Hvert merke åpner en side i «Brannboka 1892» (oppdiktet dagbok).
      Hvert sjette merke gir en belønning.
   3. 12 informanter med tillit 1–5: snakk med dem hver dag, gi dem det de ønsker seg, og få bedre tips.
   4. Avisa Sør-Posten (oppdiktet) med en ny utgave hver morgen i spilltid, med overskrifter som speiler det du har gjort.
   Ukedag: spilldager telles i lore.day (dag 0 er en tirsdag). Alt lagres i ph.x.lore i lk-save. */
const LORE = { marks: [], meshes: [], inf: [], live: [] };
const WD = ['tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag', 'søndag', 'mandag'];
function lo(){ const x = hx(); if (!x.lore) x.lore = { marks: [], act: [], trust: {}, met: {}, gift: {}, day: 0, nextMsg: 0, msgN: 0, ev: [], paper: -1, lastIdx: 0, lastProg: 0 }; return x.lore; }
function weekday(){ return WD[lo().day % 7]; }

/* ---------- lysmerkene: sted, gåte (melding) og dagbokside ---------- */
const MARKS = [
  ['dom', () => P.dom, 'Domkirken', 'Klokka slår ni i tårnet. Tell slagene, og se ned.', 'Det var klokkene som vekket meg. Ikke slagene for timen, men kimingen, om og om igjen, som om tårnet selv ropte på hjelp.'],
  ['gravane', () => spotNear(-50, 490), 'Gravane', 'Der vannet en gang gikk, står broene fortsatt vakt.', 'Fruen sendte meg ut etter vann. Gatene var fulle av folk med bøtter, og ingen visste hvor de skulle gå.'],
  ['fort', () => P.fort, 'Christiansholm', 'Den runde festningen holder på mer enn kruttet.', 'En mann i mørk frakk sto ved festningen og så på flammene. Han ropte ikke. Han smilte.'],
  ['topp', () => LORE.top, 'Odderøytoppen', 'Gå så høyt øya tillater. Lyset ser deg der først.', 'Fra høyden så jeg hele byen. Halve himmelen var rød. Den andre halvdelen var full av stjerner, som om ingenting hadde skjedd.'],
  ['posebyen', () => spotNear(-160, -300), 'Posebyen', 'Bak de hvite husene, der byen sover, står en plate og venter.', 'Husene i Posebyen sto. Vi trodde vi var trygge her. Det var vi, den natta.'],
  ['silo', () => P.silo, 'Kunstsiloen', 'Kornet er borte. Kunsten er kommet. Noe ble liggende igjen.', 'Ved kaia lastet de kister om bord i en båt. Midt i brannen. Hvem redder kister før folk?'],
  ['kilden', () => P.kilden, 'Kilden', 'Under den bølgende veggen spilles det for fulle hus.', 'Jeg så tre lys ute på fjorden. Tre korte, én lang. Igjen og igjen.'],
  ['stasjon', () => P.stasjon, 'Stasjonen', 'Der togene stopper, begynner sporet.', 'Folk flyktet mot vest med alt de kunne bære. En kvinne bar bare et speil. Jeg har aldri glemt det.'],
  ['tollbod', () => spotNear(-117, 150), 'Tollbodgata', 'Det som ikke betaler toll, går en annen vei.', 'Herren i huset kom hjem med sot i ansiktet og en nøkkel jeg aldri hadde sett. Han låste den inn i skatollet.'],
  ['raadhus', () => spotNear(-24, 54), 'Rådhuset', 'Byen styres herfra. Eller gjør den det?', 'Om morgenen var det møte. Ingen av oss tjenestefolk fikk være med. Vi hørte bare at de snakket om tomter.'],
  ['strand', () => P.strand, 'Bystranda', 'Sanden husker alle som har gått i land.', 'En båt la til ved stranda uten lys. To menn bar noe tungt opp. Jeg gjemte meg bak en vedstabel.'],
  ['bors', () => poi('Børsparken', -277, 185), 'Børsparken', 'Der kjøpmennene møttes, ble handelen gjort i skyggen.', 'Jeg hørte navnet for første gang den natta: Lysets orden. Sagt hviskende, som en bønn.'],
  ['torvet', () => P.torvet, 'Torvet', 'Midt i byen, under alles øyne, gjemmer man best.', 'Torvet var fullt av møbler som folk hadde reddet. En stol, et piano, en vugge. Alt sto under åpen himmel.'],
  ['werg', () => P.werg, 'Wergelandsparken', 'Trærne i parken har sett mer enn statuen.', 'Jeg sov i parken med fruens barn i fanget. Ingen av oss sov egentlig.'],
  ['fisk', () => P.fisk, 'Fiskebrygga', 'Der fisken selges, er det alltid noen som lytter.', 'Fiskerne sa at lysene på fyrene hadde blinket feil hele kvelden. Ingen trodde dem.'],
  ['otter', () => P.otter, 'Otterdalsparken', 'Der det er grønt mellom steinhusene, ble asken senket.', 'Mannen i mørk frakk kom tilbake. Han ga herren et kart med tomtene tegnet inn. De var allerede delt opp.'],
  ['gjest', () => P.gjest, 'Gjestehavna', 'Gjester kommer og går. Noen blir.', 'Jeg fant en messingplate i lomma på herrens frakk. Et fyrtårn med tre stråler. Jeg la den tilbake.'],
  ['tangen', () => P.tangen, 'Tangen', 'Ytterst på tangen ser du alle som kommer inn.', 'Fruen gråt. Ikke over huset, men over et brev hun hadde lest. Hun brente det i ovnen etterpå.'],
  ['kanal', () => P.kanal, 'Kanalbyen', 'Nye hus på gammel grunn. Grunnen glemmer ikke.', 'Jeg spurte kokka om ordenen. Hun la hånden over munnen min og sa at jeg aldri måtte si det ordet igjen.'],
  ['fyr', () => P.fyr, 'Odderøya fyr', 'Fyret blinker for alle. Men noen leser det annerledes.', 'Fyrvokterens sønn kom med beskjed til herren. Han var ikke mer enn ti år og så rett gjennom meg.'],
  ['batteri', () => P.batteri, 'Hovedbatteriet', 'Kanonene er tause. Tunnelene er ikke.', 'Herren sa at det som ble gjemt den natta, skulle ligge til byen var bygget opp igjen. I stein, denne gangen.'],
  ['bibliotek', () => spotNear(-181, 53), 'Biblioteket', 'Svarene står i bøkene. Spørsmålene står i margen.', 'Jeg begynte å skrive denne boka fordi ingen andre ville huske det slik det var.'],
  ['teater', () => P.kino, 'Teateret', 'Alle spiller en rolle. Noen vet det ikke selv.', 'Jeg er redd de har lagt merke til meg. Jeg gjemmer boka bak den løse steinen ved kjøkkentrappa.'],
  ['vestre', () => spotNear(-478, 15), 'Vestre Strandgate', 'Ved den gamle strandkanten gikk brannen ikke lenger.', 'Hvis noen finner dette: byen ble bygget på aske og løgner. Men folkene i den er gode. Husk det.'],
];
const FYR_MSG0 = ['Velkommen hjem. Du husker ikke meg, men jeg husker deg.', 'Ikke stol på den som alltid har kaffe klar.'];
const REWARD = [
  [6, 'Fyrlykta: «Seks av fire og tjue. Du er flinkere enn faren din.» En konvolutt med 2 000 kr lå i postkassen.', () => { PHONE.label = 'Fyrlykta'; STORY.money += 2000; }],
  [12, 'Fyrlykta: «Halvveis. Byarkivet har et kart du trenger.» Byarkivets kart er lagt i inventaret.', () => { if (!has('byarkiv')) PHONE.inv.push({ id: 'byarkiv', n: 'Byarkivets kart', d: 'Viser omtrent hvor lysmerkene fra Fyrlykta-meldingene ligger, på det store kartet.', type: 'gear' }); }],
  [18, 'Fyrlykta: «Snart. Informantene dine stoler mer på deg nå.» Alle informanter fikk ett tillitsnivå.', () => { for (const I of INFS) lo().trust[I.id] = Math.min(5, (lo().trust[I.id] || 1) + 1); }],
  [24, 'Fyrlykta: «Alle fire og tjue. Nå vet du hva byen er bygget på. Vi ses.» 10 000 kr og den siste siden i Brannboka.', () => { PHONE.label = 'Fyrlykta'; STORY.money += 10000; }],
];

/* ---------- informanter ---------- */
const INFS = [
  { id: 'arne', k: 'm', n: 'Arne «Fiskeren»', at: () => off(P.fisk, 6, 3), look: { top: '#2f4a5c', bot: '#2a2a2a', hat: true, beard: true }, want: ['kaffe', 'Kaffe'], tips: ['Båtene som kommer om natta, legger aldri til ved Fiskebrygga. De går rett til Silokaia.', 'Lacroix kjøper fisk av meg hver fredag. Han spiser den aldri.', 'Faren din og jeg fisket sammen da vi var gutter. Han snakket om fyret som om det var levende.'] },
  { id: 'kjell', k: 'm', n: 'Kjell «Kiosken»', at: () => off(P.torvet, -8, 12), look: { top: '#b3262e', bot: '#2a2a2a', hat: false, beard: true }, want: ['avis', 'Sør-Posten'], tips: ['Alle kjøper avis hos meg. Noen kjøper avis hver dag uten å lese den.', 'En mann i grå frakk betaler alltid med splitter nye sedler.', 'Spør etter «den røde boka» i bokhandelen. Si at Kjell sendte deg.'] },
  { id: 'sjafor', k: 'm', n: 'Bussjåfør på linje M1', at: () => off(P.torvet, 14, -10), look: { top: '#1f3f5a', bot: '#1f3f5a', hat: true, hatC: '#1f3f5a' }, want: ['polse', 'Pølse i brød'], tips: ['Jeg kjører samme rute hver dag. Samme mann går på ved stasjonen hver morgen og av ved Kilden.', 'Bussen er tom etter midnatt. Bortsett fra torsdager.', 'Noen har tegnet et fyrsymbol under setet bakerst. Jeg vasker det bort, og det kommer tilbake.'] },
  { id: 'taxi', k: 'm', n: 'Sør-Taxi-sjåfør', at: () => off(P.stasjon, 8, 6), look: { top: '#1c1d20', bot: '#1c1d20', hat: false }, want: ['kaffe', 'Kaffe'], tips: ['Det er alltid noen som skal til Odderøya etter midnatt. Ingen av dem vil ha kvittering.', 'Jeg kjørte Ingrid Vik en gang. Hun ga meg feil adresse med vilje.', 'Den hvite yachten har egen sjåfør på land. Han tipser aldri.'] },
  { id: 'pensjonist', k: 'm', n: 'Pensjonisten på benken', at: () => off(P.werg, 4, 5), look: { top: '#6b6158', bot: '#4a4540', hat: true, beard: true, height: 1.7 }, want: ['blomster', 'Rosebukett'], tips: ['Jeg har sittet her i tjue år. Duene og jeg vet alt.', 'Bestefaren min snakket om brannen. Han sa at noen tjente godt på den.', 'Spør om Lysets orden, og folk blir stille. Prøv selv.'] },
  { id: 'elev', k: 'f', n: 'Elev fra Kvadraturen', at: () => off(P.otter, -5, 4), look: { top: '#2a5a8a', bot: '#2e3e5c', hat: false, height: 1.55 }, want: ['sjoko', 'Sjokolade'], tips: ['Vi fant en jerndør bak busken i parken. Den var låst.', 'Læreren vår sier at tunnelene under byen er en myte. Hun lyver dårlig.', 'Jeg har et bilde av en mann som gikk inn i fjellet på Odderøya. Vil du se?'] },
  { id: 'bartender', k: 'f', n: 'Bartenderen i Markens', at: () => spotNear(-420, -120), look: { top: '#111111', bot: '#111111', hat: false }, want: ['brus', 'Brusland'], tips: ['Folk sier mye når de har drukket. Jeg hører alt og husker halvparten.', 'Croupieren på kasinoet drikker her etter skiftet. Han teller kort selv når han er full.', 'Noen leier bakrommet hver fredag. De betaler med messingmynter.'] },
  { id: 'vakt', k: 'm', n: 'Vakta på Kunstsiloen', at: () => off(P.silo, 7, -5), look: { top: '#2a2a2a', bot: '#2a2a2a', hat: true, hatC: '#2a2a2a' }, want: ['kaffe', 'Kaffe'], tips: ['Nattevakt er kjedelig. Bortsett fra når lastebilene kommer.', 'En av kassene var for tung til å være et maleri.', 'Silo 17 har lys om natta. Det står ingen ting der inne på tegningene.'] },
  { id: 'kirke', k: 'm', n: 'Kirketjeneren', at: () => off(P.dom, -6, 6), look: { top: '#1d2430', bot: '#1d2430', hat: false, height: 1.68 }, want: ['blomster', 'Tulipaner'], tips: ['Klokkene ringer etter et fast program. Men noen har endret programmet.', 'En mann ber i kirken hver kveld kl. ni. Han ser aldri opp.', 'Det er en plate med et fyrsymbol bak orgelet. Den har vært der lenge.'] },
  { id: 'havn', k: 'm', n: 'Havnebetjenten', at: () => off(P.gjest, 5, 5), look: { top: '#c9a24a', bot: '#2a2a2a', hat: true, hatC: '#2a2a2a' }, want: ['kaffe', 'Kaffe'], tips: ['Seilbåtene betaler havneavgift. Yachten gjør ikke det. Ordre ovenfra.', 'Det kom en seilbåt uten mannskap i forrige uke. Ingen vil snakke om det.', 'Lacroix eier ikke yachten. Den er leid av noen som kaller seg Fyrvokteren.'] },
  { id: 'frisor', k: 'f', n: 'Frisøren', at: () => off(P.torvet, 22, 20), look: { top: '#c9a45c', bot: '#2a2a2a', hat: false }, want: ['sjoko', 'Sjokolade'], tips: ['Alle sladrer i frisørstolen.', 'Ingrid Vik klipper seg her. Hun snakker aldri om jobben. Det er mistenkelig.', 'Lacroix har parykk. Det har du ikke hørt fra meg.'] },
  { id: 'fisker2', k: 'f', n: 'Kona på Fiskebrygga', at: () => off(P.fisk, -6, -4), look: { top: '#5a2a2a', bot: '#2a2a2a', hat: false, height: 1.6 }, want: ['brod', 'Brød'], tips: ['Mannen min så tre lys på fjorden i natt. Tre korte, én lang.', 'De som kjøper sjøhusene, betaler i kontanter og vil aldri se dem.', 'Etter at fyret på Odderøya ble automatisert, har det vært … andre der om natta.'] },
];
function off(p, dx, dz){ return p ? spotNear(p.x + dx, p.z + dz) : { x: 0, z: 0 }; }

/* ---------- oppstart: plasser merkene, finn toppen av Odderøya ---------- */
function loreInit(){
  if (LORE.ready || !P.torvet || !TERR || typeof groundY !== 'function') return; LORE.ready = true;
  let best = null; for (let x = 150; x < 700; x += 8) for (let z = 1050; z < 1750; z += 8){ if (!onLand(x, z)) continue; const y = groundY(x, z); if (!best || y > best.y) best = { x, z, y }; }
  LORE.top = best ? spotNear(best.x, best.z) : P.fyr;
  const brass = new THREE.MeshPhongMaterial({ color: lin('#c9a45c'), emissive: lin('#3a2a10'), shininess: 90, specular: 0xffe0a0 }), geo = new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18).rotateX(Math.PI / 2);
  const ray = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 1.6), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }));
  LORE.marks = MARKS.map(([id, at, place, msg, page], i) => { const p = at() || P.torvet, g = new THREE.Group(); g.position.set(p.x, GROUND, p.z);
    const plate = new THREE.Mesh(geo, brass); plate.position.y = 0.55; g.add(plate); const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), new THREE.MeshLambertMaterial({ color: 0x2a2a2a })); post.position.y = 0.27; g.add(post);
    const r = ray.clone(); r.material = ray.material.clone(); r.position.y = 1.2; g.add(r); g.visible = false; scene.add(g); return { id, i, x: p.x, z: p.z, place, msg, page, g, ray: r }; });
}

/* ---------- hver ramme ---------- */
function loreTick(dt){
  if (!LORE.ready){ loreInit(); return; } if (!PHONE.extra) return; const L = lo();
  /* dag og ukedag */
  if (LORE.lastH != null && G.hour < LORE.lastH - 12){ L.day++; } LORE.lastH = G.hour;
  /* fremdrift i hovedhistorien */
  if (STORY.idx !== L.lastIdx){ L.lastIdx = STORY.idx; L.lastProg = G.t; }
  /* Fyrlykta-meldinger: hyppigere jo lenger det er siden du kom videre i historien (aldri som straff) */
  if (!G.inside && !STORY.cine && !stepBusy() && G.t > L.nextMsg){ const idle = G.t - (L.lastProg || 0), gap = idle > 900 ? 180 : idle > 400 ? 300 : 480;
    if (L.nextMsg === 0) L.nextMsg = G.t + 90; else { fyrSend(); L.nextMsg = G.t + gap * (0.8 + Math.random() * 0.4); } }
  /* lysmerkene: synlige når du er nær, blinker når Fyrlykta har pekt på dem */
  for (const m of LORE.marks){ const found = L.marks.includes(m.id), d = Math.hypot(m.x - PL.x, m.z - PL.z); m.g.visible = !found && d < 40 && !G.inside;
    if (m.g.visible){ const act = L.act.includes(m.id); m.ray.material.opacity = act ? 0.16 + Math.sin(G.t * 3 + m.i) * 0.1 : 0; m.ray.lookAt(camera.position.x, m.ray.getWorldPosition(LORE.tmp || (LORE.tmp = new THREE.Vector3())).y, camera.position.z); m.g.children[0].rotation.y += dt * 0.8;
      if (d < 1.8 && !UI.dlg && !HL.open){ UI.hint('Lysmerke [E]'); if (IN.act){ IN.act = false; markFound(m); } } } }
  infUpdate(dt);
  /* avisa: ny utgave hver morgen */
  if (L.paper !== L.day && G.hour >= 6){ L.paper = L.day; L.ed = paperMake(); }
}
function fyrSend(){
  const L = lo(); let t;
  if (L.msgN < FYR_MSG0.length) t = FYR_MSG0[L.msgN];
  else { const next = LORE.marks.filter(m => !L.marks.includes(m.id) && !L.act.includes(m.id)).sort((a, b) => Math.hypot(a.x - PL.x, a.z - PL.z) - Math.hypot(b.x - PL.x, b.z - PL.z))[0]; if (!next) return; L.act.push(next.id); t = next.msg; }
  L.msgN++; if (!CONTACTS.some(c => c.id === 'fyrlykta')) CONTACTS.push({ id: 'fyrlykta', n: 'Ukjent nummer', d: 'Kaller seg Fyrlykta' });
  phoneMsg('fyrlykta', t, { name: 'Ukjent nummer' }); storySave();
}
function markFound(m){
  const L = lo(); if (L.marks.includes(m.id)) return; L.marks.push(m.id); L.act = L.act.filter(a => a !== m.id); evAdd('merke');
  const n = L.marks.length; infoPanel(`Lysmerke ${n} av 24`, `<p class="pnl-k">${esc(m.place)} – ny side i Brannboka 1892</p><p class="pnl-big" style="font-family:Georgia,serif;font-weight:400;font-style:italic">«${esc(m.page)}»</p><p class="pnl-note">Brannboka er oppdiktet. Les alle sidene i telefonen under Fyrlykta.</p>`);
  const rw = REWARD.find(r => r[0] === n); if (rw){ rw[2](); setTimeout(() => phoneMsg('fyrlykta', rw[1], { name: 'Ukjent nummer' }), 2500); }
  storySave();
}

/* ---------- informanter: står på faste steder, tillit 1–5 ---------- */
function infUpdate(dt){
  if (!AV.ready) return; const day = G.hour > 7 && G.hour < 23;
  for (const I of INFS){ if (!I.p){ I.p = I.at(); } const d = Math.hypot(I.p.x - PL.x, I.p.z - PL.z);
    if (!I.live && d < 70 && day && !G.inside){ const look = Object.assign({ height: I.k === 'f' ? 1.65 : 1.76 }, I.look);
      const o = { av: new Avatar(I.k, look), group: true, inf: I, x: I.p.x, z: I.p.z, face: Math.random() * 6.28, name: I.n, line: I.tips[0], talk: 0, role: 'informant' }; I.live = o; NPC.list.push(o); }
    else if (I.live && (d > 100 || !day || G.inside)){ const o = I.live; o.av.dispose(); o.dead = true; const i = NPC.list.indexOf(o); if (i >= 0) NPC.list.splice(i, 1); I.live = null; }
    if (I.live && d < 70){ const o = I.live; o.av.place(o.x, o.z, o.talk > 0 ? Math.atan2(PL.x - o.x, PL.z - o.z) : o.face + Math.sin(G.t * 0.3) * 0.4, 0); o.av.update(dt); if (o.talk > 0) o.talk -= dt; } }
}
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
function infTalk(I){
  const L = lo(), t = Math.floor(L.trust[I.id] || 1), first = !L.met[I.id];
  if (first){ L.met[I.id] = L.day + 1; L.trust[I.id] = 1; if (!CONTACTS.some(c => c.id === 'inf-' + I.id)) CONTACTS.push({ id: 'inf-' + I.id, n: I.n, d: 'Informant' }); }
  else if (L.met[I.id] !== L.day + 1){ L.met[I.id] = L.day + 1; L.trust[I.id] = Math.min(5, (L.trust[I.id] || 1) + 0.34); }
  const lvl = Math.floor(L.trust[I.id]), tip = I.tips[lvl >= 5 ? 2 : lvl >= 3 ? 1 : 0], wantIt = PHONE.inv.find(i => i.id === I.want[0]) && L.gift[I.id] !== L.day;
  if (lvl >= 3 && !L.reveal) L.reveal = {}; if (lvl >= 3 && L.reveal && !L.reveal[I.id]){ L.reveal[I.id] = 1; const m = LORE.marks.filter(m => !L.marks.includes(m.id) && !L.act.includes(m.id)).sort((a, b) => Math.hypot(a.x - I.p.x, a.z - I.p.z) - Math.hypot(b.x - I.p.x, b.z - I.p.z))[0]; if (m){ L.act.push(m.id); setTimeout(() => UI.toast(`${I.n} fortalte om et lysmerke ved ${m.place}.`), 600); } }
  const btns = [];
  if (wantIt) btns.push([`Gi ${I.want[1].toLowerCase()}`, () => { const it = PHONE.inv.find(i => i.id === I.want[0]); it.q = (it.q || 1) - 1; if (it.q <= 0) PHONE.inv.splice(PHONE.inv.indexOf(it), 1); L.gift[I.id] = L.day; L.trust[I.id] = Math.min(5, (L.trust[I.id] || 1) + 1); UI.toast(`${I.n} setter pris på det. Tillit: ${stars(Math.floor(L.trust[I.id]))}`); storySave(); }, true]);
  btns.push(['Takk', null]);
  infoPanel(I.n, `<p class="pnl-k">Tillit ${stars(lvl)}</p><p class="pnl-big" style="font-weight:400">«${esc(tip)}»</p>` + (first ? '' : `<p class="pnl-note">${I.n.split(' ')[0]} liker ${I.want[1].toLowerCase()}. Snakk med informantene hver dag og gi dem det de liker, så stoler de mer på deg.</p>`), btns);
  storySave();
}
{ const _tc2 = npcTalkCheck; npcTalkCheck = function(){
  if (UI.dlg || STORY.cine || G.inside || POKER.on || HL.open) return _tc2();
  const hint = document.getElementById('hint'); if (hint && !hint.hidden && hint.textContent) return;
  for (const I of INFS){ const o = I.live; if (!o || Math.hypot(o.x - PL.x, o.z - PL.z) > 2.2) continue; UI.hint('Snakk med ' + I.n + ' [E]'); if (IN.act){ IN.act = false; o.talk = 6; infTalk(I); } return; }
  return _tc2(); }; }

/* ---------- avisa Sør-Posten ---------- */
function evAdd(k){ const L = lo(); L.ev.push({ k, d: L.day }); if (L.ev.length > 30) L.ev.shift(); }
const EV_HEAD = { merke: ['Mystiske messingplater dukker opp i byen', 'Byantikvaren: «Ingen vet hvem som har satt dem opp.»'], fart: ['Villmann i bil gjennom Kvadraturen', 'Politiet leter etter en sjåfør som kjørte langt over fartsgrensen.'],
  kasino: ['Storgevinst på Casino Lumière', 'En ukjent gjest skal ha vunnet stort i går kveld.'], jobb: ['Sør-Posten takker lesernes fotografer', 'Flere lesere har sendt inn bilder denne uka.'], bil: ['Bilsalget går godt hos Sør-Bil', 'Selgeren: «Folk vil kjøre selv igjen.»'] };
function paperMake(){
  const L = lo(), n = newsNow(), ev = L.ev.filter(e => e.d >= L.day - 1).map(e => e.k), uniq = [...new Set(ev)], h = [];
  h.push(uniq.length ? EV_HEAD[uniq[uniq.length - 1]] : [n[0], n[1]]);
  if (uniq.length) h.push([n[0], n[1]]); for (const k of uniq.slice(0, -1).slice(-2)) h.push(EV_HEAD[k]);
  const job = JOBS.find(j => !hx().sj.includes(j.id)); if (job) h.push(['Rubrikk: ' + job.s, job.from + ' søker hjelp. Se laptopen hjemme.']);
  return { day: L.day, wd: weekday(), h, cal: '' };
}
function paperHTML(){ const e = lo().ed || paperMake(); return `<div class="paper"><div class="paper-mast">SØR-POSTEN</div><div class="paper-d">${e.wd[0].toUpperCase() + e.wd.slice(1)}, dag ${e.day + 1} · oppdiktet lokalavis</div>` +
  e.h.map(([a, b], i) => `<div class="paper-a${i ? '' : ' lead'}"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('') + (e.cal ? `<div class="paper-cal">${esc(e.cal)}</div>` : '') + '</div>'; }
readPaper = function(){ infoPanel('Sør-Posten', paperHTML()); };

/* ---------- telefon: Fyrlykta-appen (lysmerker, Brannboka, informanter) og Avis ---------- */
PH_APPS.splice(6, 0, ['lore', 'Fyrlykta', '#7a5a1a', 'M10 21h4 M9 21l1-12h4l1 12 M8 9h8 M12 3v2 M6 6l2 1 M18 6l-2 1 M12 5a2 2 0 100 4 2 2 0 000-4z'], ['avis', 'Avis', '#6a6a6a', 'M4 5h13v14H6a2 2 0 01-2-2z M17 9h3v8a2 2 0 01-2 2 M7 9h7 M7 12h7 M7 15h5']);
{ const _pr = phoneRender; phoneRender = function(){ _pr(); const app = PHONE.app, sc = document.getElementById('ph-screen'); if (!sc || (app !== 'lore' && app !== 'avis')) return; let h;
  if (app === 'avis') h = phHead('Sør-Posten') + paperHTML();
  else { const L = lo(); h = phHead('Fyrlykta') + `<div class="ph-card"><div class="ph-k">Lysmerker</div><div class="ph-big">${L.marks.length} / 24</div><div>${L.act.length ? 'Fyrlykta har pekt på: ' + LORE.marks.filter(m => L.act.includes(m.id)).map(m => m.place).join(', ') + '.' : 'Vent på neste melding fra Fyrlykta.'}</div></div>`;
    h += '<div class="ph-k" style="margin:12px 0 6px">Informanter</div>'; const met = INFS.filter(I => L.met[I.id]); if (!met.length) h += '<p class="ph-empty">Ingen ennå. Snakk med folk som står på faste steder i byen.</p>';
    for (const I of met) h += `<div class="ph-row"><b>${esc(I.n)}</b><span>${stars(Math.floor(L.trust[I.id] || 1))} · liker ${esc(I.want[1].toLowerCase())}</span></div>`;
    h += '<div class="ph-k" style="margin:12px 0 6px">Brannboka 1892 (oppdiktet dagbok)</div>'; const pages = LORE.marks.filter(m => L.marks.includes(m.id)); if (!pages.length) h += '<p class="ph-empty">Finn lysmerker for å lese sidene.</p>';
    for (const m of pages) h += `<div class="ph-card"><div class="ph-k">${esc(m.place)}</div><div style="font-family:Georgia,serif;font-style:italic">«${esc(m.page)}»</div></div>`; }
  sc.innerHTML = h; }; }
/* hendelser til avisa */
{ let lastM = null; const _mw = phoneMoneyWatch; phoneMoneyWatch = function(){ const m0 = PHONE.lastMoney; _mw(); if (m0 != null && STORY.money - m0 >= 3000 && G.inside === 'casino') evAdd('kasino'); }; }
{ const _se = sideEnd; sideEnd = function(ok){ if (ok) evAdd('jobb'); _se(ok); }; }
{ const _ocp = ownCarPlace; ownCarPlace = function(){ const had = PHONE.extra && PHONE.extra.__car; _ocp(); if (PHONE.extra && PHONE.extra.car && !had){ PHONE.extra.__car = 1; evAdd('bil'); } }; }
{ const _dr = driveUpdate; driveUpdate = function(dt){ _dr(dt); if (DRIVE.on && Math.abs(DRIVE.v) > 22 && PHONE.extra){ const L = lo(); if (!L.ev.some(e => e.k === 'fart' && e.d === L.day)) evAdd('fart'); } }; }

/* ====================== akt 1-kroker (LORE del 4) ====================== */
/* kald åpning ved nytt spill: et glimt fram i tid til pokerbordet, lysene går, et skudd, «Tre uker tidligere» */
function coldOpen(){
  const el = document.createElement('div'); el.id = 'coldopen'; el.innerHTML = '<div class="co-t">Casino Lumière. Pokerrommet.</div>'; document.body.appendChild(el);
  const t = el.firstChild, step = (ms, f) => new Promise(r => setTimeout(() => { f(); r(); }, ms));
  (async () => { await step(1600, () => { t.textContent = 'Lacroix legger kortene på bordet. Han smiler.'; });
    await step(1800, () => { t.textContent = ''; el.classList.add('dark'); });
    await step(500, () => { el.classList.add('flash'); try { if (SND.ctx){ const c = SND.ctx, n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 0.4, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.05)); n.buffer = b; const g = c.createGain(); g.gain.value = 0.6; n.connect(g); g.connect(c.destination); n.start(); } } catch (e) {} });
    await step(250, () => el.classList.remove('flash'));
    await step(1400, () => { t.textContent = 'Tre uker tidligere'; t.classList.add('big'); });
    await step(2200, () => el.classList.add('out'));
    await step(900, () => el.remove()); })();
}
{ const _sg5 = startGame; startGame = function(cont){ _sg5(cont); if (!cont && !window.__noConfirm && !navigator.webdriver) coldOpen(); }; }
/* etter oppdrag 2: Fyrlykta spør om leiligheten. Etter oppdrag 4: Ingrid sees ved Tollboden om natta, og benekter det senere */
{ const _sm = startMission; startMission = function(i, tp){ _sm(i, tp); if (!PHONE.extra || STORY.loading) return; const L = lo();
  if (i === 2 && !L.h2){ L.h2 = 1; setTimeout(() => phoneMsg('fyrlykta', 'Hvorfor tror du leiligheten sto tom i seks år?', { name: 'Ukjent nummer' }), 20000); if (!CONTACTS.some(c => c.id === 'fyrlykta')) CONTACTS.push({ id: 'fyrlykta', n: 'Ukjent nummer', d: 'Kaller seg Fyrlykta' }); }
  if (i === 5 && L.ingridSeen && !L.ingridLie){ L.ingridLie = 1; setTimeout(() => phoneMsg('ingrid', 'Tollboden? I natt? Jeg var hjemme og sov. Du trenger hvile, du også.'), 9000); }
  if (STORY.done && !L.photo){ L.photo = 1; (L.clues = hx().clues || (hx().clues = [])).push({ n: 'Fotografiet fra pokerbordet', d: 'Et gammelt bilde av et barn ved Odderøya fyr, 1983. På baksiden: «Han kom hjem.» Det er faren din.' });
    PHONE.inv.push({ id: 'foto1983', n: 'Gammelt fotografi', d: 'Et barn ved Odderøya fyr, 1983. Lå på pokerbordet etter at Vera forsvant.', type: 'clue' });
    setTimeout(() => phoneMsg('fyrlykta', 'Du fant bildet. Nå vet du hvorfor du ble kalt hjem. Kapittel 2 begynner på Flekkerøya.', { name: 'Ukjent nummer' }), 6000); storySave(); } }; }
const HOOK = { ing: null };
function hooksTick(dt){
  if (!PHONE.extra || !P.torvet) return; const L = lo();
  /* Ingrid ved Tollboden: natt, etter oppdrag 4, når du er i nærheten */
  const night = G.hour > 22.5 || G.hour < 3.5, tb = LORE.tb || (LORE.tb = spotNear(-117, 150));
  if (!L.ingridSeen && STORY.idx >= 4 && night && !G.inside && AV.ready && !HOOK.ing && Math.hypot(tb.x - PL.x, tb.z - PL.z) < 60){
    const rec = insideBld(tb.x + 4, tb.z, 3) || nearBld(tb.x, tb.z)[0], d = rec ? doorOn(rec, tb.x, tb.z) : null; if (d){ const av = new Avatar('f', { hat: false }); HOOK.ing = { av, x: d.x + d.ux * 10, z: d.z + d.uz * 10, d, t: 0 }; } }
  if (HOOK.ing){ const h = HOOK.ing, dx = h.d.x - h.x, dz = h.d.z - h.z, dd = Math.hypot(dx, dz); h.t += dt;
    if (dd > 0.4){ h.x += dx / dd * 1.4 * dt; h.z += dz / dd * 1.4 * dt; h.av.place(h.x, h.z, Math.atan2(dx, dz), 1.4); h.av.update(dt); if (h.t > 1 && !h.said){ h.said = 1; peopleSay('', 'Er ikke det … Ingrid? Hva gjør hun her midt på natta?'); } }
    else { h.av.dispose(); HOOK.ing = null; L.ingridSeen = 1; L.clues = hx().clues || (hx().clues = []); hx().clues.push({ n: 'Ingrid ved Tollboden', d: 'Midt på natta gikk Ingrid inn en dør i Tollbodgata. Hun så seg over skulderen først.' }); storySave(); } }
  /* Christiansholm: en jerndør med fyrsymbol, låst til akt 3 */
  if (STORY.idx >= 4 && P.fort && !G.inside){ if (!LORE.door){ const rec = insideBld(P.fort.x, P.fort.z, 30) || nearBld(P.fort.x, P.fort.z)[0], d = rec && doorOn(rec, P.fort.x, P.fort.z);
      if (d){ const g = new THREE.Group(); g.position.set(d.wx + d.nx * 0.05, GROUND, d.wz + d.nz * 0.05); g.rotation.y = Math.atan2(d.nx, d.nz); const iron = new THREE.MeshPhongMaterial({ color: 0x2a2c2e, shininess: 40 });
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.1, 0.08).translate(0, 1.05, 0), iron); g.add(door); const sym = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18).rotateX(Math.PI / 2), new THREE.MeshPhongMaterial({ color: lin('#c9a45c'), shininess: 90, emissive: lin('#2a1a08') })); sym.position.set(0, 1.35, 0.06); g.add(sym);
        scene.add(g); LORE.door = { x: d.x, z: d.z }; } else LORE.door = { x: 1e9, z: 1e9 }; }
    if (Math.hypot(LORE.door.x - PL.x, LORE.door.z - PL.z) < 1.6 && !UI.dlg && !HL.open){ UI.hint('Jerndør med fyrsymbol [E]'); if (IN.act){ IN.act = false; infoPanel('Kruttårnet', '<p>En tung jerndør inn til det indre kruttårnet. I stedet for nøkkelhull sitter det et fyrsymbol i messing, akkurat som på lysmerkene.</p><p class="pnl-note">Døra er låst. Kanskje du finner ut hvordan den åpnes senere.</p>'); } } }
}
{ const _lt = loreTick; loreTick = function(dt){ _lt(dt); try { hooksTick(dt); } catch (e) { console.warn('[kroker]', e); } }; }
