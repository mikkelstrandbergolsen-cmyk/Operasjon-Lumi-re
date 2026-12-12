'use strict';
/* ====================== STIER (A* på et rutenett, 2 m per rute) ====================== */
const PATH = {};
function buildPathGrid(){
  const S = 2, w = Math.ceil(W.mw / S), h = Math.ceil(W.mh / S), c = cnv(w, h), g = c.getContext('2d');
  g.drawImage(landCanvas(), 0, 0, w, h);
  g.fillStyle = '#000'; for (const rec of W.bld){ g.beginPath(); rec.r.forEach((p, i) => { const x = (p[0] - BB[0]) / S, z = (p[1] - BB[1]) / S; i ? g.lineTo(x, z) : g.moveTo(x, z); }); g.closePath(); g.fill(); }
  const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 140 ? 1 : 0;
  Object.assign(PATH, { S, w, h, m });
}
let _landC = null;
function landCanvas(){
  if (_landC) return _landC; const c = cnv(W.mw, W.mh), g = c.getContext('2d'), im = g.createImageData(W.mw, W.mh);
  for (let i = 0; i < W.land.length; i++){ const v = W.land[i] ? 255 : 0; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); return (_landC = c);
}
function findPath(ax, az, bx, bz){
  const { S, w, h, m } = PATH, toC = (x, z) => [Math.max(0, Math.min(w - 1, Math.floor((x - BB[0]) / S))), Math.max(0, Math.min(h - 1, Math.floor((z - BB[1]) / S)))];
  const near = ([cx, cz]) => { for (let r = 0; r < 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++){ const x = cx + dx, z = cz + dz; if (x >= 0 && z >= 0 && x < w && z < h && m[z * w + x]) return [x, z]; } return [cx, cz]; };
  const [sx, sz] = near(toC(ax, az)), [tx, tz] = near(toC(bx, bz)), N = w * h;
  const gS = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N), heap = [];
  const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0){ const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length){ heap[0] = last; let k = 0; for (;;){ const l = 2 * k + 1, r = l + 1; let s = k; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === k) break; [heap[s], heap[k]] = [heap[k], heap[s]]; k = s; } } return top; };
  const s0 = sz * w + sx, t0 = tz * w + tx; gS[s0] = 0; push(s0, 0); let it = 0;
  const DIR = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  while (heap.length && it++ < 400000){
    const [, i] = pop(); if (closed[i]) continue; closed[i] = 1; if (i === t0) break;
    const x = i % w, z = (i / w) | 0;
    for (const [dx, dz, c] of DIR){ const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= w || nz >= h) continue; const j = nz * w + nx; if (!m[j] || closed[j]) continue; if (dx && dz && (!m[z * w + nx] || !m[nz * w + x])) continue;
      const ng = gS[i] + c; if (ng < gS[j]){ gS[j] = ng; from[j] = i; push(j, ng + Math.hypot(tx - nx, tz - nz)); } }
  }
  if (from[t0] < 0 && t0 !== s0) return [[ax, az], [bx, bz]];
  const cells = []; for (let i = t0; i >= 0 && i !== s0; i = from[i]) cells.push(i); cells.push(s0); cells.reverse();
  const pts = cells.map(i => [BB[0] + (i % w + 0.5) * S, BB[1] + (((i / w) | 0) + 0.5) * S]);
  // glatting: hopp over punkter med fri sikt
  const los = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1); for (let k = 1; k < n; k++){ const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, [cx, cz] = toC(x, z); if (!m[cz * w + cx]) return false; } return true; };
  const out = [pts[0]]; let k = 0; while (k < pts.length - 1){ let j = pts.length - 1; while (j > k + 1 && !los(pts[k], pts[j])) j--; out.push(pts[j]); k = j; }
  return out;
}
function spotNear(x, z){ for (let r = 0; r < 40; r += 1) for (let a = 0; a < 16; a++){ const px = x + Math.cos(a / 16 * 6.283) * r, pz = z + Math.sin(a / 16 * 6.283) * r; if (walkable(px, pz, 0.5)) return { x: px, z: pz }; } return { x, z }; }
function poi(name, fx, fz){ const p = C.poi.find(q => q.n === name); return spotNear(p ? p.x : fx, p ? p.z : fz); }

/* ====================== HISTORIEFIGURER ====================== */
class Actor {
  constructor(o){ this.id = o.id; this.name = o.name; this.av = new Avatar(o.k || 'm', o.look || {}); this.x = o.at.x; this.z = o.at.z; this.a = o.a || 0; this.v = 0; this.path = null; this.pi = 0; this.speed = 1.4; this.mode = 'idle';
    this.tag = document.createElement('div'); this.tag.className = 'tag'; this.tag.textContent = o.name || ''; document.getElementById('tags').appendChild(this.tag); }
  walkTo(x, z, speed){ this.path = findPath(this.x, this.z, x, z); this.pi = 1; this.speed = speed || 1.4; this.mode = 'path'; }
  update(dt){
    this.v = 0;
    if (this.mode === 'path' && this.path){
      const t = this.path[this.pi]; if (!t){ this.mode = 'idle'; this.done = true; }
      else { const dx = t[0] - this.x, dz = t[1] - this.z, d = Math.hypot(dx, dz); if (d < 0.5){ this.pi++; } else { const s = Math.min(d, this.speed * dt); this.x += dx / d * s; this.z += dz / d * s; this.v = this.speed; this.a = Math.atan2(dx, dz); } }
    } else if (this.mode === 'follow'){
      const dx = PL.x - this.x, dz = PL.z - this.z, d = Math.hypot(dx, dz);
      if (d > 2.6){ this.fT = (this.fT || 0) - dt; if (this.fT <= 0 || !this.path){ this.path = findPath(this.x, this.z, PL.x, PL.z); this.pi = 1; this.fT = 1.2; }
        const t = this.path[this.pi] || [PL.x, PL.z], ex = t[0] - this.x, ez = t[1] - this.z, e = Math.hypot(ex, ez); if (e < 0.6) this.pi++; else { const sp = d > 9 ? 4.5 : 2.0, s = Math.min(e, sp * dt); this.x += ex / e * s; this.z += ez / e * s; this.v = sp; this.a = Math.atan2(ex, ez); } }
    } else if (this.mode === 'face'){ const fa = Math.atan2(PL.x - this.x, PL.z - this.z); let d = fa - this.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; this.a += d * Math.min(1, dt * 4); }
    this.av.place(this.x, this.z, this.a, this.v); this.av.update(dt);
  }
  remove(){ this.av.dispose(); this.tag.remove(); }
}

