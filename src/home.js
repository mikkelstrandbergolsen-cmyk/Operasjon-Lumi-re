'use strict';
/* ====================== HJEMMET: leilighet i Posebyen, ferdig innredet ====================== */
const HOME = { door: null, scene: null, boxes: [], W: 10, D: 7.5, H: 2.8, label: 'Hjemme' };
function pickHome(){
  // et lite hvitt trehus i Posebyen, nær Torvet, med dør mot gata
  let best = null;
  for (const rec of W.bld){ const b = rec.b; if (!['house', 'detached', 'semidetached_house', 'terrace', 'apartments', 'residential', 'yes'].includes(b.t) || b.h > 11 || b.pt) continue;
    const cx = (rec.bb[0] + rec.bb[2]) / 2, cz = (rec.bb[1] + rec.bb[3]) / 2;
    if (REGION === 'flekk'){ const d = Math.hypot(cx - 250, cz - 7700); if (!best || d < best.d) best = { d, rec }; continue; }   // leid hytte nær Flekkerøy sentrum
    if (cz > -150 || cz < -420 || Math.abs(cx + 120) > 220) continue;
    const d = Math.hypot(cx + 90, cz + 230); if (!best || d < best.d) best = { d, rec }; }
  if (!best) best = { rec: W.bld[0] };
  const r = best.rec.r; let door = null;
  for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 3) continue;
    const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, ox = mx + nx * 1.4, oz = mz + nz * 1.4;
    if (!walkable(ox, oz, 0.3)) continue; const nr = nearestRoad(ox, oz), sc = nr ? nr.d : 99; if (!door || sc < door.sc) door = { x: ox, z: oz, wx: mx, wz: mz, nx, nz, sc }; }
  HOME.door = door || spotNear(r[0][0], r[0][1]); HOME.rec = best.rec;
  // dør og lys på fasaden
  if (door){ const g = new THREE.Group(); g.position.set(door.wx + door.nx * 0.06, GROUND, door.wz + door.nz * 0.06); g.rotation.y = Math.atan2(door.nx, door.nz);
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.15, 0.08).translate(0, 1.08, 0), new THREE.MeshLambertMaterial({ color: lin('#2c4a63') }))));
    g.add(Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1.35, 2.35, 0.04).translate(0, 1.17, -0.03), new THREE.MeshLambertMaterial({ color: lin('#f4f1ea') }))));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe0a0 })); lamp.position.set(0.8, 2.3, 0.15); g.add(lamp);
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fd1ff, transparent: true, opacity: 0.5, depthWrite: false })); glow.position.set(0, 0.06, 1.3); g.add(glow); HOME.glow = glow;
    scene.add(g); }
  buildHomeScene();
}
function buildHomeScene(){
  const S = new THREE.Scene(), Wd = HOME.W, D = HOME.D, H = HOME.H; HOME.scene = S; S.background = new THREE.Color(0x0b0d10);
  S.add(new THREE.HemisphereLight(0xfff4e6, 0x6a5848, 0.55));
  const sunIn = new THREE.DirectionalLight(0xffe2b8, 0.55); sunIn.position.set(-4, 6, -8); S.add(sunIn);
  for (const [x, z] of [[2.5, 2], [-3, -1.5], [3.5, -2.5]]){ const l = new THREE.PointLight(0xffd6a0, 0.7, 9, 2); l.position.set(x, H - 0.4, z); S.add(l); }
  const L = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: lin(c) }, o));
  const box = (w, h, d, m, x, y, z, solid = false, ry = 0) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y + h / 2, z); me.rotation.y = ry; S.add(me); if (solid) HOME.boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); return me; };
  // gulv (eikeparkett), vegger, tak
  { const c = cnv(512, 512), g = c.getContext('2d'); for (let y = 0; y < 512; y += 32){ let x = -Math.random() * 200; while (x < 512){ const l = 120 + Math.random() * 160, t = Math.random(); g.fillStyle = `rgb(${190 + t * 30},${140 + t * 26},${92 + t * 20})`; g.fillRect(x, y, l, 31); g.fillStyle = 'rgba(60,35,15,.35)'; g.fillRect(x, y + 31, l, 1); g.fillRect(x + l - 1, y, 1, 32); x += l; } }
    const t = tex(c); t.repeat.set(Wd / 4, D / 4); const f = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t })); S.add(f); }
  const wallM = L('#ece6dc'), panelM = L('#f7f4ee');
  for (const [w, x, z, ry] of [[Wd, 0, -D / 2, 0], [Wd, 0, D / 2, Math.PI], [D, -Wd / 2, 0, Math.PI / 2], [D, Wd / 2, 0, -Math.PI / 2]]){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallM); m.position.set(x, H / 2, z); m.rotation.y = ry; S.add(m);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.95), panelM); p.position.set(x, 0.48, z); p.rotation.y = ry; p.translateZ(0.01); S.add(p);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.04), L('#ffffff')); rail.position.set(x, 0.97, z); rail.rotation.y = ry; rail.translateZ(0.02); S.add(rail); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(Math.PI / 2), L('#f6f3ee')); ceil.position.y = H; S.add(ceil);
  // vinduer med kveldsutsikt over hustakene
  { const c = cnv(256, 256), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#1f2f4f'); gr.addColorStop(0.6, '#d9875a'); gr.addColorStop(1, '#3a2a2a'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#1a1a22'; for (let x = 0; x < 256; x += 22){ const h = 40 + Math.random() * 50; g.fillRect(x, 256 - h, 20, h); g.beginPath(); g.moveTo(x - 2, 256 - h); g.lineTo(x + 10, 256 - h - 14); g.lineTo(x + 22, 256 - h); g.fill(); g.fillStyle = 'rgba(255,210,140,.9)'; if (Math.random() < 0.6) g.fillRect(x + 6, 256 - h + 10, 4, 6); g.fillStyle = '#1a1a22'; }
    g.fillStyle = '#1a1a22'; g.fillRect(150, 70, 6, 120); g.beginPath(); g.moveTo(145, 70); g.lineTo(153, 30); g.lineTo(161, 70); g.fill();
    const vt = new THREE.MeshBasicMaterial({ map: tex(c) });
    for (const x of [-2.6, 0.4, 3.4]){ const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.6), vt); win.position.set(x, 1.65, -D / 2 + 0.02); S.add(win);
      const fr = L('#ffffff'); box(1.42, 0.07, 0.08, fr, x, 0.82, -D / 2 + 0.04); box(1.42, 0.07, 0.08, fr, x, 2.42, -D / 2 + 0.04); box(0.07, 1.6, 0.08, fr, x - 0.68, 0.85, -D / 2 + 0.04); box(0.07, 1.6, 0.08, fr, x + 0.68, 0.85, -D / 2 + 0.04); box(0.05, 1.6, 0.06, fr, x, 0.85, -D / 2 + 0.05); box(1.3, 0.05, 0.06, fr, x, 1.62, -D / 2 + 0.05);
      box(1.5, 0.05, 0.22, fr, x, 0.8, -D / 2 + 0.1); } }
  // stue: sofa, teppe, salongbord, TV, bokhylle, lampe
  const sofaM = L('#3d4f63'), woodD = L('#5a3e2a'), woodL = L('#b08860');
  box(6.4, 0.01, 3.2, L('#7a2f2f'), 1.6, 0.005, 0.9);
  box(2.6, 0.45, 0.95, sofaM, 1.6, 0, 2.3, true); box(2.6, 0.5, 0.25, sofaM, 1.6, 0.45, 2.7); box(0.25, 0.3, 0.95, sofaM, 0.42, 0.45, 2.3); box(0.25, 0.3, 0.95, sofaM, 2.78, 0.45, 2.3);
  for (const x of [1.0, 2.2]) box(0.5, 0.3, 0.12, L('#c9a24a'), x, 0.5, 2.55, false, 0.2);
  box(1.3, 0.05, 0.7, woodL, 1.6, 0.42, 1.1, true); for (const [x, z] of [[1.0, 0.8], [2.2, 0.8], [1.0, 1.4], [2.2, 1.4]]) box(0.05, 0.42, 0.05, woodD, x, 0, z);
  box(0.2, 0.18, 0.14, L('#e8e2d6'), 1.4, 0.47, 1.1); box(0.28, 0.03, 0.2, L('#30343a'), 1.85, 0.47, 1.05);
  box(1.9, 0.5, 0.42, woodD, 1.6, 0, -0.55, true); const tv = box(1.5, 0.85, 0.06, L('#0c0d10'), 1.6, 0.6, -0.6); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.78), new THREE.MeshBasicMaterial({ color: 0x1d3a55 })); scr.position.set(1.6, 1.025, -0.565); S.add(scr); HOME.tv = scr;
  box(1.2, 2.1, 0.35, woodD, 4.3, 0, 3.55, true); for (let sh = 0; sh < 5; sh++){ box(1.12, 0.03, 0.32, woodL, 4.3, 0.15 + sh * 0.42, 3.55); for (let k = 0; k < 9; k++) if (Math.random() < 0.85) box(0.07 + Math.random() * 0.04, 0.26 + Math.random() * 0.08, 0.24, L(['#7a2a2a', '#2a4a6a', '#3a5a3a', '#c9a24a', '#e8e2d6', '#4a3a5a'][k % 6]), 3.8 + k * 0.12, 0.18 + sh * 0.42, 3.55); }
  box(0.04, 1.55, 0.04, L('#222'), 4.6, 0, 1.6); const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.32, 16, 1, true), new THREE.MeshLambertMaterial({ color: lin('#f3e6c8'), emissive: lin('#7a5a2a'), side: THREE.DoubleSide })); shade.position.set(4.6, 1.65, 1.6); S.add(shade);
  // planter
  for (const [x, z] of [[-4.5, -3.2], [4.6, -3.2]]){ box(0.38, 0.42, 0.38, L('#e8e2d6'), x, 0, z, true); const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), L('#3f6a3a')); pl.position.set(x, 0.85, z); S.add(pl); }
  // kjøkken med benk, overskap og kjøleskap
  const cab = L('#2f3a44'), top = L('#d8d2c6');
  box(3.6, 0.88, 0.62, cab, -2.9, 0, 3.44, true); box(3.62, 0.04, 0.66, top, -2.9, 0.88, 3.44); box(3.6, 0.7, 0.35, cab, -2.9, 1.55, 3.57); box(0.7, 1.95, 0.66, L('#c9ccd0'), -4.6, 0, 3.42, true);
  box(0.5, 0.02, 0.38, L('#9aa0a6'), -2.4, 0.9, 3.44); box(0.55, 0.06, 0.45, L('#1a1a1a'), -3.4, 0.9, 3.44);
  // spisebord med stoler
  box(1.6, 0.05, 0.9, woodL, -2.6, 0.74, 1.2, true); for (const [x, z] of [[-3.25, 0.85], [-1.95, 0.85], [-3.25, 1.55], [-1.95, 1.55]]) box(0.05, 0.74, 0.05, woodD, x, 0, z);
  for (const [x, z, r] of [[-3.0, 0.45, 0], [-2.2, 0.45, 0], [-3.0, 1.95, Math.PI], [-2.2, 1.95, Math.PI]]){ box(0.42, 0.04, 0.42, woodD, x, 0.45, z); box(0.42, 0.5, 0.04, woodD, x, 0.47, z + (r ? 0.2 : -0.2)); for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(0.03, 0.45, 0.03, woodD, x + dx, 0, z + dz); }
  const candle = new THREE.PointLight(0xffb070, 0.35, 3, 2); candle.position.set(-2.6, 1.0, 1.2); S.add(candle); box(0.05, 0.16, 0.05, L('#f4eee0'), -2.6, 0.79, 1.2);
  // seng i alkoven
  box(1.7, 0.4, 2.1, woodD, -3.9, 0, -2.2, true); box(1.62, 0.18, 2.0, L('#f2efe8'), -3.9, 0.4, -2.2); box(1.64, 0.1, 1.3, L('#5a6e86'), -3.9, 0.55, -1.75); for (const x of [-4.3, -3.5]) box(0.6, 0.14, 0.35, L('#ffffff'), x, 0.58, -3.0); box(1.7, 0.9, 0.08, woodD, -3.9, 0.4, -3.25);
  // etterforskningstavle: bilder, kart og røde tråder (her henger oppdragene)
  { const c = cnv(512, 320), g = c.getContext('2d'); g.fillStyle = '#b48a5a'; g.fillRect(0, 0, 512, 320); for (let i = 0; i < 3000; i++){ g.fillStyle = `rgba(80,50,20,${Math.random() * 0.25})`; g.fillRect(Math.random() * 512, Math.random() * 320, 2, 2); }
    const notes = [['LACROIX', 60, 40], ['YACHTEN «LUMIÈRE»', 300, 30], ['FISKEBRYGGA', 40, 200], ['KUNSTSILOEN', 210, 160], ['CHRISTIANSHOLM', 360, 210], ['VERA?', 400, 120]];
    const pts2 = notes.map(([t, x, y]) => { g.save(); g.translate(x, y); g.rotate((Math.random() - 0.5) * 0.12); g.fillStyle = '#f4f0e4'; g.fillRect(0, 0, 110, 78); g.fillStyle = '#2a2a2a'; g.fillRect(8, 8, 94, 48); g.fillStyle = '#5a5a5a'; g.beginPath(); g.arc(55, 34, 14, 0, 6.283); g.fill(); g.fillStyle = '#111'; g.font = 'bold 11px system-ui'; g.fillText(t, 8, 71); g.restore(); g.fillStyle = '#c41e1e'; g.beginPath(); g.arc(x + 55, y + 4, 5, 0, 6.283); g.fill(); return [x + 55, y + 4]; });
    g.strokeStyle = '#c41e1e'; g.lineWidth = 2; for (const [a, b] of [[0, 1], [0, 2], [2, 3], [3, 4], [1, 5], [0, 5]]){ g.beginPath(); g.moveTo(...pts2[a]); g.lineTo(...pts2[b]); g.stroke(); }
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), new THREE.MeshLambertMaterial({ map: tex(c) })); board.position.set(-Wd / 2 + 0.03, 1.6, 0.6); board.rotation.y = Math.PI / 2; S.add(board); }
  box(1.4, 0.04, 0.7, woodD, -4.55, 0.74, 0.6, true); box(0.04, 0.74, 0.6, woodD, -4.55, 0, 0.0); box(0.04, 0.74, 0.6, woodD, -4.55, 0, 1.2);
  // bilder på veggen
  for (const [x, c1, c2] of [[-0.9, '#2a4a6a', '#e8c17a'], [3.0, '#6a2a2a', '#d9a066']]){ const c = cnv(64, 48), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 48); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(0, 0, 64, 48); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 34, 64, 14);
    const fr = box(0.9, 0.68, 0.04, L('#1a1a1a'), x, 1.45, D / 2 - 0.03); const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.58), new THREE.MeshBasicMaterial({ map: tex(c) })); pic.position.set(x, 1.79, D / 2 - 0.055); pic.rotation.y = Math.PI; S.add(pic); }
  // inngangsdør
  box(1.0, 2.1, 0.06, L('#2c4a63'), 0, 0, D / 2 - 0.04); HOME.exitAt = { x: 0, z: D / 2 - 0.8 };
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7).rotateX(-Math.PI / 2), L('#4a3a2a')); rug.position.set(0, 0.01, D / 2 - 0.6); S.add(rug);
  HOME.interiorReady = true;
}
const INTS = { home: HOME };
function curInt(){ return INTS[G.inside] || HOME; }
function enterInterior(k){
  const I = INTS[k]; if (!I || !I.scene) return; if (G.inside) exitInterior(true); G.inside = k; PL.x = I.exitAt.x; PL.z = I.exitAt.z - 0.6; PL.yaw = 0; PL.a = Math.PI;
  if (PL.av){ PL.av.g.parent && PL.av.g.parent.remove(PL.av.g); I.scene.add(PL.av.g); } document.body.classList.add('inside'); UI.toast(I.label || 'Inne');
}
function exitInterior(silent){
  if (!G.inside) return; const I = curInt(), k = G.inside; G.inside = false; const d = I.door; PL.x = d.x + d.nx * 0.8; PL.z = d.z + d.nz * 0.8; PL.yaw = Math.atan2(-d.nx, -d.nz); PL.a = Math.atan2(d.nx, d.nz);
  if (PL.av){ I.scene.remove(PL.av.g); scene.add(PL.av.g); } document.body.classList.remove('inside'); if (k === 'home') STORY.leftHome = true;
}
function HOMEenter(){ enterInterior('home'); }
function HOMEexit(){ exitInterior(); }
/* bevegelse og kamera inne i leiligheten */
function homeCollide(x, z){
  const I = curInt(), r = 0.3, hw = I.W / 2 - r, hd = I.D / 2 - r; x = Math.max(-hw, Math.min(hw, x)); z = Math.max(-hd, Math.min(hd, z));
  for (const b of I.boxes){ if (x > b[0] - r && x < b[2] + r && z > b[1] - r && z < b[3] + r){ const dl = x - (b[0] - r), dr = (b[2] + r) - x, du = z - (b[1] - r), dd = (b[3] + r) - z, m = Math.min(dl, dr, du, dd); if (m === dl) x = b[0] - r; else if (m === dr) x = b[2] + r; else if (m === du) z = b[1] - r; else z = b[3] + r; } }
  return [x, z];
}
function homeCamera(dt){
  const fwdX = -Math.sin(PL.yaw), fwdZ = -Math.cos(PL.yaw);
  if (G.mode === 'fp'){ camera.position.set(PL.x, 1.62, PL.z); camera.lookAt(PL.x + fwdX, 1.62 - Math.sin(PL.pitch - 0.18), PL.z + fwdZ); return; }
  const I = curInt(), d = I.camD || 2.4; let tx = PL.x - fwdX * d, tz = PL.z - fwdZ * d; tx = Math.max(-I.W / 2 + 0.25, Math.min(I.W / 2 - 0.25, tx)); tz = Math.max(-I.D / 2 + 0.25, Math.min(I.D / 2 - 0.25, tz));
  camera.position.lerp(camTmp.set(tx, I.camY || 1.95, tz), Math.min(1, dt * 10)); camera.lookAt(PL.x, 1.3, PL.z);
}
function homeUpdate(dt){
  const I = curInt(); if (I !== HOME){ if (I.update) I.update(dt); if (Math.hypot(PL.x - I.exitAt.x, PL.z - I.exitAt.z) < 1.3){ UI.hint('Gå ut [E]'); if (IN.act) exitInterior(); } return; }
  if (HOME.tv) HOME.tv.material.color.setHSL(0.58 + Math.sin(G.t * 3) * 0.03, 0.5, 0.18 + Math.random() * 0.05);
  if (Math.hypot(PL.x - HOME.exitAt.x, PL.z - HOME.exitAt.z) < 1.1){ UI.hint('Gå ut [E]'); if (IN.act) HOMEexit(); }
}
