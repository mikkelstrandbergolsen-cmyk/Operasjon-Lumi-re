'use strict';
/* ====================== CASINO LUMIÈRE: bygg ved havna, interiør, blackjack, rulett og pokerrommet ====================== */
const CAS = { door: null, scene: null, boxes: [], W: 26, D: 18, H: 5.2, label: 'Casino Lumière', camD: 3.2, camY: 2.4, tables: [] };
INTS.casino = CAS;

function pickCasino(){
  if (REGION !== 'by') return;
  // stort bygg nær havna og Fiskebrygga, med dør mot gata
  const fx = P.fisk ? P.fisk.x : -111, fz = P.fisk ? P.fisk.z : 565; let best = null;
  for (const rec of W.bld){ const b = rec.b; if (b.pt || b.h < 10 || b.h > 30 || holyT(b.t) || b.__sea) continue; const A = Math.abs(signedArea(rec.r)); if (A < 450 || A > 4000) continue;
    const cx = (rec.bb[0] + rec.bb[2]) / 2, cz = (rec.bb[1] + rec.bb[3]) / 2, d = Math.hypot(cx - (fx + 60), cz - (fz - 90)); if (!best || d < best.d) best = { d, rec }; }
  if (!best) return;
  const r = best.rec.r; let door = null;
  for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 8) continue;
    const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2, ox = mx + nx * 1.6, oz = mz + nz * 1.6;
    if (!walkable(ox, oz, 0.3)) continue; const nr = nearestRoad(ox, oz), sc = (nr ? nr.d : 99) - L * 0.15; if (!door || sc < door.sc) door = { x: ox, z: oz, wx: mx, wz: mz, nx, nz, sc, L, ux: (c[0] - a[0]) / L, uz: (c[1] - a[1]) / L }; }
  if (!door) return; CAS.door = door; CAS.rec = best.rec;
  // fasade: neonskilt, markise, rød løper, dører og lys
  const g = new THREE.Group(); g.position.set(door.wx + door.nx * 0.05, GROUND, door.wz + door.nz * 0.05); g.rotation.y = Math.atan2(door.nx, door.nz);
  const c = cnv(1024, 256), x = c.getContext('2d'); x.fillStyle = '#0b0a0c'; x.fillRect(0, 0, 1024, 256); x.strokeStyle = '#d4af37'; x.lineWidth = 10; x.strokeRect(12, 12, 1000, 232);
  x.shadowColor = '#ffcf6a'; x.shadowBlur = 30; x.fillStyle = '#ffd77a'; x.font = 'bold 120px Georgia, serif'; x.textAlign = 'center'; x.fillText('CASINO', 512, 140); x.font = 'italic 64px Georgia, serif'; x.fillStyle = '#ff5a5a'; x.shadowColor = '#ff3030'; x.fillText('Lumière', 512, 215);
  const sm = new THREE.MeshBasicMaterial({ map: tex(c) }); const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.3), sm); sign.position.set(0, 5.35, 0.3); g.add(sign); const back = new THREE.Mesh(new THREE.BoxGeometry(Math.min(door.L - 0.4, 14), 1.2, 0.2), new THREE.MeshLambertMaterial({ color: 0x0b0a0c })); back.position.set(0, 4.65, 0.2); g.add(back);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.18, 2.6), new THREE.MeshLambertMaterial({ color: lin('#6e0f16') })); awn.position.set(0, 3.4, 1.3); g.add(awn);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: lin('#d4af37') })); trim.position.set(0, 3.3, 2.6); g.add(trim);
  for (const s of [-1, 1]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 8), new THREE.MeshPhongMaterial({ color: lin('#d4af37'), shininess: 90 })); p.position.set(s * 2.6, 1.65, 2.5); g.add(p); }
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: lin('#8a1020') })); carpet.position.set(0, 0.07, 2.1); carpet.renderOrder = 30; g.add(carpet);
  const dm = new THREE.MeshPhongMaterial({ color: lin('#1a1410'), shininess: 60 }); const dr = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 0.1).translate(0, 1.4, 0), dm); g.add(dr);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.4), new THREE.MeshBasicMaterial({ color: lin('#ffcf80'), transparent: true, opacity: 0.55 })); gl.position.set(0, 1.4, 0.06); g.add(gl); CAS.doorGlow = gl;
  for (const s of [-1, 1]){ const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); l.position.set(s * 1.6, 2.7, 0.25); g.add(l); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: 0.5, depthWrite: false })); ring.position.set(0, 0.08, 1.6); g.add(ring); CAS.glow = ring;
  scene.add(g); CAS.facade = g;
  P.casino = { x: door.x + door.nx * 1.5, z: door.z + door.nz * 1.5, name: 'Casino Lumière' };
  buildCasinoScene();
}

