'use strict';
/* ====================== LANDEMERKER: Kristiansand domkirke, bygget for hånd ======================
   Nygotisk korskirke (1885, Henrik Thrap-Meyer): 60 m lang, 39 m bred, ett tårn på 70 m mot Torvet i øst,
   korsarmer nær koret i vest, lys pusset fasade, skifertak og slankt kobberspir med fire småspir rundt foten. */
const DOM = { parts: [] };
function isDomPart(b){ if (b.t === 'cathedral') return true; if (b.h > 20) return false; const p = b.r[0]; let cx = 0, cz = 0; for (const q of b.r){ cx += q[0]; cz += q[1]; } cx /= b.r.length; cz /= b.r.length; return cx > -168 && cx < -106 && cz > -3 && cz < 39 && /church|cathedral|religious|yes|chapel/.test(b.t) && (b.n || '').toLowerCase().indexOf('menighetshus') < 0; }

function cathTextures(){
  const plaster = '#dcd8cf', shade = '#c9c4b9', glass = '#2b3644', lead = '#55606c';
  const lancet = (g, x, y, w, h) => { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w * 0.55); g.quadraticCurveTo(x, y, x + w / 2, y - w * 0.15); g.quadraticCurveTo(x + w, y, x + w, y + w * 0.55); g.lineTo(x + w, y + h); g.closePath(); };
  const win = (g, x, y, w, h) => { g.fillStyle = '#b7b1a5'; lancet(g, x - 6, y - 6, w + 12, h + 6); g.fill(); g.fillStyle = glass; lancet(g, x, y, w, h); g.fill();
    g.strokeStyle = lead; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2, y + w * 0.5); g.lineTo(x + w / 2, y + h); g.stroke();
    for (let yy = y + w * 0.9; yy < y + h; yy += 26){ g.beginPath(); g.moveTo(x + 2, yy); g.lineTo(x + w - 2, yy); g.stroke(); }
    g.beginPath(); g.arc(x + w / 2, y + w * 0.32, w * 0.2, 0, 7); g.stroke(); };
  // skipsvegg: ett fag (5 m) × 13 m
  const c = cnv(256, 640), g = c.getContext('2d'); g.fillStyle = plaster; g.fillRect(0, 0, 256, 640);
  g.fillStyle = shade; g.fillRect(0, 0, 18, 640); g.fillRect(238, 0, 18, 640);
  g.fillStyle = '#e7e3db'; g.fillRect(0, 128, 256, 10); g.fillRect(0, 560, 256, 12);
  win(g, 78, 170, 100, 360);
  g.fillStyle = '#9d988d'; g.fillRect(0, 600, 256, 40);
  // tårnflate: 8,5 m × 44 m
  const t = cnv(256, 1280), h = t.getContext('2d'); h.fillStyle = plaster; h.fillRect(0, 0, 256, 1280);
  h.fillStyle = shade; h.fillRect(0, 0, 22, 1280); h.fillRect(234, 0, 22, 1280);
  h.fillStyle = '#e9e5dd'; for (const y of [40, 300, 560, 900, 1150]) h.fillRect(0, y, 256, 12);
  // portal nederst
  h.fillStyle = '#b2ab9e'; lancet(h, 70, 1060, 116, 220); h.fill(); h.fillStyle = '#3a2a20'; lancet(h, 84, 1080, 88, 200); h.fill();
  h.strokeStyle = '#2a1d15'; h.lineWidth = 3; h.beginPath(); h.moveTo(128, 1110); h.lineTo(128, 1280); h.stroke();
  win(h, 92, 640, 72, 230);                      // stort vindu
  h.fillStyle = '#f2efe6'; h.beginPath(); h.arc(128, 470, 52, 0, 7); h.fill(); h.strokeStyle = '#2a2a2a'; h.lineWidth = 5; h.stroke();   // urskive
  h.lineWidth = 4; h.beginPath(); h.moveTo(128, 470); h.lineTo(128, 432); h.moveTo(128, 470); h.lineTo(154, 482); h.stroke();
  for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; h.fillStyle = '#2a2a2a'; h.fillRect(128 + Math.cos(a) * 42 - 2, 470 + Math.sin(a) * 42 - 2, 4, 4); }
  for (const x of [62, 140]){ h.fillStyle = '#b2ab9e'; lancet(h, x - 5, 75, 64, 210); h.fill(); h.fillStyle = '#20252b'; lancet(h, x, 80, 54, 200); h.fill(); h.strokeStyle = '#59606a'; h.lineWidth = 3; for (let y = 120; y < 280; y += 16){ h.beginPath(); h.moveTo(x + 3, y); h.lineTo(x + 51, y); h.stroke(); } }   // klokkestue
  // gavl med rosevindu
  const r = cnv(512, 512), q = r.getContext('2d'); q.fillStyle = plaster; q.fillRect(0, 0, 512, 512);
  q.fillStyle = '#b7b1a5'; q.beginPath(); q.arc(256, 300, 92, 0, 7); q.fill(); q.fillStyle = glass; q.beginPath(); q.arc(256, 300, 80, 0, 7); q.fill();
  q.strokeStyle = '#b7b1a5'; q.lineWidth = 7; for (let i = 0; i < 8; i++){ const a = i / 8 * Math.PI * 2; q.beginPath(); q.moveTo(256, 300); q.lineTo(256 + Math.cos(a) * 80, 300 + Math.sin(a) * 80); q.stroke(); }
  q.beginPath(); q.arc(256, 300, 30, 0, 7); q.stroke();
  win(q, 120, 410, 50, 90); win(q, 342, 410, 50, 90);
  const T = k => { const x = tex(k); x.wrapS = THREE.RepeatWrapping; x.wrapT = THREE.ClampToEdgeWrapping; return x; };
  return { wall: T(c), tower: T(t), gable: T(r) };
}

