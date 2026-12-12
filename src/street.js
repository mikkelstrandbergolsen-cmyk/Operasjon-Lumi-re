'use strict';
/* ====================== gata (GRAFIKK_RUNDE 3.3) ======================
   Gatemøbler, skilt og markeringer i veibanen. Alt slås sammen per rute på 200 m:
   én mesh med fargede bokser (møbler), én med skilttekstur (skilt, gatenavn, plakater) og én for kumlokk/sluk/lapper.
   Rutene skjules etter avstand fra kameraet. Møblene står i møbelsonen ved kantsteinen eller langs kanten av gågater,
   aldri i kjørebanen, inne i hus, eller oppå lykter, holdeplasser, trær, fotgjengerfelt og fontener. */
const STREET = { tiles: [], T: 200, props: new Map(), atlas: null, slots: new Map() };
const STREET_DBG = { names: [], signs: [], cafes: [] };   /* posisjoner til testbilder */

/* ---------- tekstur med skilt og gatenavn: 1024 x 1024, øverst 16 skiltruter à 128 px, under 96 navneskilt à 256 x 32 ---------- */
const SIGNS = ['30', 'envei', 'gangfelt', 'parkering', 'forbudt', 'busslomme', 'rute', 'sanntid', 'p-auto', 'reklame1', 'reklame2', 'reklame3', 'post'];
function streetAtlas(){
  const c = cnv(1024, 1024), g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 1024);
  const cell = (i, f) => { const x = (i % 8) * 128, y = Math.floor(i / 8) * 128; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); f(); g.restore(); };
  const blueSq = () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1f4fa0'; g.fillRect(5, 5, 118, 118); };
  const txt = (t, x, y, sz, col, font = 'bold') => { g.fillStyle = col; g.font = `${font} ${sz}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  cell(0, () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1a1a1a'; g.fillRect(3, 3, 122, 122); g.fillStyle = '#ffffff'; g.fillRect(7, 7, 114, 114);   /* fartsgrense 30 i sone */
    g.fillStyle = '#d81e1e'; g.beginPath(); g.arc(64, 54, 38, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 54, 29, 0, 7); g.fill(); txt('30', 64, 56, 34, '#111'); txt('SONE', 64, 107, 22, '#111'); });
  cell(1, () => { blueSq(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 18); g.lineTo(96, 56); g.lineTo(74, 56); g.lineTo(74, 110); g.lineTo(54, 110); g.lineTo(54, 56); g.lineTo(32, 56); g.closePath(); g.fill(); });   /* envegskjøring */
  cell(2, () => { blueSq(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(64, 14); g.lineTo(116, 112); g.lineTo(12, 112); g.closePath(); g.fill();   /* gangfelt */
    g.fillStyle = '#111'; g.beginPath(); g.arc(66, 48, 7, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#111'; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 58); g.lineTo(58, 80); g.lineTo(48, 98); g.moveTo(58, 80); g.lineTo(72, 98); g.moveTo(62, 64); g.lineTo(76, 74); g.moveTo(62, 64); g.lineTo(50, 72); g.stroke();
    g.fillStyle = '#111'; for (let i = 0; i < 4; i++) g.fillRect(30 + i * 18, 104, 10, 5); });
  cell(3, () => { blueSq(); txt('P', 64, 68, 92, '#ffffff'); });   /* parkering */
  cell(4, () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#d81e1e'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillRect(22, 54, 84, 20); });   /* innkjøring forbudt */
  cell(5, () => { blueSq(); g.fillStyle = '#ffffff'; g.fillRect(28, 36, 72, 44); g.fillStyle = '#1f4fa0'; g.fillRect(34, 42, 26, 16); g.fillRect(66, 42, 26, 16); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(42, 86, 8, 0, 7); g.arc(86, 86, 8, 0, 7); g.fill();   /* busslomme */
    g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.beginPath(); g.moveTo(14, 112); g.lineTo(30, 100); g.lineTo(98, 100); g.lineTo(114, 112); g.stroke(); });
  cell(6, () => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2f7d4a'; g.fillRect(0, 0, 128, 22); txt('RUTETABELL', 64, 12, 13, '#fff');   /* rutetabell */
    g.fillStyle = '#333'; for (let i = 0; i < 8; i++){ g.fillRect(10, 30 + i * 12, 22, 6); g.fillRect(40, 30 + i * 12, 78 - (i % 3) * 14, 6); } });
  cell(7, () => { g.fillStyle = '#0d0f12'; g.fillRect(0, 0, 128, 128); g.font = 'bold 15px monospace'; g.textAlign = 'left'; g.textBaseline = 'middle';   /* sanntidsskjerm */
    [['18', 'Sentrum', '2 min'], ['M1', 'Kvadraturen', '5 min'], ['20', 'Odderøya', '11 min'], ['M2', 'Lund', '14 min']].forEach(([l, d, t], i) => { const y = 24 + i * 26; g.fillStyle = '#ffb000'; g.fillText(l, 6, y); g.fillText(d, 34, y); g.textAlign = 'right'; g.fillText(t, 124, y); g.textAlign = 'left'; }); });
  cell(8, () => { g.fillStyle = '#c9ccd0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1f4fa0'; g.fillRect(16, 10, 96, 44); txt('P', 64, 34, 40, '#fff'); g.fillStyle = '#20262c'; g.fillRect(24, 64, 80, 26); g.fillStyle = '#7fd06a'; g.fillRect(28, 68, 72, 18); g.fillStyle = '#333'; g.fillRect(40, 100, 48, 10); });   /* p-automat */
  const ad = (i, bg, a, b, fg) => cell(i, () => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); txt(a, 64, 46, 17, fg); txt(b, 64, 72, 11, fg, 'normal'); g.fillStyle = fg; g.fillRect(34, 94, 60, 3); });
  ad(9, ['#14365c', '#0a1626'], 'SØR-TAXI', 'Vi kjører deg hjem', '#ffd34d');          /* parodireklame */
  ad(10, ['#f2c14e', '#e0742c'], 'BRUSLAND', 'Smaken av Sørlandet', '#3a1606');
  ad(11, ['#1d1d1f', '#3c0d12'], 'SALONG LUMIÈRE', 'Lykken er en Kristiansander', '#e8c66a');
  cell(12, () => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffffff'; g.fillRect(14, 50, 100, 12); txt('POST', 64, 90, 22, '#fff'); });   /* postkasse */
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; STREET.canvas = c; STREET.g = g; return t;
}
function signUV(i){ const x = (i % 8) * 128, y = Math.floor(i / 8) * 128; return [x / 1024, 1 - (y + 128) / 1024, (x + 128) / 1024, 1 - y / 1024]; }
/* gatenavnskilt: blå plate med hvit tekst (vanlig i norske byer; Kristiansands utforming MÅ VERIFISERES) */
function nameUV(n){
  if (STREET.slots.has(n)) return STREET.slots.get(n); const k = STREET.slots.size; if (k >= 96) return null;
  const x = (k % 4) * 256, y = 256 + Math.floor(k / 4) * 32, g = STREET.g; g.fillStyle = '#ffffff'; g.fillRect(x, y, 256, 32); g.fillStyle = '#1b3f86'; g.fillRect(x + 2, y + 2, 252, 28);
  g.fillStyle = '#ffffff'; let sz = 20; g.font = `bold ${sz}px Arial, Helvetica, sans-serif`; while (g.measureText(n).width > 236 && sz > 10){ sz--; g.font = `bold ${sz}px Arial, Helvetica, sans-serif`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, x + 128, y + 17); const uv = [x / 1024, 1 - (y + 32) / 1024, (x + 256) / 1024, 1 - y / 1024]; STREET.slots.set(n, uv); return uv;
}
/* markeringer i veibanen: kumlokk, sluk, lappet asfalt, oljeflekk */
function decalAtlas(){
  const c = cnv(256, 256), g = c.getContext('2d'); g.clearRect(0, 0, 256, 256);
  g.fillStyle = '#2b2c2e'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#4a4b4e'; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke();
  g.strokeStyle = '#3c3d40'; g.lineWidth = 3; for (let i = -40; i <= 40; i += 10){ g.beginPath(); g.moveTo(64 + i, 20); g.lineTo(64 + i, 108); g.stroke(); g.beginPath(); g.moveTo(20, 64 + i); g.lineTo(108, 64 + i); g.stroke(); }
  g.fillStyle = '#3a3b3d'; g.fillRect(150, 30, 92, 68); g.fillStyle = '#121314'; for (let i = 0; i < 7; i++) g.fillRect(156 + i * 12, 36, 6, 56);
  const gr = g.createRadialGradient(64, 192, 10, 64, 192, 62); gr.addColorStop(0, 'rgba(40,41,44,0.85)'); gr.addColorStop(0.75, 'rgba(46,47,50,0.75)'); gr.addColorStop(1, 'rgba(46,47,50,0)'); g.fillStyle = gr; g.fillRect(4, 132, 120, 120);
  for (let i = 0; i < 6; i++){ const x = 170 + Math.random() * 40, y = 172 + Math.random() * 40, r = 10 + Math.random() * 22, q = g.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, 'rgba(15,15,18,0.45)'); q.addColorStop(1, 'rgba(15,15,18,0)'); g.fillStyle = q; g.fillRect(128, 128, 128, 128); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
const DEC = { manhole: [0, 0.5, 0.5, 1], drain: [0.55, 0.6, 0.97, 0.9], patch: [0, 0, 0.5, 0.5], stain: [0.5, 0, 1, 0.5] };

/* ---------- byggeklosser ---------- */
function stTile(x, z){ const T = STREET.T, k = Math.floor(x / T) + ',' + Math.floor(z / T); let t = STREET.map.get(k); if (!t){ t = { k, cx: (Math.floor(x / T) + 0.5) * T, cz: (Math.floor(z / T) + 0.5) * T, col: { p: [], n: [], c: [] }, atl: { p: [], n: [], u: [] }, dec: { p: [], u: [] } }; STREET.map.set(k, t); } return t; }
/* xf: plassering i verden (x, z, vinkel a); lokal +z peker mot (sin a, cos a) */
function xf(x, z, a){ return { x, z, c: Math.cos(a), s: Math.sin(a), a }; }
function W2(f, lx, lz){ return [f.x + lx * f.c + lz * f.s, f.z - lx * f.s + lz * f.c]; }
const _col = new THREE.Color();
function sbox(f, lx, ly, lz, sx, sy, sz, hex){
  const t = stTile(f.x, f.z), b = t.col; _col.set(hex).convertSRGBToLinear(); const hx = sx / 2, hz = sz / 2, y0 = GROUND + ly, y1 = y0 + sy;
  const P = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([u, v]) => W2(f, lx + u, lz + v));
  const N = (nx, nz) => [nx * f.c + nz * f.s, -nx * f.s + nz * f.c];
  const quad = (a, b2, c, d, n) => { for (const q of [a, b2, c, a, c, d]){ b.p.push(q[0], q[1], q[2]); b.n.push(n[0], n[1], n[2]); b.c.push(_col.r, _col.g, _col.b); } };
  const v = (i, y) => [P[i][0], y, P[i][1]];
  quad(v(0, y1), v(3, y1), v(2, y1), v(1, y1), [0, 1, 0]);
  const sides = [[0, 1, N(0, -1)], [1, 2, N(1, 0)], [2, 3, N(0, 1)], [3, 0, N(-1, 0)]];
  for (const [i, j, n] of sides) quad(v(i, y0), v(j, y0), v(j, y1), v(i, y1), [n[0], 0, n[1]]);
}
function sprism(f, lx, ly, lz, r, h, seg, hex, r2 = r){
  const t = stTile(f.x, f.z), b = t.col; _col.set(hex).convertSRGBToLinear(); const [cx, cz] = W2(f, lx, lz), y0 = GROUND + ly, y1 = y0 + h;
  for (let i = 0; i < seg; i++){ const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2, am = (a0 + a1) / 2;
    const p = [[Math.cos(a0) * r, y0, Math.sin(a0) * r], [Math.cos(a1) * r, y0, Math.sin(a1) * r], [Math.cos(a1) * r2, y1, Math.sin(a1) * r2], [Math.cos(a0) * r2, y1, Math.sin(a0) * r2]];
    const n = [Math.cos(am), (r - r2) / Math.max(h, 0.01), Math.sin(am)];
    for (const q of [p[0], p[2], p[1], p[0], p[3], p[2]]){ b.p.push(cx + q[0], q[1], cz + q[2]); b.n.push(n[0], n[1], n[2]); b.c.push(_col.r, _col.g, _col.b); }
    if (r2 > 0.001) for (const q of [[0, y1, 0], p[3], p[2]]){ b.p.push(cx + q[0], q[1], cz + q[2]); b.n.push(0, 1, 0); b.c.push(_col.r, _col.g, _col.b); } }
}
/* loddrett flate med tekstur, vender mot lokal +z (eller -z med back = true) */
function squad(f, lx, ly, lz, w, h, uv, back = false){
  const t = stTile(f.x, f.z), b = t.atl, hw = w / 2, y0 = GROUND + ly, y1 = y0 + h, d = back ? -1 : 1;
  const L = W2(f, lx - hw * d, lz), Rr = W2(f, lx + hw * d, lz), n = [f.s * d, 0, f.c * d];
  const P = [[L[0], y0, L[1], uv[0], uv[1]], [Rr[0], y0, Rr[1], uv[2], uv[1]], [Rr[0], y1, Rr[1], uv[2], uv[3]], [L[0], y1, L[1], uv[0], uv[3]]];
  for (const q of [P[0], P[1], P[2], P[0], P[2], P[3]]){ b.p.push(q[0], q[1], q[2]); b.n.push(n[0], n[1], n[2]); b.u.push(q[3], q[4]); }
}
function sdecal(f, w, l, uv, y = 0.045){
  const t = stTile(f.x, f.z), b = t.dec, P = [[-w / 2, -l / 2, uv[0], uv[1]], [w / 2, -l / 2, uv[2], uv[1]], [w / 2, l / 2, uv[2], uv[3]], [-w / 2, l / 2, uv[0], uv[3]]].map(([u, v, a, c]) => { const q = W2(f, u, v); return [q[0], GROUND + y, q[1], a, c]; });
  for (const q of [P[0], P[2], P[1], P[0], P[3], P[2]]){ b.p.push(q[0], q[1], q[2]); b.u.push(q[3], q[4]); }
}

/* ---------- møbler ---------- */
const FURN = {
  bench(f){ sbox(f, 0, 0.42, 0, 1.8, 0.06, 0.45, '#8a5a34'); sbox(f, 0, 0.55, -0.24, 1.8, 0.4, 0.05, '#8a5a34'); for (const x of [-0.75, 0.75]){ sbox(f, x, 0, 0, 0.07, 0.42, 0.42, '#2a2c2f'); sbox(f, x, 0.42, -0.24, 0.07, 0.5, 0.06, '#2a2c2f'); } return 1.0; },
  bin(f){ sprism(f, 0, 0, 0, 0.26, 0.9, 7, '#2f5a3a'); sprism(f, 0, 0.9, 0, 0.29, 0.06, 7, '#24272a'); return 0.35; },
  rack(f){ for (const x of [-0.9, -0.3, 0.3, 0.9]){ sbox(f, x, 0, -0.35, 0.05, 0.8, 0.05, '#9aa0a6'); sbox(f, x, 0, 0.35, 0.05, 0.8, 0.05, '#9aa0a6'); sbox(f, x, 0.78, 0, 0.05, 0.05, 0.75, '#9aa0a6'); } return 0; },
  bollard(f){ sprism(f, 0, 0, 0, 0.11, 0.9, 6, '#2b2d30'); sbox(f, 0, 0.72, 0, 0.23, 0.06, 0.23, '#d8d8d2'); return 0.18; },
  flower(f, rnd){ sbox(f, 0, 0, 0, 1.4, 0.55, 0.6, '#5b5f63'); sbox(f, 0, 0.55, 0, 1.3, 0.08, 0.5, '#3f6b2f'); const fc = ['#d9435b', '#f2c94c', '#e6e1f0', '#c35bd6'][Math.floor(rnd() * 4)];
    for (const x of [-0.45, -0.15, 0.15, 0.45]) sbox(f, x, 0.6, (rnd() - 0.5) * 0.25, 0.18, 0.14, 0.18, fc); return 0.75; },
  meter(f){ sbox(f, 0, 0, 0, 0.12, 1.0, 0.12, '#55595e'); sbox(f, 0, 1.0, 0, 0.32, 0.5, 0.22, '#c9ccd0'); squad(f, 0, 1.02, 0.115, 0.3, 0.46, signUV(8)); return 0.25; },
  postbox(f){ sbox(f, 0, 0, 0, 0.1, 0.8, 0.1, '#2b2d30'); sbox(f, 0, 0.8, 0, 0.45, 0.55, 0.35, '#c8102e'); sbox(f, 0, 1.35, 0, 0.5, 0.05, 0.4, '#a20d25'); squad(f, 0, 0.84, 0.18, 0.4, 0.46, signUV(12)); return 0.35; },
  cafe(f, rnd){ STREET_DBG.cafes.push([f.x, f.z]); const par = [['#f1ead8', '#8b1e2b'], ['#2f5d3a', '#f1ead8'], ['#1d2a3a', '#d8c08a'], ['#f1ead8', '#3a3a3a']][Math.floor(rnd() * 4)];
    sprism(f, 0, 0, 0, 0.32, 0.03, 8, '#2a2a2a'); sprism(f, 0, 0.03, 0, 0.04, 0.7, 5, '#2a2a2a'); sprism(f, 0, 0.73, 0, 0.38, 0.03, 10, '#d9d4c8');
    for (const s of [-1, 1]){ const x = s * 0.62; sbox(f, x, 0.43, 0, 0.4, 0.04, 0.4, '#3b3f44'); sbox(f, x + s * 0.18, 0.47, 0, 0.04, 0.42, 0.38, '#3b3f44'); for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) sbox(f, x + dx, 0, dz, 0.03, 0.43, 0.03, '#2a2c2f'); }
    sprism(f, 0, 0.76, 0, 0.03, 1.5, 5, '#d9d4c8'); sprism(f, 0, 2.05, 0, 1.4, 0.4, 8, par[0], 0.05); sprism(f, 0, 2.0, 0, 1.42, 0.07, 8, par[1], 1.42); return 1.0; },
  sign(f, _r, kind, h = 2.2){ STREET_DBG.signs.push([f.x, f.z, kind]); sprism(f, 0, 0, 0, 0.04, h + 0.65, 6, '#9aa0a6'); sbox(f, 0, h, -0.025, 0.62, 0.62, 0.03, '#8e9297'); squad(f, 0, h, -0.005, 0.6, 0.6, signUV(SIGNS.indexOf(kind))); return 0.12; },
};

/* ---------- plassering ---------- */
function stFree(x, z, r){
  if (onCarriage(x, z, 0.12) || insideBld(x, z, Math.min(r, 0.4) + 0.1) || !onLand(x, z)) return false;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){ const L = STREET.block.get((Math.floor(x / 4) + i) + ',' + (Math.floor(z / 4) + j)); if (L) for (const q of L) if (Math.hypot(q[0] - x, q[1] - z) < q[2] + r) return false; }
  return true;
}
function stBlock(x, z, r){ const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); if (!STREET.block.has(k)) STREET.block.set(k, []); STREET.block.get(k).push([x, z, r]); }
function stProp(x, z, r){ if (r <= 0) return; const k = Math.floor(x / 4) + ',' + Math.floor(z / 4); if (!STREET.props.has(k)) STREET.props.set(k, []); STREET.props.get(k).push([x, z, r]); }
/* skyver et punkt ut av møbler (spiller og fotgjengere) */
function propPush(x, z, pad){ const kx = Math.floor(x / 4), kz = Math.floor(z / 4);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){ const L = STREET.props.get((kx + i) + ',' + (kz + j)); if (!L) continue;
    for (const q of L){ const ex = x - q[0], ez = z - q[1], e = Math.hypot(ex, ez), m = q[2] + pad; if (e < m && e > 1e-4){ x = q[0] + ex / e * m; z = q[1] + ez / e * m; } } } return [x, z]; }
function put(kind, x, z, a, r, rnd, extra){ if (!stFree(x, z, Math.max(r, 0.35))) return false; const f = xf(x, z, a); const pr = FURN[kind](f, rnd || Math.random, extra); stBlock(x, z, Math.max(r, 0.5) + 0.3); stProp(x, z, pr); return true; }
function along(p, step, start, cb){ let acc = start, tot = 0; for (let i = 1; i < p.length; i++){ const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    while (acc < L){ cb(a[0] + ux * acc, a[1] + uz * acc, ux, uz, tot + acc); acc += step; } acc -= L; tot += L; } }

function buildStreet(){
  const rnd = rngSeed(90210), low = G.gfx === 'low'; STREET.map = new Map(); STREET.block = new Map(); STREET.props = new Map();
  STREET.atlas = streetAtlas();
  /* hindringer som finnes fra før */
  for (const l of W.lampPos || []) stBlock(l[0], l[1], 0.9);
  for (const s of W.stopParts || []) for (const q of s.pts) stBlock(q[0], q[1], 2.2);
  for (const s of W.signals || []) stBlock(s.x, s.z, 1.0);
  for (const t of C.trees) stBlock(t[0], t[1], 1.6);
  for (const c of C.cross){ const q = c.p ? c.p[Math.floor(c.p.length / 2)] : c.n; if (q) stBlock(q[0], q[1], 3.2); }
  if (typeof FONT !== 'undefined'){ for (const f of FONT.list) stBlock(f.x, f.z, f.r + 1.5); stBlock(FONT.statue.x, FONT.statue.z, 2.5); }
  if (typeof SEASON !== 'undefined' && SEASON.mode === 'winter') stBlock(SEASON.rink.x, SEASON.rink.z, 26);
  if (typeof HOME !== 'undefined' && HOME.door) stBlock(HOME.door.x, HOME.door.z, 3);
  const shops = C.poi.filter(p => ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'clothes', 'supermarket', 'bakery', 'kiosk'].includes(p.k));
  const nearShop = (x, z, d) => shops.some(p => Math.abs(p.x - x) < d && Math.abs(p.z - z) < d);
  const dens = low ? 0.5 : 1;

  /* 1) gågater: benker, blomsterkasser, søppelkasser, sykkelstativ langs kantene; pullerter i endene */
  for (const r of C.roads){ if (r.k !== 'pedestrian' || r.w < 4) continue; const o = r.w / 2 - 1.0;
    let n = 0; along(r.p, 8 / dens, 4, (x, z, ux, uz) => { n++; const side = n % 2 ? 1 : -1, nx = -uz * side, nz = ux * side, a = Math.atan2(-nx, -nz);
      const kind = ['bench', 'flower', 'bench', 'bin', 'flower', 'rack'][n % 6];
      for (const oo of [o, o - 1.2, o - 2.4, o + 0.8]){ if (oo < 1) continue; if (put(kind, x + nx * oo, z + nz * oo, kind === 'rack' ? a + Math.PI / 2 : a, kind === 'bench' ? 1.0 : 0.75, rnd)) break; } });
    for (const [e, e2] of [[r.p[0], r.p[1]], [r.p[r.p.length - 1], r.p[r.p.length - 2]]]){ const L = Math.hypot(e2[0] - e[0], e2[1] - e[1]) || 1, ux = (e2[0] - e[0]) / L, uz = (e2[1] - e[1]) / L;
      const nr = nearestRoad(e[0], e[1]); if (!nr || nr.d > r.w) continue;   /* bare der gågata møter en bilvei */
      for (const k of [-1, 0, 1]){ const x = e[0] + ux * 2.2 - uz * k * Math.min(1.6, r.w / 4), z = e[1] + uz * 2.2 + ux * k * Math.min(1.6, r.w / 4); put('bollard', x, z, 0, 0.2, rnd); } } }

  /* 2) kafébord: ved kafeer og restauranter langs gågater og på Fiskebrygga */
  for (const p of shops){ if (!['restaurant', 'cafe', 'bar', 'pub'].includes(p.k)) continue;
    const fisk = Math.hypot(p.x + 111, p.z - 565) < 170; let ped = null, pd = 26;
    for (const r of C.roads){ if (r.k !== 'pedestrian') continue; for (let i = 1; i < r.p.length; i++){ const a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / L2)), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(p.x - qx, p.z - qz); if (d < pd){ pd = d; ped = { qx, qz, ux: dx / Math.sqrt(L2), uz: dz / Math.sqrt(L2), r }; } } }
    if (ped){ const sd = Math.sign((p.x - ped.qx) * -ped.uz + (p.z - ped.qz) * ped.ux) || 1, o = ped.r.w / 2 - 2.4, nx = -ped.uz * sd, nz = ped.ux * sd;
      for (const t of low ? [0] : [-3.2, 0, 3.2]) put('cafe', ped.qx + nx * o + ped.ux * t, ped.qz + nz * o + ped.uz * t, Math.atan2(ped.ux, ped.uz), 1.5, rnd); }
    else if (fisk){ let c = 0; for (let k = 0; k < 24 && c < (low ? 1 : 3); k++){ const a = k / 24 * Math.PI * 2, d = 5 + (k % 3) * 1.5, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d; if (put('cafe', x, z, a, 1.5, rnd)) c++; } } }

  /* 3) fortau langs bilveier: søppelkasser, sykkelstativ ved butikker, p-automater, postkasser; møbelsonen ved kantsteinen */
  for (const r of C.roads){ if (!CARK.has(r.k) || r.k === 'service' || r.b) continue;
    const sl = r.sl || (r.w >= 9 ? 3.4 : 2.6), sr = r.sr || sl; let n = Math.floor(rnd() * 7);
    along(r.p, 23 / dens, 6 + rnd() * 10, (x, z, ux, uz) => { n++; const side = n % 2 ? 1 : -1, sw = side > 0 ? sl : sr; if (sw < 2.0) return;
      const nx = -uz * side, nz = ux * side, o = r.w / 2 + 0.55, px = x + nx * o, pz = z + nz * o, a = Math.atan2(nx, nz);
      let kind = 'bin'; const shop = nearShop(px, pz, 30);
      if (shop && n % 3 === 0) kind = 'rack'; else if ((r.k === 'tertiary' || r.k === 'residential' || r.k === 'unclassified') && n % 5 === 0 && sw >= 2.6) kind = 'meter'; else if (n % 11 === 0) kind = 'postbox'; else if (n % 2 === 0 && !shop) return;
      put(kind, kind === 'rack' ? px + nx * 0.4 : px, kind === 'rack' ? pz + nz * 0.4 : pz, kind === 'rack' ? a + Math.PI / 2 : a, kind === 'rack' ? 1.0 : 0.4, rnd); });
  }

  /* 4) trafikkskilt (høyrekjøring: skiltet står til høyre og vender mot trafikken som kommer) */
  const signAt = (x, z, ux, uz, side, kind, back) => { const rx = -uz * side, rz = ux * side; const facing = back ? Math.atan2(ux, uz) : Math.atan2(-ux, -uz); return put('sign', x + rx, z + rz, facing, 0.2, rnd, kind); };
  const roadEnd = (r, end) => { const p = r.p, a = end ? p[p.length - 1] : p[0], b = end ? p[p.length - 2] : p[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: a[0], z: a[1], ux: (b[0] - a[0]) / L, uz: (b[1] - a[1]) / L, L }; };
  const ek = q => Math.round(q[0]) + ',' + Math.round(q[1]), owS = new Set(), owE = new Set();   /* skjøter mellom enveisbiter */
  for (const r of C.roads) if (r.o && CARK.has(r.k)){ owS.add(ek(r.o > 0 ? r.p[0] : r.p[r.p.length - 1])); owE.add(ek(r.o > 0 ? r.p[r.p.length - 1] : r.p[0])); }
  for (const r of C.roads){ if (!CARK.has(r.k) || r.k === 'service' || r.b) continue; const len = lenOf(r.p), o = r.w / 2 + 0.6;
    if (r.o && len > 12){ const pS = r.o > 0 ? r.p[0] : r.p[r.p.length - 1], pE = r.o > 0 ? r.p[r.p.length - 1] : r.p[0];
      if (!owE.has(ek(pS))){ const s = roadEnd(r, r.o < 0); signAt(s.x + s.ux * 7, s.z + s.uz * 7, s.ux, s.uz, o, 'envei'); }
      if (!owS.has(ek(pE))){ const e = roadEnd(r, r.o > 0); for (const sd of [o, -o]) signAt(e.x + e.ux * 5, e.z + e.uz * 5, e.ux, e.uz, sd, 'forbudt'); } }
    if (false){ const s = roadEnd(r, r.o < 0), e = roadEnd(r, r.o > 0);
      signAt(s.x + s.ux * 7, s.z + s.uz * 7, s.ux, s.uz, o, 'envei');                                   /* inngangen: envei */
      for (const sd of [o, -o]) signAt(e.x + e.ux * 5, e.z + e.uz * 5, e.ux, e.uz, sd, 'forbudt'); }        /* utgangen: innkjøring forbudt, begge sider */
    if ((r.k === 'residential' || r.k === 'living_street') && len > 60 && rnd() < 0.55){ const s = roadEnd(r, false); signAt(s.x + s.ux * 9, s.z + s.uz * 9, s.ux, s.uz, o, '30'); } }
  { const seen = []; for (const c of C.cross){ if (!c.m) continue; const q = c.p ? c.p[Math.floor(c.p.length / 2)] : c.n; if (!q || seen.some(s => Math.hypot(s[0] - q[0], s[1] - q[1]) < 25)) continue; seen.push(q);
      const nr = nearestRoad(q[0], q[1]); if (!nr || nr.d > 5 || nr.r.k === 'service') continue; const o = nr.r.w / 2 + 0.6;
      for (const s of [1, -1]){ const back = s < 0; signAt(nr.px - nr.ux * 4.2 * s, nr.pz - nr.uz * 4.2 * s, nr.ux, nr.uz, o * s, 'gangfelt', back); } } }
  for (const p of C.poi){ if (p.k !== 'parking') continue; const nr = nearestRoad(p.x, p.z); if (!nr || nr.d > 40) continue; const sd = Math.sign((p.x - nr.px) * -nr.uz + (p.z - nr.pz) * nr.ux) || 1; signAt(nr.px, nr.pz, nr.ux, nr.uz, (nr.r.w / 2 + 0.6) * sd, 'parkering', sd < 0); }

  /* 5) holdeplasser: reklameplakat i skuret, rutetabell og sanntidsskjerm på stolpen, busslomme-skilt ved større veier */
  for (const s of W.stopParts || []){ if (!s.L2W) continue; const f = s.f;
    sbox(f, 0, 1.25, 0.06, 0.42, 0.62, 0.03, '#55595e'); squad(f, 0, 1.27, 0.077, 0.4, 0.58, signUV(6)); squad(f, 0, 1.27, 0.043, 0.4, 0.58, signUV(6), true);
    sbox(f, 0, 1.95, 0.07, 0.5, 0.3, 0.06, '#1a1c1f'); squad(f, 0, 1.97, 0.102, 0.46, 0.26, signUV(7)); squad(f, 0, 1.97, 0.038, 0.46, 0.26, signUV(7), true);
    if (s.shelter){ /* plakaten på sideveggen: i denne rammen er lokal z skurets x (langs veien) og lokal x er minus skurets z */
      const fs = xf(f.x, f.z, f.a + Math.PI / 2), ad = signUV(9 + Math.floor(rnd() * 3)), w = s.z1 - s.z0 - 0.15, lx = -(s.z0 + s.z1) / 2;
      squad(fs, lx, 0.45, s.wx + 0.03, w, 1.7, ad); squad(fs, lx, 0.45, s.wx - 0.03, w, 1.7, ad, true); }
    if (s.big){ const [bx, bz] = s.L2W(-7, -(s.so - s.rw) + 0.6); put('sign', bx, bz, f.a + Math.PI / 2, 0.2, rnd, 'busslomme'); } }

  /* 6) gatenavnskilt i kryssene */
  { const names = new Map(); for (const r of C.roads){ if (!CARK.has(r.k) || r.k === 'service' || !r.n || r.b) continue; for (const e of [0, 1]){ const q = roadEnd(r, e === 1), key = Math.round(q.x) + ',' + Math.round(q.z); if (!names.has(key)) names.set(key, []); names.get(key).push({ n: r.n, ux: q.ux, uz: q.uz, w: r.w }); } }
    let c = 0; for (const [key, list] of names){ const uniq = [...new Map(list.map(l => [l.n, l])).values()]; if (list.length < 2 || c > (low ? 60 : 140)) continue; const j = W.junctions.get(key); if (!j) continue;
      const a = uniq[0], b = uniq[1] || list.find(l => l !== a) || a; let ok = false;
      for (const sa of [1, -1]) for (const sb of [1, -1]){ if (ok) break; const ox = (a.ux * sa + b.ux * sb), oz = (a.uz * sa + b.uz * sb), ol = Math.hypot(ox, oz); if (ol < 0.3) continue;
        const d = j.w / 2 + 2.2, x = j.x + ox / ol * d * 1.25, z = j.z + oz / ol * d * 1.25; if (!stFree(x, z, 0.3)) continue; ok = true; c++;
        sprism(xf(x, z, 0), 0, 0, 0, 0.045, 3.1, 6, '#2b2d30'); STREET_DBG.names.push([x, z]); stBlock(x, z, 0.8); stProp(x, z, 0.12);
        uniq.slice(0, 2).forEach((l, i) => { const uv = nameUV(l.n); if (!uv) return; const f = xf(x, z, Math.atan2(-l.uz, l.ux)); const y = 2.55 + i * 0.32;
          sbox(f, 0, y, 0, 1.06, 0.26, 0.02, '#e8e8e4'); squad(f, 0, y + 0.005, 0.012, 1.04, 0.25, uv); squad(f, 0, y + 0.005, -0.012, 1.04, 0.25, uv, true); }); } } }

  /* 7) veibanen: kumlokk i kjøresporet, sluk ved kantsteinen, lappet asfalt og oljeflekker */
  if (!low) for (const r of C.roads){ if (!CARK.has(r.k) || r.b) continue; let n = 0;
    along(r.p, 17, 4 + rnd() * 12, (x, z, ux, uz) => { n++; const a = Math.atan2(ux, uz), q = rnd();
      if (q < 0.3){ const o = (rnd() < 0.5 ? -1 : 1) * r.w * 0.22; sdecal(xf(x - uz * o, z + ux * o, rnd() * 6), 0.9, 0.9, DEC.manhole, 0.05); }
      else if (q < 0.62 && r.k !== 'service'){ const sd = n % 2 ? 1 : -1, o = r.w / 2 - 0.3; sdecal(xf(x - uz * o * sd, z + ux * o * sd, a), 0.45, 0.8, DEC.drain, 0.05); }
      else if (q < 0.74){ const o = (rnd() - 0.5) * r.w * 0.6; sdecal(xf(x - uz * o, z + ux * o, a + (rnd() - 0.5) * 0.3), 1.6 + rnd() * 1.6, 2.2 + rnd() * 3, DEC.patch, 0.048); }
      else if (q < 0.84){ const o = (rnd() < 0.5 ? -1 : 1) * r.w * 0.22; sdecal(xf(x - uz * o, z + ux * o, rnd() * 6), 1.2, 1.6, DEC.stain, 0.049); } }); }

  /* ---------- meshene ---------- */
  const colM = new THREE.MeshLambertMaterial({ vertexColors: true });
  const atlM = new THREE.MeshLambertMaterial({ map: STREET.atlas, emissiveMap: STREET.atlas, emissive: 0x000000 }); STREET.atlM = atlM;
  const decM = new THREE.MeshLambertMaterial({ map: decalAtlas(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24 });
  STREET.atlas.needsUpdate = true;
  const mk = (arr, n, uv, c, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); if (n) g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); else { const nn = new Float32Array(arr.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); }
    if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeBoundingSphere(); return new THREE.Mesh(g, m); };
  let tris = 0;
  try { streetDistricts(rnd); } catch (e){ console.warn('[bydeler]', e); }
  for (const t of STREET.map.values()){ const grp = new THREE.Group(); grp.userData.c = [t.cx, t.cz];
    if (t.col.p.length){ const m = mk(t.col.p, t.col.n, null, t.col.c, colM); m.castShadow = G.gfx === 'high'; grp.add(m); tris += t.col.p.length / 9; }
    if (t.atl.p.length){ grp.add(mk(t.atl.p, t.atl.n, t.atl.u, null, atlM)); tris += t.atl.p.length / 9; }
    if (t.dec.p.length){ const m = mk(t.dec.p, null, t.dec.u, null, decM); m.renderOrder = 12; grp.add(m); tris += t.dec.p.length / 9; }
    scene.add(grp); STREET.tiles.push(grp); }
  STREET.tris = tris; STREET.map = null;
}
/* ruter langt unna skjules (små ting, ser ingen forskjell) */
function streetUpdate(){ if (!STREET.tiles.length || G.inside) return; const cx = camera.position.x, cz = camera.position.z, D = (G.gfx === 'low' ? 230 : G.gfx === 'high' ? 420 : 320) + STREET.T * 0.71;
  for (const t of STREET.tiles){ const c = t.userData.c; t.visible = Math.abs(c[0] - cx) < D && Math.abs(c[1] - cz) < D && Math.hypot(c[0] - cx, c[1] - cz) < D; } }
/* skilt og reklame lyser litt om natta (refleks og bakgrunnslys) */
{ const _st = setTime; setTime = function(h){ _st(h); if (STREET.atlM) STREET.atlM.emissive.setScalar((G.night || 0) * 0.35); }; }

/* ---------- bydelenes særpreg (del 2.7) ----------
   Posebyen: hvite stakittgjerder der trehusene har forhage mot gata. Bystranda: parasoller, solsenger, livvaktstårn og volleyballnett om sommeren.
   Alt slås sammen med gatemøblene per rute (200 m). Tangen får moderne blokker i styleOf (engine.js). */
function streetDistricts(rnd){
  if (REGION !== 'by') return;
  const low = G.gfx === 'low';
  if (!low) for (const b of C.bld){
    if (b.lm || b.m || b.h >= 10 || b.t === 'garage' || b.t === 'shed') continue; const r0 = b.r[0]; if (r0[1] >= -230) continue;   // samme avgrensning som Posebyen i styleOf
    const r = b.r.slice(); if (signedArea(r) < 0) r.reverse();
    for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 3) continue;
      const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, nx = uz, nz = -ux, mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
      if (!nearStreet(mx + nx * 7, mz + nz * 7) || nearStreet(mx + nx * 4.4, mz + nz * 4.4)) continue;   // bare der det er forhage mellom huset og fortauet (veimasken går 3 m forbi kjørebanen)
      let free = true; for (const d of [0.6, 1.4, 2.2, 3.0, 3.8]) for (const t of [-0.4, 0, 0.4]){ const px = mx + nx * d + ux * L * t, pz = mz + nz * d + uz * L * t; if (bldAt(px, pz) || insideBld(px, pz, 0.2)) free = false; }
      if (!free) continue;   // ikke gjennom et annet hus
      const f = xf(mx + nx * 2.2, mz + nz * 2.2, Math.atan2(ux, uz) - Math.PI / 2);
      let ok = true; for (let t = -L / 2 + 0.3; t <= L / 2 - 0.3; t += 1) if (!stFree(f.x + ux * t, f.z + uz * t, 0.15) || onCarriage(f.x + ux * t, f.z + uz * t, 0.6)) ok = false;
      if (!ok) continue;
      const len = L - 0.6; sbox(f, 0, 0.32, 0, len, 0.05, 0.03, '#f4f1ea'); sbox(f, 0, 0.72, 0, len, 0.05, 0.03, '#f4f1ea');
      for (let t = -len / 2; t <= len / 2; t += 0.45) sbox(f, t, 0, 0.03, 0.08, 0.95, 0.025, '#f7f5ef');
      for (let t = -L / 2 + 0.3; t <= L / 2 - 0.3; t += 1) stBlock(f.x + ux * t, f.z + uz * t, 0.3);
      STREET.fence = (STREET.fence || 0) + len; (STREET.fenceAt = STREET.fenceAt || []).push([f.x, f.z, nx, nz]);
    }
  }
  if (SEASON.mode === 'winter') return;
  const beach = C.areas.find(a => a.k === 'beach' && a.r.some(q => q[0] > 550 && q[0] < 670 && q[1] > -15 && q[1] < 75));
  if (!beach) return;
  const R = rngSeed(5150), r = beach.r, xs = r.map(q => q[0]), zs = r.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const inB = (x, z) => pip(x, z, r) && onLand(x, z) && stFree(x, z, 1.2);
  const COL = ['#c43b2f', '#f2efe6', '#2f6f9a', '#e8b43a', '#3a8a5c', '#f2efe6'];
  let n = 0;
  for (let k = 0; k < 400 && n < (low ? 6 : 16); k++){ const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!inB(x, z)) continue;
    const f = xf(x, z, R() * 6.28), c = COL[n % COL.length];
    sprism(f, 0, 0, 0, 0.03, 2.2, 5, '#d8d6d0'); sprism(f, 0, 1.95, 0, 1.25, 0.45, 8, c, 0.02);   // parasoll
    for (const s of [-0.75, 0.75]){ sbox(f, s, 0.18, 0.4, 0.6, 0.06, 1.8, '#f0ede4'); sbox(f, s, 0.24, -0.35, 0.6, 0.35, 0.06, '#f0ede4'); sbox(f, s, 0, 0.4, 0.55, 0.18, 1.7, '#9a9a96'); }   // to solsenger
    stBlock(x, z, 1.9); stProp(x, z, 0.4); n++; }
  STREET.parasols = n;
  for (let k = 0; k < 200; k++){ const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0); if (!inB(x, z) || !stFree(x, z, 3)) continue;   // livvaktstårn
    const f = xf(x, z, R() * 6.28); for (const [u, v] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) sbox(f, u, 0, v, 0.12, 2.2, 0.12, '#f2efe6');
    sbox(f, 0, 2.2, 0, 1.8, 0.12, 1.8, '#c43b2f'); sbox(f, 0, 2.32, -0.8, 1.8, 0.9, 0.08, '#c43b2f'); sbox(f, 0, 3.4, 0, 2.1, 0.08, 2.1, '#f2efe6'); sprism(f, 0, 2.32, 0, 0.04, 1.1, 4, '#f2efe6');
    stBlock(x, z, 1.6); stProp(x, z, 1.1); break; }
  for (let k = 0; k < 200; k++){ const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), a = R() * 6.28, f = xf(x, z, a);   // volleyballnett
    if (!inB(x, z) || !inB(...W2(f, -5, 0)) || !inB(...W2(f, 5, 0))) continue;
    for (const u of [-4.6, 4.6]) sprism(f, u, 0, 0, 0.05, 2.55, 6, '#e8e6df'); sbox(f, 0, 1.55, 0, 9.2, 0.95, 0.02, '#2c2e30'); sbox(f, 0, 2.45, 0, 9.2, 0.07, 0.04, '#f2efe6');
    for (const u of [-4.6, 4.6]) stProp(...W2(f, u, 0), 0.15); stBlock(x, z, 5); break; }
}
