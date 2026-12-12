'use strict';
/* ====================== BYLIV: biler, busser, grupper som prater, folk du kan snakke med ====================== */

/* ---------- bilmodeller ---------- */
const CARCOL = ['#e8e8e6', '#1c1d20', '#7a8088', '#a8b0b8', '#2a3c5c', '#8a1f22', '#3a4a3c', '#d8d4c8', '#14284a', '#5a5f66', '#f2f2f0', '#2b2b2e'];
function taper(geo, topScaleX, topScaleZ, zShift = 0){ const p = geo.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0){ p.setX(i, p.getX(i) * topScaleX); p.setZ(i, p.getZ(i) * topScaleZ + zShift); } p.needsUpdate = true; geo.computeVertexNormals(); return geo; }
function carModel(col, type){
  type = type || (Math.random() < 0.12 ? 'van' : Math.random() < 0.1 ? 'taxi' : Math.random() < 0.45 ? 'hatch' : 'sedan');
  const g = new THREE.Group(), paint = new THREE.MeshPhongMaterial({ color: lin(type === 'taxi' ? '#1c1d20' : col), shininess: 90, specular: 0x666666 }), glass = new THREE.MeshPhongMaterial({ color: 0x18222c, shininess: 140, specular: 0x9aa4ae }),
    dark = new THREE.MeshLambertMaterial({ color: 0x141416 }), trim = new THREE.MeshLambertMaterial({ color: 0x2a2b2e }), rim = new THREE.MeshPhongMaterial({ color: 0xb8bcc2, shininess: 80 });
  const L = type === 'van' ? 4.9 : type === 'hatch' ? 4.0 : 4.6, Wd = type === 'van' ? 1.95 : 1.8;
  const body = new THREE.Mesh(taper(new THREE.BoxGeometry(Wd, 0.62, L, 1, 1, 1).translate(0, 0.31, 0), 0.97, 0.985), paint); body.position.y = 0.3; g.add(body);
  const bump = (z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(Wd + 0.04, 0.26, 0.18), trim); b.position.set(0, 0.42, z); g.add(b); }; bump(L / 2 + 0.02); bump(-L / 2 - 0.02);
  let cabL = type === 'van' ? 3.6 : type === 'hatch' ? 2.4 : 2.3, cabZ = type === 'van' ? -0.4 : type === 'hatch' ? -0.35 : -0.2, cabH = type === 'van' ? 1.05 : 0.62;
  const cab = new THREE.Mesh(taper(new THREE.BoxGeometry(Wd * 0.92, cabH, cabL).translate(0, cabH / 2, 0), 0.86, type === 'van' ? 0.95 : 0.72, type === 'hatch' ? -0.25 : 0), glass); cab.position.set(0, 0.92, cabZ); g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(Wd * 0.78, 0.07, cabL * (type === 'van' ? 0.93 : 0.66)), paint); roof.position.set(0, 0.92 + cabH, cabZ + (type === 'hatch' ? -0.25 : 0)); g.add(roof);
  if (type === 'van'){ const side = new THREE.Mesh(new THREE.BoxGeometry(Wd * 0.93, 0.62, 2.4), paint); side.position.set(0, 1.3, -1.0); g.add(side); }
  for (const [x, z] of [[-Wd / 2 + 0.06, L * 0.32], [Wd / 2 - 0.06, L * 0.32], [-Wd / 2 + 0.06, -L * 0.3], [Wd / 2 - 0.06, -L * 0.3]]){
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 16).rotateZ(Math.PI / 2), dark); w.position.set(x, 0.33, z); g.add(w);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.26, 10).rotateZ(Math.PI / 2), rim); r.position.set(x, 0.33, z); g.add(r); }
  for (const s of [-1, 1]){ const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.1), paint); m.position.set(s * (Wd / 2 + 0.06), 1.0, cabZ + cabL / 2 - 0.2); g.add(m);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.04), new THREE.MeshBasicMaterial({ color: 0xfff4d8 })); hl.position.set(s * (Wd / 2 - 0.32), 0.66, L / 2 + 0.01); g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0xa31414 })); tl.position.set(s * (Wd / 2 - 0.32), 0.7, -L / 2 - 0.01); g.add(tl); }
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.11, 0.02), new THREE.MeshBasicMaterial({ color: 0xf2f2f2 })); plate.position.set(0, 0.45, L / 2 + 0.12); g.add(plate); const pl2 = plate.clone(); pl2.position.z = -L / 2 - 0.12; g.add(pl2);
  if (type === 'taxi'){ const c = cnv(128, 32), x = c.getContext('2d'); x.fillStyle = '#f4c430'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#111'; x.font = 'bold 20px system-ui'; x.textAlign = 'center'; x.fillText('SØR-TAXI', 64, 23);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.25), [0, 0, 0, 0, 1, 1].map(i => i ? new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }) : new THREE.MeshBasicMaterial({ color: 0xf4c430 }))); s.position.set(0, 0.92 + cabH + 0.15, cabZ); g.add(s); }
  g.traverse(o => { if (o.isMesh) o.castShadow = G.gfx !== 'low'; }); scene.add(g); return g;
}