function buildCathedral(){   // kodemodellen: reserve hvis Blender-modellen ikke laster
  if (!DOM.parts.length) return null; const grp = new THREE.Group();
  // akse og tårn fra OSM-delene
  let sx = 0, sz = 0, n = 0; const pts = []; for (const b of DOM.parts) for (const p of b.r){ pts.push(p); sx += p[0]; sz += p[1]; n++; }
  const mx = sx / n, mz = sz / n; let cxx = 0, cxz = 0, czz = 0; for (const p of pts){ const dx = p[0] - mx, dz = p[1] - mz; cxx += dx * dx; cxz += dx * dz; czz += dz * dz; }
  const ang = 0.5 * Math.atan2(2 * cxz, cxx - czz); let ax = Math.cos(ang), az = Math.sin(ang);
  const tw = DOM.parts.reduce((a, b) => (b.h > a.h ? b : a)); let tx = 0, tz = 0; for (const p of tw.r){ tx += p[0]; tz += p[1]; } tx /= tw.r.length; tz /= tw.r.length;
  if ((tx - mx) * ax + (tz - mz) * az < 0){ ax = -ax; az = -az; }        // +u peker mot tårnet (øst, Torvet)
  const vx = -az, vz = ax;
  let umin = 1e9, umax = -1e9; for (const p of pts){ const u = (p[0] - tx) * ax + (p[1] - tz) * az; umin = Math.min(umin, u); umax = Math.max(umax, u); }
  const Wp = (u, v, y) => [tx + ax * u + vx * v, y, tz + az * u + vz * v];
  const TXS = cathTextures(), G0 = GROUND;
  const wallG = new GB(), towG = new GB(), gabG = new GB(), roofG = new GB(), cuG = new GB(), stoneG = new GB(), goldG = new GB();
  const C1 = WHITE, ROOF = lin('#3f444b'), CU = lin('#5f9c82'), STONE = lin('#d3cec4');
  // vegg mellom (u0,v0)→(u1,v1), normalen peker til høyre for retningen
  const wall = (gb, u0, v0, u1, v1, y0, y1, uS, vS, col = C1, uOff = 0) => { const a = Wp(u0, v0, 0), b = Wp(u1, v1, 0), L = Math.hypot(b[0] - a[0], b[2] - a[2]); const nx = (b[2] - a[2]) / L, nz = -(b[0] - a[0]) / L;
    const q0 = gb.vert(a[0], y0, a[2], nx, 0, nz, uOff, 1 - (y0 - G0) / vS, col), q1 = gb.vert(b[0], y0, b[2], nx, 0, nz, uOff + L / uS, 1 - (y0 - G0) / vS, col), q2 = gb.vert(b[0], y1, b[2], nx, 0, nz, uOff + L / uS, 1 - (y1 - G0) / vS, col), q3 = gb.vert(a[0], y1, a[2], nx, 0, nz, uOff, 1 - (y1 - G0) / vS, col); gb.quad(q0, q3, q2, q1); };
  const box = (gb, u0, u1, v0, v1, y0, y1, col, uS = 4, vS = 4) => { wall(gb, u0, v0, u1, v0, y0, y1, uS, vS, col); wall(gb, u1, v0, u1, v1, y0, y1, uS, vS, col); wall(gb, u1, v1, u0, v1, y0, y1, uS, vS, col); wall(gb, u0, v1, u0, v0, y0, y1, uS, vS, col);
    const p = [Wp(u0, v0, y1), Wp(u1, v0, y1), Wp(u1, v1, y1), Wp(u0, v1, y1)].map(q => gb.vert(q[0], q[1], q[2], 0, 1, 0, 0, 0, col)); gb.quad(p[0], p[3], p[2], p[1]); };
  const tri = (gb, A, B, Cc, col, uv) => { const e1 = new THREE.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), e2 = new THREE.Vector3(Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]), nn = e1.cross(e2).normalize();
    const a = gb.vert(...A, nn.x, nn.y, nn.z, ...(uv ? uv[0] : [0, 0]), col), b = gb.vert(...B, nn.x, nn.y, nn.z, ...(uv ? uv[1] : [1, 0]), col), c = gb.vert(...Cc, nn.x, nn.y, nn.z, ...(uv ? uv[2] : [0.5, 1]), col); gb.tri(a, b, c); };
  const pyramid = (gb, cu, cv, half, y0, y1, col, sides = 4) => { const top = Wp(cu, cv, y1); for (let i = 0; i < sides; i++){ const a0 = (i + 0.5) / sides * Math.PI * 2, a1 = (i + 1.5) / sides * Math.PI * 2, r = half / Math.cos(Math.PI / sides);
    tri(gb, Wp(cu + Math.cos(a1) * r, cv + Math.sin(a1) * r, y0), Wp(cu + Math.cos(a0) * r, cv + Math.sin(a0) * r, y0), top, col); } };
  // satteltak langs u (ridge langs u) eller langs v
  const roofAlong = (u0, u1, hw, eave, ridge, gableEnds) => { const o = 0.6;
    for (const s of [1, -1]){ const A = Wp(u0 - o * 0, s * (hw + o), eave - 0.3), B = Wp(u1, s * (hw + o), eave - 0.3), Cc = Wp(u1, 0, ridge), D = Wp(u0, 0, ridge); if (s > 0){ tri(roofG, A, Cc, B, ROOF); tri(roofG, A, D, Cc, ROOF); } else { tri(roofG, A, B, Cc, ROOF); tri(roofG, A, Cc, D, ROOF); } }
    for (const [u, dir] of gableEnds){ const A = Wp(u, dir * hw, eave), B = Wp(u, -dir * hw, eave), Cc = Wp(u, 0, ridge); tri(gabG, A, B, Cc, C1, [[0, 0.02], [1, 0.02], [0.5, 0.98]]); } };
  const roofAcross = (uc, hu, v0, v1, eave, ridge) => { const o = 0.6;
    for (const s of [1, -1]){ const A = Wp(uc + s * (hu + o), v0, eave - 0.3), B = Wp(uc + s * (hu + o), v1, eave - 0.3), Cc = Wp(uc, v1, ridge), D = Wp(uc, v0, ridge); if (s < 0){ tri(roofG, A, Cc, B, ROOF); tri(roofG, A, D, Cc, ROOF); } else { tri(roofG, A, B, Cc, ROOF); tri(roofG, A, Cc, D, ROOF); } }
    for (const [v, dir] of [[v0, -1], [v1, 1]]){ const A = Wp(uc - dir * hu, v, eave), B = Wp(uc + dir * hu, v, eave), Cc = Wp(uc, v, ridge); tri(gabG, A, B, Cc, C1, [[0, 0.02], [1, 0.02], [0.5, 0.98]]); } };

  const T = 4.3, uTW = -T;                          // tårnets vestside
  const uW = umin, choirL = 9, trL = 14, uTr0 = uW + choirL, uTr1 = uTr0 + trL;
  const nave = 10.5, trans = 19.2, choir = 7.2, EAVE = G0 + 13, RIDGE = G0 + 26;
  // skip
  wall(wallG, uTr1, nave, uTW, nave, G0, EAVE, 5, 13); wall(wallG, uTW, -nave, uTr1, -nave, G0, EAVE, 5, 13);
  roofAlong(uTr1, uTW, nave, EAVE, RIDGE, []);
  // korsarmer
  wall(wallG, uTr0, trans, uTr1, trans, G0, EAVE, 5, 13); wall(wallG, uTr1, -trans, uTr0, -trans, G0, EAVE, 5, 13);
  wall(wallG, uTr1, trans, uTr1, nave, G0, EAVE, 5, 13); wall(wallG, uTr1, -nave, uTr1, -trans, G0, EAVE, 5, 13);
  wall(wallG, uTr0, nave, uTr0, trans, G0, EAVE, 5, 13); wall(wallG, uTr0, -trans, uTr0, -nave, G0, EAVE, 5, 13);
  roofAcross((uTr0 + uTr1) / 2, trL / 2, -trans, trans, EAVE, RIDGE);
  roofAlong(uTr0, uTr1, nave, EAVE, RIDGE, []);
  // kor med tresidig avslutning
  const cE = G0 + 11.5, cR = G0 + 21, uA = uW + 3.2;
  wall(wallG, uA, choir, uTr0, choir, G0, cE, 5, 13); wall(wallG, uTr0, -choir, uA, -choir, G0, cE, 5, 13);
  wall(wallG, uA, -choir, uW, -choir * 0.45, G0, cE, 5, 13); wall(wallG, uW, -choir * 0.45, uW, choir * 0.45, G0, cE, 5, 13); wall(wallG, uW, choir * 0.45, uA, choir, G0, cE, 5, 13);
  roofAlong(uA, uTr0, choir, cE, cR, []);
  { const apex = Wp(uA, 0, cR); const ring = [[uA, choir], [uW, choir * 0.45], [uW, -choir * 0.45], [uA, -choir]]; for (let i = 0; i < 3; i++){ const p = ring[i], q = ring[i + 1]; tri(roofG, Wp(q[0] - 0.4, q[1] * 1.06, cE - 0.3), Wp(p[0] - 0.4, p[1] * 1.06, cE - 0.3), apex, ROOF); } }
  // strebepilarer langs skip og kor
  for (let u = uTr1 + 5; u < uTW - 1; u += 5) for (const s of [1, -1]){ box(stoneG, u - 0.5, u + 0.5, s > 0 ? nave : -nave - 1.1, s > 0 ? nave + 1.1 : -nave, G0, EAVE - 2.5, STONE); pyramid(stoneG, u, s * (nave + 0.55), 0.6, EAVE - 2.5, EAVE + 0.4, STONE); }
  for (const [u, v] of [[uTr0, trans], [uTr1, trans], [uTr0, -trans], [uTr1, -trans]]){ box(stoneG, u - 0.7, u + 0.7, v - 0.7, v + 0.7, G0, EAVE + 1.5, STONE); pyramid(stoneG, u, v, 0.75, EAVE + 1.5, EAVE + 5, CU); }
  // tårn: kropp med hjørnepilarer, spir med fire småspir
  const TOP = G0 + 44, SP = G0 + 68;
  wall(towG, -T, T, T, T, G0, TOP, 8.6, 44); wall(towG, T, T, T, -T, G0, TOP, 8.6, 44); wall(towG, T, -T, -T, -T, G0, TOP, 8.6, 44); wall(towG, -T, -T, -T, T, G0, TOP, 8.6, 44);
  for (const [cu, cv] of [[T, T], [T, -T], [-T, T], [-T, -T]]){ box(stoneG, cu - 0.75, cu + 0.75, cv - 0.75, cv + 0.75, G0, TOP + 0.6, STONE); box(stoneG, cu - 0.55, cu + 0.55, cv - 0.55, cv + 0.55, TOP + 0.6, TOP + 2.2, STONE); pyramid(cuG, cu, cv, 0.65, TOP + 2.2, TOP + 8.5, CU); }
  box(stoneG, -T - 0.35, T + 0.35, -T - 0.35, T + 0.35, TOP - 0.2, TOP + 0.9, STONE);
  pyramid(cuG, 0, 0, T * 0.82, TOP + 0.9, SP, CU, 8);
  // spirgavler (små trekanter ved spirfoten)
  for (const [du, dv] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const pu = du * T * 0.82, pv = dv * T * 0.82, side = [dv, -du]; const A = Wp(pu + side[0] * 1.8, pv + side[1] * 1.8, TOP + 0.9), B = Wp(pu - side[0] * 1.8, pv - side[1] * 1.8, TOP + 0.9), Cc = Wp(pu, pv, TOP + 5.5); tri(cuG, A, Cc, B, CU); tri(cuG, B, Cc, A, CU); }
  // kors og kule
  { const c = Wp(0, 0, SP); const s = 0.16; for (const [y0, y1, w] of [[SP, SP + 3.4, s], [SP + 2.1, SP + 2.45, 1.0]]){ const p = [Wp(-w, -s, y0), Wp(w, -s, y0), Wp(w, s, y0), Wp(-w, s, y0)]; box(goldG, -w, w, -s, s, y0, y1, lin('#c9a227')); } }
  // våpenhus foran tårnet mot Torvet
  box(wallG, T, T + 2.2, -2.6, 2.6, G0, G0 + 6.5, C1, 30, 30); roofAlong(T, T + 2.4, 2.6, G0 + 6.5, G0 + 9.2, [[T + 2.4, 1]]);

  const M = (map, o = {}) => new THREE.MeshLambertMaterial(Object.assign({ map, vertexColors: true, side: THREE.DoubleSide }, o));
  const meshes = [[wallG, M(TXS.wall)], [towG, M(TXS.tower)], [gabG, M(TXS.gable)], [roofG, M(TX.tile, { color: 0xffffff })], [cuG, M(null)], [stoneG, M(null)], [goldG, new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 80, vertexColors: true })]];
  for (const [g, m] of meshes){ const me = new THREE.Mesh(g.build(), m); me.castShadow = me.receiveShadow = true; grp.add(me); }
  DOM.center = Wp((uW + T) / 2, 0, 0); DOM.tower = Wp(0, 0, 0); return grp;
}

