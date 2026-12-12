'use strict';
/* ====================== hjemmet: ting du kan gjøre (OPPDRAG_RUNDE3 del 4) ======================
   Seng (sov til morgenen eller 2 timer, lagrer og fyller stamina), garderobe, kjøleskap, speil og dusj, TV med nyheter som følger
   historien, etterforskningstavla, laptop med e-post og sidejobber, platespiller (jazz), vindu med utsikt og postkasse ved døra.
   Trøtthet: etter 18 timer våken løper du litt saktere. Lagres i telefonens felt (PHONE.extra). */
const HL = { spots: [], view: 0, tiredWarn: false };
const SIDE = { job: null, t: 0 };
function hx(){ return PHONE.extra || (PHONE.extra = { awake: 0, sj: [], outfits: null, mail: 0 }); }

/* ---------- møbler som mangler: garderobe, speil, platespiller, laptop ---------- */
function homeExtras(){
  const S = HOME.scene, D = HOME.D, Wd = HOME.W, L = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: lin(c) }, o));
  const box = (w, h, d, m, x, y, z, solid = false) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y + h / 2, z); S.add(me); if (solid) HOME.boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); return me; };
  const wood = L('#5a3e2a');
  /* garderobe mot høyre vegg */
  box(0.62, 2.1, 1.3, L('#e9e3d8'), Wd / 2 - 0.33, 0, -1.7, true); box(0.02, 1.9, 0.02, L('#9a8a70'), Wd / 2 - 0.65, 0.1, -1.72); box(0.02, 0.3, 0.02, L('#b89a5a'), Wd / 2 - 0.66, 1.0, -1.6); box(0.02, 0.3, 0.02, L('#b89a5a'), Wd / 2 - 0.66, 1.0, -1.84);
  /* speil ved døra */
  { const c = cnv(64, 96), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 64, 96); gr.addColorStop(0, '#c9d6de'); gr.addColorStop(0.5, '#8a9aa6'); gr.addColorStop(1, '#d8e2e8'); g.fillStyle = gr; g.fillRect(0, 0, 64, 96);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(8, 0); g.lineTo(26, 0); g.lineTo(4, 40); g.lineTo(0, 30); g.fill();
    box(0.7, 1.1, 0.04, L('#2a2a2a'), -1.5, 1.0, D / 2 - 0.03); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.0), new THREE.MeshPhongMaterial({ map: tex(c), shininess: 120, specular: 0x777777 })); m.position.set(-1.5, 1.55, D / 2 - 0.055); m.rotation.y = Math.PI; S.add(m); }
  /* platespiller under vinduet */
  box(0.9, 0.6, 0.45, wood, 3.4, 0, -D / 2 + 0.3, true); box(0.42, 0.08, 0.34, L('#1c1c1e'), 3.3, 0.6, -D / 2 + 0.3);
  HOME.disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.01, 24), L('#0b0b0b')); HOME.disc.position.set(3.3, 0.69, -D / 2 + 0.3); S.add(HOME.disc);
  const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 16), L('#b3262e')); lbl.position.set(3.3, 0.692, -D / 2 + 0.3); S.add(lbl); HOME.discL = lbl;
  for (let i = 0; i < 6; i++) box(0.02, 0.3, 0.3, L(['#c9a24a', '#2f4a6a', '#7a2f2f', '#e8e2d6'][i % 4]), 3.75 + i * 0.03, 0.6, -D / 2 + 0.3);
  /* laptop på skrivebordet */
  box(0.34, 0.015, 0.24, L('#9aa0a6'), -4.55, 0.76, 1.0); const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.22), new THREE.MeshBasicMaterial({ color: 0x5a7fa0 })); scr.position.set(-4.68, 0.88, 1.0); scr.rotation.y = Math.PI / 2 - 0.0; scr.rotation.z = 0; scr.rotateX(-0.25); S.add(scr); HOME.laptop = scr;
  /* TV med nyheter som tekstur */
  HOME.newsC = cnv(256, 144); HOME.newsT = new THREE.CanvasTexture(HOME.newsC); HOME.newsT.encoding = THREE.sRGBEncoding;
  const tvS = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.78), new THREE.MeshBasicMaterial({ map: HOME.newsT })); tvS.position.set(1.6, 1.025, -0.565); S.add(tvS); HOME.tvS = tvS;
  HL.spots = [
    { x: -2.75, z: -2.2, t: 'Sov [E]', f: homeSleep },
    { x: Wd / 2 - 0.95, z: -1.7, t: 'Garderobe [E]', f: homeWardrobe },
    { x: -4.6, z: 2.7, t: 'Kjøleskap [E]', f: homeFridge },
    { x: -1.5, z: D / 2 - 0.8, t: 'Speil og dusj [E]', f: homeMirror },
    { x: 1.6, z: 0.55, t: 'Se på TV [E]', f: homeTV },
    { x: -3.6, z: 0.2, t: 'Etterforskningstavla [E]', f: homeBoard },
    { x: -3.6, z: 1.05, t: 'Laptop [E]', f: homeLaptop },
    { x: 3.3, z: -D / 2 + 1.0, t: 'Platespiller [E]', f: () => { HOME.vinyl = !HOME.vinyl; UI.toast(HOME.vinyl ? 'Jazz på platespilleren' : 'Platespilleren er av'); if (HOME.vinyl) sndInit(); } },
    { x: 0.4, z: -D / 2 + 0.75, t: 'Se ut av vinduet [E]', f: () => { HL.view = 7; UI.toast('Utsikt over Posebyen'); } },
  ];
}
{ const _ph = pickHome; pickHome = function(){ _ph(); try { mailboxMesh(); } catch (e) {} }; }
{ const _b = buildHomeScene; buildHomeScene = function(){ _b(); try { homeExtras(); } catch (e) { console.warn('[hjem]', e); } }; }