function buildCasinoScene(){
  const S = new THREE.Scene(), Wd = CAS.W, D = CAS.D, H = CAS.H; CAS.scene = S; S.background = new THREE.Color(0x07060a); S.fog = new THREE.Fog(0x120a0c, 18, 40);
  S.add(new THREE.HemisphereLight(0xffe6c0, 0x2a0e10, 0.45));
  const L = (c, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ color: lin(c) }, o)), Ph = (c, s = 60) => new THREE.MeshPhongMaterial({ color: lin(c), shininess: s, specular: 0x444444 });
  const box = (w, h, d, m, x, y, z, solid = false, ry = 0) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y + h / 2, z); me.rotation.y = ry; S.add(me); if (solid) CAS.boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]); return me; };
  const cyl = (r, h, m, x, y, z, seg = 32, solid = false) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); me.position.set(x, y + h / 2, z); S.add(me); if (solid) CAS.boxes.push([x - r, z - r, x + r, z + r]); return me; };
  // gulv: rødt mønstret teppe
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#5a0c14'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#b88a2e'; g.lineWidth = 3; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++){ const x = i * 64 + 32, y = j * 64 + 32; g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 22, y); g.lineTo(x, y + 22); g.lineTo(x - 22, y); g.closePath(); g.stroke(); g.fillStyle = '#3c070d'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    const t = tex(c); t.repeat.set(Wd / 3, D / 3); S.add(new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t }))); }
  // vegger: mørkt treverk nederst, dyp rød tapet med gullister
  { const c = cnv(128, 256), g = c.getContext('2d'); g.fillStyle = '#4a0f16'; g.fillRect(0, 0, 128, 256); g.strokeStyle = 'rgba(212,175,55,.35)'; g.lineWidth = 2; for (let y = 0; y < 256; y += 32) for (let x = 0; x < 128; x += 32){ g.beginPath(); g.arc(x + 16, y + 16, 10, 0, 7); g.stroke(); }
    const t = tex(c); t.repeat.set(Wd / 2, 1); const wm = new THREE.MeshLambertMaterial({ map: t }), wood = Ph('#2a1810', 40), gold = Ph('#c9a227', 90);
    for (const [w, x, z, ry] of [[Wd, 0, -D / 2, 0], [Wd, 0, D / 2, Math.PI], [D, -Wd / 2, 0, Math.PI / 2], [D, Wd / 2, 0, -Math.PI / 2]]){
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wm); m.position.set(x, H / 2, z); m.rotation.y = ry; S.add(m);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.2), wood); p.position.set(x, 0.6, z); p.rotation.y = ry; p.translateZ(0.01); S.add(p);
      for (const y of [1.22, H - 0.5]){ const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.05), gold); r.position.set(x, y, z); r.rotation.y = ry; r.translateZ(0.03); S.add(r); } } }
  { const ce = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(Math.PI / 2), L('#1a0d0f')); ce.position.y = H; S.add(ce); }
  // lysekroner
  for (const [x, z] of [[-7, -2], [0, 0], [7, -2], [0, -6]]){ const g = new THREE.Group(); g.position.set(x, H - 1.2, z);
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 8, 24).rotateX(Math.PI / 2), Ph('#d4af37', 100))); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6).translate(0, 0.6, 0), Ph('#d4af37')));
    for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe9b8 })); b.position.set(Math.cos(a) * 0.9, 0.1, Math.sin(a) * 0.9); g.add(b);
      const dp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.25, 6).rotateX(Math.PI), new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, shininess: 120 })); dp.position.set(Math.cos(a) * 0.9, -0.15, Math.sin(a) * 0.9); g.add(dp); }
    S.add(g); const l = new THREE.PointLight(0xffd9a0, 0.9, 16, 2); l.position.set(x, H - 1.4, z); S.add(l); }
  const felt = L('#0f5a36'), rail = Ph('#3a2214', 50), gold = Ph('#c9a227', 90), chip = ['#c81e2a', '#1f4fb8', '#1e8a3c', '#111111', '#f2f2f2'];
  // blackjackbord (halvsirkel)
  const bjTable = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.1, 32, 1, false, -Math.PI / 2, Math.PI), felt); top.position.y = 0.9; g.add(top);
    const rl = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 8, 24, Math.PI).rotateX(Math.PI / 2).rotateY(Math.PI / 2), rail); rl.position.y = 0.95; g.add(rl);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.9), rail); base.position.set(0, 0.42, -0.2); g.add(base);
    for (let i = 0; i < 6; i++){ const s = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), L(chip[i % 5])); s.position.set(-0.8 + (i % 3) * 0.12, 0.96 + Math.floor(i / 3) * 0.02, -0.5); g.add(s); }
    for (let i = 0; i < 5; i++){ const a = Math.PI * (0.15 + i * 0.175), st = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.7, 12), Ph('#5a1018', 30)); st.position.set(Math.cos(a) * 2.0 * -1, 0.35, Math.sin(a) * 2.0); g.add(st); }
    S.add(g); CAS.boxes.push([x - 1.6, z - 1.6, x + 1.6, z + 1.6]); return g; };
  bjTable(-8, 2.5, 0); bjTable(-2.5, 2.5, 0);
  CAS.tables.push({ k: 'bj', x: -8, z: 4.6, label: 'Spill blackjack' }, { k: 'bj', x: -2.5, z: 4.6, label: 'Spill blackjack' });
  // rulettbord med hjul
  { const x = 5.5, z = 2.5; box(3.6, 0.9, 1.6, rail, x, 0, z, true); box(3.4, 0.04, 1.4, felt, x, 0.9, z);
    const c = cnv(512, 192), g = c.getContext('2d'); g.fillStyle = '#0f5a36'; g.fillRect(0, 0, 512, 192); for (let i = 0; i < 36; i++){ const col = i % 12, row = Math.floor(i / 12), n = i + 1; g.fillStyle = ROUL_RED.has(n) ? '#b3141f' : '#111'; g.fillRect(40 + col * 38, 10 + row * 50, 36, 48); g.fillStyle = '#fff'; g.font = 'bold 20px Georgia'; g.textAlign = 'center'; g.fillText(n, 58 + col * 38, 42 + row * 50); }
    g.fillStyle = '#1e8a3c'; g.fillRect(4, 10, 34, 148); g.fillStyle = '#fff'; g.fillText('0', 21, 90); const lay = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex(c) })); lay.position.set(x + 0.4, 0.95, z); S.add(lay);
    const wheel = new THREE.Group(); wheel.position.set(x - 1.3, 0.95, z); wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.12, 37), rail));
    const wc = cnv(256, 256), w2 = wc.getContext('2d'); for (let i = 0; i < 37; i++){ w2.fillStyle = i === 0 ? '#1e8a3c' : i % 2 ? '#b3141f' : '#111'; w2.beginPath(); w2.moveTo(128, 128); w2.arc(128, 128, 126, i / 37 * Math.PI * 2, (i + 1) / 37 * Math.PI * 2); w2.fill(); } w2.fillStyle = '#c9a227'; w2.beginPath(); w2.arc(128, 128, 40, 0, 7); w2.fill();
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.5, 37).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ map: tex(wc), shininess: 80 })); face.position.y = 0.07; wheel.add(face); S.add(wheel); CAS.wheel = wheel;
    CAS.tables.push({ k: 'roul', x, z: z + 1.6, label: 'Spill rulett' }); }
  // bar med flasker
  { box(8, 1.1, 0.8, rail, 0, 0, -D / 2 + 2.2, true); box(8.2, 0.06, 1.0, Ph('#111', 120), 0, 1.1, -D / 2 + 2.2); box(8, 2.6, 0.4, Ph('#1c120c'), 0, 0.2, -D / 2 + 0.3, true);
    for (const y of [1.3, 1.9, 2.5]){ box(7.6, 0.04, 0.35, gold, 0, y, -D / 2 + 0.55); for (let i = 0; i < 18; i++){ const c = ['#2f6a3a', '#7a3a12', '#c9c9c0', '#3a1a5a', '#a8741a'][i % 5]; cyl(0.05, 0.3, new THREE.MeshPhongMaterial({ color: lin(c), transparent: true, opacity: 0.85, shininess: 120 }), -3.6 + i * 0.42, y + 0.04, -D / 2 + 0.55, 8); } }
    for (let i = 0; i < 5; i++) cyl(0.2, 0.8, Ph('#5a1018', 30), -3 + i * 1.5, 0, -D / 2 + 3.1, 12); }
  // privat pokerrom (bak gullsnor): ovalt bord
  { const x = 8.5, z = -5; const top = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.1, 40), felt); top.scale.set(1.5, 1, 1); top.position.set(x, 0.9, z); S.add(top);
    const rl = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 8, 40).rotateX(Math.PI / 2), rail); rl.scale.set(1.5, 1, 1); rl.position.set(x, 0.95, z); S.add(rl); cyl(0.5, 0.88, rail, x, 0, z, 16);
    CAS.boxes.push([x - 2.2, z - 1.5, x + 2.2, z + 1.5]);
    for (const [px, pz] of [[x - 4, z + 2.6], [x + 4, z + 2.6], [x - 4, z - 2.6]]){ cyl(0.05, 1.0, gold, px, 0, pz, 8); }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 8, 6).rotateZ(Math.PI / 2), L('#8a1020')); rope.position.set(x, 0.9, z + 2.6); S.add(rope);
    CAS.poker = { x: x - 2.6, z: z + 0.3 }; CAS.tables.push({ k: 'poker', x: x - 2.8, z: z + 0.6, label: 'Sett deg ved pokerbordet' }); }
  // inngang, palmer, speil
  box(2.4, 2.8, 0.08, Ph('#1a1410'), 0, 0, D / 2 - 0.05); CAS.exitAt = { x: 0, z: D / 2 - 1.0 };
  for (const x of [-Wd / 2 + 1, Wd / 2 - 1]){ cyl(0.35, 0.6, gold, x, 0, D / 2 - 1, 16, true); const pl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 7), L('#24502a')); pl.position.set(x, 1.4, D / 2 - 1); S.add(pl); }
  // folk: dealere og gjester (lastes når avatarene er klare)
  CAS.people = [];
}
const ROUL_RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
function casinoPopulate(){
  if (CAS.popd || !AV.ready || !CAS.scene) return; CAS.popd = true;
  const put = (k, look, x, z, a, name) => { const av = new Avatar(k, look); scene.remove(av.g); CAS.scene.add(av.g); av.place(x, z, a, 0); av.g.position.y -= GROUND + 0.08; CAS.people.push({ av, x, z, a, name }); CAS.boxes.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]); };
  const dealer = { top: '#111111', bot: '#111111', hat: false, beard: false };
  put('m', dealer, -8, 1.6, 0, 'Dealer'); put('f', dealer, -2.5, 1.6, 0, 'Dealer'); put('m', dealer, 5.5, 1.3, 0, 'Croupier'); put('m', { top: '#3a2a20', bot: '#1a1a1a', hat: false }, 0, -D_CAS() / 2 + 1.4, 0, 'Bartender');
  for (let i = 0; i < 7; i++){ const k = Math.random() < 0.5 ? 'm' : 'f', x = (Math.random() - 0.5) * 18, z = (Math.random() - 0.5) * 10; if (Math.abs(x - 8.5) < 4 && z < -2) continue; put(k, { top: OUTFITS[Math.floor(Math.random() * OUTFITS.length)], bot: '#1a1a1a', hat: Math.random() < 0.2, beard: Math.random() < 0.4 }, x, z, Math.random() * 6, 'Gjest'); }
}
function D_CAS(){ return CAS.D; }
CAS.update = (dt) => {
  casinoPopulate(); for (const p of CAS.people){ p.av.place(p.x, p.z, p.a, 0); p.av.g.position.y -= GROUND + 0.08; p.av.update(dt); }
  if (CAS.wheel) CAS.wheel.rotation.y += dt * (ROUL.spin || 0.3);
  if (UI.dlg || POKER.on || CG.open) return;
  for (const t of CAS.tables){ if (Math.hypot(PL.x - t.x, PL.z - t.z) < 1.6){
    if (t.k === 'poker'){ const S = MISSIONS[STORY.idx] && MISSIONS[STORY.idx].steps[STORY.step]; if (S && S.type === 'casino'){ UI.hint(t.label + ' [E]'); if (IN.act){ STORY.cine = null; UI.dialog(S.lines, nextStep); } } else UI.hint('Privat bord – bare for inviterte'); return; }
    UI.hint(t.label + ' [E]'); if (IN.act) (t.k === 'bj' ? BJ.open : ROUL.open)(); return; } }
};
function casinoDoorCheck(){
  if (!CAS.door || G.inside || STORY.cine) return false;
  if (CAS.glow) CAS.glow.material.opacity = 0.3 + Math.sin(G.t * 3) * 0.2;
  if (Math.hypot(PL.x - CAS.door.x - CAS.door.nx * 1.5, PL.z - CAS.door.z - CAS.door.nz * 1.5) < 2.2){ UI.hint('Gå inn på Casino Lumière [E]'); if (IN.act) enterInterior('casino'); return true; }
  return false;
}