/* ====================== LANDEMERKER MODELLERT I BLENDER (assets/landmarks/*.glb, se tools/blender/) ======================
   Modellene er laget i spillets koordinater og plasseres i (0, GROUND, 0). OSM-blokkene på samme sted tegnes ikke,
   men brukes fortsatt til kollisjon. Mangler eller feiler modellen, vises en enkel blokk i stedet. */
const LM = { list: [
  // Kunstsilo: omriss fra OSM way 109879084. Det mangler i city.json fordi bygget har bygningsdeler, og legges derfor til her (bare i minnet).
  { id: 'kunstsilo', h: 37.5, push: true, outline: [[-6.15, 864.04], [4.91, 916.96], [15.16, 914.85], [24.76, 912.87], [21.53, 897.4], [37.88, 894.02], [28.23, 847.89], [12.44, 851.14], [14.25, 859.82]] },
  // Christiansholm festning: omrisset (OSM way 172698773) finnes i city.json og brukes til kollisjon. Den ytre muren (way 172698770) får tynne kollisjonsbiter med åpning ved porten.
  { id: 'christiansholm', h: 7.6, outline: [[401.26, 233.31], [401.67, 228.56], [400.91, 223.8], [398.79, 219.49], [395.74, 215.73], [391.74, 212.97], [387.22, 211.42], [382.46, 211.09], [377.52, 211.97], [375.94, 207.22], [370.53, 208.98], [373.41, 213.85], [369.65, 217.06], [366.89, 220.82], [365.25, 225.35], [364.83, 230.33], [365.72, 234.86], [367.65, 239.17], [370.83, 242.93], [374.7, 245.58], [379.17, 247.24], [384.04, 247.69], [388.8, 246.8], [393.15, 244.81], [396.79, 241.83], [399.61, 237.84]],
    wall: { gate: [354, 225], pts: [[361.25, 208.85], [361.67, 216.32], [348.28, 230.45], [355.61, 251.66], [375.86, 255.72], [391.82, 277.64], [422.31, 270.66], [429.99, 249.38], [415.52, 244.97], [402.63, 226.72], [400.07, 220.4], [396.38, 215.3], [391.89, 212.56], [387.95, 211.0], [390.87, 199.1], [381.94, 201.86], [361.25, 208.85]] } },
  // Kilden: omrisset (OSM way 273362400) finnes i city.json og brukes til kollisjon.
  // Domkirken: OSM-delene (t === 'cathedral') brukes til kollisjon via isDomPart, og kodemodellen er reserve.
  { id: 'domkirken', dom: true, h: 19, outline: [] },
  // Rådhuset (Kaurin, 1864) og stasjonen (Paul Due, 1895): omrissene fra OSM i city.json brukes til kollisjon. Se tools/blender/teglbygg.py.
  { id: 'raadhus', h: 13.3, outline: [[-10.6, -54.2], [9.1, -35.3], [17.6, -44.0], [17.9, -43.8], [19.3, -45.3], [-0.7, -64.4]] },
  { id: 'stasjon', h: 14.4, outline: [[-506.1, 68.3], [-513.3, 68.6], [-513.3, 69.1], [-521.4, 69.3], [-521.4, 68.8], [-530.9, 69.0], [-530.9, 69.6], [-539.0, 69.8], [-539.0, 69.1], [-546.3, 69.3], [-546.0, 81.1], [-538.7, 80.8], [-538.7, 80.3], [-530.6, 80.1], [-530.6, 80.7], [-521.1, 80.5], [-521.1, 79.8], [-513.1, 79.6], [-513.0, 80.3], [-505.8, 80.1], [-505.8, 79.5], [-504.5, 79.4], [-487.6, 79.1], [-485.3, 76.6], [-485.3, 75.4], [-483.9, 75.0], [-482.7, 73.9], [-481.5, 73.9], [-481.6, 69.4], [-482.9, 69.4], [-485.0, 68.2], [-487.2, 68.6], [-506.1, 69.0]] },
  { id: 'kilden', h: 26.8, outline: [[20.8, 739.41], [-41.86, 752.71], [-44.3, 753.23], [-24.91, 843.79], [44.36, 829.19], [26.44, 745.27]] }
], groups: {}, night: [] };
function lmWallBits(l){ // tynne firkanter langs muren (0,9 m tykke), med 4,4 m åpning ved porten
  const out = [], w = l.wall, g = w.gate, add = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.5) return; const nx = -(z1 - z0) / L * 0.45, nz = (x1 - x0) / L * 0.45; out.push([[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]]); };
  for (let i = 0; i < w.pts.length - 1; i++){ const [ax, az] = w.pts[i], [bx, bz] = w.pts[i + 1], L = Math.hypot(bx - ax, bz - az), t = Math.max(0, Math.min(1, ((g[0] - ax) * (bx - ax) + (g[1] - az) * (bz - az)) / (L * L)));
    if (Math.hypot(ax + (bx - ax) * t - g[0], az + (bz - az) * t - g[1]) < 3){ const t0 = Math.max(0, t - 2.2 / L), t1 = Math.min(1, t + 2.2 / L); add(ax, az, ax + (bx - ax) * t0, az + (bz - az) * t0); add(ax + (bx - ax) * t1, az + (bz - az) * t1, bx, bz); }
    else add(ax, az, bx, bz); }
  return out; }