/* ====================== HISTORIEN ====================== */
const STORY = { idx: 0, step: 0, actors: {}, money: 2500, cine: null, lockMove: () => !!UI.dlg, objective: null };
let P = {};
function places(){
  P = { torvet: poi('Torvet', -56, -6), dom: spotNear(-108, 6), werg: poi('Wergelandsparken', -84, -37), fisk: poi('Fiskebrygga', -111, 565), kino: poi('Kristiansand teater', -80, 363),
    kanal: poi('Kanalbyen', 53, 1039), silo: poi('Kunstsilo', 5, 888), kilden: poi('Kilden', 0, 772), fyr: poi('Odderøya Fyr', 311, 1641), batteri: poi('Hovedbatteriet', 522, 1496),
    fort: poi('Christiansholm festning', 387, 230), otter: poi('Otterdalsparken', 196, 344), gjest: poi('Kristiansand gjestehavn', 317, 401), strand: spotNear(605, 25), tangen: poi('Tangen', 781, 31),
    stasjon: poi('Kristiansand stasjon', -507, 74), park: poi('Gravaneparken', 31, 428) };
}
const ING = { name: 'Ingrid Vik', k: 'f' }, ARNE = { name: 'Arne «Fiskeren» Tollefsen', k: 'm', look: { top: '#2f4a5c', bot: '#2a2a2a', hat: true, beard: true, height: 1.76 } };
const MATH = { name: 'Kureren', k: 'm', look: { top: '#1a1a1a', bot: '#1a1a1a', hat: false, height: 1.84 } }, LAC = { name: 'Lucien Lacroix', k: 'm', look: { top: '#f2efe8', bot: '#1b1b1b', hat: false, beard: true, height: 1.86 } };
const VERA = { name: 'Vera Solberg', k: 'f' }, GUARD = { name: 'Vakt', k: 'm', look: { top: '#202020', bot: '#202020', hat: true, height: 1.88 } };
const MISSIONS = [
  { title: 'Hjemme igjen', sum: 'Fyrlykta kalte deg hjem. Ingrid Vik fra Seksjon S ba deg finne Lacroix\' folk i byen.', sub: 'Kapittel 1 · Lumière', hour: 18.6, start: () => HOME.door ? { x: HOME.door.x, z: HOME.door.z } : spotNear(P.torvet.x - 140, P.torvet.z + 95), reward: 500, home: true,
    spawn: [{ id: 'ing', ...ING, at: () => P.dom }],
    steps: [
      { type: 'cut', lines: [['', 'Kristiansand, sommeren 2027. Seks år siden du sist var hjemme.'], ['', 'Leiligheten i Posebyen står som du forlot den. Bortsett fra tavla. Noen har hengt opp bilder av en mann du aldri har møtt.'], ['', 'En kryptert melding ba deg møte opp ved Domkirken klokken sju. Signert: «Fyrlykta».'], ['', 'MÅLET DITT: Finn ut hvem som jobber for bankieren Lucien Lacroix i Kristiansand – og slå ham i pokerspillet som avgjør alt.']] },
      { type: 'leave', text: 'Gå ut av leiligheten' },
      { type: 'goto', at: () => P.torvet, r: 14, text: 'Gå til Torvet' },
      { type: 'talk', who: 'ing', text: 'Snakk med kvinnen ved Domkirken', lines: [
        ['Ingrid Vik', 'Du kom. Bra. Jeg er Ingrid Vik, Seksjon S. Fyrlykta sendte meg.'],
        ['Ingrid Vik', 'Om tre dager legger yachten «Lumière» til i gjestehavna. Eieren, Lucien Lacroix, er bankier for halve Europas smuglernettverk.'],
        ['Ingrid Vik', 'Han har tapt penger som ikke var hans. Nå skal han vinne dem tilbake i et lukket pokerspill om bord.'],
        ['Ingrid Vik', 'Vi vil ha deg ved det bordet. Men først må vi vite hvem som jobber for ham her i byen.'],
        ['Ingrid Vik', 'En informant la igjen en konvolutt i Wergelandsparken i går. Hent den. Ikke la noen se deg.']] }
    ] },
  { title: 'Den døde postkassen', sum: 'Konvolutten i Wergelandsparken pekte mot Arne på Fiskebrygga – og en kurer.', sub: 'Wergelandsparken', hour: 19.2, reward: 600,
    steps: [
      { type: 'goto', at: () => P.werg, r: 25, text: 'Gå til Wergelandsparken' },
      { type: 'search', at: () => P.werg, r: 26, text: 'Finn konvolutten i parken (følg signalet)' },
      { type: 'cut', lines: [['', 'Konvolutten inneholder et fotografi av en båt ved Fiskebrygga og ett ord: «Fiskeren».']] },
      { type: 'goto', at: () => P.fisk, r: 18, text: 'Dra til Fiskebrygga' },
      { type: 'talk', who: 'arne', text: 'Finn Fiskeren', spawnNow: [{ id: 'arne', ...ARNE, at: () => spotNear(P.fisk.x + 6, P.fisk.z + 4) }], lines: [
        ['Arne Tollefsen', 'Du har farens øyne, vet du det? Han satt også på denne brygga og stilte spørsmål.'],
        ['Arne Tollefsen', 'Lacroix har en kurer i byen. Høy, svart jakke. Han henter noe her hver kveld og går ut mot Silokaia.'],
        ['Arne Tollefsen', 'Der kommer han nå. Følg etter ham, men hold avstand. Han ser seg tilbake.']] }
    ] },
  { title: 'Skyggen', sum: 'Du skygget kureren gjennom Gravane til Kunstsiloen.', sub: 'Gravane → Silokaia', hour: 19.8, reward: 900,
    spawn: [{ id: 'kur', ...MATH, at: () => spotNear(P.fisk.x + 18, P.fisk.z - 6) }],
    steps: [
      { type: 'tail', who: 'kur', to: () => P.silo, min: 6, max: 38, text: 'Skygg kureren uten å bli sett' },
      { type: 'cut', lines: [['', 'Kureren går inn bak Kunstsiloen. Der venter en mann i lys dress.'], ['', 'Lucien Lacroix. Allerede i byen.']] }
    ] },
  { title: 'Bevis', sum: 'Du tok bilde av Lacroix og jaget kontakten hans ut til Odderøya fyr.', sub: 'Kunstsiloen', hour: 20.1, reward: 900,
    spawn: [{ id: 'lac', ...LAC, at: () => spotNear(P.silo.x + 10, P.silo.z + 14), mode: 'idle' }, { id: 'kur', ...MATH, at: () => spotNear(P.silo.x + 12, P.silo.z + 16) }],
    steps: [
      { type: 'photo', who: ['lac', 'kur'], maxD: 45, minD: 10, text: 'Ta bilde av møtet (F / kamera-knappen) – hold deg minst 10 m unna' },
      { type: 'cut', lines: [['Ingrid Vik (telefon)', 'Bildet er sendt. Det er ham. Og kureren… vent. Han har sett deg. Han løper!']] },
      { type: 'chase', who: 'kur', to: () => P.fyr, time: 95, text: 'Ta igjen kureren før han når Odderøya fyr' },
      { type: 'cut', lines: [['Kureren', 'Greit, greit! Jeg er bare budbringer!'], ['Kureren', 'Pengene til spillet ligger ikke på yachten. De er gjemt i Christiansholm festning. Han henter dem i natt.']] }
    ] },
  { title: 'Festningen', sum: 'Du stjal kofferten med regnskapet fra Christiansholm festning.', sub: 'Christiansholm', hour: 23.4, reward: 1500,
    spawn: [{ id: 'g1', ...GUARD, at: () => spotNear(P.fort.x - 14, P.fort.z - 18) }, { id: 'g2', ...GUARD, at: () => spotNear(P.fort.x + 16, P.fort.z - 10) }, { id: 'g3', ...GUARD, at: () => spotNear(P.fort.x - 6, P.fort.z + 20) }],
    start: () => spotNear(P.otter.x - 30, P.otter.z - 60),
    steps: [
      { type: 'cut', lines: [['Ingrid Vik (telefon)', 'Tre vakter rundt festningen. Hold deg utenfor de røde synsfeltene. Kofferten står ved muren.']] },
      { type: 'stealth', guards: ['g1', 'g2', 'g3'], goal: () => spotNear(P.fort.x + 2, P.fort.z - 30), text: 'Snik deg til kofferten ved festningen' },
      { type: 'goto', at: () => P.otter, r: 16, text: 'Kom deg unna til Otterdalsparken' },
      { type: 'cut', lines: [['', 'Kofferten inneholder ikke penger. Den inneholder en liste. Ditt navn står øverst.']] }
    ] },
  { title: 'Vera', sum: 'Du fikk Vera Solberg – Lacroix\' regnskapsfører – trygt til gjestehavna.', sub: 'Bystranda', hour: 11.5, reward: 1200,
    spawn: [{ id: 'vera', ...VERA, at: () => P.strand }],
    start: () => spotNear(P.tangen.x - 60, P.tangen.z),
    steps: [
      { type: 'goto', at: () => P.strand, r: 14, text: 'Møt kontakten fra Statskassen på Bystranda' },
      { type: 'talk', who: 'vera', text: 'Snakk med Vera Solberg', lines: [
        ['Vera Solberg', 'Du må være agenten. Jeg trodde du ville være… høyere.'],
        ['Vera Solberg', 'Jeg er Vera Solberg. Jeg passer på pengene du skal spille for. Ti millioner. Statens.'],
        ['Vera Solberg', 'Lacroix vet at noen jakter på ham. Følg meg trygt til gjestehavna, så går vi om bord sammen.']] },
      { type: 'escort', who: 'vera', to: () => P.gjest, text: 'Følg Vera trygt til gjestehavna – ikke mist henne' }
    ] },
  { title: 'Royale', sub: 'Casino Lumière', hour: 21.8, reward: 5000, sum: 'Du slo Lacroix i pokerrommet på Casino Lumière. Men Vera forsvant mot Flekkerøya.',
    spawn: [],
    start: () => P.casino ? spotNear(P.casino.x - 25, P.casino.z - 15) : spotNear(P.gjest.x - 30, P.gjest.z - 20),
    steps: [
      { type: 'cut', lines: [['Ingrid Vik (telefon)', 'Lacroix har flyttet spillet fra yachten. Han eier Casino Lumière på kaia – det er der pengene vaskes.'], ['Ingrid Vik (telefon)', 'I kveld spiller han i det private rommet. Vera har skaffet deg plass ved bordet. Ikke tap.']] },
      { type: 'goto', at: () => P.casino || P.gjest, r: 5, text: 'Gå til Casino Lumière ved havna' },
      { type: 'enter', k: 'casino', text: 'Gå inn på kasinoet' },
      { type: 'casino', text: 'Finn Lacroix ved det private pokerbordet (innerst til høyre)', lines: [
        ['Lucien Lacroix', 'Ah. Agenten fra Kristiansand. Jeg har hørt så mye. Ingenting av det var imponerende.'],
        ['Lucien Lacroix', 'Velkommen til mitt kasino. Ti millioner hver. Den som reiser seg tom, går hjem til fots.'],
        ['Vera Solberg', 'Pass på ham. Han blunker med venstre øye når han bløffer.']] },
      { type: 'poker' },
      { type: 'cut', lines: [['Lucien Lacroix', '…Imponerende. Nyt seieren. Den blir kort.'], ['', 'Lysene i kasinoet går ut. Når de kommer tilbake, er Vera borte.'], ['Ingrid Vik (telefon)', 'Vi så en båt forlate havna mot Flekkerøya. Du vet hva du må gjøre.'], ['', 'KAPITTEL 2 KOMMER: «Flekkerøya»']] }
    ] }
];
function storySave(){ try { localStorage.setItem('lk-save', JSON.stringify({ idx: STORY.idx, money: STORY.money, x: PL.x, z: PL.z, done: STORY.done || false })); localStorage.setItem(CLOUD_T, String(Date.now())); } catch (e) {} cloudSoon(); }
function storyLoad(){ try { return JSON.parse(localStorage.getItem('lk-save') || 'null'); } catch (e) { return null; } }
function clearActors(){ for (const k in STORY.actors) STORY.actors[k].remove(); STORY.actors = {}; for (const c of STORY.cones || []) scene.remove(c); STORY.cones = []; }
function spawnList(list){ for (const s of list || []){ const at = typeof s.at === 'function' ? s.at() : s.at; STORY.actors[s.id] = new Actor({ ...s, at }); STORY.actors[s.id].mode = s.mode || 'face'; } }
function startMission(i, teleport = true){
  clearActors(); STORY.idx = i; STORY.step = -1; const M = MISSIONS[i]; if (!M){ STORY.done = true; UI.objective('Kapittel 1 fullført – kapittel 2 kommer snart', null); storySave(); return; }
  setTime(M.hour); if (teleport && M.start){ const s = M.start(); PL.x = s.x; PL.z = s.z; } if (teleport && M.home && !G.inside) HOMEenter();
  spawnList(M.spawn); UI.banner(M.sub, M.title); nextStep();
}
/* oppdraget som kjører nå: et sideoppdrag (side.js) eller hovedoppdraget */
function curM(){ return STORY.side ? STORY.side.M : MISSIONS[STORY.idx]; }
function nextStep(){
  const M = curM(); STORY.step++; STORY.cine = null; STORY.st = {};
  const S = M.steps[STORY.step];
  if (!S){ STORY.step = 999; STORY.money += M.reward; UI.toast(`Oppdrag fullført: ${M.title}  +${M.reward.toLocaleString('nb-NO')} kr`); STORY.idx++; storySave(); setTimeout(() => startMission(STORY.idx, false), 1600); UI.objective('', null); return; }
  if (S.spawnNow) spawnList(S.spawnNow);
  const A = id => STORY.actors[id];
  switch (S.type){
    case 'cut': UI.dialog(S.lines, nextStep); break;
    case 'enter': STORY.target = null; UI.objective(S.text, null); if (G.inside === S.k) return nextStep(); break;
    case 'casino': STORY.target = null; UI.objective(S.text, null); break;
    case 'leave': STORY.target = HOME.door; UI.objective(S.text, null); if (!G.inside) return nextStep(); break;
    case 'goto': STORY.target = S.at(); UI.objective(S.text, STORY.target); break;
    case 'talk': STORY.target = A(S.who); UI.objective(S.text, STORY.target); break;
    case 'search': { const c = S.at(); for (let k = 0; k < 50; k++){ const a = Math.random() * 6.283, r = S.r * (0.3 + Math.random() * 0.7), p = spotNear(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r); if (walkable(p.x, p.z)){ STORY.st.item = p; break; } }
      STORY.st.item = STORY.st.item || c; STORY.target = c; UI.objective(S.text, c); STORY.st.mesh = itemMesh(STORY.st.item); break; }
    case 'tail': { const k = A(S.who), t = S.to(); k.walkTo(t.x, t.z, 1.45); STORY.target = k; STORY.st.lost = 0; UI.objective(S.text, k); break; }
    case 'photo': STORY.target = A(S.who[0]); UI.objective(S.text, STORY.target); document.body.classList.add('photo'); break;
    case 'chase': { const k = A(S.who), t = S.to(); k.walkTo(t.x, t.z, 5.0); STORY.target = k; STORY.st.t = S.time; UI.objective(S.text, k); break; }
    case 'stealth': { STORY.st.goal = S.goal(); STORY.target = STORY.st.goal; UI.objective(S.text, STORY.st.goal); STORY.st.mesh = itemMesh(STORY.st.goal, 0x6a4a2a);
      S.guards.forEach((id, n) => { const g = A(id); g.patrol = [[g.x, g.z], [g.x + Math.cos(n * 2.1) * 16, g.z + Math.sin(n * 2.1) * 16]]; g.pk = 1; g.walkTo(...g.patrol[1], 1.2); g.cone = coneMesh(); }); break; }
    case 'escort': { const v = A(S.who); v.mode = 'follow'; STORY.st.to = S.to(); STORY.target = STORY.st.to; STORY.st.far = 0; UI.objective(S.text, STORY.st.to); break; }
    case 'poker': UI.objective('Vinn pokerspillet', null); POKER.start(() => nextStep(), () => { UI.toast('Du tapte alt. Prøv igjen.'); STORY.step--; nextStep(); }); break;
  }
}
function failStep(msg){ UI.toast(msg); const M = curM(); setTimeout(() => startMission(STORY.idx, true), 1400); STORY.failing = true; setTimeout(() => STORY.failing = false, 1500); }
function itemMesh(p, col = 0xf4e9c8){ const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.3), new THREE.MeshLambertMaterial({ color: col, emissive: 0x000000 })); m.position.set(p.x, GROUND + 0.18, p.z); m.castShadow = true; scene.add(m); (STORY.cones = STORY.cones || []).push(m); return m; }
function coneMesh(){ const g = new THREE.CircleGeometry(15, 24, -0.55, 1.1).rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.22, depthWrite: false })); scene.add(m); (STORY.cones = STORY.cones || []).push(m); return m; }
function storyUpdate(dt){
  for (const k in STORY.actors){ const a = STORY.actors[k]; a.update(dt); }
  const M = curM(); if (!M){ UI.hint(''); return; } if (STORY.failing || UI.dlg || POKER.on) return;
  const S = M.steps[STORY.step]; if (!S) return; const A = id => STORY.actors[id], dist = (o) => o ? Math.hypot(o.x - PL.x, o.z - PL.z) : 1e9;
  if ((S.type === 'goto' || S.type === 'talk') && !STORY.target) return;
  UI.hint('');
  switch (S.type){
    case 'leave': if (!G.inside) nextStep(); break;
    case 'enter': if (G.inside === S.k) nextStep(); break;
    case 'goto': if (dist(STORY.target) < S.r) nextStep(); break;
    case 'talk': { const a = A(S.who); if (dist(a) < 3.2){ UI.hint('Snakk [E]'); if (IN.act){ a.mode = 'face'; STORY.cine = cineFor(a); UI.dialog(S.lines, nextStep); } } break; }
    case 'search': { const d = dist(STORY.st.item); UI.meter(Math.max(0, 1 - d / 40)); STORY.st.mesh.rotation.y += dt; if (d < 2.2){ UI.hint('Plukk opp [E]'); if (IN.act){ UI.meter(-1); scene.remove(STORY.st.mesh); nextStep(); } } break; }
    case 'tail': { const k = A(S.who), d = dist(k); UI.meter(1 - Math.min(1, Math.max(0, (d - S.min) / (S.max - S.min))));
      if (d < S.min){ UI.meter(-1); failStep(S.fail || 'Kureren oppdaget deg. Prøv igjen.'); break; }
      if (d > S.max){ STORY.st.lost += dt; UI.hint('Du er i ferd med å miste ham!'); if (STORY.st.lost > 6){ UI.meter(-1); failStep(S.lost || 'Du mistet kureren.'); } } else STORY.st.lost = 0;
      if (k.done){ UI.meter(-1); nextStep(); } break; }
    case 'photo': { if (IN.photo){ UI.flash(); const ok = S.who.every(id => { const a = A(id), d = dist(a); const v = new THREE.Vector3(a.x, groundY(a.x, a.z) + 1.5, a.z).project(camera); return d < S.maxD && Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.85 && v.z < 1; });
        const tooClose = S.who.some(id => dist(A(id)) < S.minD);
        if (tooClose){ document.body.classList.remove('photo'); failStep('For nært – de så deg.'); } else if (ok){ document.body.classList.remove('photo'); nextStep(); } else UI.toast('Begge må være i bildet, innenfor 45 m.'); } break; }
    case 'chase': { const k = A(S.who); STORY.st.t -= dt; UI.timer(STORY.st.t); if (dist(k) < 1.7){ UI.timer(-1); k.mode = 'face'; nextStep(); } else if (STORY.st.t <= 0 || k.done){ UI.timer(-1); failStep(S.fail || 'Kureren slapp unna.'); } break; }
    case 'stealth': {
      for (const id of S.guards){ const g = A(id); if (g.done){ g.pk ^= 1; g.done = false; g.walkTo(...g.patrol[g.pk], 1.2); }
        g.cone.position.set(g.x, GROUND + 0.15, g.z); g.cone.rotation.y = g.a - Math.PI / 2;
        const dx = PL.x - g.x, dz = PL.z - g.z, d = Math.hypot(dx, dz); let da = Math.atan2(dx, dz) - g.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        if (d < 15 && Math.abs(da) < 0.55){ let clear = true; for (let k = 1; k < d; k += 1){ if (insideBld(g.x + dx * k / d, g.z + dz * k / d)){ clear = false; break; } } if (clear){ failStep(S.fail || 'En vakt så deg!'); return; } } }
      if (dist(STORY.st.goal) < 2){ UI.hint(S.take || 'Ta kofferten [E]'); if (IN.act){ scene.remove(STORY.st.mesh); for (const id of S.guards){ const g = A(id); scene.remove(g.cone); } nextStep(); } } break; }
    case 'escort': { const v = A(S.who), d = dist(v); if (d > 28){ STORY.st.far += dt; UI.hint(S.lag || 'Vera ble hengende etter – vent på henne!'); if (STORY.st.far > 8) failStep(S.fail || 'Du mistet Vera.'); } else STORY.st.far = 0;
      if (Math.hypot(v.x - STORY.st.to.x, v.z - STORY.st.to.z) < 12 && dist(STORY.st.to) < 12){ v.mode = 'face'; nextStep(); } break; }
  }
}
function cineFor(a){ const mx = (a.x + PL.x) / 2, mz = (a.z + PL.z) / 2, dx = a.x - PL.x, dz = a.z - PL.z, L = Math.hypot(dx, dz) || 1; return { x: mx - dz / L * 3.6, y: GROUND + 1.8, z: mz + dx / L * 3.6, lx: mx, ly: GROUND + 1.55, lz: mz }; }

