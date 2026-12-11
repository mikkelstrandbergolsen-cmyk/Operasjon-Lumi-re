'use strict';
/* ====================== KJØRE BIL SELV ======================
   Parkerte biler langs gatene. Gå bort til en og trykk E. WASD/piler kjører, mellomrom bremser, H tuter, E går ut.
   Bilmodellen kommer fra carModel() i life.js. Spilleren (PL.x/PL.z) følger bilen, så oppdrag, kart og trafikk virker som før. */
const DRIVE = { on: false, car: null, spots: null, v: 0, steer: 0, camA: 0, camOff: 0, dragT: 0, shake: 0, fov0: 0, sTick: 0, gas: 0 };

/* slå sammen alle delene av en bil som har likt materiale -> 6-8 tegnekall i stedet for ~30 (mye bedre på mobil) */
function mergeGroup(g){
  const by = new Map();
  for (const o of g.children){ if (!o.isMesh || Array.isArray(o.material)) continue; const mt = o.material;
    const key = mt.type + mt.color.getHexString() + (mt.map ? mt.map.uuid : '') + (mt.shininess || 0) + (mt.transparent ? 't' : '');
    if (!by.has(key)) by.set(key, []); by.get(key).push(o); }
  for (const list of by.values()){
    if (list.length < 2) continue;
    const geos = list.map(o => { o.updateMatrix(); const gg = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); gg.applyMatrix4(o.matrix); return gg; });
    const n = geos.reduce((s, gg) => s + gg.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let off = 0;
    for (const gg of geos){ pos.set(gg.attributes.position.array, off * 3); nor.set(gg.attributes.normal.array, off * 3); off += gg.attributes.position.count; gg.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow;
    for (const o of list) g.remove(o); g.add(m);
  }
  return g;
}
const _carModelOrig = carModel;
carModel = function (col, type){ return mergeGroup(_carModelOrig(col, type)); };   // gjelder også trafikken
function disposeGroup(g){ scene.remove(g); g.traverse(o => { if (o.isMesh){ o.geometry.dispose(); for (const m of [].concat(o.material)){ if (m.map) m.map.dispose(); m.dispose(); } } }); }

/* ---------- kollisjon: bilen er et rektangel 1,84 x 4,6 m ---------- */
const CAR_PTS = [[0.92, 2.25], [-0.92, 2.25], [0.92, -2.25], [-0.92, -2.25], [0.92, 0], [-0.92, 0], [0, 2.35], [0, -2.35]];
function carWall(x, z, a){ const s = Math.sin(a), c = Math.cos(a);
  for (const [lx, lz] of CAR_PTS){ const px = x + c * lx + s * lz, pz = z - s * lx + c * lz; if (!onLand(px, pz) || insideBld(px, pz)) return true; } return false; }
function inBox(x, z, a, ox, oz, hw, hl){ const s = Math.sin(a), c = Math.cos(a), dx = ox - x, dz = oz - z; return Math.abs(dx * c - dz * s) < hw && Math.abs(dx * s + dz * c) < hl; }
function carHit(x, z, a){
  if (carWall(x, z, a)) return 'wall';
  for (const o of CARS.list) if (!o.dead && inBox(x, z, a, o.g.position.x, o.g.position.z, 1.85, 4.5)) return 'car';
  for (const b of BUS.list) if (!b.dead && inBox(x, z, a, b.g.position.x, b.g.position.z, 2.2, 8.2)) return 'car';
  for (const p of DRIVE.spots) if (p.m && p !== DRIVE.car && inBox(x, z, a, p.x, p.z, 1.85, 4.5)) return 'car';
  for (const n of NPC.list) if (!n.dead && n.x !== undefined && inBox(x, z, a, n.x, n.z, 1.25, 2.65)) return 'ped';
  for (const k in STORY.actors){ const o = STORY.actors[k]; if (inBox(x, z, a, o.x, o.z, 1.25, 2.65)) return 'ped'; }
  return null;
}

/* ---------- parkeringsplasser langs gatene ---------- */
function driveSpots(){
  const cand = [], TYPES = ['sedan', 'sedan', 'hatch', 'hatch', 'van'];
  for (const l of W.carLanes){ if (l.w < 5.5 || l.w > 14 || l.len < 34) continue;
    for (let s = 14; s < l.len - 14; s += 20){ const p = carAt(l, s);
      for (const dir of l.o ? [1] : [1, -1]){ const off = l.o ? l.w / 2 - 0.95 : Math.max(l.w / 2 - 0.95, l.w / 4 + 1.95);
        const x = p[0] - p[3] * dir * off, z = p[1] + p[2] * dir * off, a = Math.atan2(p[2] * dir, p[3] * dir);
        if (carWall(x, z, a) || carWall(x + Math.cos(a) * 0.4, z - Math.sin(a) * 0.4, a)) continue;
        if (W.signals && W.signals.some(g => Math.hypot(g.x - x, g.z - z) < 16)) continue;
        cand.push({ x, z, a, col: CARCOL[Math.floor(Math.random() * CARCOL.length)], type: TYPES[Math.floor(Math.random() * TYPES.length)], m: null }); } } }
  const out = []; const free = (c) => !out.some(o => Math.hypot(o.x - c.x, o.z - c.z) < 11);
  if (HOME.door){ let best = null, bd = 1e9; for (const c of cand){ const d = Math.hypot(c.x - HOME.door.x, c.z - HOME.door.z); if (d < bd){ bd = d; best = c; } } if (best) out.push(best); }
  for (const c of cand) if (Math.random() < 0.38 && free(c)) out.push(c);
  return out;
}
const SPOT_MAX = { high: 10, mid: 7, low: 4 }[G.gfx] || 7;
function spotsUpdate(){
  if (!DRIVE.spots) DRIVE.spots = driveSpots();
  const near = DRIVE.spots.map(p => [p, Math.hypot(p.x - PL.x, p.z - PL.z)]).filter(([p, d]) => d < 110 || p === DRIVE.car).sort((a, b) => a[1] - b[1]).slice(0, SPOT_MAX).map(x => x[0]);
  for (const p of DRIVE.spots){ if (p.m && !near.includes(p) && p !== DRIVE.car){ disposeGroup(p.m); p.m = null; } }
  for (const p of near) if (!p.m){ p.m = carModel(p.col, p.type); p.m.position.set(p.x, GROUND + 0.05, p.z); p.m.rotation.y = p.a; }
}

/* ---------- inn og ut ---------- */
function driveEnter(p){
  DRIVE.on = true; DRIVE.car = p; DRIVE.v = 0; DRIVE.steer = 0; DRIVE.camA = p.a; DRIVE.camOff = 0; DRIVE.fov0 = camera.fov;
  if (PL.av) PL.av.g.visible = false; PL.x = p.x; PL.z = p.z; PL.speed = 0;
  document.body.classList.add('driving'); const r = document.getElementById('b-run'); if (r) r.textContent = 'BREMS';
  SND.door && SND.door(); SND.engine && SND.engine(true);
}
function driveExit(teleported){
  const c = DRIVE.car; DRIVE.on = false; DRIVE.v = 0; camera.fov = DRIVE.fov0 || camera.fov; camera.updateProjectionMatrix();
  document.body.classList.remove('driving'); const r = document.getElementById('b-run'); if (r) r.textContent = 'LØP'; document.getElementById('speedo').hidden = true;
  SND.engine && SND.engine(false);
  if (!teleported){
    const s = Math.sin(c.a), co = Math.cos(c.a); let put = null;
    for (const [lx, lz] of [[1.7, 0.4], [-1.7, 0.4], [0, 3.3], [0, -3.3], [1.7, -1.5], [-1.7, -1.5]]){ const x = c.x + co * lx + s * lz, z = c.z - s * lx + co * lz; if (walkable(x, z, 0.3) && !CARS.list.some(o => !o.dead && Math.hypot(o.g.position.x - x, o.g.position.z - z) < 2.6)){ put = [x, z]; break; } }
    if (put){ PL.x = put[0]; PL.z = put[1]; }
    PL.a = c.a; PL.yaw = c.a + Math.PI; SND.door && SND.door();
  }
  if (PL.av){ PL.av.g.visible = G.mode !== 'fp'; PL.av.place(PL.x, PL.z, PL.a, 0); }
  DRIVE.car = null;
}

/* ---------- fysikk ---------- */
function driveUpdate(dt){
  const c = DRIVE.car;
  if (G.inside || Math.hypot(PL.x - c.x, PL.z - c.z) > 4){ driveExit(true); return; }   // teleportert (taxi, nytt oppdrag) eller gått inn
  if (IN.act){ IN.act = false; if (Math.abs(DRIVE.v) < 4){ driveExit(); return; } UI.toast('Stopp bilen først'); }
  const K = IN.keys, lock = UI.dlg || STORY.cine || (STORY.lockMove && STORY.lockMove());
  let gas = (K.KeyW || K.ArrowUp ? 1 : 0) + Math.max(0, -IN.jy * 1.25), brk = (K.KeyS || K.ArrowDown ? 1 : 0) + Math.max(0, IN.jy * 1.25);
  let st = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0) + IN.jx * 1.2; gas = Math.min(1, gas); brk = Math.min(1, brk); st = Math.max(-1, Math.min(1, st));
  const hand = K.Space || IN.runBtn; if (lock){ gas = 0; brk = 0; st = 0; }
  let v = DRIVE.v;
  if (hand || lock) v -= Math.sign(v) * Math.min(Math.abs(v), (lock ? 8 : 13) * dt);
  if (gas){ if (v < -0.3) v += 13 * gas * dt; else v += gas * dt * (v < 8 ? 7.5 : v < 16 ? 5 : v < 24 ? 3 : 1.2); }
  if (brk){ if (v > 0.3) v -= 13 * brk * dt; else v = Math.max(-7, v - 4.5 * brk * dt); }
  if (!gas && !brk && !hand) v -= Math.sign(v) * Math.min(Math.abs(v), (1.1 + v * v * 0.0025) * dt);
  v = Math.min(v, 30);
  const maxSt = 0.62 / (1 + Math.abs(v) / 11);
  DRIVE.steer += (st * maxSt - DRIVE.steer) * Math.min(1, dt * 5);
  const na = c.a - (v / 2.7) * Math.tan(DRIVE.steer) * dt, nx = c.x + Math.sin(na) * v * dt, nz = c.z + Math.cos(na) * v * dt;
  // står vi allerede fast i noe (en bil kjørte inn i oss)? da sjekker vi bare vegger. Fast i en vegg: slipp bilen fri.
  const inWall = carWall(c.x, c.z, c.a), stuck = inWall || carHit(c.x, c.z, c.a);
  const hit = inWall ? null : stuck ? (carWall(nx, nz, na) ? 'wall' : null) : carHit(nx, nz, na);
  const free = (x, z) => stuck ? !carWall(x, z, na) : !carHit(x, z, na), slide = hit === 'wall' || (hit === 'car' && Math.abs(v) < 5);
  // første treff mot en vegg i fart: smell og mister fart etter hvor rett på vi traff
  if (hit === 'wall' && G.t - (DRIVE.lastHit || -9) > 0.6 && Math.abs(v) > 4){ const ox = nx - c.x, oz = nz - c.z, L = Math.hypot(ox, oz) || 1, gx = free(nx, c.z), gz = free(c.x, nz);
    const head = gx ? Math.abs(oz) / L : gz ? Math.abs(ox) / L : 1, imp = Math.abs(v) * head; v *= 1 - Math.min(0.85, head * 0.9);
    if (imp > 2.5){ DRIVE.shake = Math.min(1, imp / 14); SND.crash && SND.crash(Math.min(1, imp / 18)); } }
  if (hit) DRIVE.lastHit = G.t;
  if (!hit){ c.x = nx; c.z = nz; c.a = na; }
  else if (slide && free(nx, c.z)){ c.x = nx; c.a = na; v *= 1 - dt * 2; }   // gli langs veggen / den andre bilen
  else if (slide && free(c.x, nz)){ c.z = nz; c.a = na; v *= 1 - dt * 2; }
  else { const imp = Math.abs(v); v = hit === 'ped' ? 0 : -v * 0.25; if (!carWall(c.x, c.z, na)) c.a = na;
    if (imp > 2.5){ DRIVE.shake = Math.min(1, imp / 14); SND.crash && SND.crash(Math.min(1, imp / 18)); } }
  DRIVE.v = v; DRIVE.gas = gas;
  c.m.position.set(c.x, GROUND + 0.05, c.z); c.m.rotation.y = c.a; c.m.rotation.z = -DRIVE.steer * Math.min(1, Math.abs(v) / 15) * 0.06;
  PL.x = c.x; PL.z = c.z; PL.a = c.a; PL.speed = 0; if (PL.av) PL.av.g.visible = false;
  const sp = document.getElementById('speedo'); sp.hidden = false; sp.textContent = Math.round(Math.abs(v) * 3.6) + ' km/t';
}
function driveCamera(dt){
  const c = DRIVE.car;
  if (IN.camDX){ DRIVE.camOff -= IN.camDX * 0.0042; DRIVE.dragT = 1.2; } IN.camDX = IN.camDY = 0; IN.wheel = 0;
  DRIVE.dragT -= dt; if (DRIVE.dragT < 0) DRIVE.camOff *= 1 - Math.min(1, dt * 2);
  let d = c.a - DRIVE.camA; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; DRIVE.camA += d * Math.min(1, dt * 3.2);
  const ca = DRIVE.camA + DRIVE.camOff, fx = Math.sin(ca), fz = Math.cos(ca); PL.yaw = ca + Math.PI;
  const fov = DRIVE.fov0 + Math.min(14, Math.abs(DRIVE.v) * 0.5); if (Math.abs(camera.fov - fov) > 0.2){ camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }
  const sh = DRIVE.shake; DRIVE.shake = Math.max(0, sh - dt * 2.5); const jx = (Math.random() - 0.5) * sh * 0.35, jy = (Math.random() - 0.5) * sh * 0.25;
  if (G.mode === 'fp'){ const s = Math.sin(c.a), co = Math.cos(c.a);
    camera.position.set(c.x + co * 0.38 - s * 0.1 + jx, GROUND + 1.28 + jy, c.z - s * 0.38 - co * 0.1); camera.lookAt(camera.position.x + fx * 10, GROUND + 1.1, camera.position.z + fz * 10); return; }
  const tall = camera.aspect < 1 ? 1.35 : 1;   // stående mobil: kameraet lenger bak
  let dist = (7 + Math.abs(DRIVE.v) * 0.05) * tall;
  for (let k = 1.5; k <= dist; k += 0.5) if (insideBld(c.x - fx * k, c.z - fz * k, 0.3)){ dist = Math.max(3, k - 0.6); break; }
  camera.position.lerp(camTmp.set(c.x - fx * dist + jx, GROUND + 2.6 * tall + dist * 0.08 + jy, c.z - fz * dist), Math.min(1, dt * 8));
  camera.lookAt(c.x + fx * 4, GROUND + 1.1, c.z + fz * 4);
}