/* ---------- bussmodell: lav leddbuss-lignende bybuss i hvitt og grønt ---------- */
function busModel(ref){
  const g = new THREE.Group(), white = new THREE.MeshPhongMaterial({ color: lin('#f1f2ee'), shininess: 70, specular: 0x555555 }), green = new THREE.MeshPhongMaterial({ color: lin('#1f7a4a'), shininess: 50 }), lime = new THREE.MeshLambertMaterial({ color: lin('#8cc63f') }),
    glass = new THREE.MeshPhongMaterial({ color: 0x16202a, shininess: 140, specular: 0x8a96a2 }), dark = new THREE.MeshLambertMaterial({ color: 0x141416 }), rim = new THREE.MeshPhongMaterial({ color: 0xa8acb2 });
  const L = 12, Wd = 2.55, H = 3.0;
  const body = new THREE.Mesh(new THREE.BoxGeometry(Wd, H - 0.4, L), white); body.position.y = 0.35 + (H - 0.4) / 2; g.add(body);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(Wd + 0.02, 0.55, L + 0.02), green); skirt.position.y = 0.62; g.add(skirt);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(Wd + 0.03, 0.12, L - 1.5), lime); stripe.position.set(0, 0.98, -0.5); g.add(stripe);
  for (const s of [-1, 1]){ const w = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.25, L - 1.6), glass); w.position.set(s * (Wd / 2 + 0.005), 2.05, -0.55); g.add(w);
    for (let z = -L / 2 + 1.5; z < L / 2 - 1.5; z += 1.6){ const p = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.25, 0.1), white); p.position.set(s * (Wd / 2 + 0.01), 2.05, z); g.add(p); } }
  // dører på høyre side (passasjersiden)
  for (const z of [3.9, -0.4]){ const d = new THREE.Mesh(new THREE.BoxGeometry(0.03, 2.3, 1.25), glass); d.position.set(Wd / 2 + 0.01, 1.5, z); g.add(d); const f = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.06, 1.25), dark); f.position.set(Wd / 2 + 0.02, 1.5, z); g.add(f); }
  const front = new THREE.Mesh(new THREE.BoxGeometry(Wd - 0.12, 1.75, 0.04), glass); front.position.set(0, 1.85, L / 2 + 0.01); g.add(front);
  const back = new THREE.Mesh(new THREE.BoxGeometry(Wd - 0.5, 0.8, 0.04), glass); back.position.set(0, 2.3, -L / 2 - 0.01); g.add(back);
  const ac = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 3.2), white); ac.position.set(0, H + 0.08, 1.5); g.add(ac);
  const c = cnv(256, 48), x = c.getContext('2d'); x.fillStyle = '#0c0c0c'; x.fillRect(0, 0, 256, 48); x.fillStyle = '#ffb300'; x.font = 'bold 30px system-ui'; x.textAlign = 'left'; x.fillText(ref, 12, 35); x.textAlign = 'right'; x.font = 'bold 24px system-ui'; x.fillText('SENTRUM', 244, 34);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.38), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sign.position.set(0, 2.9, L / 2 + 0.03); g.add(sign);
  for (const s of [-1, 1]){ const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0xfff4d8 })); hl.position.set(s * 0.95, 0.75, L / 2 + 0.02); g.add(hl);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.3), dark); m.position.set(s * (Wd / 2 + 0.25), 2.4, L / 2 - 0.1); g.add(m); }
  const logo = cnv(256, 64), lx = logo.getContext('2d'); lx.fillStyle = '#1f7a4a'; lx.font = 'bold 34px system-ui'; lx.fillText('Sør Kollektiv', 6, 44);
  for (const s of [-1, 1]){ const lg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(logo), transparent: true })); lg.position.set(s * (Wd / 2 + 0.02), 1.15, -3.5); lg.rotation.y = s * Math.PI / 2; g.add(lg); }
  for (const z of [3.7, -3.2]) for (const s of [-1, 1]){ const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 18).rotateZ(Math.PI / 2), dark); w.position.set(s * 1.12, 0.5, z); g.add(w); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 10).rotateZ(Math.PI / 2), rim); r.position.copy(w.position); g.add(r); }
  g.traverse(o => { if (o.isMesh) o.castShadow = G.gfx === 'high'; }); scene.add(g); return g;
}