// toalettbygg uten høyde i OSM fikk standardhøyden for 3 etasjer (10,8 m) i city.json. Rettet i tools/city.py; her rettes det i minnet til 1 etasje.
for (const b of C.bld) if (b.t === 'toilets' && !b.L && b.h === 10.8) b.h = 4.4;
for (const l of LM.list){ if (l.push) C.bld.push({ r: l.outline, h: l.h, t: 'civic', lm: l.id }); if (l.wall) for (const r of lmWallBits(l)) C.bld.push({ r, h: 1, t: 'wall', lm: l.id }); }
function isLmPart(b){ if (b.lm) return true; let cx = 0, cz = 0; for (const q of b.r){ cx += q[0]; cz += q[1]; } cx /= b.r.length; cz /= b.r.length;
  return LM.list.some(l => !l.dom && pip(cx, cz, l.outline)); }
function lmFallback(l){ const s = new THREE.Shape(l.outline.map(([x, z]) => new THREE.Vector2(x, -z)));
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: l.h, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: lin('#dcd8cf') }));
  m.position.y = GROUND; m.castShadow = m.receiveShadow = G.gfx !== 'low'; return m; }
// materialer etter navn fra Blender: eik får bordtekstur laget i kode, glass lyser varmt om kvelden
function oakTex(){ if (TX.oak) return TX.oak; const c = cnv(512, 256), g = c.getContext('2d');
  for (let k = 0; k < 16; k++){ const t = R(); g.fillStyle = `rgb(${168 + t * 34},${118 + t * 26},${76 + t * 18})`; g.fillRect(k * 32, 0, 32, 256);
    for (let i = 0; i < 26; i++){ g.fillStyle = `rgba(90,58,30,${0.05 + R() * 0.08})`; g.fillRect(k * 32 + R() * 30, 0, 1 + R() * 1.5, 256); }
    g.fillStyle = 'rgba(60,38,20,.55)'; g.fillRect(k * 32, 0, 1.5, 256); const j = R() * 256; g.fillRect(k * 32, j, 32, 1.2); }
  noise(g, 512, 256, 3000, 90, 160, 0.06); return (TX.oak = tex(c)); }
function brickTex(){ if (TX.gbrick) return TX.gbrick; const c = cnv(256, 256), g = c.getContext('2d');   // 1 × 1 m grå tegl
  g.fillStyle = '#a3a49f'; g.fillRect(0, 0, 256, 256); const rows = 13, h = 256 / rows;
  for (let r = 0; r < rows; r++) for (let k = -1; k < 5; k++){ const x = k * 64 + (r % 2) * 32, t = R(); g.fillStyle = `rgb(${104 + t * 30},${106 + t * 28},${103 + t * 26})`; g.fillRect(x + 2, r * h + 2, 60, h - 3); }
  noise(g, 256, 256, 2500, 60, 170, 0.08); const t = tex(c); t.repeat.set(1, 1); return (TX.gbrick = t); }
function slateTex(){ if (TX.slate) return TX.slate; const c = cnv(256, 256), g = c.getContext('2d');   // 2 × 2 m skifer i rader
  g.fillStyle = '#2f3338'; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 10; r++) for (let k = -1; k < 9; k++){ const t = R(); g.fillStyle = `rgb(${66 + t * 22},${72 + t * 22},${80 + t * 22})`; g.fillRect(k * 32 + (r % 2) * 16 + 1, r * 25.6 + 1, 30, 23); }
  noise(g, 256, 256, 2000, 40, 120, 0.08); const t = tex(c); t.repeat.set(0.5, 0.5); return (TX.slate = t); }
/* PBR-teksturer fra Blender (Poly Haven, CC0, se docs/CREDITS.md): Phong med normalkart på middels og høy grafikk, bare farge på lav */
const LM_SHINE = { eik: 12, svartmetall: 40, tegl: 6, skifer: 30, kobber: 18, stein: 8, puss: 6 };
function lmPbr(src, n){ const k = (n.match(/^[a-zæøå]+/) || [''])[0], lo = G.gfx === 'low';
  src.map.anisotropy = lo ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const o = { map: src.map, side: k === 'eik' ? THREE.DoubleSide : THREE.FrontSide };
  if (lo){ if (src.normalMap) src.normalMap.dispose(); return new THREE.MeshLambertMaterial(o); }
  if (src.normalMap){ o.normalMap = src.normalMap; o.normalScale = new THREE.Vector2(1, -1); }   // glTF-normalkart har grønn opp, three r128 med flipY=false trenger -1
  return new THREE.MeshPhongMaterial(Object.assign(o, { shininess: LM_SHINE[k] || 10, specular: new THREE.Color(k === 'svartmetall' || k === 'skifer' ? 0x333333 : 0x1a1a1a) })); }