/* ---------- koble inn i spillet ---------- */
const _playerUpdate = playerUpdate;
playerUpdate = function (dt){
  if (!G.inside){ DRIVE.sTick -= dt; if (DRIVE.sTick <= 0){ DRIVE.sTick = 0.5; spotsUpdate(); } }
  if (DRIVE.on) driveUpdate(dt); else _playerUpdate(dt);
};
const _cameraUpdate = cameraUpdate;
cameraUpdate = function (dt){ if (DRIVE.on && !STORY.cine && !G.inside) driveCamera(dt); else _cameraUpdate(dt); };
const _npcTalkCheck = npcTalkCheck;
npcTalkCheck = function (){
  if (DRIVE.on){ const h = document.getElementById('hint'); if (Math.abs(DRIVE.v) < 1 && (h.hidden || !h.textContent)) UI.hint('Gå ut av bilen [E]'); return; }
  _npcTalkCheck();
  if (UI.dlg || STORY.cine || G.inside || POKER.on || !DRIVE.spots) return;
  const h = document.getElementById('hint'); if (!h.hidden && h.textContent) return;
  for (const p of DRIVE.spots){ if (p.m && Math.hypot(p.x - PL.x, p.z - PL.z) < 3.4){ UI.hint('Kjør bilen [E]'); if (IN.act){ IN.act = false; driveEnter(p); } return; } }
};
const _casinoDoorCheck = casinoDoorCheck;
casinoDoorCheck = function (){ return DRIVE.on ? true : _casinoDoorCheck(); };   // ingen dører mens du kjører
addEventListener('keydown', e => { if (DRIVE.on && e.code === 'KeyH') SND.horn && SND.horn(); if (DRIVE.on && (e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault(); });