/* ---------- biler som kjører videre gjennom gatenettet ---------- */
CARS.max = { high: 20, mid: 12, low: 6 }[G.gfx] || 12;
function carNetwork(){
  W.carEnds = new Map(); const key = (p) => Math.round(p[0] / 3) * 100003 + Math.round(p[1] / 3);
  W.carLanes.forEach((l, i) => { for (const [p, end] of [[l.p[0], 0], [l.p[l.p.length - 1], 1]]){ const k = key(p); if (!W.carEnds.has(k)) W.carEnds.set(k, []); W.carEnds.get(k).push([i, end]); } });
  W.carKey = key;
}
function carsUpdate(dt){
  if (!W.carEnds) carNetwork();
  if (!W.crossPts && C.cross) W.crossPts = C.cross.filter(c => c.p && c.p.length).map(c => c.p[Math.floor(c.p.length / 2)]);
  if (CARS.list.filter(c => !c.dead).length < CARS.max && Math.random() < 0.25) for (let t = 0; t < 10; t++){
    const l = W.carLanes[Math.floor(Math.random() * W.carLanes.length)], s = Math.random() * l.len, p = carAt(l, s), d = Math.hypot(p[0] - PL.x, p[1] - PL.z);
    if (d < 55 || d > 200) continue;
    let c = CARS.list.find(c => c.dead); if (!c){ c = { g: carModel(CARCOL[Math.floor(Math.random() * CARCOL.length)]) }; CARS.list.push(c); }
    c.dead = false; c.g.visible = true; c.l = l; c.s = s; c.dir = l.o ? 1 : (Math.random() < 0.5 ? 1 : -1); c.v = l.w >= 9 ? 6.5 + Math.random() * 1.5 : 4 + Math.random() * 2.5; c.cur = c.v * 0.7; break;
  }
  for (const c of CARS.list){
    if (c.dead) continue;
    const p0 = carAt(c.l, c.s), hx = p0[2] * c.dir, hz = p0[3] * c.dir;
    const ax = PL.x - p0[0], az = PL.z - p0[1], ahead = ax * hx + az * hz, side = Math.abs(-ax * hz + az * hx);
    let block = (ahead > 0 && ahead < 9 && side < 2.4) || redAhead(p0[0], p0[1], hx, hz);
    if (!block) for (const o of CARS.list){ if (o === c || o.dead) continue; const ox = o.g.position.x - c.g.position.x, oz = o.g.position.z - c.g.position.z, oa = ox * hx + oz * hz; if (oa > 0 && oa < 8 && Math.abs(-ox * hz + oz * hx) < 1.8){ block = true; break; } }
    if (!block) for (const b of BUS.list){ if (b.dead) continue; const ox = b.g.position.x - c.g.position.x, oz = b.g.position.z - c.g.position.z, oa = ox * hx + oz * hz; if (oa > 0 && oa < 12 && Math.abs(-ox * hz + oz * hx) < 2.2){ block = true; break; } }
    if (!block) for (const n of NPC.list){ if (n.dead || n.x === undefined) continue; const ox = n.x - c.g.position.x, oz = n.z - c.g.position.z, oa = ox * hx + oz * hz; if (oa > 0 && oa < 6 && Math.abs(-ox * hz + oz * hx) < 1.4){ block = true; break; } }
    /* vikeplikt i gangfelt: stopp hvis noen står ved eller går over et gangfelt rett foran */
    if (!block && W.crossPts) for (const cp of W.crossPts){ const ox = cp[0] - p0[0], oz = cp[1] - p0[1], oa = ox * hx + oz * hz; if (oa < 1.5 || oa > 13 || Math.abs(-ox * hz + oz * hx) > 5) continue;
      if (Math.hypot(PL.x - cp[0], PL.z - cp[1]) < 3.2 && !DRIVE.on){ block = true; break; } for (const n of NPC.list){ if (!n.dead && !n.group && n.x !== undefined && Math.abs(n.x - cp[0]) < 3 && Math.abs(n.z - cp[1]) < 3){ block = true; break; } } if (block) break; }
    /* saktere i svinger og inn mot kryss */
    let want = c.v; { const sa = Math.max(0, Math.min(c.l.len, c.s + c.dir * 10)), p1 = carAt(c.l, sa); let da = Math.atan2(p1[2], p1[3]) - Math.atan2(p0[2], p0[3]); while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      want *= 1 - Math.min(0.55, Math.abs(da) * 0.9); const rem = c.dir > 0 ? c.l.len - c.s : c.s; if (rem < 12) want *= 0.55 + rem * 0.0375; }
    const tgt = block ? 0 : want, dv = tgt - c.cur; c.cur += Math.max(-7 * dt, Math.min(1.8 * dt, dv)); if (c.cur < 0) c.cur = 0;
    c.s += c.dir * c.cur * dt;
    if (c.s < 0 || c.s > c.l.len){
      const endP = c.s < 0 ? c.l.p[0] : c.l.p[c.l.p.length - 1], nb = (W.carEnds.get(W.carKey(endP)) || []).filter(([i, end]) => W.carLanes[i] !== c.l && !(W.carLanes[i].o && end === 1));
      if (nb.length){ const [i, end] = nb[Math.floor(Math.random() * nb.length)]; c.l = W.carLanes[i]; c.s = end ? c.l.len : 0; c.dir = end ? -1 : 1; }
      else { c.dead = true; c.g.visible = false; continue; }
    }
    const p = carAt(c.l, c.s), off = c.l.o ? 0 : c.l.w / 4;
    const x = p[0] - p[3] * c.dir * off, z = p[1] + p[2] * c.dir * off;
    const ty = Math.atan2(p[2] * c.dir, p[3] * c.dir); let dy = ty - c.g.rotation.y; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
    c.g.position.set(x, GROUND + 0.05, z); c.g.rotation.y += dy * Math.min(1, dt * 8);
    if (Math.hypot(x - PL.x, z - PL.z) > 240){ c.dead = true; c.g.visible = false; }
  }
}