/* ---------- kortspill-overlay (blackjack og rulett) ---------- */
const CG = { open: false };
function cgShow(html){ let el = document.getElementById('cg'); if (!el){ el = document.createElement('div'); el.id = 'cg'; document.body.appendChild(el); } el.innerHTML = html; el.hidden = false; CG.open = true; G.paused = true; }
function cgClose(){ const el = document.getElementById('cg'); if (el) el.hidden = true; CG.open = false; G.paused = false; UI.sync && UI.sync(); }
const kr = n => n.toLocaleString('nb-NO') + ' kr';
const SUITS = ['♠', '♥', '♦', '♣'], RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const cardHtml = (c, hide) => hide ? '<span class="cd back"></span>' : `<span class="cd ${c % 4 === 1 || c % 4 === 2 ? 'red' : ''}">${RANKS[Math.floor(c / 4)]}<i>${SUITS[c % 4]}</i></span>`;
const BJ = { bet: 200, deck: [], p: [], d: [], phase: 'bet', msg: '' };
BJ.val = (cs) => { let t = 0, a = 0; for (const c of cs){ const r = Math.floor(c / 4); const v = r === 0 ? 11 : Math.min(10, r + 1); t += v; if (r === 0) a++; } while (t > 21 && a){ t -= 10; a--; } return t; };
BJ.draw = () => { if (BJ.deck.length < 15){ BJ.deck = []; for (let d = 0; d < 4; d++) for (let c = 0; c < 52; c++) BJ.deck.push(c); for (let i = BJ.deck.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [BJ.deck[i], BJ.deck[j]] = [BJ.deck[j], BJ.deck[i]]; } } return BJ.deck.pop(); };
BJ.render = () => {
  const hideD = BJ.phase === 'play';
  cgShow(`<div class="cg-card"><div class="cg-top"><h3>Blackjack</h3><button class="cg-x" onclick="cgClose()">×</button></div>
  <div class="cg-row"><b>Dealer</b> ${BJ.d.map((c, i) => cardHtml(c, hideD && i === 1)).join('')} <em>${BJ.d.length ? (hideD ? '' : BJ.val(BJ.d)) : ''}</em></div>
  <div class="cg-row"><b>Du</b> ${BJ.p.map(c => cardHtml(c)).join('')} <em>${BJ.p.length ? BJ.val(BJ.p) : ''}</em></div>
  <p class="cg-msg">${BJ.msg}</p><p class="cg-bank">Kontanter: ${kr(STORY.money)} · Innsats: ${kr(BJ.bet)}</p>
  <div class="cg-btns">${BJ.phase === 'play' ? `<button onclick="BJ.hit()">Trekk</button><button onclick="BJ.stand()">Stå</button>${BJ.p.length === 2 && STORY.money >= BJ.bet ? '<button onclick="BJ.dbl()">Doble</button>' : ''}`
    : `<button onclick="BJ.chg(-100)">− 100</button><button onclick="BJ.chg(100)">+ 100</button><button class="pri" onclick="BJ.deal()">Del ut</button>`}</div>
  <p class="cg-rule">Dealeren står på 17. Blackjack betaler 3:2.</p></div>`);
};
BJ.open = () => { BJ.phase = 'bet'; BJ.p = []; BJ.d = []; BJ.msg = 'Velg innsats og del ut.'; BJ.render(); };
BJ.chg = (d) => { BJ.bet = Math.max(100, Math.min(5000, BJ.bet + d)); BJ.render(); };
BJ.deal = () => { if (STORY.money < BJ.bet){ BJ.msg = 'Du har ikke nok penger.'; return BJ.render(); } STORY.money -= BJ.bet; BJ.stake = BJ.bet; BJ.p = [BJ.draw(), BJ.draw()]; BJ.d = [BJ.draw(), BJ.draw()]; BJ.phase = 'play'; BJ.msg = '';
  if (BJ.val(BJ.p) === 21){ BJ.phase = 'bet'; if (BJ.val(BJ.d) === 21){ STORY.money += BJ.stake; BJ.msg = 'Begge har blackjack. Uavgjort.'; } else { STORY.money += Math.round(BJ.stake * 2.5); BJ.msg = 'Blackjack! Du vinner ' + kr(Math.round(BJ.stake * 1.5)) + '.'; } } UI.sync(); BJ.render(); };