function lmMaterial(src){ const n = src.name || '';
  if (src.map) return lmPbr(src, n);
  if (/^tegl/.test(n)) return new THREE.MeshLambertMaterial({ map: brickTex() });
  if (/^skifer/.test(n)) return new THREE.MeshLambertMaterial({ map: slateTex() });
  if (/^eik/.test(n)) return new THREE.MeshLambertMaterial({ map: oakTex(), side: THREE.DoubleSide });
  if (/^glass/.test(n)){ const m = new THREE.MeshLambertMaterial({ color: src.color, emissive: 0x000000 }); m.userData.glow = lin('#ffcf8a'); LM.night.push(m); return m; }
  return new THREE.MeshLambertMaterial({ color: src.color }); }
{ const _st = setTime; setTime = function(h){ _st(h); const n = G.night || 0, e = n > 0.2 ? Math.min(1, (n - 0.2) * 2) : 0;   // samme kurve som vinduene i byen
    for (const m of LM.night) m.emissive.copy(m.userData.glow).multiplyScalar(e * 0.55); }; }
function buildLandmarks(){
  if (REGION !== 'by') return;
  const data = typeof LM_DATA !== 'undefined' ? LM_DATA : {}, ld = new THREE.GLTFLoader();
  for (const l of LM.list){
    const put = o => { if (LM.groups[l.id]) scene.remove(LM.groups[l.id]); LM.groups[l.id] = o; scene.add(o); };
    put(l.dom ? (buildCathedral() || new THREE.Group()) : lmFallback(l));   // vises til modellen er klar (eller for alltid hvis den feiler)
    if (!data[l.id]) continue;
    ld.parse(avBuf(data[l.id]), '', g => { const root = g.scene; root.position.y = GROUND;
      root.traverse(o => { if (!o.isMesh) return; const src = o.material;
        o.material = lmMaterial(src);
        if (o.material.map !== src.map && src.map) src.map.dispose(); src.dispose(); o.castShadow = G.gfx !== 'low'; o.receiveShadow = true; });
      const fb = LM.groups[l.id]; put(root); if (fb) fb.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); },
      e => console.warn('[landemerke]', l.id, e));
  }
}

/* ====================== Fiskebrygga: modulhus i tre langs Gravane ======================
   Trehus i gult, rødt og oker på begge sider av Gravane, med bryggekant i tre, broer, store vinduer og uteservering.
   Husene fyller OSM-omrissene som rekker av smale saltakhus. Omrissene brukes fortsatt til kollisjon. */
const FISK = { ctr: [[-57, 554], [-94, 606], [-127, 596], [-4, 605], [-86, 651], [-112, 635]], bld: [], at: [-55, 595],
  names: ['Rekebua', 'Tante Torsk', 'Måkeskrik', 'Fiskern & Søn', 'Sjøsprøyt', 'Kaia 7', 'Gravane Grill', 'Østers & Lyst'] };
for (const b of C.bld){ if (b.h >= 13 || b.lm) continue; let cx = 0, cz = 0; for (const q of b.r){ cx += q[0]; cz += q[1]; } cx /= b.r.length; cz /= b.r.length;
  if (FISK.ctr.some(c => Math.hypot(c[0] - cx, c[1] - cz) < 5)){ b.lm = 'fiskebrygga'; FISK.bld.push(b); } }
function fiskSigns(){ const c = cnv(1024, 256), g = c.getContext('2d');
  FISK.names.forEach((n, k) => { const x = (k % 4) * 256, y = Math.floor(k / 4) * 64; g.fillStyle = ['#1f2a33', '#f3ead6', '#5a1f1a', '#16302a'][k % 4]; g.fillRect(x, y, 256, 64);
    g.strokeStyle = k % 4 === 1 ? '#5a1f1a' : '#e8d9b0'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 248, 56);
    g.fillStyle = k % 4 === 1 ? '#3a2418' : '#f4ead2'; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + 128, y + 33); });
  return tex(c); }