/* ---------- folk ---------- */
NPC.max = { high: 34, mid: 20, low: 9 }[G.gfx] || 20;
const NAMES_M = ['Ole', 'Lars', 'Kjetil', 'Tor Arne', 'Sindre', 'Eirik', 'Jostein', 'Magnus', 'Håkon', 'Svein', 'Arild', 'Trond', 'Jonas', 'Øyvind', 'Geir'];
const NAMES_F = ['Ingunn', 'Marit', 'Sigrid', 'Kari', 'Tone', 'Silje', 'Hanne', 'Elin', 'Torunn', 'Ragnhild', 'Ida', 'Liv', 'Mona', 'Anette', 'Synnøve'];
const RUMORS = [
  'Har du sett den hvite yachten ute ved Odderøya? Den kom i natt, uten lys.',
  'Folk sier det brenner lys i kruttårnet på Odderøya om natta. Ingen skal ha nøkkel dit.',
  'Fiskebrygga er ikke som før. Noen kjøper opp sjøhusene, kontant.',
  'Kasinoet på kaia åpnet i vår. Ingen vet hvem som eier det, men alle vet hvem som vinner.',
  'Det sies at Lacroix aldri taper i kort. Han lar deg bare tro at du vinner, til siste hånd.',
  'En mann i grå frakk har stått ved Domkirken hver kveld denne uka. Han ser på klokka, ikke på kirken.',
  'Min fetter jobber i havna. Han sier containerne fra «Lumière» aldri blir tollet.',
  'Christiansholm festning er stengt for publikum om kvelden nå. Rart, midt i sommerferien.',
  'Pass deg for de som spør etter Fyrlykta. Det er ikke alle som spør av gode grunner.',
  'Kunstsiloen har fått nye kunstverk. Store kasser, og de kom med lastebil midt på natta.',
  'Jeg så en kvinne med rødt skjerf hoppe på båten til Flekkerøya. Hun så redd ut.',
  'Det er noe under Kvadraturen. Gamle tunneler fra krigen. Noen bruker dem igjen.',
  'Pokerturneringen på kasinoet er bare for inviterte. Innsatsen er visstnok sekssifret.',
  'Bystranda er full av turister om dagen. Om natta er det bare én båt som legger til der.',
];
const SMALLTALK = ['Fin kveld å være ute, hva?', 'Markens er stappfull i dag.', 'Du er ikke herfra, du? Eller … jo, kanskje du var det en gang.', 'Har du vært på Fiskebrygga? Rekene er ferske i dag.', 'Bussen var forsinket igjen.', 'Jeg skal på Kilden i kveld. Musikal!', 'Sommer i Kristiansand slår alt.', 'Ikke spør meg om veien, jeg er fra Mandal.'];
function npcSpawn(){
  for (let tries = 0; tries < 40; tries++){
    const l = W.lanes[Math.floor(Math.random() * W.lanes.length)], s = Math.random() * l.len, p = laneAt(l, s), d = Math.hypot(p[0] - PL.x, p[1] - PL.z);
    if (d < 18 || d > 100 || !onLand(p[0], p[1]) || insideBld(p[0], p[1])) continue;
    const k = Math.random() < 0.5 ? 'm' : 'f';
    const look = { top: OUTFITS[Math.floor(Math.random() * OUTFITS.length)], bot: OUTFITS[Math.floor(Math.random() * OUTFITS.length)], hat: Math.random() < 0.25, beard: Math.random() < 0.35, height: (k === 'm' ? 1.72 : 1.62) + Math.random() * 0.14 };
    let av = NPC.list.find(n => n.dead && n.av.k === k && !n.group);
    if (av){ av.dead = false; av.av.look(look); av.av.g.visible = true; } else { av = { av: new Avatar(k, look) }; NPC.list.push(av); }
    Object.assign(av, { lane: l, s, dir: Math.random() < 0.5 ? 1 : -1, v: 1.1 + Math.random() * 0.5, side: (Math.random() - 0.5) * Math.min(1.2, l.w * 0.6), stop: 0, talk: 0,
      name: (k === 'm' ? NAMES_M : NAMES_F)[Math.floor(Math.random() * 15)], line: Math.random() < 0.55 ? RUMORS[Math.floor(Math.random() * RUMORS.length)] : SMALLTALK[Math.floor(Math.random() * SMALLTALK.length)] });
    return;
  }
}
/* grupper som står og prater på plasser og i gågater */
const HOT = { list: null, groups: [] };
function hotspots(){
  const out = []; const add = (x, z) => { if (out.some(h => Math.hypot(h.x - x, h.z - z) < 35)) return; const s = spotNear(x, z); if (s && walkable(s.x, s.z, 1.2)) out.push({ x: s.x, z: s.z, live: null }); };
  for (const k of ['torvet', 'fisk', 'kanal', 'strand', 'tangen', 'kilden', 'silo', 'park']) if (P[k]) add(P[k].x + 6, P[k].z + 4);
  for (const r of C.roads) if (r.k === 'pedestrian' && r.p.length > 1){ const m = r.p[Math.floor(r.p.length / 2)]; add(m[0] + 2.5, m[1]); }
  return out.slice(0, 40);
}
function groupsUpdate(dt){
  if (!AV.ready || !P.torvet) return; if (!HOT.list) HOT.list = hotspots();
  for (const h of HOT.list){
    const d = Math.hypot(h.x - PL.x, h.z - PL.z);
    if (d < 90 && !h.live){
      const n = 2 + Math.floor(Math.random() * 2); h.live = [];
      for (let i = 0; i < n; i++){ const k = Math.random() < 0.5 ? 'm' : 'f', a = i / n * Math.PI * 2 + Math.random() * 0.4, x = h.x + Math.cos(a) * 0.8, z = h.z + Math.sin(a) * 0.8;
        const look = { top: OUTFITS[Math.floor(Math.random() * OUTFITS.length)], bot: OUTFITS[Math.floor(Math.random() * OUTFITS.length)], hat: Math.random() < 0.2, beard: Math.random() < 0.3, height: (k === 'm' ? 1.72 : 1.62) + Math.random() * 0.14 };
        const o = { av: new Avatar(k, look), group: true, x, z, face: Math.atan2(h.x - x, h.z - z), name: (k === 'm' ? NAMES_M : NAMES_F)[Math.floor(Math.random() * 15)], line: RUMORS[Math.floor(Math.random() * RUMORS.length)], talk: 0, ph: Math.random() * 6 };
        o.av.place(x, z, o.face, 0); h.live.push(o); NPC.list.push(o); }
    } else if (d > 130 && h.live){ for (const o of h.live){ o.av.dispose(); o.dead = true; const i = NPC.list.indexOf(o); if (i >= 0) NPC.list.splice(i, 1); } h.live = null; }
    if (h.live && d < 90) for (const o of h.live){ const look = o.talk > 0 ? Math.atan2(PL.x - o.x, PL.z - o.z) : o.face + Math.sin(G.t * 0.5 + o.ph) * 0.35; o.av.place(o.x, o.z, look, 0); o.av.update(dt); }
  }
}
/* snakk med folk: nærmeste person innen 2,2 m */
function npcTalkCheck(){
  if (UI.dlg || STORY.cine || G.inside || POKER.on) return;
  const hint = document.getElementById('hint'); if (hint && !hint.hidden && hint.textContent) return;   // historien har forrang
  let best = null, bd = 2.2; for (const n of NPC.list){ if (n.dead || n.x === undefined) continue; const d = Math.hypot(n.x - PL.x, n.z - PL.z); if (d < bd){ bd = d; best = n; } }
  if (!best) return;
  UI.hint('Snakk med ' + best.name + ' [E]');
  if (IN.act){ best.talk = 6; best.stop = 6; IN.act = false;
    const lines = [[best.name, best.line]]; if (RUMORS.includes(best.line)) lines.push(['Du', 'Hvor har du hørt det?'], [best.name, ['Det sier alle. Men ikke si at du hørte det fra meg.', 'Spør på Fiskebrygga, hvis du tør.', 'Jeg har allerede sagt for mye.'][Math.floor(Math.random() * 3)]]);
    UI.dialog(lines, () => {}); }
}

