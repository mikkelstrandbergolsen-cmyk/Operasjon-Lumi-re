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
function lmMaterial(src){ const n = src.name || '';
  if (/^tegl/.test(n)) return new THREE.MeshLambertMaterial({ map: brickTex() });
  if (/^skifer/.test(n)) return new THREE.MeshLambertMaterial({ map: slateTex() });
  if (/^eik/.test(n)) return new THREE.MeshLambertMaterial({ map: oakTex(), side: THREE.DoubleSide });
  if (/^glass/.test(n)){ const m = new THREE.MeshLambertMaterial({ color: src.color, emissive: 0x000000 }); m.userData.glow = lin('#ffcf8a'); LM.night.push(m); return m; }
  return new THREE.MeshLambertMaterial({ color: src.color }); }
{ const _st = setTime; setTime = function(h){ _st(h); const n = G.night || 0, e = n > 0.2 ? Math.min(1, (n - 0.2) * 2) : 0;   // samme kurve som vinduene i byen
    for (const m of LM.night) m.emissive.copy(m.userData.glow).multiplyScalar(e * 0.55); }; }
function buildLandmarks(){
  const data = typeof LM_DATA !== 'undefined' ? LM_DATA : {}, ld = new THREE.GLTFLoader();
  for (const l of LM.list){
    const put = o => { if (LM.groups[l.id]) scene.remove(LM.groups[l.id]); LM.groups[l.id] = o; scene.add(o); };
    put(l.dom ? (buildCathedral() || new THREE.Group()) : lmFallback(l));   // vises til modellen er klar (eller for alltid hvis den feiler)
    if (!data[l.id]) continue;
    ld.parse(avBuf(data[l.id]), '', g => { const root = g.scene; root.position.y = GROUND;
      root.traverse(o => { if (!o.isMesh) return; const src = o.material;
        o.material = lmMaterial(src);
        src.dispose(); o.castShadow = G.gfx !== 'low'; o.receiveShadow = true; });
      const fb = LM.groups[l.id]; put(root); if (fb) fb.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); },
      e => console.warn('[landemerke]', l.id, e));
  }
}