/* ---------- nyheter (Sør-TV, parodi; følger historien) ---------- */
const NEWS = [
  ['Sommerstille i byen: rekordmange turister på Fiskebrygga.', 'Mystisk yacht observert i Vestergapet.'],
  ['Naboer så en ukjent mann i Wergelandsparken sent i går.', 'Været: lett bris og 22 grader.'],
  ['Politiet ber om tips etter innbrudd i en lagerhall ved Silokaia.', 'Kunstsiloen melder om rekordbesøk.'],
  ['Fransk finansmann skal ha kjøpt seg inn i Casino Lumière.', 'Fiskerne klager over båttrafikk om natta.'],
  ['Alarmen gikk på Christiansholm festning i natt. Ingen er pågrepet.', 'Byantikvaren: «Festningen er trygg.»'],
  ['Regnskapsfører meldt savnet etter båttur, ifølge politiet.', 'Ferjetrafikken går som normalt.'],
  ['I kveld: storspill på Casino Lumière, «det største bordet Sørlandet har sett».', 'Politiet øker patruljeringen i Kvadraturen.'],
  ['Yachten «Lumière» forlot havna i natt med kurs mot Flekkerøya.', 'Casino Lumière holder stengt inntil videre.'],
];
function newsNow(){ return NEWS[Math.min(NEWS.length - 1, STORY.done ? 7 : STORY.idx)]; }
function newsDraw(){ const c = HOME.newsC; if (!c) return; const g = c.getContext('2d'), n = newsNow(), t = G.t;
  const gr = g.createLinearGradient(0, 0, 0, 144); gr.addColorStop(0, '#173a5a'); gr.addColorStop(1, '#0b1a2a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 144);
  g.fillStyle = '#c9a45c'; g.fillRect(0, 0, 256, 18); g.fillStyle = '#111'; g.font = 'bold 11px Arial'; g.fillText('SØR-TV  NYHETER', 8, 13); g.fillText(hhmm(G.hour), 214, 13);
  g.fillStyle = '#fff'; g.font = 'bold 13px Arial'; const words = n[0].split(' '); let line = '', y = 44; for (const w of words){ const tl = line + w + ' '; if (g.measureText(tl).width > 236){ g.fillText(line, 10, y); line = w + ' '; y += 17; } else line = tl; } g.fillText(line, 10, y);
  g.fillStyle = '#b3262e'; g.fillRect(0, 118, 256, 26); g.fillStyle = '#fff'; g.font = '11px Arial'; const tw = g.measureText(n[1]).width + 60, ox = 256 - ((t * 40) % (tw + 256)); g.fillText(n[1], ox, 135);
  HOME.newsT.needsUpdate = true; }

/* ---------- panel for valg og lister ---------- */
function infoPanel(title, html, buttons = [['Lukk', null]]){
  const el = id => document.getElementById(id), box = el('info'); el('info-h').textContent = title; el('info-b').innerHTML = html; const row = el('info-btn'); row.innerHTML = '';
  for (const [t, f, pri] of buttons){ const b = document.createElement('button'); b.textContent = t; if (pri) b.className = 'pri'; b.onclick = () => { infoClose(); f && f(); }; row.appendChild(b); }
  box.hidden = false; G.paused = true; if (document.exitPointerLock) document.exitPointerLock(); HL.open = true;
  el('info-b').onclick = e => { const b = e.target.closest('button[data-i]'); if (b && HL.pick) HL.pick(+b.dataset.i, b); }; }
function infoClose(){ document.getElementById('info').hidden = true; HL.open = false; HL.pick = null; G.paused = !document.getElementById('pause').hidden || PHONE.open; }

/* ---------- handlingene ---------- */
function stepBusy(){ const M = MISSIONS[STORY.idx], S = M && M.steps[STORY.step]; return S && ['tail', 'chase', 'escort', 'stealth', 'photo', 'search'].includes(S.type); }
function homeSleep(){
  if (stepBusy()){ UI.toast('Ikke nå. Oppdraget venter.'); return; }
  const to = h => { const fade = document.getElementById('fade'); fade.classList.add('on'); setTimeout(() => { const dh = ((h - G.hour) + 24) % 24 || 24; G.hour = (G.hour + dh) % 24; setTime(G.hour); hx().awake = Math.max(0, hx().awake - dh * 2.5); PL.stam = 1; HL.tiredWarn = false; G.tired = false; document.body.classList.remove('tired'); storySave(); fade.classList.remove('on'); UI.toast('Du sov godt. Spillet er lagret.'); }, 900); };
  infoPanel('Sengen', `<p>Klokka er ${hhmm(G.hour)}. ${hx().awake > 14 ? 'Du er trøtt.' : 'Du er ikke spesielt trøtt.'}</p>`, [['Sov til morgenen', () => to(7.5), true], ['Sov 2 timer', () => to((G.hour + 2) % 24)], ['Avbryt', null]]);
}
const OUTFITS0 = [{ n: 'Grå dress', top: '#4a4f5a', bot: '#2e3138' }];
function outfits(){ const o = hx(); if (!o.outfits) o.outfits = OUTFITS0.slice(); return o.outfits; }
function homeWardrobe(){
  const list = outfits(); HL.pick = i => { const o = list[i]; PL.look.top = o.top; PL.look.bot = o.bot; PL.look.jacket = true; PL.look.tie = o.tie; PL.look.tieC = o.tieC; if (PL.av) PL.av.look(PL.look); lookSave(); infoClose(); UI.toast('Du har på deg: ' + o.n); };
  infoPanel('Garderobe', list.map((o, i) => `<button class="pnl-row" data-i="${i}"><i style="background:${o.top}"></i><i style="background:${o.bot}"></i>${esc(o.n)}${PL.look.top === o.top && PL.look.bot === o.bot ? ' <em>(på)</em>' : ''}</button>`).join('') + (PL.k === 'f' ? '<p class="pnl-note">Klærne på kvinnefiguren kan ikke farges ennå.</p>' : '') + '<p class="pnl-note">Flere klær finner du i klesbutikkene i Markens.</p>');
}
function foods(){ return PHONE.inv.filter(i => i.type === 'food'); }
function itemUse(it){
  if (it.type === 'food'){ PL.stam = Math.min(1, PL.stam + (it.v || 0.4)); hx().awake = Math.max(0, hx().awake - (it.awake || 0)); it.q = (it.q || 1) - 1; if (it.q <= 0) PHONE.inv.splice(PHONE.inv.indexOf(it), 1); UI.toast((it.drink ? 'Du drakk ' : 'Du spiste ') + it.n.toLowerCase() + '.'); storySave(); return true; }
  if (it.type === 'outfit'){ UI.toast('Klær byttes i garderoben hjemme.'); return false; }
  UI.toast(it.d || it.n); return false; }
function homeFridge(){
  const list = foods(); HL.pick = i => { itemUse(list[i]); infoClose(); };
  infoPanel('Kjøleskap', list.length ? list.map((o, i) => `<button class="pnl-row" data-i="${i}">${esc(o.n)}${o.q > 1 ? ' × ' + o.q : ''} <em>${o.drink ? 'Drikk' : 'Spis'}</em></button>`).join('') : '<p>Kjøleskapet er tomt. Dagligvarebutikken og kiosken selger mat og drikke.</p>');
}
function homeMirror(){
  infoPanel('Speil og dusj', '<p>Et raskt blikk i speilet. Skjegg og hatt kan byttes her. Frisøren i byen gjør mer.</p>', [
    [PL.look.beard ? 'Barber deg' : 'Spar skjegg', () => { PL.look.beard = !PL.look.beard; if (PL.av) PL.av.look(PL.look); lookSave(); }],
    [PL.look.hat === false ? 'Hatt på' : 'Hatt av', () => { PL.look.hat = PL.look.hat === false; if (PL.av) PL.av.look(PL.look); lookSave(); }],
    ['Dusj', () => { const f = document.getElementById('fade'); f.classList.add('on'); setTimeout(() => { G.hour = (G.hour + 0.25) % 24; setTime(G.hour); hx().awake = Math.max(0, hx().awake - 3); PL.stam = Math.min(1, PL.stam + 0.3); f.classList.remove('on'); UI.toast('Du dusjet. Frisk og opplagt.'); }, 700); }, true],
    ['Lukk', null]]);
}
function homeTV(){ const n = newsNow(); infoPanel('Sør-TV', `<p class="pnl-big">${esc(n[0])}</p><p>${esc(n[1])}</p>`); }
function homeBoard(){
  let h = '<div class="pnl-board">';
  for (let i = 0; i < MISSIONS.length && (i < STORY.idx || (STORY.done && i < MISSIONS.length)); i++){ const M = MISSIONS[i]; h += `<div class="pnl-note-card"><b>${esc(M.title)}</b>${esc(M.sum || '')}</div>`; }
  for (const c of (hx().clues || [])) h += `<div class="pnl-note-card clue"><b>${esc(c.n)}</b>${esc(c.d)}</div>`;
  if (h === '<div class="pnl-board">') h += '<p>Tavla er nesten tom. Lacroix, yachten og Fiskebrygga er alt du har så langt.</p>';
  for (const p of PHONE.photos.slice(0, 6)) h += `<img src="${p}" alt="">`;
  infoPanel('Etterforskningstavla', h + '</div>');
}

/* ---------- laptop: e-post og sidejobber ---------- */
const JOBS = [
  { id: 'foto-dom', from: 'Sørlandsk Reiseblad', s: 'Fotojobb: Domkirken', d: 'Vi trenger et nytt bilde av Domkirken til sommernummeret. Bruk kameraet i telefonen og ta bildet fra Torvet-siden. 400 kr.', type: 'photo', at: () => P.dom, r: 400 },
  { id: 'lever-fisk', from: 'Bud & Bølge AS', s: 'Levering: Fiskebrygga til Torvet', d: 'Hent en pakke på Fiskebrygga og lever den på Torvet innen fire minutter. 350 kr.', type: 'deliver', a: () => P.fisk, b: () => P.torvet, lim: 240, r: 350 },
  { id: 'foto-kilden', from: 'Detektivbyrået Lyngstad', s: 'Skygging: bil ved Kilden', d: 'En klient mistenker at partneren møter noen ved Kilden. Ta et bilde av inngangen. Diskresjon. 550 kr.', type: 'photo', at: () => P.kilden, r: 550 },
  { id: 'lever-silo', from: 'Bud & Bølge AS', s: 'Levering: Kunstsiloen til Christiansholm', d: 'Kunstverk i liten kasse. Fra Kunstsiloen til festningen innen seks minutter. 600 kr.', type: 'deliver', a: () => P.silo, b: () => P.fort, lim: 360, r: 600 },
  { id: 'foto-fyr', from: 'Detektivbyrået Lyngstad', s: 'Fotojobb: Odderøya fyr', d: 'Vi trenger bevis på hvem som bruker fyret om kvelden. Et bilde av fyret holder. 700 kr.', type: 'photo', at: () => P.fyr, r: 700 },
];
const MAILS = [
  { from: 'Seksjon S', s: 'Velkommen hjem', d: 'Laptopen er kryptert. Ikke bruk den til noe privat. Ingrid sender instrukser på telefonen. – IT' },
  { from: 'Sør-Posten', s: 'Nyhetsbrev', d: 'Sommerens beste badeplasser, og hvorfor alle snakker om den store yachten i Vestergapet.' },
];
function homeLaptop(){
  const done = hx().sj, open = JOBS.filter(j => !done.includes(j.id));
  let h = '<div class="pnl-mail">'; for (const m of MAILS) h += `<div class="pnl-note-card"><b>${esc(m.from)}: ${esc(m.s)}</b>${esc(m.d)}</div>`;
  open.forEach((j, i) => { const act = SIDE.job && SIDE.job.id === j.id; h += `<div class="pnl-note-card job"><b>${esc(j.from)}: ${esc(j.s)}</b>${esc(j.d)}<button class="pnl-row" data-i="${i}">${act ? 'Avbryt jobben' : (SIDE.job ? 'Du har allerede en jobb' : 'Ta jobben')}</button></div>`; });
  if (!open.length) h += '<p>Ingen nye jobber. Sjekk igjen senere.</p>';
  HL.pick = i => { const j = open[i]; if (SIDE.job && SIDE.job.id === j.id){ sideEnd(false); infoClose(); return; } if (SIDE.job) return; sideStart(j); infoClose(); };
  infoPanel('Laptop: e-post', h + '</div>');
}
function sideStart(j){ SIDE.job = j; SIDE.stage = 0; SIDE.t = j.lim || 0;
  if (j.type === 'photo'){ SIDE.target = j.at(); UI.toast('Sidejobb: ' + j.s + '. Åpne Kamera i telefonen ved målet.'); }
  else { SIDE.target = j.a(); UI.toast('Sidejobb: hent pakken. Målet er grønt på kartet.'); }
  phoneMsg('jobs', j.s + ': ' + j.d, { name: 'Sidejobber', desc: 'Oppdrag fra laptopen', silent: true }); }
function sideEnd(ok){ const j = SIDE.job; if (!j) return; if (ok){ hx().sj.push(j.id); PHONE.label = 'Sidejobb: ' + j.from; STORY.money += j.r; UI.toast(`Sidejobb fullført: +${j.r} kr`); phoneMsg('jobs', `Takk for jobben. ${j.r} kr er overført.`, { name: 'Sidejobber' }); storySave(); } else UI.toast('Sidejobben er avbrutt.');
  SIDE.job = null; SIDE.target = null; if (!STORY.timerOwner) UI.timer(-1); }
function sideTick(dt){ const j = SIDE.job; if (!j || G.inside) return;
  if (j.type === 'deliver'){ const t = SIDE.target, d = Math.hypot(t.x - PL.x, t.z - PL.z);
    if (SIDE.stage === 1){ SIDE.t -= dt; UI.timer(SIDE.t); if (SIDE.t <= 0){ sideEnd(false); UI.toast('For sent. Kunden er misfornøyd.'); return; } }
    if (d < 4){ if (SIDE.stage === 0){ SIDE.stage = 1; SIDE.target = j.b(); UI.toast('Pakken er hentet. Lever den før tiden går ut.'); } else { UI.timer(-1); sideEnd(true); } } } }
/* kameraet: fotojobben godkjennes hvis målet er innenfor 120 m og i bildet */
function sideSnap(){ const j = SIDE.job; if (!j || j.type !== 'photo') return; const t = SIDE.target, d = Math.hypot(t.x - PL.x, t.z - PL.z);
  const v = new THREE.Vector3(t.x, groundY(t.x, t.z) + 6, t.z).project(camera); const R = PHONE.inv.some(i => i.id === 'telelinse') ? 220 : 120; if (d < R && v.z < 1 && Math.abs(v.x) < 0.7 && Math.abs(v.y) < 0.8) sideEnd(true); else UI.toast(d >= R ? 'For langt unna målet.' : 'Målet er ikke i bildet.'); }
{ const _ps = phoneSnap; phoneSnap = function(){ _ps(); sideSnap(); }; }

/* ---------- postkassen ved døra ---------- */
const LETTERS = [
  ['Seksjon S', 'Nøkkelen ligger under matta. Velkommen tilbake til Kristiansand. – I.'],
  ['Ukjent', 'Et lite kort med et tegnet fyrtårn. På baksiden: «Han ser deg.»'],
  ['Kristiansand kommune', 'Påminnelse: gatefeiing i Posebyen neste uke. Flytt bilen.'],
  ['Ukjent', 'Et fotografi av en yacht i Vestergapet, tatt om natta. Navnet er skrapet bort.'],
  ['Christiansholm venneforening', 'Invitasjon til omvisning i festningen. «Se kruttkammeret!»'],
  ['Ukjent', 'Bare et telefonnummer og ordet «Vera».'],
  ['Casino Lumière', 'Du er invitert til kveldens storspill. Antrekk: mørk dress.'],
];
function mailboxCheck(){ const d = HOME.door; if (!d || !d.nx || STORY.cine) return false; const mx = d.wx + d.nx * 0.3 - d.nz * 1.1, mz = d.wz + d.nz * 0.3 + d.nx * 1.1;
  if (Math.hypot(PL.x - mx, PL.z - mz) > 0.95) return false; const i = Math.min(LETTERS.length - 1, STORY.idx), n = i + 1 > hx().mail;
  UI.hint(n ? 'Postkassen: nytt brev [E]' : 'Postkassen [E]'); if (IN.act){ hx().mail = Math.max(hx().mail, i + 1); const [f, t] = LETTERS[i]; infoPanel('Postkassen', `<p class="pnl-k">Fra: ${esc(f)}</p><p>${esc(t)}</p>`); } return true; }
function mailboxMesh(){ const d = HOME.door; if (!d || !d.nx) return; const g = new THREE.Group(), mx = d.wx + d.nx * 0.12 - d.nz * 1.1, mz = d.wz + d.nz * 0.12 + d.nx * 1.1;
  g.position.set(mx, GROUND, mz); g.rotation.y = Math.atan2(d.nx, d.nz); const m = new THREE.MeshLambertMaterial({ color: lin('#1f3f5a') });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.2), m); b.position.y = 1.2; g.add(b); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.22), new THREE.MeshLambertMaterial({ color: lin('#c9a45c') })); lid.position.y = 1.43; g.add(lid); scene.add(g); }