function buildFiskebrygga(){
  if (REGION !== 'by') return;
  if (!FISK.bld.length || !W.bmats) return;
  const rr = rngSeed(1892), wood = new GB(), roof = new GB(), trim = new GB(), deck = new GB(), glass = new GB(), sign = new GB(), umb = new GB(), furn = new GB();
  const PAINT = ['#d9a83a', '#a8382c', '#c68a3c', '#d9a83a', '#9c2f27', '#e3c98a', '#efe9dc'].map(lin), ROOFC = ['#4a3a33', '#3d3f44', '#7a3b2c'].map(lin), WHITEC = lin('#f2efe8');
  const quad = (gb, A, B, Cc, D, n, uv, col) => { const i = [A, B, Cc, D].map((p, k) => gb.vert(p[0], p[1], p[2], n[0], n[1], n[2], uv[k][0], uv[k][1], col)); gb.quad(i[0], i[1], i[2], i[3]); };
  const boxG = (gb, x0, x1, y0, y1, z0, z1, col, ax = [1, 0], bx = [0, 1], o = [0, 0]) => {   // boks i et lokalt (a, b)-system
    const P = (a, y, bb) => [o[0] + ax[0] * a + bx[0] * bb, y, o[1] + ax[1] * a + bx[1] * bb];
    const fs = [[[x1, z0], [x1, z1], [ax[0], ax[1]]], [[x0, z1], [x0, z0], [-ax[0], -ax[1]]], [[x0, z0], [x1, z0], [-bx[0], -bx[1]]], [[x1, z1], [x0, z1], [bx[0], bx[1]]]];
    for (const [p, q, n] of fs) quad(gb, P(p[0], y0, p[1]), P(q[0], y0, q[1]), P(q[0], y1, q[1]), P(p[0], y1, p[1]), [n[0], 0, n[1]], [[0, 0], [1, 0], [1, 1], [0, 1]], col);
    quad(gb, P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1), [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], col); };
  const clip = (poly, ax, s0, s1) => { let out = poly; for (const [sg, s] of [[1, s0], [-1, s1]]){ const inp = out; out = [];
      const f = p => sg * ((p[0] * ax[0] + p[1] * ax[1]) - s); for (let i = 0; i < inp.length; i++){ const a = inp[i], b = inp[(i + 1) % inp.length], fa = f(a), fb = f(b);
        if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)){ const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } } return out; };
  const waterOut = (x, z, nx, nz) => { for (const d of [3, 7, 12]) if (!onLand(x + nx * d, z + nz * d)) return true; return false; };
  let si = 0; const seats = [];
  for (const b of FISK.bld){
    // retning: kanten som gir minst omsluttende rektangel
    let best = null; for (let i = 0; i < b.r.length; i++){ const p = b.r[i], q = b.r[(i + 1) % b.r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1) continue;
      const a = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], bb = [-a[1], a[0]]; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (const r of b.r){ const u = r[0] * a[0] + r[1] * a[1], v = r[0] * bb[0] + r[1] * bb[1]; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      const area = (a1 - a0) * (b1 - b0); if (!best || area < best.area) best = { area, a, bb, a0, a1, b0, b1 }; }
    let { a, bb, a0, a1 } = best; if (best.b1 - best.b0 > a1 - a0){ const t = a; a = bb; bb = [-t[0], -t[1]]; a0 = 1e9; a1 = -1e9; for (const r of b.r){ const u = r[0] * a[0] + r[1] * a[1]; a0 = Math.min(a0, u); a1 = Math.max(a1, u); } }
    const n = Math.max(1, Math.round((a1 - a0) / (6.5 + rr() * 2))), w = (a1 - a0) / n;
    for (let k = 0; k < n; k++){
      const s0 = a0 + k * w, s1 = s0 + w, cp = clip(b.r, a, s0 + 0.05, s1 - 0.05); if (cp.length < 3) continue;
      let t0 = 1e9, t1 = -1e9; for (const p of cp){ const v = p[0] * bb[0] + p[1] * bb[1]; t0 = Math.min(t0, v); t1 = Math.max(t1, v); } if (t1 - t0 < 3) continue;
      const P = (u, y, v) => [a[0] * u + bb[0] * v, y, a[1] * u + bb[1] * v], G0 = GROUND, hw = (s1 - s0) / 2 - 0.05, uc = (s0 + s1) / 2;
      const eave = G0 + 4.6 + Math.floor(rr() * 3) * 0.9, ridge = eave + hw * (0.75 + rr() * 0.35), col = PAINT[Math.floor(rr() * PAINT.length)], rc = ROOFC[Math.floor(rr() * ROOFC.length)];
      const wall = (u0, v0, u1, v1, nx, nz, acc) => { const L = Math.hypot((u1 - u0), (v1 - v0)); quad(wood, P(u0, G0, v0), P(u1, G0, v1), P(u1, eave, v1), P(u0, eave, v0), [a[0] * nx + bb[0] * nz, 0, a[1] * nx + bb[1] * nz],
        [[acc / 5.2, 0], [(acc + L) / 5.2, 0], [(acc + L) / 5.2, (eave - G0) / 5.8], [acc / 5.2, (eave - G0) / 5.8]], col); };
      wall(s1 - 0.05, t0, s1 - 0.05, t1, 1, 0, 0); wall(s0 + 0.05, t1, s0 + 0.05, t0, -1, 0, 0);
      for (const [v, sg] of [[t0, -1], [t1, 1]]){   // gavlvegger med trekant
        const ul = sg > 0 ? uc + hw : uc - hw, ur = sg > 0 ? uc - hw : uc + hw, N = [bb[0] * sg, 0, bb[1] * sg];
        quad(wood, P(ul, G0, v), P(ur, G0, v), P(ur, eave, v), P(ul, eave, v), N, [[0, 0], [2 * hw / 5.2, 0], [2 * hw / 5.2, (eave - G0) / 5.8], [0, (eave - G0) / 5.8]], col);
        const i0 = wood.vert(...P(ul, eave, v), ...N, 0, (eave - G0) / 5.8, col), i1 = wood.vert(...P(ur, eave, v), ...N, 2 * hw / 5.2, (eave - G0) / 5.8, col), i2 = wood.vert(...P(uc, ridge, v), ...N, hw / 5.2, (ridge - G0) / 5.8, col); wood.tri(i0, i1, i2);
        for (const s of [-1, 1]){ const ue = uc + s * (hw + 0.45); quad(trim, P(uc, ridge + 0.12, v + sg * 0.06), P(ue, eave - 0.3, v + sg * 0.06), P(ue, eave - 0.55, v + sg * 0.06), P(uc, ridge - 0.13, v + sg * 0.06), N, [[0, 0], [1, 0], [1, 1], [0, 1]], WHITEC); }   // vindskier
        // mot vannet: store vinduer, skilt og uteservering
        const cx = P(uc, 0, v), out = [bb[0] * sg, bb[1] * sg];
        if (waterOut(cx[0], cx[2], out[0], out[1])){
          const gw = hw * 1.45, e = sg * 0.06; quad(glass, P(uc - sg * gw / 2, G0 + 0.35, v + e), P(uc + sg * gw / 2, G0 + 0.35, v + e), P(uc + sg * gw / 2, G0 + 2.75, v + e), P(uc - sg * gw / 2, G0 + 2.75, v + e), N, [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE);
          if (si < FISK.names.length * 2 && rr() < 0.75){ const k = si++ % FISK.names.length, su = (k % 4) / 4, sv = 1 - (Math.floor(k / 4) + 1) / 4, sw = Math.min(hw * 1.6, 5.2), e2 = sg * 0.1;
            quad(sign, P(uc - sg * sw / 2, G0 + 3.0, v + e2), P(uc + sg * sw / 2, G0 + 3.0, v + e2), P(uc + sg * sw / 2, G0 + 3.0 + sw / 4, v + e2), P(uc - sg * sw / 2, G0 + 3.0 + sw / 4, v + e2), N, [[su, sv], [su + 0.25, sv], [su + 0.25, sv + 0.25], [su, sv + 0.25]], WHITE); }
          for (const du of [-hw * 0.45, hw * 0.45]){ const p = P(uc + du, 0, v + sg * 2.6); if (walkable(p[0], p[2], 0.8)) seats.push([p[0], p[2], rr()]); }
        }
      }
      for (const s of [-1, 1]){   // takflater
        const ue = uc + s * (hw + 0.45), ye = eave - 0.42 * (ridge - eave) / hw, va = t0 - 0.5, vb = t1 + 0.5, nn = new THREE.Vector3(...P(s * (ridge - eave), 0, 0)).setY(hw).normalize();
        const sl = Math.hypot(hw + 0.45, ridge - ye); quad(roof, P(ue, ye, s > 0 ? va : vb), P(ue, ye, s > 0 ? vb : va), P(uc, ridge + 0.1, s > 0 ? vb : va), P(uc, ridge + 0.1, s > 0 ? va : vb), [nn.x, nn.y, nn.z],
          [[0, 0], [(vb - va) / 2, 0], [(vb - va) / 2, sl / 2], [0, sl / 2]], rc); }
      for (const [cu, cv] of [[s0 + 0.05, t0], [s1 - 0.05, t0], [s0 + 0.05, t1], [s1 - 0.05, t1]]) boxG(trim, cu - 0.09, cu + 0.09, G0, eave, cv - 0.09, cv + 0.09, WHITEC, a, bb);   // hjørnebord
    }
  }
  // uteservering: bord, stoler og parasoll
  const UMB = ['#f2efe8', '#a8382c', '#1f3a5a', '#2f5a3a'].map(lin), DARK = lin('#2a2622');
  for (const [x, z, t] of seats){ const G0 = GROUND, uc = UMB[Math.floor(t * 4)];
    boxG(furn, -0.45, 0.45, G0 + 0.72, G0 + 0.76, -0.45, 0.45, lin('#d8cfc0'), [1, 0], [0, 1], [x, z]); boxG(furn, -0.05, 0.05, G0, G0 + 0.72, -0.05, 0.05, DARK, [1, 0], [0, 1], [x, z]);
    for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]){ boxG(furn, -0.2, 0.2, G0 + 0.42, G0 + 0.46, -0.2, 0.2, DARK, [1, 0], [0, 1], [x + dx, z + dz]); boxG(furn, -0.03, 0.03, G0, G0 + 0.42, -0.03, 0.03, DARK, [1, 0], [0, 1], [x + dx, z + dz]); }
    boxG(furn, -0.03, 0.03, G0 + 0.76, G0 + 2.3, -0.03, 0.03, DARK, [1, 0], [0, 1], [x, z]);
    const top = umb.vert(x, G0 + 2.75, z, 0, 1, 0, 0.5, 1, uc), ring = []; for (let i = 0; i < 8; i++){ const an = i / 8 * Math.PI * 2; ring.push(umb.vert(x + Math.cos(an) * 1.35, G0 + 2.25, z + Math.sin(an) * 1.35, Math.cos(an) * 0.5, 0.86, Math.sin(an) * 0.5, i / 8, 0, uc)); }
    for (let i = 0; i < 8; i++) umb.tri(ring[(i + 1) % 8], ring[i], top); }
  // bryggekant i tre langs vannet rundt Fiskebrygga, og tregulv med rekkverk på gangbroene over Gravane
  const ringsOf = o => (o.length && typeof o[0][0] === 'number') ? [o] : o.flatMap(x => Array.isArray(x) && x.length ? ringsOf(x) : []);
  const near = (x, z) => Math.hypot(x - FISK.at[0], z - FISK.at[1]) < 70;
  for (const ring of ringsOf(C.land)) for (let i = 0; i < ring.length; i++){
    const p = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 2 || L > 80) continue; const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; if (!near(mx, mz)) continue;
    let nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L; if (onLand(mx + nx * 1.5, mz + nz * 1.5)){ nx = -nx; nz = -nz; } if (onLand(mx + nx * 1.5, mz + nz * 1.5)) continue;
    const D = 2.4, y = GROUND - 0.08, A = [p[0], y, p[1]], B = [q[0], y, q[1]], Cc = [q[0] + nx * D, y, q[1] + nz * D], Dd = [p[0] + nx * D, y, p[1] + nz * D];
    quad(deck, A, B, Cc, Dd, [0, 1, 0], [[0, 0], [L / 2, 0], [L / 2, D / 2], [0, D / 2]], WHITE);
    quad(deck, Dd, Cc, [Cc[0], y - 0.25, Cc[2]], [Dd[0], y - 0.25, Dd[2]], [nx, 0, nz], [[0, 0], [L / 2, 0], [L / 2, 0.12], [0, 0.12]], WHITE);
    for (let s = 0; s <= L; s += 3){ const x = p[0] + (q[0] - p[0]) * s / L + nx * (D - 0.2), z = p[1] + (q[1] - p[1]) * s / L + nz * (D - 0.2); boxG(furn, -0.12, 0.12, -1.5, y, -0.12, 0.12, lin('#3a2c22'), [1, 0], [0, 1], [x, z]);
      if(s>0 && s<L-.6 && s%6===0){
        const u=[nz,-nx], v=[nx,nz], at=[x,z];
        boxG(furn,-.13,.13,y,y+.24,-.13,.13,lin('#394047'),u,v,at);
        boxG(furn,-.23,.23,y+.24,y+.31,-.16,.16,lin('#737976'),u,v,at);
        boxG(furn,-.18,.18,y-.74,y-.09,.22,.42,lin('#252a2c'),u,v,at);
      }
    } }
  for (const r of C.roads){ if (!r.b || !/footway|path|cycleway|pedestrian/.test(r.k)) continue; if (!r.p.some(p => Math.hypot(p[0] - FISK.at[0], p[1] - FISK.at[1]) < 160)) continue;
    for (let i = 0; i < r.p.length - 1; i++){ const p = r.p[i], q = r.p[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.5) continue; const nx = (q[1] - p[1]) / L, nz = -(q[0] - p[0]) / L, hw = r.w / 2 + 0.3, y = GROUND + 0.06;
      quad(deck, [p[0] + nx * hw, y, p[1] + nz * hw], [p[0] - nx * hw, y, p[1] - nz * hw], [q[0] - nx * hw, y, q[1] - nz * hw], [q[0] + nx * hw, y, q[1] + nz * hw], [0, 1, 0], [[0, 0], [2 * hw / 2, 0], [2 * hw / 2, L / 2], [0, L / 2]], WHITE);
      for (const s of [1, -1]){ const ox = nx * s * hw, oz = nz * s * hw, a2 = [p[0] + ox, q[0] + ox], b2 = [p[1] + oz, q[1] + oz];
        for (const yy of [GROUND + 1.0, GROUND + 0.55]) quad(trim, [a2[0], yy, b2[0]], [a2[1], yy, b2[1]], [a2[1], yy + 0.08, b2[1]], [a2[0], yy + 0.08, b2[0]], [ox / hw, 0, oz / hw], [[0, 0], [1, 0], [1, 1], [0, 1]], WHITEC);
        for (let t = 0; t <= L; t += 1.6){ const x = p[0] + (q[0] - p[0]) * t / L + ox, z = p[1] + (q[1] - p[1]) * t / L + oz; boxG(trim, -0.05, 0.05, GROUND, GROUND + 1.08, -0.05, 0.05, WHITEC, [1, 0], [0, 1], [x, z]); } } } }
  const gm = new THREE.MeshLambertMaterial({ color: lin('#33424f'), emissive: 0x000000 }); gm.userData.glow = lin('#ffcf8a'); LM.night.push(gm);
  const stx = fiskSigns(), sm = new THREE.MeshLambertMaterial({ map: stx, emissiveMap: stx, emissive: 0x000000 }); sm.userData.glow = lin('#ffffff'); LM.night.push(sm);
  const grp = new THREE.Group(), add = (gb, m, sh = true) => { if (!gb.v) return; const me = new THREE.Mesh(gb.build(), m); me.castShadow = sh && G.gfx !== 'low'; me.receiveShadow = true; grp.add(me); };
  add(wood, W.bmats.wood); add(roof, W.bmats.tile); add(trim, new THREE.MeshLambertMaterial({ vertexColors: true })); add(furn, new THREE.MeshLambertMaterial({ vertexColors: true }));
  add(deck, new THREE.MeshLambertMaterial({ map: TX.deck, vertexColors: true }), false); add(glass, gm, false); add(sign, sm, false); add(umb, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  LM.groups.fiskebrygga = grp; scene.add(grp); FISK.seats = seats.length;
}