/* ====================== POKER (Texas hold'em, én mot én) ====================== */
const POKER = { on: false };
(() => {
  const SUITS = ['♠', '♥', '♦', '♣'], RANKS = '23456789TJQKA';
  const name = c => (RANKS[c >> 2] === 'T' ? '10' : RANKS[c >> 2]) + SUITS[c & 3];
  function rank5(cs){ const r = cs.map(c => c >> 2).sort((a, b) => b - a), s = cs.map(c => c & 3), fl = s.every(x => x === s[0]);
    const cnt = {}; for (const x of r) cnt[x] = (cnt[x] || 0) + 1; const g = Object.entries(cnt).map(([k, v]) => [v, +k]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    const u = [...new Set(r)]; let st = -1; if (u.length === 5 && u[0] - u[4] === 4) st = u[0]; if (u.join() === '12,3,2,1,0') st = 3;
    const k = g.map(x => x[1]); if (st >= 0 && fl) return [8, st]; if (g[0][0] === 4) return [7, ...k]; if (g[0][0] === 3 && g[1][0] === 2) return [6, ...k]; if (fl) return [5, ...r]; if (st >= 0) return [4, st]; if (g[0][0] === 3) return [3, ...k]; if (g[0][0] === 2 && g[1][0] === 2) return [2, ...k]; if (g[0][0] === 2) return [1, ...k]; return [0, ...r]; }
  const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++){ const d = (a[i] || 0) - (b[i] || 0); if (d) return d; } return 0; };
  function best(cs){ if (cs.length <= 5) return rank5(cs); let b = null; // beste 5 av 6 eller 7 kort (på flopen er det bare 5)
    const n = cs.length, out = n - 5; for (let i = 0; i < n; i++) for (let j = out === 2 ? i + 1 : n; j <= n; j++){ if (out === 2 && j === n) continue; const h = cs.filter((_, k) => k !== i && k !== j); const r = rank5(h); if (!b || cmp(r, b) > 0) b = r; } return b; }
  const HN = ['Høyeste kort', 'Ett par', 'To par', 'Tress', 'Straight', 'Flush', 'Hus', 'Fire like', 'Straight flush'];
  let me, op, pot, deck, hole, ohole, board, stage, onWin, onLose, hand, bet;
  const el = id => document.getElementById(id);
  function card(c, hidden){ return `<div class="card ${hidden ? 'back' : ((c & 3) === 1 || (c & 3) === 2 ? 'red' : '')}">${hidden ? '' : name(c)}</div>`; }
  function draw(show){ el('pk-op').innerHTML = ohole.map(c => card(c, !show)).join(''); el('pk-me').innerHTML = hole.map(c => card(c)).join('');
    el('pk-board').innerHTML = board.slice(0, stage === 0 ? 0 : stage === 1 ? 3 : 5).map(c => card(c)).join('');
    el('pk-chips').innerHTML = `Du: <b>${(me / 1e6).toFixed(1)} mill</b> · Pott: <b>${(pot / 1e6).toFixed(1)} mill</b> · Lacroix: <b>${(op / 1e6).toFixed(1)} mill</b> · Hånd ${hand}/8`; }
  function strength(h, b){ const all = h.concat(b); if (all.length < 5){ const [a, c] = h.map(x => x >> 2); return (a === c ? 0.5 + a / 26 : (a + c) / 26) + ((h[0] & 3) === (h[1] & 3) ? 0.06 : 0); } return best(all)[0] / 8 + 0.1; }
  function newHand(){
    hand++; deck = [...Array(52).keys()].sort(() => Math.random() - 0.5);
    if (hand === 8 && me < op){ // siste hånd: Vera har «lånt» deg en god hånd (essene tas ut av stokken først, så ingen kort finnes to ganger)
      const want = [48, 49]; deck = deck.filter(c => !want.includes(c)); hole = want.slice(); } else hole = [deck.pop(), deck.pop()];
    ohole = [deck.pop(), deck.pop()]; board = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    pot = 0; const blind = 200000; me -= blind; op -= blind; pot += 2 * blind; stage = 0; bet = 0;
    el('pk-msg').textContent = 'Ny hånd. Lacroix ser på deg.' + (Math.random() < 0.5 ? ' Venstre øye rykker…' : ''); POKER.bluff = /rykker/.test(el('pk-msg').textContent); draw(false); buttons(true);
  }
  function buttons(on){ for (const b of document.querySelectorAll('#poker .pk-b')) b.disabled = !on; }
  function opAct(raise){ const s = strength(ohole, board.slice(0, stage === 0 ? 0 : 3)) + (POKER.bluff ? 0.25 : 0) + (Math.random() - 0.5) * 0.2;
    if (raise && s < 0.42) return 'fold'; return s > 0.78 && !raise ? 'raise' : 'call'; }
  function act(a){
    buttons(false); const amt = 400000;
    if (a === 'fold'){ op += pot; el('pk-msg').textContent = 'Du kastet. Lacroix tar potten.'; return later(); }
    let put = a === 'raise' ? amt * 2 : amt; put = Math.min(put, me); me -= put; pot += put;
    const o = opAct(a === 'raise');
    if (o === 'fold'){ me += pot; el('pk-msg').textContent = 'Lacroix kaster kortene. Potten er din.'; return later(); }
    const oput = Math.min(o === 'raise' ? put * 2 : put, op); op -= oput; pot += oput; if (o === 'raise'){ const extra = Math.min(oput - put, me); me -= extra; pot += extra; el('pk-msg').textContent = 'Lacroix høyner. Du syner.'; } else el('pk-msg').textContent = 'Lacroix syner.';
    stage++; if (stage < 2){ draw(false); setTimeout(() => { buttons(true); }, 500); return; }
    showdown();
  }
  function showdown(){ stage = 2; draw(true); const a = best(hole.concat(board)), b = best(ohole.concat(board)), c = cmp(a, b);
    if (c > 0){ me += pot; el('pk-msg').textContent = `Du vinner med ${HN[a[0]]} mot ${HN[b[0]]}.`; } else if (c < 0){ op += pot; el('pk-msg').textContent = `Lacroix vinner med ${HN[b[0]]} mot ${HN[a[0]]}.`; } else { me += pot / 2; op += pot / 2; el('pk-msg').textContent = 'Uavgjort. Potten deles.'; }
    later(); }
  function later(){ draw(stage === 2); setTimeout(() => { if (op <= 0 || (hand >= 8 && me > op)){ end(true); } else if (me <= 0 || hand >= 8){ end(false); } else newHand(); }, 2200); }
  function end(win){ POKER.on = false; el('poker').hidden = true; (win ? onWin : onLose)(); }
  POKER.start = (w, l) => { onWin = w; onLose = l; me = op = 10000000; hand = 0; POKER.on = true; el('poker').hidden = false; newHand(); };
  addEventListener('DOMContentLoaded', () => { for (const b of document.querySelectorAll('#poker .pk-b')) b.addEventListener('click', () => act(b.dataset.a)); });
})();