/* ---------- utsikt fra vinduet: byen sett fra huset ---------- */
function homeView(){ if (G.inside !== 'home' || HL.view <= 0 || !HOME.door) return false; const d = HOME.door, x = d.wx - d.nx * 0.2, z = d.wz - d.nz * 0.2, y = groundY(x, z) + 4.6, a = G.t * 0.05;
  camera.position.set(x + d.nx * 0.6, y, z + d.nz * 0.6); camera.lookAt(x + d.nx * 40 + Math.cos(a) * 8, y - 3, z + d.nz * 40 + Math.sin(a) * 8);
  sun.position.set(camera.position.x + G.sunDir.x * 300, G.sunDir.y * 300 + y, camera.position.z + G.sunDir.z * 300); sun.target.position.set(camera.position.x, y, camera.position.z); return true; }

/* ---------- hver ramme ---------- */
function homeLifeTick(dt){
  const o = hx(); o.awake += dt / 240 * 1.0; G.tired = o.awake > 18; document.body.classList.toggle('tired', G.tired);
  if (G.tired && !HL.tiredWarn){ HL.tiredWarn = true; UI.toast('Du er trøtt. Sov hjemme for å løpe som før.'); }
  if (HL.view > 0) HL.view -= dt; sideTick(dt);
  if (G.inside === 'home'){ if ((G.frame & 7) === 0) newsDraw(); if (HOME.disc && HOME.vinyl){ HOME.disc.rotation.y += dt * 3.5; HOME.discL.rotation.y += dt * 3.5; } if (HOME.laptop) HOME.laptop.material.color.setHex(SIDE.job ? 0x5aa07f : 0x5a7fa0); }
}
{ const _hu = homeUpdate; homeUpdate = function(dt){ _hu(dt); if (HL.view > 0 && IN.act){ HL.view = 0; IN.act = false; } if (curInt() !== HOME || HL.view > 0) return; let best = null, bd = 1.05; for (const s of HL.spots){ const d = Math.hypot(PL.x - s.x, PL.z - s.z); if (d < bd){ bd = d; best = s; } }
    if (best && Math.hypot(PL.x - HOME.exitAt.x, PL.z - HOME.exitAt.z) > 1.1){ UI.hint(best.t); if (IN.act){ IN.act = false; best.f(); } } }; }
/* startpakke i kjøleskapet for nye spill */
{ const _sg3 = startGame; startGame = function(cont){ _sg3(cont); if (!cont || !PHONE.extra){ PHONE.extra = { awake: 2, sj: [], outfits: null, mail: 0, clues: [] }; if (!PHONE.inv.some(i => i.type === 'food')) PHONE.inv.push({ id: 'kaffe', n: 'Kaffe', d: 'Sterk. Holder deg våken.', type: 'food', drink: true, v: 0.3, awake: 4, q: 2, use: true }, { id: 'smorbrod', n: 'Smørbrød', d: 'Med brunost.', type: 'food', v: 0.5, q: 1, use: true }); } HL.tiredWarn = false; }; }
addEventListener('DOMContentLoaded', () => { document.getElementById('info-x') && (document.getElementById('info-x').onclick = infoClose); });