BJ.hit = () => { BJ.p.push(BJ.draw()); if (BJ.val(BJ.p) > 21){ BJ.phase = 'bet'; BJ.msg = 'Over 21. Du taper ' + kr(BJ.stake) + '.'; } BJ.render(); };
BJ.dbl = () => { STORY.money -= BJ.stake; BJ.stake *= 2; BJ.p.push(BJ.draw()); if (BJ.val(BJ.p) > 21){ BJ.phase = 'bet'; BJ.msg = 'Over 21. Du taper ' + kr(BJ.stake) + '.'; BJ.render(); } else BJ.stand(); };
BJ.stand = () => { while (BJ.val(BJ.d) < 17) BJ.d.push(BJ.draw()); const p = BJ.val(BJ.p), d = BJ.val(BJ.d); BJ.phase = 'bet';
  if (d > 21 || p > d){ STORY.money += BJ.stake * 2; BJ.msg = 'Du vinner ' + kr(BJ.stake) + '!'; } else if (p === d){ STORY.money += BJ.stake; BJ.msg = 'Uavgjort. Du får innsatsen tilbake.'; } else BJ.msg = 'Dealeren vinner. Du taper ' + kr(BJ.stake) + '.'; UI.sync(); BJ.render(); };

const ROUL = { bet: 200, pick: 'red', spin: 0.3, last: null, msg: '' };
ROUL.render = () => {
  const opts = [['red', 'Rød'], ['black', 'Svart'], ['even', 'Partall'], ['odd', 'Oddetall'], ['low', '1–18'], ['high', '19–36'], ['zero', '0 (×36)'], ['num', 'Tall: ' + (ROUL.num || 7) + ' (×36)']];
  cgShow(`<div class="cg-card"><div class="cg-top"><h3>Rulett</h3><button class="cg-x" onclick="cgClose()">×</button></div>
  <div class="cg-res">${ROUL.last === null ? '–' : `<span class="ball ${ROUL.last === 0 ? 'g' : ROUL_RED.has(ROUL.last) ? 'r' : 'b'}">${ROUL.last}</span>`}</div>
  <div class="cg-opts">${opts.map(([k, t]) => `<button class="${ROUL.pick === k ? 'on' : ''}" onclick="ROUL.pick='${k}';ROUL.render()">${t}</button>`).join('')}</div>
  ${ROUL.pick === 'num' ? `<div class="cg-btns"><button onclick="ROUL.num=Math.max(1,(ROUL.num||7)-1);ROUL.render()">−</button><button onclick="ROUL.num=Math.min(36,(ROUL.num||7)+1);ROUL.render()">+</button></div>` : ''}
  <p class="cg-msg">${ROUL.msg}</p><p class="cg-bank">Kontanter: ${kr(STORY.money)} · Innsats: ${kr(ROUL.bet)}</p>
  <div class="cg-btns"><button onclick="ROUL.bet=Math.max(100,ROUL.bet-100);ROUL.render()">− 100</button><button onclick="ROUL.bet=Math.min(5000,ROUL.bet+100);ROUL.render()">+ 100</button><button class="pri" ${ROUL.busy ? 'disabled' : ''} onclick="ROUL.go()">Spinn</button></div></div>`);
};
ROUL.open = () => { ROUL.msg = 'Velg hva du vil satse på.'; ROUL.render(); };
ROUL.go = () => { if (ROUL.busy) return; if (STORY.money < ROUL.bet){ ROUL.msg = 'Du har ikke nok penger.'; return ROUL.render(); } STORY.money -= ROUL.bet; ROUL.busy = true; ROUL.spin = 9; ROUL.msg = 'Kulen ruller …'; ROUL.render();
  setTimeout(() => { const n = Math.floor(Math.random() * 37), red = ROUL_RED.has(n); let m = 0; const p = ROUL.pick;
    if (p === 'red' && red || p === 'black' && n && !red || p === 'even' && n && n % 2 === 0 || p === 'odd' && n % 2 === 1 || p === 'low' && n >= 1 && n <= 18 || p === 'high' && n >= 19) m = 2; if (p === 'zero' && n === 0 || p === 'num' && n === (ROUL.num || 7)) m = 36;
    STORY.money += ROUL.bet * m; ROUL.last = n; ROUL.busy = false; ROUL.spin = 0.3; ROUL.msg = m ? 'Du vinner ' + kr(ROUL.bet * (m - 1)) + '!' : 'Huset vinner denne gangen.'; UI.sync(); if (CG.open) ROUL.render(); }, 2200); };