/* ====================== GRENSESNITT ====================== */
const UI = { dlg: null };
(() => {
  const el = id => document.getElementById(id);
  let mapC = null, mapS = 0.55;
  UI.buildMap = () => {
    const w = Math.ceil(W.mw * mapS), h = Math.ceil(W.mh * mapS); mapC = cnv(w, h); const g = mapC.getContext('2d'), T = p => [(p[0] - BB[0]) * mapS, (p[1] - BB[1]) * mapS];
    g.fillStyle = '#16384c'; g.fillRect(0, 0, w, h);
    const poly = (r, holes, fill) => { g.beginPath(); for (const ring of [r, ...(holes || [])]){ ring.forEach((p, i) => { const q = T(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); } g.fillStyle = fill; g.fill('evenodd'); };
    for (const [r, holes] of C.land) poly(r, holes, '#cfc8ba');
    const AC = { grass: '#9ab878', wood: '#7f9f64', plaza: '#ddd5c6', beach: '#ead9a8', pitch: '#8fb46f', parking: '#bdb8ae', quay: '#c3bcb0', rock: '#b0aca2' };
    for (const a of C.areas) poly(a.r, a.h, AC[a.k] || '#ccc');
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const r of C.roads){ const car = CARK.has(r.k); g.strokeStyle = car ? '#ffffff' : '#ece6da'; g.lineWidth = Math.max(1, r.w * mapS * (car ? 1 : 0.8)); g.beginPath(); r.p.forEach((p, i) => { const q = T(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); }
    for (const b of C.bld) poly(b.r, b.i, '#9c9284');
    g.fillStyle = '#2b2b2b'; g.font = 'bold 13px system-ui'; g.textAlign = 'center';
    for (const n of ['Kvadraturen', 'Odderøya', 'Tangen', 'Kanalbyen', 'Gravane', 'Vestre havn']){ const p = C.poi.find(q => q.n === n); if (p){ const q = T([p.x, p.z]); g.fillText(n.toUpperCase(), q[0], q[1]); } }
  };
  // minikart
  UI.route = () => { const t = STORY.target; if (!t || !PATH.m){ STORY.route = null; return; } const now = performance.now();
    if (STORY.route && now - STORY.routeT < 2000 && STORY.routeTg === t && Math.hypot(STORY.routeX - t.x, STORY.routeZ - t.z) < 6) return;
    STORY.route = findPath(PL.x, PL.z, t.x, t.z); STORY.routeT = now; STORY.routeTg = t; STORY.routeX = t.x; STORY.routeZ = t.z; };
  UI.mini = () => {
    if (!mapC) return; UI.route(); const c = el('mini'), g = c.getContext('2d'), S = c.width, sc = 1.6;
    g.save(); g.clearRect(0, 0, S, S); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 6.283); g.clip(); g.fillStyle = '#16384c'; g.fillRect(0, 0, S, S);
    g.translate(S / 2, S / 2); g.rotate(PL.yaw); g.scale(sc, sc); g.drawImage(mapC, -(PL.x - BB[0]) * mapS, -(PL.z - BB[1]) * mapS); g.restore();
    const toS = (x, z) => { const dx = (x - PL.x) * mapS * sc, dz = (z - PL.z) * mapS * sc, c0 = Math.cos(PL.yaw), s0 = Math.sin(PL.yaw); return [S / 2 + dx * c0 - dz * s0, S / 2 + dx * s0 + dz * c0]; };
    if (STORY.route && STORY.route.length > 1){ g.strokeStyle = 'rgba(80,170,255,.95)'; g.lineWidth = 4; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(...toS(PL.x, PL.z)); for (const p of STORY.route.slice(1)) g.lineTo(...toS(p[0], p[1])); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 3, 0, 6.283); g.clip(); g.beginPath(); g.moveTo(...toS(PL.x, PL.z)); for (const p of STORY.route.slice(1)) g.lineTo(...toS(p[0], p[1])); g.stroke(); g.restore(); }
    const t = STORY.target; if (t){ let [x, y] = toS(t.x, t.z); const dx = x - S / 2, dy = y - S / 2, d = Math.hypot(dx, dy), m = S / 2 - 12; if (d > m){ x = S / 2 + dx / d * m; y = S / 2 + dy / d * m; } g.fillStyle = '#ffcc33'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 6, 0, 6.283); g.fill(); g.stroke(); }
    if (typeof SIDE !== 'undefined' && SIDE.target){ let [x, y] = toS(SIDE.target.x, SIDE.target.z); const dx = x - S / 2, dy = y - S / 2, d = Math.hypot(dx, dy), m = S / 2 - 12; if (d > m){ x = S / 2 + dx / d * m; y = S / 2 + dy / d * m; } g.fillStyle = '#4fd27a'; g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 5, 0, 6.283); g.fill(); g.stroke(); }
    for (const k in STORY.actors){ const a = STORY.actors[k]; const [x, y] = toS(a.x, a.z); g.fillStyle = k.startsWith('g') ? '#ff4040' : '#5ad1ff'; g.beginPath(); g.arc(x, y, 3.5, 0, 6.283); g.fill(); }
    g.save(); g.translate(S / 2, S / 2); g.rotate(-PL.a + PL.yaw + Math.PI); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8); g.lineTo(6, 6); g.lineTo(0, 3); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, 6.283); g.stroke();
    const nx = S / 2 + Math.sin(PL.yaw) * -(S / 2 - 12), ny = S / 2 - Math.cos(PL.yaw) * (S / 2 - 12); g.fillStyle = '#fff'; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText('N', nx, ny + 4);
  };
  // stort kart med taxi
  const BM = { z: 1, cx: 0, cz: 300 };
  UI.toggleMap = (force) => { const m = el('bigmap'), on = force !== undefined ? force : m.hidden; m.hidden = !on; G.paused = on || !el('pause').hidden; if (on){ if (document.exitPointerLock) document.exitPointerLock(); BM.cx = PL.x; BM.cz = PL.z; BM.z = 1.4; drawBig(); } };
  function bigView(){ const c = el('bigc'); return { c, s: BM.z * mapS * devicePixelRatio, w: c.width, h: c.height }; }
  function drawBig(){ const c = el('bigc'); c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; const g = c.getContext('2d'), { s: sc } = bigView();
    const T = (x, z) => [c.width / 2 + (x - BM.cx) * sc, c.height / 2 + (z - BM.cz) * sc];
    g.fillStyle = '#16384c'; g.fillRect(0, 0, c.width, c.height); const [ox, oy] = T(BB[0], BB[1]); g.imageSmoothingEnabled = true; g.drawImage(mapC, ox, oy, mapC.width * BM.z * devicePixelRatio, mapC.height * BM.z * devicePixelRatio);
    const dot = (x, z, col, r, ring) => { const [a, b] = T(x, z); g.fillStyle = col; g.strokeStyle = ring || '#111'; g.lineWidth = 3; g.beginPath(); g.arc(a, b, r * devicePixelRatio, 0, 6.283); g.fill(); g.stroke(); };
    if (STORY.route && STORY.route.length > 1){ g.strokeStyle = 'rgba(80,170,255,.95)'; g.lineWidth = 5 * devicePixelRatio; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(...T(PL.x, PL.z)); for (const p of STORY.route.slice(1)) g.lineTo(...T(p[0], p[1])); g.stroke(); }
    if (HOME.door) dot(HOME.door.x, HOME.door.z, '#7fd1ff', 7, '#fff');
    if (STORY.target) dot(STORY.target.x, STORY.target.z, '#ffcc33', 10);
    if (typeof SIDE !== 'undefined' && SIDE.target) dot(SIDE.target.x, SIDE.target.z, '#4fd27a', 8);
    if (typeof LORE !== 'undefined' && LORE.marks.length && PHONE.extra && PHONE.inv.some(i => i.id === 'byarkiv')){ const L = lo(); for (const m of LORE.marks) if (L.act.includes(m.id) && !L.marks.includes(m.id)){ const [a, b] = T(m.x + 17, m.z - 11); g.fillStyle = 'rgba(201,164,92,.25)'; g.strokeStyle = '#c9a45c'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 26 * devicePixelRatio, 0, 6.283); g.fill(); g.stroke(); } }
    dot(PL.x, PL.z, '#ffffff', 8, '#e8473a');
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `${12 * devicePixelRatio}px system-ui`; g.fillText('Dra for å flytte · hjul/klyp for å zoome', 16 * devicePixelRatio, c.height - 16 * devicePixelRatio); }
  UI.mapInit = () => { const c = el('bigc'); let drag = null, pinch = null; const pts = new Map();
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) drag = [e.clientX, e.clientY]; else { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    c.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); const sc = BM.z * mapS;
      if (pts.size >= 2){ const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch){ BM.z = Math.max(0.35, Math.min(6, BM.z * d / pinch)); } pinch = d; }
      else if (drag){ BM.cx -= (e.clientX - drag[0]) / sc; BM.cz -= (e.clientY - drag[1]) / sc; drag = [e.clientX, e.clientY]; } drawBig(); });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; else drag = [...pts.values()][0]; };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); BM.z = Math.max(0.35, Math.min(6, BM.z * (e.deltaY < 0 ? 1.15 : 0.87))); drawBig(); }, { passive: false });
    el('b-zin').onclick = () => { BM.z = Math.min(6, BM.z * 1.4); drawBig(); }; el('b-zout').onclick = () => { BM.z = Math.max(0.35, BM.z / 1.4); drawBig(); }; el('b-zme').onclick = () => { BM.cx = PL.x; BM.cz = PL.z; drawBig(); }; };
  UI.taxi = () => { const t = STORY.target; if (!t){ UI.toast('Ingen mål å kjøre til.'); return; } if (G.inside) HOMEexit(); const S = curM() && curM().steps[STORY.step]; if (S && ['tail', 'chase', 'escort', 'stealth'].includes(S.type)){ UI.toast('Ikke mulig nå.'); return; }
    if (STORY.money < 150){ UI.toast('Du har ikke råd til taxi.'); return; } STORY.money -= 150; const p = spotNear(t.x + 12, t.z + 12); el('fade').classList.add('on'); UI.toggleMap(false);
    setTimeout(() => { PL.x = p.x; PL.z = p.z; el('fade').classList.remove('on'); UI.toast('Taxi: −150 kr'); }, 650); };
  // dialog
  UI.dialog = (lines, done) => { let i = 0; const box = el('dlg'); UI.dlg = true; box.hidden = false;
    const show = () => { const [n, t] = lines[i]; el('dlg-n').textContent = n; el('dlg-n').hidden = !n; el('dlg-t').textContent = t; box.classList.toggle('narr', !n); };
    const adv = () => { i++; if (i >= lines.length){ box.hidden = true; UI.dlg = null; box.onclick = null; removeEventListener('keydown', key); STORY.cine = null; done && done(); } else show(); };
    const key = e => { if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') adv(); };
    box.onclick = adv; setTimeout(() => addEventListener('keydown', key), 50); show(); };
  UI.objective = (text, target) => { el('obj').hidden = !text; el('obj-t').textContent = text || ''; STORY.target = target; };
  UI.banner = (sub, title) => { const b = el('banner'); el('ban-s').textContent = sub; el('ban-t').textContent = title; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); };
  /* varsler: én stabel, maks tre synlige, resten i kø, ingen like varsler samtidig */
  const TQ = []; let tOn = 0; const tNext = () => { while (tOn < 3 && TQ.length){ const t = TQ.shift(); tOn++; const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; el('toasts').appendChild(d); setTimeout(() => { d.remove(); tOn--; tNext(); }, 3600); } };
  UI.toast = (t) => { if (TQ.includes(t) || [...el('toasts').children].some(c => c.textContent === t)) return; TQ.push(t); tNext(); };
  UI.hint = (t) => { const h = el('hint'); if (h.textContent !== t){ h.textContent = t; h.hidden = !t; } el('b-act').classList.toggle('lit', !!t); };
  UI.meter = (v) => { const m = el('meter'); m.hidden = v < 0; if (v >= 0) el('meter-f').style.width = (v * 100).toFixed(0) + '%'; };
  UI.timer = (t) => { const m = el('timer'); m.hidden = t < 0; if (t >= 0) m.textContent = Math.ceil(t) + ' s'; };
  UI.flash = () => { const f = el('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); };
  UI.togglePause = (force) => { if (!el('lobby').hidden) return; const p = el('pause'), on = force !== undefined ? force : p.hidden; p.hidden = !on; G.paused = on; if (on) UI.log(); };
  UI.log = () => { const el2 = el('plog'); if (!el2) return; let h = ''; for (let i = 0; i < MISSIONS.length; i++){ const M = MISSIONS[i]; if (i < STORY.idx) h += `<p class="done"><b>${M.title}</b> ${M.sum || ''}</p>`; else if (i === STORY.idx){ const t = document.getElementById('obj-t'); h += `<p class="now"><b>Nå: ${M.title}</b> ${t ? t.textContent : ''}</p>`; } } el2.innerHTML = h + '<p class="goal">Mål: Avslør nettverket til Lucien Lacroix og slå ham ved pokerbordet på Casino Lumière.</p>'; };
  UI.hud = () => { el('money').textContent = STORY.money.toLocaleString('nb-NO') + ' kr'; el('stam-f').style.width = (PL.stam * 100) + '%'; el('stam').classList.toggle('low', PL.stam < 0.25);
    const h = Math.floor(G.hour), m = Math.floor((G.hour - h) * 60); el('clock').textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    const t = STORY.target; if (t){ const d = Math.hypot(t.x - PL.x, t.z - PL.z); el('obj-d').textContent = d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'; } else el('obj-d').textContent = '';
    // navneskilt over historiefigurer
    for (const k in STORY.actors){ const a = STORY.actors[k], v = new THREE.Vector3(a.x, groundY(a.x, a.z) + 2.15, a.z), d = v.distanceTo(camera.position); v.project(camera);
      const on = v.z < 1 && d < 40 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; a.tag.style.display = on ? 'block' : 'none'; if (on) a.tag.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; }
    // markør for målet
    const mk = el('marker'); if (t){ const v = new THREE.Vector3(t.x, groundY(t.x, t.z) + (t.av ? 2.6 : 2.2), t.z).project(camera); const on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; mk.style.display = on ? 'block' : 'none'; if (on) mk.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-100%)`; } else mk.style.display = 'none';
  };
  UI.sync = () => { for (const b of document.querySelectorAll('[data-cam]')) b.classList.toggle('on', b.dataset.cam === G.mode); for (const b of document.querySelectorAll('[data-gfx]')) b.classList.toggle('on', b.dataset.gfx === G.gfx); for (const b of document.querySelectorAll('[data-season]')) b.classList.toggle('on', b.dataset.season === SEASON.mode); };
})();