/* ====================== fontener og Wergeland-statuen ======================
   Plassering fra OSM (amenity=fountain og natural=water + water=fountain). Utformingen er forenklet (MÅ VERIFISERES).
   - Torvet: rundt basseng på cirka 8,5 m (way 614232292) med søyle, to skåler og stråler.
   - Otterdalsparken: tre fontener i Nupen-anlegget (Kjell Nupen) med steinkrukker og vann som renner over.
   - Wergelandsparken: Henrik Wergeland av Gustav Vigeland (1908) i bronse på granittsokkel. Plasseringen i parken MÅ VERIFISERES. */
const FONT = { list: [], statue: { x: -84, z: -37 } };
for (const p of C.poi){ if (p.k !== 'fountain' || FONT.list.some(f => Math.hypot(f.x - p.x, f.z - p.z) < 4)) continue;   // fra tools/city.py (amenity=fountain)
  const torv = Math.hypot(p.x + 71, p.z - 14.6) < 6, nupen = Math.hypot(p.x - 168, p.z - 368) < 40;
  FONT.list.push(torv ? { x: -71.0, z: 14.6, r: 4.15, type: 'torv' } : { x: p.x, z: p.z, r: nupen ? 2.6 : 1.6, type: nupen ? 'nupen' : 'liten' }); }