/* ---------- ta bussen: betal og reis til en annen holdeplass ---------- */
const BUSRIDE = { price: 42 };
function busStopCheck(){
  if (G.inside || STORY.cine || DRIVE.on || !C.stops) return false; let st = null;
  for (const s of C.stops){ if (Math.hypot(PL.x - s.x, PL.z - s.z) < 4.5){ st = s; break; } }
  if (!st) return false; UI.hint(`Ta bussen fra ${st.n.replace(/ \([A-Z]\)$/, '')} [E]`);
  if (IN.act){ IN.act = false; busMenu(st); } return true;
}
function busMenu(from){
  if (stepBusy()){ UI.toast('Ikke nå. Oppdraget venter.'); return; }
  const seen = new Set([from.n.replace(/ \([A-Z]\)$/, '')]), list = [];
  for (const s of C.stops.slice().sort((a, b) => a.n.localeCompare(b.n, 'nb'))){ const n = s.n.replace(/ \([A-Z]\)$/, ''); if (seen.has(n)) continue; seen.add(n); list.push({ s, n, d: Math.hypot(s.x - from.x, s.z - from.z) }); }
  HL.pick = i => { const t = list[i]; infoClose(); if (STORY.money < BUSRIDE.price){ UI.toast('Du har ikke nok penger til billett.'); return; } STORY.money -= BUSRIDE.price; PHONE.label = 'Sør Kollektiv: bussbillett';
    const f = document.getElementById('fade'); f.classList.add('on'); setTimeout(() => { const sp = spotNear(t.s.x, t.s.z); PL.x = sp.x; PL.z = sp.z; PL.speed = 0; G.hour = (G.hour + 0.05 + t.d / 32400) % 24; setTime(G.hour); f.classList.remove('on'); UI.toast('Du gikk av ved ' + t.n + '.'); storySave(); }, 900); };
  infoPanel('Sør Kollektiv', `<p class="pnl-k">Billett: ${BUSRIDE.price} kr (spillpris). Du har ${STORY.money.toLocaleString('nb-NO')} kr.</p>` + list.map((o, i) => `<button class="pnl-row" data-i="${i}">${esc(o.n)}<em>${o.d < 1000 ? Math.round(o.d / 10) * 10 + ' m' : (o.d / 1000).toFixed(1).replace('.', ',') + ' km'}</em></button>`).join(''));
}