function buildFountains(){
  const grp = new THREE.Group(), granite = new THREE.MeshLambertMaterial({ color: lin('#9a968e') }), dark = new THREE.MeshLambertMaterial({ color: lin('#6f6b64') });
  const waterM = new THREE.MeshPhongMaterial({ color: lin('#4f8fa6'), shininess: 90, specular: 0x8fb4c4, transparent: true, opacity: 0.88 });
  const bronze = new THREE.MeshPhongMaterial({ color: lin('#3d4a3c'), shininess: 40, specular: 0x556655 });
  const dropM = new THREE.PointsMaterial({ color: 0xdff1fb, size: 0.15, transparent: true, opacity: 0.8, depthWrite: false });
  const add = (geo, m, x, y, z) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.castShadow = G.gfx !== 'low'; me.receiveShadow = true; grp.add(me); return me; };
  const G0 = GROUND;
  for (const f of FONT.list){
    const { x, z, r } = f, low = f.type === 'torv' ? -0.15 : 0.18;
    // kumme: kant i granitt og vannflate
    add(new THREE.CylinderGeometry(r + 0.35, r + 0.45, 0.5, 40, 1, true), granite, x, G0 + 0.25, z);
    add(new THREE.RingGeometry(r, r + 0.35, 40).rotateX(-Math.PI / 2), granite, x, G0 + 0.5, z);
    add(new THREE.CylinderGeometry(r, r, 0.5, 40, 1, true), dark, x, G0 + 0.25, z).material = new THREE.MeshLambertMaterial({ color: lin('#6f6b64'), side: THREE.BackSide });
    add(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), waterM, x, G0 + 0.32 + (low < 0 ? 0 : 0), z);
    const jets = [];   // [startx, starty, startz, vx, vy, vz]
    if (f.type === 'torv'){
      add(new THREE.CylinderGeometry(0.35, 0.5, 1.6, 16), granite, x, G0 + 1.1, z);
      add(new THREE.CylinderGeometry(1.5, 0.4, 0.35, 24), granite, x, G0 + 1.9, z); add(new THREE.CircleGeometry(1.4, 24).rotateX(-Math.PI / 2), waterM, x, G0 + 2.06, z);
      add(new THREE.CylinderGeometry(0.15, 0.22, 0.9, 12), granite, x, G0 + 2.5, z); add(new THREE.CylinderGeometry(0.7, 0.2, 0.22, 20), granite, x, G0 + 2.95, z);
      jets.push([x, G0 + 3.1, z, 0, 5.2, 0, 0.35]);
      for (let i = 0; i < 12; i++){ const a = i / 12 * Math.PI * 2; jets.push([x + Math.cos(a) * 0.7, G0 + 3.0, z + Math.sin(a) * 0.7, Math.cos(a) * 0.9, 1.2, Math.sin(a) * 0.9, 0.08]); }
      for (let i = 0; i < 16; i++){ const a = i / 16 * Math.PI * 2; jets.push([x + Math.cos(a) * 1.45, G0 + 2.05, z + Math.sin(a) * 1.45, Math.cos(a) * 0.7, 0.4, Math.sin(a) * 0.7, 0.05]); }
      for (let i = 0; i < 10; i++){ const a = i / 10 * Math.PI * 2; jets.push([x + Math.cos(a) * (r - 0.1), G0 + 0.45, z + Math.sin(a) * (r - 0.1), -Math.cos(a) * 1.6, 3.6, -Math.sin(a) * 1.6, 0.12]); }
    } else if (f.type === 'nupen'){
      const pts = [[0.05, 0], [0.55, 0.05], [0.75, 0.45], [0.7, 1.0], [0.45, 1.35], [0.5, 1.55], [0.42, 1.6]].map(([a, b]) => new THREE.Vector2(a, b));
      add(new THREE.LatheGeometry(pts, 20), granite, x, G0 + 0.3, z); add(new THREE.CircleGeometry(0.42, 16).rotateX(-Math.PI / 2), waterM, x, G0 + 1.86, z);
      for (let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2; jets.push([x + Math.cos(a) * 0.48, G0 + 1.88, z + Math.sin(a) * 0.48, Math.cos(a) * 0.35, 0.15, Math.sin(a) * 0.35, 0.03]); }
      jets.push([x, G0 + 1.9, z, 0, 2.6, 0, 0.2]);
    } else {
      add(new THREE.CylinderGeometry(0.18, 0.28, 0.9, 12), granite, x, G0 + 0.6, z); jets.push([x, G0 + 1.05, z, 0, 3.4, 0, 0.25]);
    }
    // vanndråper: hver stråle får partikler med egen fase
    const N = Math.min(G.gfx === 'low' ? 500 : 1400, jets.length * (f.type === 'torv' ? 40 : 30)), pos = new Float32Array(N * 3), seed = new Float32Array(N * 2);
    for (let i = 0; i < N; i++){ seed[i * 2] = Math.random(); seed[i * 2 + 1] = Math.random(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, G0 + 2, z), r + 4);
    const pts = new THREE.Points(geo, dropM); grp.add(pts); f.drops = { pts, pos, seed, jets, N, ph: 0 };
  }
  // Wergeland-statuen
  { const { x, z } = FONT.statue;
    add(new THREE.BoxGeometry(2.0, 0.4, 2.0), granite, x, G0 + 0.2, z); add(new THREE.BoxGeometry(1.5, 2.0, 1.5), granite, x, G0 + 1.4, z); add(new THREE.BoxGeometry(1.75, 0.25, 1.75), granite, x, G0 + 2.5, z);
    const coat = [[0.02, 0], [0.42, 0], [0.38, 0.6], [0.3, 1.25], [0.27, 1.6], [0.22, 1.72], [0.08, 1.78]].map(([a, b]) => new THREE.Vector2(a, b));
    add(new THREE.LatheGeometry(coat, 14), bronze, x, G0 + 2.62, z); add(new THREE.SphereGeometry(0.16, 12, 10), bronze, x, G0 + 4.54, z);
    const arm = add(new THREE.CylinderGeometry(0.07, 0.08, 0.75, 8), bronze, x + 0.32, G0 + 3.85, z - 0.12); arm.rotation.set(-0.5, 0, 0.35);
    const arm2 = add(new THREE.CylinderGeometry(0.07, 0.08, 0.7, 8), bronze, x - 0.3, G0 + 3.75, z); arm2.rotation.set(0, 0, -0.15); }
  scene.add(grp); FONT.grp = grp;
}
function fountainsUpdate(dt){
  if (!FONT.grp || typeof PL === 'undefined') return; const g = 9.8;
  for (const f of FONT.list){ const d = f.drops; if (!d) continue; const near = Math.hypot(f.x - camera.position.x, f.z - camera.position.z) < 140 && !G.inside; d.pts.visible = near; if (!near) continue;
    d.ph += dt; const J = d.jets, p = d.pos, s = d.seed;
    for (let i = 0; i < d.N; i++){ const j = J[i % J.length], life = (2 * j[4] / g) + 0.25, t = ((d.ph / life + s[i * 2]) % 1) * life, sp = j[6] * (s[i * 2 + 1] - 0.5);
      let y = j[1] + j[4] * t - 0.5 * g * t * t; if (y < GROUND + 0.33) y = GROUND + 0.33;
      p[i * 3] = j[0] + (j[3] + sp) * t; p[i * 3 + 1] = y; p[i * 3 + 2] = j[2] + (j[5] + sp * 0.7) * t; }
    d.pts.geometry.attributes.position.needsUpdate = true; }
}
