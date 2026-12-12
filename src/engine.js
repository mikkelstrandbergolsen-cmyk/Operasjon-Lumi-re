'use strict';
/* ====================== OPERASJON LUMIÈRE – KRISTIANSAND 1:1 ======================
   Verden: Kristiansand sentrum i ekte skala (1 enhet = 1 meter) fra OpenStreetMap (© OpenStreetMap-bidragsytere, ODbL).
   x peker mot øst, z mot sør, origo ved Torvet. */
const G = { gfx: (() => { try { return localStorage.getItem('lk-fri-gfx'); } catch (e) { return null; } })() || (/(iPhone|iPad|Android)/i.test(navigator.userAgent) ? 'mid' : 'high'),
  t: 0, dt: 0, hour: 18.5, paused: true, mode: 'chase' };
const ULTRA=G.gfx==="ultra";if(ULTRA)G.gfx="high";
const GROUND = 1.0;
const C = CITY, BB = C.bbox;
let renderer, scene, camera, sun, hemi, MAXANI = 4;
const lin = hex => new THREE.Color(hex).convertSRGBToLinear();
function rngSeed(s){ return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const R = rngSeed(20261210);

/* ---------------- terreng: Kartverkets høydemodell (DTM, CC BY 4.0) fra data/terrain.png ----------------
   All geometri bygges flatt på GROUND som før. Shaderen løfter hvert punkt med terrD(x, z) (meter over GROUND),
   så figurer, biler, skygger og bakkelag følger bakken uten at logikken endres. Hus og bruer kompenseres
   ved bygging (TERR.anchor / TERR.comp) så de står rett i stedet for å bøyes etter bakken.
   Ekte høyde for et punkt på bakken: groundY(x, z) = GROUND + terrD(x, z). */
const TERR = { on: typeof TERR_META !== 'undefined', H: null, anchor: null, comp: null,
  u: { map: { value: null }, m: { value: new THREE.Vector4() }, s: { value: new THREE.Vector3(1, 1, 0) } } };
async function terrainLoad(){
  if (!TERR.on) return; const M = TERR_META, img = new Image(); img.src = 'data:image/png;base64,' + TERR_PNG;
  try { await img.decode(); } catch (e){ await new Promise(ok => { img.onload = ok; if (img.complete) ok(); }); }
  const c = cnv(M.w, M.h), g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, M.w, M.h).data, H = new Float32Array(M.w * M.h);
  for (let i = 0; i < H.length; i++) H[i] = Math.max(0, (d[i * 4] * 256 + d[i * 4 + 1]) / 100 - GROUND);
  TERR.H = H; const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), M.w, M.h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true;
  TERR.u.map.value = t; TERR.u.m.value.set(M.x0, M.z0, 1 / M.dx, 1 / M.dz); TERR.u.s.value.set(M.w, M.h, 1);
}
/* terrenget er et trekantnett (TIN) med noder hver 8. meter (hver 2. rute i høydemodellen), delt langs diagonalen (0,0)-(1,1).
   Samme funksjon i shaderen (terrH), så bakkeflater som deles langs de samme trekantene ligger nøyaktig på bakken. */
const TIN = 2;
function terrD(x, z){ const H = TERR.H; if (!H) return 0; const M = TERR_META, nw = Math.floor((M.w - 1) / TIN) + 1, nh = Math.floor((M.h - 1) / TIN) + 1;
  const fx = Math.min(Math.max((x - M.x0) / (M.dx * TIN), 0), nw - 1.0001), fz = Math.min(Math.max((z - M.z0) / (M.dz * TIN), 0), nh - 1.0001), i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
  const at = (a, b) => H[(j + b) * TIN * M.w + (i + a) * TIN], h00 = at(0, 0), h11 = at(1, 1);
  return tx >= tz ? h00 + (at(1, 0) - h00) * tx + (h11 - at(1, 0)) * tz : h00 + (at(0, 1) - h00) * tz + (h11 - at(0, 1)) * tx; }
function tinStep(){ return TERR_META.dx * TIN; }
function groundY(x, z){ return GROUND + terrD(x, z); }
/* synsfeltet: kulen rundt et objekt flyttes opp med bakken der den står, så løftede ting ikke sorteres bort feil */
{ const sph = new THREE.Sphere(), io = THREE.Frustum.prototype.intersectsObject;
  THREE.Frustum.prototype.intersectsObject = function(o){ const g = o.geometry; if (!TERR.H || !g || TERR.u.s.value.z < 0.5 || !o.material || o.material.isShaderMaterial || (o.material.defines && 'NO_TERRAIN' in o.material.defines)) return io.call(this, o);
    if (g.boundingSphere === null) g.computeBoundingSphere(); sph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); sph.center.y += terrD(sph.center.x, sph.center.z); return this.intersectsSphere(sph); }; }
/* deler en stor, ikke-indeksert bakkemesh i ruter på T meter så ruter utenfor bildet hoppes over */
function tileMesh(mesh, T = REGION === 'flekk' ? 400 : 200){ const g = mesh.geometry; if (!TERR.H || g.index) return mesh; const names = Object.keys(g.attributes), A = names.map(k => g.attributes[k]), P = g.attributes.position.array, tiles = new Map();
  for (let t = 0; t < P.length / 9; t++){ const cx = (P[t * 9] + P[t * 9 + 3] + P[t * 9 + 6]) / 3, cz = (P[t * 9 + 2] + P[t * 9 + 5] + P[t * 9 + 8]) / 3, k = Math.floor(cx / T) + ',' + Math.floor(cz / T); if (!tiles.has(k)) tiles.set(k, []); tiles.get(k).push(t); }
  if (tiles.size < 2) return mesh; const grp = new THREE.Group();
  for (const list of tiles.values()){ const ng = new THREE.BufferGeometry(); A.forEach((a, k) => { const n = a.itemSize, out = new Float32Array(list.length * 3 * n); list.forEach((t, i) => out.set(a.array.subarray(t * 3 * n, t * 3 * n + 3 * n), i * 3 * n)); ng.setAttribute(names[k], new THREE.BufferAttribute(out, n)); });
    ng.computeBoundingSphere(); const m = new THREE.Mesh(ng, mesh.material); m.renderOrder = mesh.renderOrder; m.receiveShadow = mesh.receiveShadow; m.castShadow = mesh.castShadow; grp.add(m); }
  g.dispose(); grp.userData.tiled = true; return grp; }
function terrTiles(){ if (!TERR.H) return; for (const m of [...(W.terrMeshes || []), W.terrBase]){ if (!m || !m.parent) continue; const t = tileMesh(m); if (t !== m){ const p = m.parent; p.remove(m); p.add(t); const L = m.userData.L || 0; for (const c of t.children) cullAdd(c, m === W.terrBase || m.userData.big ? 0 : L >= 10 ? 500 : 900); } } }
/* avstandskulling: bygg og bakkeruter bak tåka tegnes ikke (max 0 = tåkegrensen), små bakkelag stopper ved 900 m */
const CULL = { list: [], t: 0 };
function cullAdd(m, max){ const g = m.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere(); const s = g.boundingSphere; if (!s || !isFinite(s.radius)) return; CULL.list.push({ m, x: s.center.x, z: s.center.z, r: s.radius, max }); }
function cullTick(dt){ if ((CULL.t -= dt) > 0 || !CULL.list.length) return; CULL.t = 0.3; const cx = camera.position.x, cz = camera.position.z, ff = scene.fog ? scene.fog.far + 60 : 4000;
  for (const c of CULL.list){ const d = Math.hypot(c.x - cx, c.z - cz) - c.r; c.m.visible = d < (c.max ? Math.min(c.max, ff) : ff); } }
function noTerrain(m){ m.defines = Object.assign(m.defines || {}, { NO_TERRAIN: '' }); m.needsUpdate = true; return m; }
/* skråningsnormaler for statiske bakkelag regnes ut én gang her i stedet for i shaderen */
function terrNormalsGeo(g){ if (!TERR.H || !g || !g.attributes.normal) return g; const P = g.attributes.position.array, N = g.attributes.normal.array;
  for (let i = 0; i < P.length; i += 3){ const x = P[i], z = P[i + 2], nx = terrD(x - 2, z) - terrD(x + 2, z), nz = terrD(x, z - 2) - terrD(x, z + 2), l = Math.hypot(nx, 4, nz); N[i] = nx / l; N[i + 1] = 4 / l; N[i + 2] = nz / l; }
  g.attributes.normal.needsUpdate = true; return g; }
{ const GL = `
uniform highp sampler2D terrMap; uniform vec4 terrM; uniform vec3 terrS; float terrHv = 0.0;
float terrT(vec2 ij){ vec4 c = texture2D(terrMap, (ij + 0.5) / terrS.xy); return max(0.0, (floor(c.r * 255.0 + 0.5) * 256.0 + floor(c.g * 255.0 + 0.5)) / 100.0 - ${GROUND.toFixed(1)}); }
float terrH(vec2 p){
#ifdef NO_TERRAIN
  return 0.0;
#else
  if (terrS.z < 0.5) return 0.0;
  vec2 nn = floor((terrS.xy - 1.0) / ${TIN}.0) + 1.0, f = clamp((p - terrM.xy) * terrM.zw / ${TIN}.0, vec2(0.0), nn - 1.0001), i = floor(f), t = f - i;
  float a = terrT(i * ${TIN}.0), d = terrT((i + 1.0) * ${TIN}.0);
  if (t.x >= t.y){ float b = terrT(vec2(i.x + 1.0, i.y) * ${TIN}.0); return a + (b - a) * t.x + (d - b) * t.y; }
  float c = terrT(vec2(i.x, i.y + 1.0) * ${TIN}.0); return a + (c - a) * t.y + (d - c) * t.x;
#endif
}`;
  const PV = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition; terrHv = terrH(mvPosition.xz); mvPosition.y += terrHv; mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;
  const WP = `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP )
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition; worldPosition.y += terrHv;
#endif`;
  const BN = `vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`;
  const SP = 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );';
  THREE.Material.prototype.onBeforeCompile = function(sh){
    if (!TERR.on || !sh.vertexShader || sh.vertexShader.indexOf('#include <common>') < 0) return;
    sh.uniforms.terrMap = TERR.u.map; sh.uniforms.terrM = TERR.u.m; sh.uniforms.terrS = TERR.u.s;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + GL).replace('#include <project_vertex>', PV).replace('#include <worldpos_vertex>', WP).replace('#include <beginnormal_vertex>', BN)
      .replace(SP, 'vec4 mvPosition = modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); mvPosition.y += terrH(mvPosition.xz); mvPosition = viewMatrix * mvPosition;');
  }; }
/* felles klipping for terrengnettet: deler en konveks bit langs rutene (8 m) og diagonalen, så hver bit ligger i én TIN-trekant */
function tinClipPoly(poly, f){ const out = []; for (let i = 0; i < poly.length; i++){ const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)){ const t = fa / (fa - fb); out.push(a.map((x, m) => x + (b[m] - x) * t)); } } return out; }
function tinPieces(poly, emit){ const M = TERR_META, SX = M.dx * TIN, SZ = M.dz * TIN, clip = tinClipPoly;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of poly){ x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
  const i0 = Math.floor((x0 - M.x0) / SX), i1 = Math.floor((x1 - M.x0) / SX), j0 = Math.floor((z0 - M.z0) / SZ), j1 = Math.floor((z1 - M.z0) / SZ);
  for (let i = i0; i <= i1; i++){ const X0 = M.x0 + i * SX, X1 = X0 + SX; let st = poly; if (i > i0) st = clip(st, q => q[0] - X0); if (i < i1) st = clip(st, q => X1 - q[0]); if (st.length < 3) continue;
    for (let j = j0; j <= j1; j++){ const Z0 = M.z0 + j * SZ, Z1 = Z0 + SZ; let c = st; if (j > j0) c = clip(c, q => q[2] - Z0); if (j < j1) c = clip(c, q => Z1 - q[2]); if (c.length < 3) continue;
      const lo = clip(c, q => (q[0] - X0) / SX - (q[2] - Z0) / SZ), hi = clip(c, q => (q[2] - Z0) / SZ - (q[0] - X0) / SX); if (lo.length >= 3) emit(lo, i, j); if (hi.length >= 3) emit(hi, i, j); } } }
/* bakkeflate fra polygoner som ligger nøyaktig på terrenget: ruter helt inne i polygonet blir firkanter (32 m der bakken er flat innen tol, ellers 8 m),
   og bare kantrutene klippes fra trianguleringen langs terrengtrekantene. */
function terrFlat(list, y, tol){
  if (!TERR.H) return flatGeo(list, y); const M = TERR_META, SX = M.dx * TIN, SZ = M.dz * TIN, BX = SX * 4, BZ = SZ * 4, flat = new Map(), op = [], ou = [], clip = tinClipPoly;
  const tri3 = (a, b, c) => { if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0){ const t = b; b = c; c = t; } for (const q of [a, b, c]){ op.push(q[0], y, q[2]); ou.push(q[0], -q[2]); } };
  const fan = p => { for (let i = 1; i + 1 < p.length; i++) tri3(p[0], p[i], p[i + 1]); };
  const quad = (x0, z0, LX, LZ) => { tri3([x0, 0, z0], [x0, 0, z0 + LZ], [x0 + LX, 0, z0 + LZ]); tri3([x0, 0, z0], [x0 + LX, 0, z0 + LZ], [x0 + LX, 0, z0]); };
  const isFlat = (I, J) => { const k = I + ',' + J; if (flat.has(k)) return flat.get(k); const X = M.x0 + I * BX, Z = M.z0 + J * BZ;   /* nodene mot de to store trekantene */
    const h = (a, b) => terrD(X + a * SX, Z + b * SZ), h00 = h(0, 0), h10 = h(4, 0), h01 = h(0, 4), h11 = h(4, 4); let ok = true;
    for (let a = 0; a <= 4 && ok; a++) for (let b = 0; b <= 4; b++){ const tx = a / 4, tz = b / 4, p = tx >= tz ? h00 + (h10 - h00) * tx + (h11 - h10) * tz : h00 + (h01 - h00) * tz + (h11 - h01) * tx; if (Math.abs(p - h(a, b)) > tol){ ok = false; break; } }
    flat.set(k, ok); return ok; };
  for (const [r, holes] of list){ if (r.length < 3) continue; const rings = [r, ...(holes || [])];
    const edge = new Set(); for (const ring of rings) for (let k = 0; k < ring.length; k++){ const a = ring[k], b = ring[(k + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (SX * 0.25)));
      for (let m = 0; m <= n; m++){ const fi = (a[0] + (b[0] - a[0]) * m / n - M.x0) / SX, fj = (a[1] + (b[1] - a[1]) * m / n - M.z0) / SZ;
        for (const di of [-0.02, 0.02]) for (const dj of [-0.02, 0.02]) edge.add(Math.floor(fi + di) + ',' + Math.floor(fj + dj)); } }
    const inside = (x, z) => pip(x, z, r) && !(holes || []).some(h => pip(x, z, h));
    const full = new Map(), fullS = (i, j) => { const k = i + ',' + j; if (full.has(k)) return full.get(k); const v = !edge.has(k) && inside(M.x0 + (i + 0.5) * SX, M.z0 + (j + 0.5) * SZ); full.set(k, v); return v; };
    const fullB = (I, J) => { for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (!fullS(I * 4 + a, J * 4 + b)) return false; return true; };
    const sh = shapeOf(r, holes), pts = sh.extractPoints(); let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts.shape, pts.holes); } catch (e){ continue; }
    const all = pts.shape.concat(...pts.holes).map(v => [v.x, 0, -v.y]), done = new Set();
    for (const t of tris){ const tri = [all[t[0]], all[t[1]], all[t[2]]]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of tri){ x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); }
      for (let I = Math.floor((x0 - M.x0) / BX); I <= Math.floor((x1 - M.x0) / BX); I++){ const X0 = M.x0 + I * BX; const st = clip(clip(tri, q => q[0] - X0), q => X0 + BX - q[0]); if (st.length < 3) continue;
        for (let J = Math.floor((z0 - M.z0) / BZ); J <= Math.floor((z1 - M.z0) / BZ); J++){ const Z0 = M.z0 + J * BZ; const c = clip(clip(st, q => q[2] - Z0), q => Z0 + BZ - q[2]); if (c.length < 3) continue;
          const kb = 'B' + I + ',' + J;
          if (fullB(I, J)){ if (!done.has(kb)){ done.add(kb); if (isFlat(I, J)) quad(X0, Z0, BX, BZ); else for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) quad(X0 + a * SX, Z0 + b * SZ, SX, SZ); } continue; }
          if (isFlat(I, J)){ const lo = clip(c, q => (q[0] - X0) / BX - (q[2] - Z0) / BZ), hi = clip(c, q => (q[2] - Z0) / BZ - (q[0] - X0) / BX); if (lo.length >= 3) fan(lo); if (hi.length >= 3) fan(hi); continue; }
          tinPieces(c, (p, i, j) => { if (fullS(i, j)){ const k = i + ';' + j; if (!done.has(k)){ done.add(k); quad(M.x0 + i * SX, M.z0 + j * SZ, SX, SZ); } return; } fan(p); }); } } } }
  const g = new THREE.BufferGeometry(), N = new Float32Array(op.length); for (let i = 1; i < N.length; i += 3) N[i] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(op, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(ou, 2)); g.computeBoundingSphere(); g.userData.exact = true; return g; }
/* bakkelag bygget av bånd (veier, fortau, oppmerking): trekanter som avviker mer enn tol fra bakken deles langs terrengtrekantene.
   Hevede deler (bruer, kompensert med TERR.comp) røres ikke. */
function tinClip(geo, tol){
  if (!TERR.H || geo.userData.exact) return geo; const P = geo.attributes.position.array, I = geo.index ? geo.index.array : null, n3 = I ? I.length : P.length / 3, names = Object.keys(geo.attributes);
  const A = names.map(k => geo.attributes[k]), out = names.map(() => []); let y0 = 1e9; for (let i = 1; i < P.length; i += 3) y0 = Math.min(y0, P[i]);
  const V = v => { const r = []; for (const a of A) for (let c = 0; c < a.itemSize; c++) r.push(a.array[v * a.itemSize + c]); return r; };
  const push = q => { let o = 0; A.forEach((a, k) => { for (let c = 0; c < a.itemSize; c++) out[k].push(q[o++]); }); };
  const M = TERR_META, SX = M.dx * TIN, SZ = M.dz * TIN;
  for (let t = 0; t < n3; t += 3){ const tri = [0, 1, 2].map(m => V(I ? I[t + m] : t + m));
    if (tri.some(q => q[1] - y0 > 0.05)){ tri.forEach(push); continue; }
    const d = (tri[1][0] - tri[0][0]) * (tri[2][2] - tri[0][2]) - (tri[2][0] - tri[0][0]) * (tri[1][2] - tri[0][2]); if (Math.abs(d) < 1e-9) continue;
    const bary = (x, z) => { const l1 = ((tri[1][0] - x) * (tri[2][2] - z) - (tri[2][0] - x) * (tri[1][2] - z)) / d, l2 = ((tri[2][0] - x) * (tri[0][2] - z) - (tri[0][0] - x) * (tri[2][2] - z)) / d; return [l1, l2, 1 - l1 - l2]; };
    const h = tri.map(q => terrD(q[0], q[2])), probe = [[(tri[0][0] + tri[1][0] + tri[2][0]) / 3, (tri[0][2] + tri[1][2] + tri[2][2]) / 3]];
    for (let k = 0; k < 3; k++){ const a = tri[k], b = tri[(k + 1) % 3]; probe.push([(a[0] + b[0]) / 2, (a[2] + b[2]) / 2]); }
    const x0 = Math.min(tri[0][0], tri[1][0], tri[2][0]), x1 = Math.max(tri[0][0], tri[1][0], tri[2][0]), z0 = Math.min(tri[0][2], tri[1][2], tri[2][2]), z1 = Math.max(tri[0][2], tri[1][2], tri[2][2]);
    for (let i = Math.ceil((x0 - M.x0) / SX); M.x0 + i * SX <= x1; i++) for (let j = Math.ceil((z0 - M.z0) / SZ); M.z0 + j * SZ <= z1; j++) probe.push([M.x0 + i * SX, M.z0 + j * SZ]);
    let bad = false; for (const [x, z] of probe){ const l = bary(x, z); if (l[0] < -1e-3 || l[1] < -1e-3 || l[2] < -1e-3) continue; if (Math.abs(l[0] * h[0] + l[1] * h[1] + l[2] * h[2] - terrD(x, z)) > tol){ bad = true; break; } }
    if (!bad){ tri.forEach(push); continue; }
    tinPieces(tri, p => { for (let i = 1; i + 1 < p.length; i++){ push(p[0]); push(p[i]); push(p[i + 1]); } }); }
  const g = new THREE.BufferGeometry(); names.forEach((k, i) => g.setAttribute(k, new THREE.Float32BufferAttribute(out[i], A[i].itemSize))); g.computeBoundingSphere(); geo.dispose(); return g; }
/* tett ut en polylinje så bånd følger bakken (maks L meter mellom punkter) */
function densify(pts, L){ if (!TERR.H || pts.length < 2) return pts; const out = [pts[0]];
  const seg = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > L && Math.abs(terrD(m[0], m[1]) - (terrD(a[0], a[1]) + terrD(b[0], b[1])) / 2) > 0.06){ seg(a, m); seg(m, b); } else out.push(b); };
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i]);
  return out; }
/* bru: dekket går rett mellom endene i stedet for å følge vannflaten under */
function bridgeComp(r){ const a = r.p[0], b = r.p[r.p.length - 1], da = terrD(a[0], a[1]), db = terrD(b[0], b[1]), dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1;
  return (x, z) => { const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); return da + (db - da) * t; }; }
/* flytter en ferdig gruppe (landemerke) så den står på høyden anchor i stedet for å bøyes etter bakken */
function terrFlatten(obj, anchor){ if (!TERR.H) return; obj.updateMatrixWorld(true); const v = new THREE.Vector3(), inv = new THREE.Matrix4();
  obj.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position; inv.copy(o.matrixWorld).invert();
    for (let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); v.y += anchor - terrD(v.x, v.z); v.applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z); }
    p.needsUpdate = true; o.geometry.computeBoundingSphere(); }); }

function initRenderer(){
  renderer = new THREE.WebGLRenderer({ antialias: G.gfx !== 'low', powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, G.gfx === 'high' ? 2 : G.gfx === 'mid' ? 1.5 : 1));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = G.gfx !== 'low'; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.id = 'gl'; document.body.prepend(renderer.domElement);
  MAXANI = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.4, 4500);
  hemi = new THREE.HemisphereLight(0xd6e6ff, 0x6a5b4a, 0.7); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff0dc, 1.7); sun.castShadow = renderer.shadowMap.enabled;
  const S = ULTRA ? 4096 : G.gfx === 'high' ? 2048 : 1024; sun.shadow.mapSize.set(S, S); if (G.gfx === 'mid') renderer.shadowMap.type = THREE.PCFShadowMap;
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 500;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; scene.add(sun, sun.target);
  scene.fog = new THREE.Fog(0xcdd8e2, 300, 2400);
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
}

/* ---------------- teksturer tegnet i kode ---------------- */
function cnv(w, h){ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, rep, srgb = true){
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI;
  if (srgb) t.encoding = THREE.sRGBEncoding; if (rep) t.repeat.set(rep, rep); return t;
}
function noise(g, w, h, n, a, b, alpha){ for (let i = 0; i < n; i++){ const v = a + R() * (b - a); g.fillStyle = `rgba(${v},${v},${v},${alpha})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } }
const TX = {};
function makeTextures(){
  // asfalt med oppmerking: u på tvers (0..1), v langs (1 = 6 m)
  { const c = cnv(128, 256), g = c.getContext('2d'); g.fillStyle = '#4a4c50'; g.fillRect(0, 0, 128, 256); noise(g, 128, 256, 3500, 40, 110, 0.35);
    TX.road = tex(c);
    { const w = cnv(128, 256), gw = w.getContext('2d'); gw.drawImage(c, 0, 0);
      for (const u of [0.22, 0.36, 0.64, 0.78]){ const gr = gw.createLinearGradient((u - 0.09) * 128, 0, (u + 0.09) * 128, 0); gr.addColorStop(0, 'rgba(20,20,22,0)'); gr.addColorStop(0.5, 'rgba(20,20,22,0.09)'); gr.addColorStop(1, 'rgba(20,20,22,0)'); gw.fillStyle = gr; gw.fillRect(0, 0, 128, 256); }
      for (const [u0, u1] of [[0, 0.07], [1, 0.93]]){ const gr = gw.createLinearGradient(u0 * 128, 0, u1 * 128, 0); gr.addColorStop(0, 'rgba(18,18,20,0.35)'); gr.addColorStop(1, 'rgba(18,18,20,0)'); gw.fillStyle = gr; gw.fillRect(0, 0, 128, 256); }
      TX.roadW = tex(w); }
    const c2 = cnv(128, 256), g2 = c2.getContext('2d'); g2.drawImage(c, 0, 0); g2.fillStyle = 'rgba(236,190,52,.92)'; g2.fillRect(62, 0, 4, 120); TX.road2 = tex(c2);
    // slitasje for asfalten (multipliseres i shaderen): u på tvers (0..1), v langs (1 = 24 m). Hjulspor, skitne kanter, lapper, sprekker og fuger.
    { const w = cnv(128, 1024), g = w.getContext('2d'), rr = (() => { let s = 1279; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
      g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 1024);
      for (const u of [0.22, 0.36, 0.64, 0.78]){ const gr = g.createLinearGradient((u - 0.08) * 128, 0, (u + 0.08) * 128, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.13)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 1024); }
      for (const [u0, u1] of [[0, 0.09], [1, 0.91]]){ const gr = g.createLinearGradient(u0 * 128, 0, u1 * 128, 0); gr.addColorStop(0, 'rgba(30,26,20,0.42)'); gr.addColorStop(1, 'rgba(30,26,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 1024); }
      for (let i = 0; i < 7; i++){ const y = rr() * 1000, h = 30 + rr() * 90, x = rr() < 0.5 ? 8 + rr() * 40 : 64 + rr() * 30, wd = 20 + rr() * 34, v = rr() < 0.65 ? 0.78 + rr() * 0.1 : 1.06; g.fillStyle = v < 1 ? `rgba(0,0,0,${1 - v})` : 'rgba(255,255,255,0.05)'; g.fillRect(x, y, wd, h); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.strokeRect(x, y, wd, h); }
      g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 1;
      for (let i = 0; i < 26; i++){ let x = 10 + rr() * 108, y = rr() * 1024; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++){ x += (rr() - 0.5) * 9; y += 4 + rr() * 9; g.lineTo(x, y); } g.stroke(); }
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 1024); g.stroke();
      TX.roadWear = tex(w, 0, false); }
    // asfalt fra Poly Haven (asphalt_02, CC0), 3 x 3 m per gjentak
    { const L = new THREE.TextureLoader(), ld = (u, srgb) => { const t = L.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = MAXANI; if (srgb) t.encoding = THREE.sRGBEncoding; return t; };
      TX.asph = ld(TEXJ.asfalt_farge, true); TX.asphN = ld(TEXJ.asfalt_normal, false);
      TX.berg = ld(TEXJ.berg_farge, true); }   // svaberg (rock_01, CC0)
    const z = cnv(64, 64), gz = z.getContext('2d'); gz.fillStyle = 'rgba(245,245,240,.92)'; gz.fillRect(0, 0, 64, 32); TX.zebra = tex(z, 0, true); }
  // fortau: betongheller (1 tekstur = 2 m)
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#b9b4ab'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 4000, 150, 210, 0.25);
    g.strokeStyle = 'rgba(90,85,78,.45)'; g.lineWidth = 2; for (let i = 0; i <= 256; i += 64){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    TX.walk = tex(c, 0.5); }
  // brostein (Markens og plasser), 1 tekstur = 3 m
  { const c = cnv(512, 512), g = c.getContext('2d'); g.fillStyle = '#6d6a66'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 22){ const off = (y / 22) % 2 ? 11 : 0; for (let x = -off; x < 512; x += 22){ const v = 120 + R() * 70; g.fillStyle = `rgb(${v},${v - 4},${v - 10})`; g.beginPath(); g.roundRect ? g.roundRect(x + 2, y + 2, 18, 18, 4) : g.rect(x + 2, y + 2, 18, 18); g.fill(); } }
    TX.cobble = tex(c, 1 / 3); }
  // gress, 1 tekstur = 8 m
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#5f8a3e'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 9000; i++){ const v = R(); g.fillStyle = `rgba(${60 + v * 60},${100 + v * 70},${30 + v * 30},.5)`; g.fillRect(R() * 256, R() * 256, 1, 2 + R() * 3); } TX.grass = tex(c, 1 / 8); }
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#3f5f2e'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 7000; i++){ const v = R(); g.fillStyle = `rgba(${40 + v * 50},${70 + v * 60},${30 + v * 20},.55)`; g.fillRect(R() * 256, R() * 256, 2, 2); } TX.wood = tex(c, 1 / 10); }
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#e3d3a6'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 6000, 170, 240, 0.35); TX.sand = tex(c, 1 / 6); }
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#8c8a84'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 5000, 90, 170, 0.4); TX.rock = tex(c, 1 / 8); }
  // kai: betong, 1 tekstur = 4 m
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#a7a39b'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 5000, 120, 190, 0.3); g.strokeStyle = 'rgba(70,66,60,.35)'; g.lineWidth = 2; for (let i = 0; i <= 256; i += 128){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); } TX.quay = tex(c, 1 / 4); }
  // trebrygge
  { const c = cnv(128, 128), g = c.getContext('2d'); for (let y = 0; y < 128; y += 16){ const v = 110 + R() * 40; g.fillStyle = `rgb(${v + 30},${v},${v - 30})`; g.fillRect(0, y, 128, 15); g.fillStyle = 'rgba(40,25,10,.6)'; g.fillRect(0, y + 15, 128, 1); } TX.deck = tex(c, 1 / 2); }
  // bakke i byen (bakgårder): grus/heller, 1 tekstur = 5 m
  { const c = cnv(256, 256), g = c.getContext('2d'); g.fillStyle = '#a8a196'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 7000, 120, 200, 0.35); TX.ground = tex(c, 1 / 5); }
  // kaimur
  { const c = cnv(128, 128), g = c.getContext('2d'); g.fillStyle = '#6e6a63'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 21) for (let x = (y / 21) % 2 ? -20 : 0; x < 128; x += 40){ const v = 85 + R() * 50; g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x + 1, y + 1, 38, 19); } TX.wall = tex(c); }
  // vannets normalkart
  { const N = 256, c = cnv(N, N), g = c.getContext('2d'), im = g.createImageData(N, N), hgt = new Float32Array(N * N);
    const waves = []; for (let k = 0; k < 14; k++) waves.push([1 + Math.floor(R() * 6), 1 + Math.floor(R() * 6), R() * 6.28, 0.4 + R()]);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ let v = 0; for (const [a, b, p, s] of waves) v += Math.sin((x * a + y * b) / N * 6.283 + p) * s / (a + b); hgt[y * N + x] = v; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++){ const dx = hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N], dy = hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x]; const i = (y * N + x) * 4; im.data[i] = 128 + dx * 140; im.data[i + 1] = 128 + dy * 140; im.data[i + 2] = 255; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); TX.waterN = tex(c, 0, false); }
  // fasader: én tekstur = 2 vindusfag × 2 etasjer, med lysende vinduer i eget kart for kvelden
  const fac = (kind) => {
    const c = cnv(256, 256), g = c.getContext('2d'), e = cnv(256, 256), ge = e.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 256);
    const base = { wood: '#f2efe8', plaster: '#ece6da', brick: '#b45a43', glass: '#9fb3c2', plain: '#cfcac0', stone: '#d8d2c4', arch: '#ece6da', funk: '#f1eee8' }[kind];
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    if (kind === 'wood'){ for (let y = 0; y < 256; y += 8){ g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y + 7, 256, 1); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y, 256, 1); } }
    else if (kind === 'brick'){ for (let y = 0; y < 256; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < 256; x += 16){ const v = R() * 30; g.fillStyle = `rgb(${165 + v},${78 + v * 0.6},${58 + v * 0.4})`; g.fillRect(x + 1, y + 1, 14, 6); } }
    else noise(g, 256, 256, 3000, 150, 240, 0.12);
    for (let fy = 0; fy < 2; fy++) for (let fx = 0; fx < 2; fx++){
      const x0 = fx * 128, y0 = fy * 128, lit = R() < 0.45;
      if (kind === 'glass'){ g.fillStyle = '#3c5062'; g.fillRect(x0 + 2, y0 + 10, 124, 108); const gr = g.createLinearGradient(x0, y0, x0 + 128, y0 + 128); gr.addColorStop(0, 'rgba(200,225,240,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x0 + 2, y0 + 10, 124, 108); g.fillStyle = '#5a6670'; g.fillRect(x0 + 62, y0 + 10, 4, 108); g.fillRect(x0, y0 + 118, 128, 10); if (lit){ ge.fillStyle = '#ffe2a8'; ge.fillRect(x0 + 2, y0 + 10, 124, 108); } continue; }
      if (kind === 'plain'){ if (fx === 0 && fy === 1){ g.fillStyle = '#4a4d52'; g.fillRect(x0 + 30, y0 + 30, 60, 98); } else { g.fillStyle = '#3e4a55'; g.fillRect(x0 + 40, y0 + 40, 48, 36); } continue; }
      if (kind === 'funk'){ const wx = x0 + 8, wy = y0 + 40, ww = 112, wh = 52; g.fillStyle = '#e9e6e0'; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); const gl = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gl.addColorStop(0, '#5f7385'); gl.addColorStop(1, '#2c3a47'); g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = '#e9e6e0'; for (const k of [0.33, 0.66]) g.fillRect(wx + ww * k - 2, wy, 4, wh); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(wx - 6, wy + wh + 4, ww + 12, 3); if (lit){ ge.fillStyle = '#ffe6b0'; ge.fillRect(wx, wy, ww, wh); } continue; }
      if (kind === 'arch'){ const ww = 46, wh = 80, wx = x0 + 64 - ww / 2, wy = y0 + 34; const frame = '#f7f3ea';
        g.fillStyle = frame; g.beginPath(); g.moveTo(wx - 6, wy + wh + 6); g.lineTo(wx - 6, wy + 10); g.arc(wx + ww / 2, wy + 10, ww / 2 + 6, Math.PI, 0); g.lineTo(wx + ww + 6, wy + wh + 6); g.fill();
        const gl = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gl.addColorStop(0, '#61768a'); gl.addColorStop(0.5, '#2a3845'); gl.addColorStop(1, '#3e4e5c'); g.fillStyle = gl; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + 10); g.arc(wx + ww / 2, wy + 10, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.fill();
        g.fillStyle = frame; g.fillRect(wx + ww / 2 - 2, wy - 10, 4, wh + 10); g.fillRect(wx, wy + wh * 0.45, ww, 4);
        if (fy === 0){ g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.moveTo(wx - 10, wy - 16); g.lineTo(wx + ww / 2, wy - 30); g.lineTo(wx + ww + 10, wy - 16); g.fill(); }
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(wx - 8, wy + wh + 7, ww + 16, 4); if (lit){ ge.fillStyle = '#ffd9a0'; ge.fillRect(wx, wy, ww, wh); } continue; }
      const ww = kind === 'wood' ? (fy ? 44 : 50) : (fy ? 50 : 56), wh = kind === 'wood' ? 70 : 78, wx = x0 + 64 - ww / 2, wy = y0 + 26;
      const frame = kind === 'brick' ? '#efe9de' : kind === 'wood' ? '#ffffff' : '#f6f2ea';
      g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(wx - 3, wy - 2, ww + 8, wh + 8);
      g.fillStyle = frame; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
      const gl = g.createLinearGradient(wx, wy, wx + ww, wy + wh); gl.addColorStop(0, '#5f7385'); gl.addColorStop(0.5, '#2c3a47'); gl.addColorStop(1, '#40505e'); g.fillStyle = gl; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(wx, wy); g.lineTo(wx + ww * 0.6, wy); g.lineTo(wx, wy + wh * 0.5); g.fill();
      g.fillStyle = frame; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh * (kind === 'wood' ? 0.33 : 0.42) - 2, ww, 4); if (kind === 'wood') g.fillRect(wx, wy + wh * 0.66 - 2, ww, 4);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(wx - 7, wy + wh + 5, ww + 14, 4); g.fillStyle = frame; g.fillRect(wx - 7, wy + wh + 3, ww + 14, 3);
      if (kind === 'plaster' || kind === 'stone'){ g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(wx - 9, wy - 14, ww + 18, 7); }
      if(kind==='wood' || kind==='plaster'){
        g.fillStyle='rgba(31,38,46,.22)'; g.fillRect(wx-7,wy+wh+8,ww+15,3);
        g.fillStyle=frame; g.fillRect(wx-8,wy-9,ww+16,4);
      }
      if (lit){ ge.fillStyle = R() < 0.5 ? '#ffd9a0' : '#fff0c8'; ge.fillRect(wx, wy, ww, wh); }
    }
    return { map: tex(c), em: tex(e) };
  };
  for (const k of ['wood', 'plaster', 'brick', 'glass', 'plain', 'stone', 'arch', 'funk']) TX['f_' + k] = fac(k);
  { const c = cnv(256, 256), g = c.getContext('2d'), e = cnv(256, 256), ge = e.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 256);
    g.fillStyle = '#d6d2c8'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, 4000, 160, 230, 0.15); for (let y = 0; y < 256; y += 16){ g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, y, 256, 1); }
    for (let fx = 0; fx < 2; fx++){ const x0 = fx * 128, cx = x0 + 64, w = 40, top = 40, bot = 240;
      g.fillStyle = '#b9b3a6'; g.fillRect(x0, 0, 10, 256); g.fillRect(x0 + 118, 0, 10, 256);
      const arch = (gg, ww, t, b, col) => { gg.fillStyle = col; gg.beginPath(); gg.moveTo(cx - ww / 2, b); gg.lineTo(cx - ww / 2, t + ww * 0.6); gg.quadraticCurveTo(cx - ww / 2, t, cx, t - ww * 0.35); gg.quadraticCurveTo(cx + ww / 2, t, cx + ww / 2, t + ww * 0.6); gg.lineTo(cx + ww / 2, b); gg.fill(); };
      arch(g, w + 14, top - 4, bot + 4, '#efebe2'); const gl = g.createLinearGradient(cx, top, cx, bot); gl.addColorStop(0, '#3a4a5c'); gl.addColorStop(1, '#1c2530'); arch(g, w, top, bot, gl);
      g.fillStyle = '#efebe2'; g.fillRect(cx - 2, top, 4, bot - top); for (let y = top + 50; y < bot; y += 50) g.fillRect(cx - w / 2, y, w, 3);
      arch(ge, w, top, bot, '#ffd59a'); }
    TX.f_gothic = { map: tex(c), em: tex(e) }; }
  // butikkfront (1 tekstur = 2 fag × 1 etasje)
  { const c = cnv(256, 128), g = c.getContext('2d'), e = cnv(256, 128), ge = e.getContext('2d'); ge.fillStyle = '#000'; ge.fillRect(0, 0, 256, 128);
    g.fillStyle = '#2b2d31'; g.fillRect(0, 0, 256, 128);
    for (let fx = 0; fx < 2; fx++){ const x0 = fx * 128; g.fillStyle = '#d9d4ca'; g.fillRect(x0, 0, 8, 128); g.fillStyle = '#1d2a33'; g.fillRect(x0 + 12, 30, 112, 92); const gr = g.createLinearGradient(x0, 30, x0 + 120, 120); gr.addColorStop(0, 'rgba(190,215,230,.45)'); gr.addColorStop(1, 'rgba(255,255,255,.03)'); g.fillStyle = gr; g.fillRect(x0 + 12, 30, 112, 92); g.fillStyle = '#d9d4ca'; g.fillRect(x0 + 66, 30, 3, 92); g.fillStyle = '#3a3c41'; g.fillRect(x0 + 8, 6, 120, 20); { const eg = ge.createLinearGradient(0, 30, 0, 122); eg.addColorStop(0, fx ? '#e9d3a8' : '#f1dcb4'); eg.addColorStop(1, fx ? '#7a5c38' : '#8a6a44'); ge.fillStyle = eg; ge.fillRect(x0 + 12, 30, 112, 92); /* opplyst butikk: varm gradient, taklys, hyller og varer, mørk sprosse */
        ge.fillStyle = 'rgba(255,248,225,.9)'; for (let k = 0; k < 3; k++) ge.fillRect(x0 + 24 + k * 36, 34, 16, 3);
        for (const y of [62, 86]){ ge.fillStyle = 'rgba(40,28,18,.55)'; ge.fillRect(x0 + 16, y, 104, 3); for (let k = 0; k < 9; k++){ ge.fillStyle = `rgba(${60 + (k * 37) % 90},${40 + (k * 53) % 60},${30 + (k * 29) % 50},.45)`; ge.fillRect(x0 + 18 + k * 11, y - 9 - (k % 3) * 2, 8, 9 + (k % 3) * 2); } }
        ge.fillStyle = 'rgba(30,22,14,.5)'; ge.fillRect(x0 + 20 + fx * 50, 98, 34, 24); ge.fillStyle = '#000'; ge.fillRect(x0 + 66, 30, 3, 92); } }
    g.globalAlpha=.47;g.drawImage(e,0,0);g.globalAlpha=1;
    TX.shop = { map: tex(c), em: tex(e) }; }
  // takstein
  { const c = cnv(128, 128), g = c.getContext('2d'); g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 12) for (let x = (y / 12) % 2 ? -8 : 0; x < 128; x += 16){ const v = 150 + R() * 60; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x + 8, y + 8, 8, 7, 0, 0, Math.PI); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 11, 16, 1); } TX.tile = tex(c); }
  { const c = cnv(128, 128), g = c.getContext('2d'); g.fillStyle = '#6a6b6e'; g.fillRect(0, 0, 128, 128); noise(g, 128, 128, 2500, 70, 130, 0.4); TX.flat = tex(c); }
}

/* ---------------- geometri-hjelpere ---------------- */
class GB {   // samler trekanter til én BufferGeometry
  constructor(){ this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.v = 0; }
  vert(x, y, z, nx, ny, nz, u, v, col){ if (TERR.anchor !== null) y += TERR.anchor - terrD(x, z); else if (TERR.comp) y += TERR.comp(x, z) - terrD(x, z); this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); this.c.push(col.r, col.g, col.b); return this.v++; }
  quad(a, b, c, d){ this.i.push(a, b, c, a, c, d); }
  tri(a, b, c){ this.i.push(a, b, c); }
  build(){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const WHITE = new THREE.Color(1, 1, 1);
function shapeOf(r, holes){ const s = new THREE.Shape(r.map(p => new THREE.Vector2(p[0], -p[1]))); for (const h of holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1])))); return s; }
function flatGeo(list, y){   // [[ring, holes], ...] -> én geometri
  const geos = [];
  for (const [r, h] of list){ if (r.length < 3) continue; const g = new THREE.ShapeGeometry(shapeOf(r, h)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); geos.push(g); }
  return mergeGeos(geos);
}
function mergeGeos(geos){
  let n = 0, m = 0; for (const g of geos){ n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), I = new Uint32Array(m); let o = 0, oi = 0;
  for (const g of geos){ const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array, o * 2);
    if (g.index){ const ix = g.index.array; for (let k = 0; k < ix.length; k++) I[oi + k] = ix[k] + o; oi += ix.length; } else { for (let k = 0; k < c; k++) I[oi + k] = o + k; oi += c; } o += c; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
function mat(map, opt = {}){ const o = Object.assign({ map }, opt); delete o.off; delete o.layer; const m = new THREE.MeshLambertMaterial(o); if (opt.off){ m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4 * opt.off; m.depthWrite = false; } return m; }
/* bakkelag: tegnes etter bakken uten å skrive dybde, så de aldri flimrer mot hverandre */
/* asfalt: Poly Haven-tekstur i verdenskoordinater (uv = xz / 3 m), slitasje langs veien fra geometriens uv. Phong med normalkart, Lambert på lav. */
function asphaltMat(){
  const lo = G.gfx === 'low', o = { map: TX.asph, color: new THREE.Color(0.7, 0.7, 0.7) }; if (!lo) Object.assign(o, { normalMap: TX.asphN, normalScale: new THREE.Vector2(0.7, -0.7), shininess: 6, specular: new THREE.Color(0x141414) });
  const m = lo ? new THREE.MeshLambertMaterial(o) : new THREE.MeshPhongMaterial(o);
  m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -36; m.depthWrite = false; m.userData.road = true;
  m.onBeforeCompile = function(s, r){ THREE.Material.prototype.onBeforeCompile.call(this, s, r); s.uniforms.wearMap = { value: TX.roadWear };
    s.vertexShader = 'varying vec2 vWuv;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vWuv = vUv; vUv = position.xz / 3.0;');
    s.fragmentShader = 'uniform sampler2D wearMap;\nvarying vec2 vWuv;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= texture2D(wearMap, vWuv).rgb;'); };
  return m;
}
/* svaberg: gress og skog går over i berg (Poly Haven rock_01) i bratte partier, lavt ved sjøen og i flekker.
   Bare på Odderøya (z > 880) og på Flekkerøya, ikke i byparkene. */
function rockify(m, skog = false){
  if (!TERR.H || !TX.berg) return m;
  const base = m.onBeforeCompile;
  m.onBeforeCompile = function(s, r){ base.call(this, s, r); s.uniforms.bergMap = { value: TX.berg }; s.uniforms.bergZ = { value: REGION === 'flekk' ? -1e9 : 880 };
    s.vertexShader = 'varying vec3 vBp; varying float vBn;\n' + s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vBp = (modelMatrix * vec4(transformed, 1.0)).xyz; vBn = objectNormal.y; vBp.y = terrH(vBp.xz);');
    s.fragmentShader = 'uniform sampler2D bergMap; uniform float bergZ; varying vec3 vBp; varying float vBn;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float bMask = smoothstep(bergZ - 30.0, bergZ + 30.0, vBp.z);
      float bN = sin(vBp.x * 0.061 + sin(vBp.z * 0.023) * 2.0) * sin(vBp.z * 0.052 + sin(vBp.x * 0.031) * 1.7);
      float bF = smoothstep(0.42, 0.62, smoothstep(0.13, 0.30, 1.0 - vBn) + smoothstep(5.0, 1.0, vBp.y) * 0.85 + bN * 0.3 - 0.1);
      vec3 bT = texture2D(bergMap, vBp.xz / 3.5).rgb, bS = clamp((bT - 0.36) * 1.7 + 0.37, 0.05, 1.0) * vec3(0.98, 0.97, 0.97) * (0.85 + 0.15 * texture2D(bergMap, vBp.zx / 23.0).r / 0.36), bC = bS * bS;   // teksturen leses rå (sRGB), kvadrering gir omtrent lineær farge
      ${skog ? 'diffuseColor.rgb *= mix(vec3(1.0), vec3(0.58, 0.55, 0.40), bMask * (0.55 + 0.3 * bN));   // skogbunn: mose og barnåler' : ''}
      diffuseColor.rgb = mix(diffuseColor.rgb, bC, bF * bMask);`); };
  m.customProgramCacheKey = () => skog ? 'berg-skog' : 'berg';
  return m;
}
function groundLayer(mesh, layer){ mesh.userData.L = layer; if (TERR.H && mesh.geometry) mesh.geometry = terrNormalsGeo(tinClip(mesh.geometry, 0.15)); (W.terrMeshes || (W.terrMeshes = [])).push(mesh); mesh.renderOrder = 10 + layer; mesh.receiveShadow = true; return mesh; }
/* bånd langs en linje (gater, fortau, brygger); off = sideforskyvning */
/* fortau: bånd i biter på 2 m, og biter som havner inne i et hus tegnes ikke */
let _bGrid = null;
function bldAt(x, z){
  if (!_bGrid){ _bGrid = new Map(); for (const b of C.bld){ if (b.pt && b.m > 2.5) continue; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of b.r){ x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      for (let i = Math.floor(x0 / 24); i <= Math.floor(x1 / 24); i++) for (let j = Math.floor(z0 / 24); j <= Math.floor(z1 / 24); j++){ const k = i + ',' + j; if (!_bGrid.has(k)) _bGrid.set(k, []); _bGrid.get(k).push(b); } } }
  const l = _bGrid.get(Math.floor(x / 24) + ',' + Math.floor(z / 24)); return !!l && l.some(b => pip(x, z, b.r)); }
function walkStrip(gb, pts, w, y, off){
  const smp = []; let acc = 0;
  for (let i = 1; i < pts.length; i++){ const a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; const n = Math.max(1, Math.ceil(L / 2));
    for (let k = (smp.length ? 1 : 0); k <= n; k++){ const t = k / n; smp.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, acc + L * t]); } acc += L; }
  if (smp.length < 2) return; const V = [];
  for (let i = 0; i < smp.length; i++){ const a = smp[Math.max(0, i - 1)], b = smp[Math.min(smp.length - 1, i + 1)], tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / tl, nz = (b[0] - a[0]) / tl;
    const cx = smp[i][0] + nx * off, cz = smp[i][1] + nz * off; V.push([cx, cz, nx, nz, smp[i][2]]); }
  for (let i = 1; i < V.length; i++){ const p = V[i - 1], q = V[i]; // Trekk ytterkanten inn mot gata der husveggen skjærer fortauet.
    const side = Math.sign(off), h = w / 2;
    function edge(t){
      const x=p[0]+(q[0]-p[0])*t, z=p[1]+(q[1]-p[1])*t;
      const dx=side*(p[2]+(q[2]-p[2])*t), dz=side*(p[3]+(q[3]-p[3])*t);
      for(let d=-h+.12;d<h;d+=.24) if(bldAt(x+dx*d,z+dz*d)) return d-.13;
      return h;
    }
    const mid=edge(.5), hp=Math.min(mid,edge(0)), hq=Math.min(mid,edge(1));
    if(Math.min(hp,hq)<-h+.16) continue;
    const a=side>0?hp:h, b=side<0?hp:h, c=side<0?hq:h, d=side>0?hq:h;
    const v0 = gb.vert(p[0] + p[2] * a, y, p[1] + p[3] * a, 0, 1, 0, 0, p[4] / 2, WHITE), v1 = gb.vert(p[0] - p[2] * b, y, p[1] - p[3] * b, 0, 1, 0, 1, p[4] / 2, WHITE),
      v2 = gb.vert(q[0] - q[2] * c, y, q[1] - q[3] * c, 0, 1, 0, 1, q[4] / 2, WHITE), v3 = gb.vert(q[0] + q[2] * d, y, q[1] + q[3] * d, 0, 1, 0, 0, q[4] / 2, WHITE); gb.quad(v1, v0, v3, v2);
    const shift=side*((hp+hq)*.25-h*.5);
    (W.walkPts || 
    (W.walkPts = [])).push((p[0] + q[0]+shift*(p[2]+q[2])) / 2, (p[1]+q[1]+shift*(p[3]+q[3])) / 2); } }
function ribbon(gb, pts, w, y, off, uvAcross, vLen, col){
  pts = densify(pts, 3); const n = pts.length; if (n < 2) return; let L = 0, prev = null;
  for (let i = 0; i < n; i++){
    const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let nx = -tz, nz = tx, k = 1;
    if (i > 0 && i < n - 1){ const sx = p[0] - a[0], sz = p[1] - a[1], sl = Math.hypot(sx, sz) || 1; const dot = (-sz / sl) * nx + (sx / sl) * nz; k = 1 / Math.max(0.5, dot); }
    if (i > 0) L += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
    const cx = p[0] + nx * off * k, cz = p[1] + nz * off * k, hw = w / 2 * k;
    const l = gb.vert(cx + nx * hw, y, cz + nz * hw, 0, 1, 0, uvAcross ? 0 : (cx + nx * hw) / uvAcross, L / vLen, col);
    const r = gb.vert(cx - nx * hw, y, cz - nz * hw, 0, 1, 0, uvAcross ? 1 : (cx - nx * hw) / uvAcross, L / vLen, col);
    if (prev) gb.quad(prev[1], prev[0], l, r);   /* forsiden opp */
    prev = [l, r];
  }
}

/* ---------------- verden ---------------- */
const W = { landPolys: [], bIndex: null, bld: [], lanes: [], carLanes: [] };
function buildGround(){
  // vann
  const wm = new THREE.MeshPhongMaterial({ color: lin('#2a5a72'), specular: 0x677f86, shininess: 126, normalMap: TX.waterN, normalScale: new THREE.Vector2(0.65, 0.56) });
  // To bølgeskalaer, ulik retning og hastighet. Del normalkart på mobil.
  TX.waterN.repeat.set(430, 330);
  W.tide={value:0};
  if(G.gfx!=='low'){
    const compile=wm.onBeforeCompile;
    wm.onBeforeCompile=function(shader,renderer){
      compile.call(this,shader,renderer);
      shader.uniforms.tide=W.tide;
      const waves=THREE.ShaderChunk.normal_fragment_maps.replace(
        /texture2D\(\s*normalMap,\s*vUv\s*\)\.xyz/g,
        'mix(texture2D(normalMap,vUv).xyz,texture2D(normalMap,vUv.yx*2.73+vec2(tide,-tide)).yxz,.38)');
      shader.fragmentShader='uniform float tide;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',waves);
    };
    wm.customProgramCacheKey=()=> 'sorlandsvann';
  }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), wm); water.position.set((BB[0] + BB[2]) / 2, 0, (BB[1] + BB[3]) / 2); water.receiveShadow = true; noTerrain(wm); scene.add(water); W.water = wm;
  // land med kaimur ned i vannet
  const lg = terrFlat(C.land, GROUND, 0.2), lm = groundLayer(new THREE.Mesh(lg, rockify(mat(TX.ground))), 0); lm.material.depthWrite = false; lm.userData.big = true;
  /* bunn: usynlig, grov kopi 2 m under bakken som bare skriver dybde, så bakketopper skjuler bakkelag som ligger bak */
  if (TERR.H){ const base = new THREE.Mesh(terrFlat(C.land, GROUND - 2, 1.5), new THREE.MeshBasicMaterial({ colorWrite: false })); base.renderOrder = -5; scene.add(base); W.terrBase = base; } lm.receiveShadow = true; scene.add(lm);
  const gb = new GB(), wc = lin('#ffffff');
  for (const [r, holes] of C.land) for (const ring of [r, ...holes]){
    for (let i = 0; i < ring.length; i++){ const a = ring[i], b = ring[(i + 1) % ring.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
      const nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L;
      const v0 = gb.vert(a[0], GROUND, a[1], nx, 0, nz, 0, GROUND / 2, wc), v1 = gb.vert(b[0], GROUND, b[1], nx, 0, nz, L / 2, GROUND / 2, wc), v2 = gb.vert(b[0], -3, b[1], nx, 0, nz, L / 2, -1.5, wc), v3 = gb.vert(a[0], -3, a[1], nx, 0, nz, 0, -1.5, wc);
      gb.quad(v0, v3, v2, v1); }
  }
  const wallM = new THREE.MeshLambertMaterial({ map: TX.wall, side: THREE.DoubleSide }); scene.add(new THREE.Mesh(gb.build(), wallM));
  // flater
  const byK = {}; for (const a of C.areas) (byK[a.k] = byK[a.k] || []).push([a.r, a.h]);
  const AM = { grass: [TX.grass, 0.05], wood: [TX.wood, 0.05], plaza: [TX.cobble, 0.09], beach: [TX.sand, 0.04], rock: [TX.rock, 0.04], pitch: [TX.grass, 0.06], parking: [TX.road, 0.07], quay: [TX.quay, 0.03] };
  const ORD = { quay: 1, parking: 2, beach: 2, rock: 2, wood: 3, grass: 3, pitch: 4, plaza: 5 };
  for (const k in byK){ const [t, y] = AM[k] || [TX.ground, 0.03]; const m = groundLayer(new THREE.Mesh(terrFlat(byK[k], GROUND + 0.02, 0.2), (k === 'grass' || k === 'wood' ? m => rockify(m, k === 'wood') : x => x)(mat(t, { off: ORD[k] || 1 }))), ORD[k] || 1); m.userData.big = true; scene.add(m); if (k === 'parking'){ m.material.map = TX.flat.clone(); m.material.map.repeat.set(1 / 4, 1 / 4); m.material.map.needsUpdate = true; } }
  // brygger
  const pg = new GB(); for (const p of C.piers) ribbon(pg, p.p, Math.max(2.5, p.w), GROUND + 0.02, 0, 0, 2, WHITE);
  { const g = pg.build(); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 1.5); const m = new THREE.Mesh(g, mat(TX.deck)); m.receiveShadow = true; scene.add(m); }
}
const CARK = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link']);
const BIGK = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'motorway_link', 'trunk_link', 'primary_link', 'secondary_link']);
function buildRoads(){
  const asph = new GB(), asph2 = new GB(), walk = new GB(), cob = new GB(), foot = new GB(), grus = new GB(), curb = new GB(), JN = new Map(); W.junctions = JN;
  for (const r of C.roads){
    const car = CARK.has(r.k); TERR.comp = r.b ? bridgeComp(r) : null;
    if (car){
      ribbon(asph, r.p, r.w, GROUND + 0.03, 0, 1, 24, WHITE);
      if (r.k !== 'service' && !r.b){ const sl = r.sl || (r.w >= 9 ? 3.4 : 2.6), sr = r.sr || sl;
        walkStrip(walk, r.p, sl + 0.4, GROUND + 0.03, r.w / 2 + sl / 2 - 0.2); walkStrip(walk, r.p, sr + 0.4, GROUND + 0.03, -(r.w / 2 + sr / 2 - 0.2));
        W.lanes.push({ p: r.p, off: r.w / 2 + sl / 2, w: Math.max(1, sl - 0.6) }, { p: r.p, off: -(r.w / 2 + sr / 2), w: Math.max(1, sr - 0.6) }); }
      for (const e of [r.p[0], r.p[r.p.length - 1]]){ const key = Math.round(e[0]) + ',' + Math.round(e[1]); const j = JN.get(key) || { x: e[0], z: e[1], n: 0, w: 0, s: 0 }; j.n++; j.w = Math.max(j.w, r.w); if (r.k !== 'service' && !r.b) j.s = Math.max(j.s, Math.max(r.sl || 2.6, r.sr || 2.6)); JN.set(key, j); }
      if (r.k !== 'service' || r.w >= 5) W.carLanes.push({ p: r.p, w: r.w, o: r.o, n: r.n });
    } else if (r.k === 'pedestrian' || r.k === 'living_street'){ ribbon(cob, r.p, r.w, GROUND + 0.03, 0, 3, 3, WHITE); W.lanes.push({ p: r.p, off: 0, w: r.w * 0.7 }); }
    else { const mz = r.p[r.p.length >> 1][1], gr = r.k === 'path' || r.k === 'track' || (REGION !== 'flekk' && mz > 880) || REGION === 'flekk' && r.k !== 'footway';   // grussti i terrenget, heller i byen
      ribbon(gr ? grus : foot, r.p, r.w, GROUND + 0.03, 0, 2, 2, WHITE); W.lanes.push({ p: r.p, off: 0, w: r.w * 0.5 }); }
  }
  TERR.comp = null;
  // kryss: runde plater fyller hullene der veistykkene møtes
  const disc = (gb, x, z, rad, y, flat) => { const N = 20, c = gb.vert(x, y, z, 0, 1, 0, flat ? 0.5 : x / 6, z / 6, WHITE), vs = []; for (let i = 0; i <= N; i++){ const a = i / N * Math.PI * 2, px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad; vs.push(gb.vert(px, y, pz, 0, 1, 0, flat ? 0.5 : px / 6, flat ? pz / 24 : pz / 6, WHITE)); } for (let i = 0; i < N; i++) gb.tri(c, vs[i + 1], vs[i]); };
  for (const j of JN.values()){ if (j.n < 2) continue; disc(asph, j.x, j.z, j.w / 2, GROUND + 0.03, true); if (j.s) disc(walk, j.x, j.z, j.w / 2 + j.s, GROUND + 0.03); }
  const add = (gb, m, L) => { const me = groundLayer(new THREE.Mesh(gb.build(), m), L); scene.add(me); return me; };
  add(foot, (() => { const fm = mat(TX.walk.clone(), { off: 6, color: lin('#e0d8c8') }); fm.map.repeat.set(0.5, 0.5); fm.map.needsUpdate = true; return fm; })(), 6);
  { const c = cnv(256, 256), g = c.getContext('2d'), rr = rngSeed(4411); g.fillStyle = '#9a8f7c'; g.fillRect(0, 0, 256, 256);   // grus: småstein og jordflekker
    for (let i = 0; i < 5200; i++){ const v = rr(); g.fillStyle = `rgba(${110 + v * 90},${100 + v * 82},${84 + v * 70},${0.5 + rr() * 0.5})`; g.beginPath(); g.arc(rr() * 256, rr() * 256, 0.6 + rr() * 1.8, 0, 6.29); g.fill(); }
    for (let i = 0; i < 26; i++){ g.fillStyle = `rgba(70,58,40,${0.08 + rr() * 0.12})`; g.beginPath(); g.ellipse(rr() * 256, rr() * 256, 8 + rr() * 22, 5 + rr() * 12, rr() * 3, 0, 6.29); g.fill(); }
    const t = tex(c); t.repeat.set(1, 1); add(grus, mat(t, { off: 6 }), 6); }
  add(cutWalk(walk), mat(TX.walk, { off: 7 }), 7); add(cob, mat(TX.cobble, { off: 8 }), 8); add(asph, asphaltMat(), 9);
  for (const t of [TX.walk, TX.cobble]) t.repeat.set(1, 1);
  { const w = Math.ceil(BB[2] - BB[0]), h = Math.ceil(BB[3] - BB[1]), c = cnv(w, h), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const r of C.roads){ if (!CARK.has(r.k) && r.k !== 'pedestrian') continue; g.lineWidth = r.w + 6; g.beginPath(); r.p.forEach((q, i) => { const x = q[0] - BB[0], z = q[1] - BB[1]; i ? g.lineTo(x, z) : g.moveTo(x, z); }); g.stroke(); }
    const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 100 ? 1 : 0; W.road = m; W.rw = w; }
  // gatelys langs bilveier
  { const w = Math.ceil(BB[2] - BB[0]), h = Math.ceil(BB[3] - BB[1]), c = cnv(w, h), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const r of C.roads){ if (!CARK.has(r.k)) continue; g.lineWidth = r.w + 0.8; g.beginPath(); r.p.forEach((q, i) => { const x = q[0] - BB[0], z = q[1] - BB[1]; i ? g.lineTo(x, z) : g.moveTo(x, z); }); g.stroke(); }
    for (const j of JN.values()) if (j.n >= 2){ g.beginPath(); g.arc(j.x - BB[0], j.z - BB[1], j.w / 2 + 0.4, 0, 7); g.fill(); }
    const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 100 ? 1 : 0; W.carr = m; }
  const lamps = [];
  for (const r of C.roads){ if (!CARK.has(r.k) || r.k === 'service' || r.b) continue; let acc = 8 + R() * 18, tot = 0; const RL = lenOf(r.p);
    for (let i = 1; i < r.p.length; i++){ const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      while (acc < L){ const t = acc / L, side = lamps.length % 2 ? 1 : -1, o = r.w / 2 + 0.95, x = a[0] + (b[0] - a[0]) * t + nx * o * side, z = a[1] + (b[1] - a[1]) * t + nz * o * side;
        if (tot + acc > 7 && tot + acc < RL - 7 && !onCarriage(x, z, 0.2) && !bldAt(x, z)) lamps.push([x, z, Math.atan2(-nz * side, nx * side)]); acc += 28; }
      acc -= L; tot += L; } }
  // parklykter: lave, klassiske lykter langs gangveier og stier i byparkene (Wergelandsparken, Tresse, Festningen), hver 16. m
  const park = [];
  for (const r of C.roads){ if (!['footway', 'path', 'pedestrian', 'cycleway'].includes(r.k) || r.b) continue; let acc = 6;
    for (let i = 1; i < r.p.length; i++){ const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.1) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
      while (acc < L){ const t = acc / L, side = park.length % 2 ? 1 : -1, o = Math.max(1.5, (r.w || 2) / 2 + 0.95), x = a[0] + (b[0] - a[0]) * t + nx * o * side, z = a[1] + (b[1] - a[1]) * t + nz * o * side;
        const inTown = x > -700 && x < 800 && z > -650 && z < 700;
        if (inTown && !onCarriage(x, z, 4) && !bldAt(x, z) && !bldAt(x + 0.5, z) && !bldAt(x - 0.5, z) && !bldAt(x, z + 0.5) && !bldAt(x, z - 0.5) && !park.some(q => Math.hypot(q[0] - x, q[1] - z) < 11) && !lamps.some(q => Math.hypot(q[0] - x, q[1] - z) < 12)) park.push([x, z, Math.atan2(-nz * side, nx * side)]);
        acc += 16; }
      acc -= L; } }
  W.parkLamps = park;
  W.lampPos = lamps.concat(park);
  const pole = new THREE.CylinderGeometry(0.07, 0.1, 6.5, 6).translate(0, 3.25, 0), head = new THREE.BoxGeometry(0.9, 0.18, 0.32).translate(0.35, 6.45, 0);
  const pm = new THREE.InstancedMesh(pole, new THREE.MeshLambertMaterial({ color: lin('#2d3034') }), lamps.length), hm = new THREE.InstancedMesh(head, new THREE.MeshLambertMaterial({ color: lin('#2d3034'), emissive: 0x000000 }), lamps.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1);
  lamps.forEach((l, i) => { M.compose(new THREE.Vector3(l[0], GROUND, l[1]), Q.setFromAxisAngle(Y, l[2]), S1); pm.setMatrixAt(i, M); hm.setMatrixAt(i, M); });
  pm.castShadow = false; scene.add(pm, hm); W.lampHead = hm;
  { // parklykt: 3,6 m mørkegrønn stolpe med lanterne
    const pp = new THREE.CylinderGeometry(0.05, 0.08, 3.4, 6).translate(0, 1.7, 0), ph = new THREE.CylinderGeometry(0.2, 0.13, 0.42, 6).translate(0, 3.62, 0);
    const ppm = new THREE.InstancedMesh(pp, new THREE.MeshLambertMaterial({ color: lin('#20302a') }), park.length), phm = new THREE.InstancedMesh(ph, new THREE.MeshLambertMaterial({ color: lin('#e8dcc0'), emissive: 0x000000 }), park.length);
    park.forEach((l, i) => { M.makeTranslation(l[0], GROUND, l[1]); ppm.setMatrixAt(i, M); phm.setMatrixAt(i, M); });
    scene.add(ppm, phm); W.parkHead = phm; }
  const lp = new Float32Array((lamps.length + park.length) * 3); lamps.forEach((l, i) => { lp.set([l[0] + Math.cos(l[2]) * 0.45, GROUND + 6.3, l[1] - Math.sin(l[2]) * 0.45], i * 3); }); park.forEach((l, i) => lp.set([l[0], GROUND + 3.62, l[1]], (lamps.length + i) * 3));
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  W.glow = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xffd9a0, size: 1.6, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex() })); scene.add(W.glow);
  // Ett tegnekall for lysfeltene. Små ruter følger terrengshaderen.
  const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(8,8,4,4).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:glowTex(),color:0xffd9ad,transparent:true,
      blending:THREE.AdditiveBlending,depthWrite:false}), lamps.length+park.length);
  lamps.forEach(([x,z,a],i)=>pools.setMatrixAt(i,M.makeTranslation(
    x+.6*Math.cos(a),GROUND+.055,z-.6*Math.sin(a))));
  park.forEach(([x,z],i)=>pools.setMatrixAt(lamps.length+i,M.compose(new THREE.Vector3(x,GROUND+.055,z),new THREE.Quaternion(),new THREE.Vector3(.85,1,.85))));
  pools.renderOrder=24;
  pools.visible=false;
  scene.add(pools);
  W.pools=pools;
}
function nearestRoad(x, z){ let best = null; for (const r of C.roads){ if (!CARK.has(r.k)) continue; for (let i = 1; i < r.p.length; i++){ const a = r.p[i - 1], b = r.p[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz); if (!best || d < best.d){ const L = Math.sqrt(L2); best = { d, r, ux: dx / L, uz: dz / L, px, pz }; } } } return best; }
/* del av en polylinje mellom buelengde s0 og s1 */
function subLine(p, s0, s1){ const out = []; let acc = 0;
  for (let i = 1; i < p.length; i++){ const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) continue;
    const t0 = (s0 - acc) / L, t1 = (s1 - acc) / L;
    if (t1 >= 0 && t0 <= 1){ const u0 = Math.max(0, t0), u1 = Math.min(1, t1); if (!out.length) out.push([a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0]); out.push([a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1]); }
    acc += L; if (acc > s1) break; }
  return out; }
function buildLaneLines(){
  const wh = new GB(), ye = new GB(), WC = lin('#f2f2ee'), YC = lin('#f2b52a');
  const H = new Map(), CS = 20, ri = new Map(); C.roads.forEach((r, k) => { if (!CARK.has(r.k)) return; ri.set(r, k); for (let i = 1; i < r.p.length; i++){ const a = r.p[i - 1], b = r.p[i]; const x0 = Math.floor(Math.min(a[0], b[0]) / CS), x1 = Math.floor(Math.max(a[0], b[0]) / CS), z0 = Math.floor(Math.min(a[1], b[1]) / CS), z1 = Math.floor(Math.max(a[1], b[1]) / CS);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++){ const key = x + ',' + z; if (!H.has(key)) H.set(key, []); H.get(key).push([r, a, b]); } } });
  const inOther = (r, x, z) => { const l = H.get(Math.floor(x / CS) + ',' + Math.floor(z / CS)); if (!l) return false; for (const [o, a, b] of l){ if (o === r) continue; const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < o.w / 2 + 2.5) return true; } return false; };
  const pieces = (r, s0, s1, dash, gap) => { const out = []; for (let s = s0; s < s1; s += dash + gap){ const e = Math.min(s + dash, s1), seg = subLine(r.p, s, e); if (seg.length < 2) continue; const m = seg[Math.floor(seg.length / 2)]; if (!inOther(r, seg[0][0], seg[0][1]) && !inOther(r, seg[seg.length - 1][0], seg[seg.length - 1][1]) && !nearZebra([seg[0], m, seg[seg.length - 1]])) out.push(seg); } return out; };
  // stopp linjene 1 m før gangfeltene (stripen er 3 m bred)
  const zebra = (W.crossDrawn || []).map(p => [p[0], p[p.length - 1]]), nearZebra = seg => seg.some(([x, z]) => zebra.some(([a, b]) => { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 2.5; }));
  const jn = (q) => { const j = W.junctions.get(Math.round(q[0]) + ',' + Math.round(q[1])); return j && j.n >= 2 ? j.w / 2 + 3 : 0.5; };
  for (const r of C.roads){
    if (!CARK.has(r.k) || r.k === 'service' || r.k === 'living_street' || r.w < 5.5) continue;
    const L = lenOf(r.p), s0 = jn(r.p[0]), s1 = L - jn(r.p[r.p.length - 1]); if (s1 - s0 < 6) continue;
    const big = BIGK.has(r.k); TERR.comp = r.b ? bridgeComp(r) : null;
    // gul stiplet midtlinje på toveiskjørte gater (3 m strek, 9 m mellomrom i by)
    if (!r.o) for (const seg of pieces(r, s0, s1, 3, 9)) ribbon(ye, seg, 0.13, GROUND + 0.03, 0, 0, 1, YC);
    // envei med plass til to felt: hvit stiplet skillelinje
    else if (r.w >= 7) for (const seg of pieces(r, s0, s1, 3, 9)) ribbon(wh, seg, 0.12, GROUND + 0.03, 0, 0, 1, WC);
    // hvite kantlinjer på hovedgatene
    if (big && r.w >= 7) for (const seg of pieces(r, s0, s1, 2, 0)){ ribbon(wh, seg, 0.12, GROUND + 0.03, r.w / 2 - 0.35, 0, 1, WC); ribbon(wh, seg, 0.12, GROUND + 0.03, -(r.w / 2 - 0.35), 0, 1, WC); }
  }
  TERR.comp = null;
  scene.add(groundLayer(new THREE.Mesh(wh.build(), mat(null, { color: lin('#f0f0ea'), off: 11 })), 11), groundLayer(new THREE.Mesh(ye.build(), mat(null, { color: lin('#e9b030'), off: 11 })), 11));
}
/* kantstein av granitt med høyde (13 cm over veien, 22 cm bred). Senket ved gangfelt, åpen i kryss og innkjørsler til andre veier.
   Delt i biter på høyst 3 m så terrenget løfter dem riktig, og samlet i ruter på 200 m som skjules etter 500 m. */
function buildCurbs(){
  const ends = []; for (const p of W.crossDrawn) ends.push(p[0], p[p.length - 1]);
  const nearCross = (x, z) => ends.some(e => Math.hypot(e[0] - x, e[1] - z) < 1.9);
  const cells = new Map(), H = 0.13, Wd = 0.22, y0 = GROUND + 0.03;
  const gbAt = (x, z) => { const k = Math.floor(x / 200) + ',' + Math.floor(z / 200); if (!cells.has(k)) cells.set(k, new GB()); return cells.get(k); };
  function piece(ax, az, bx, bz, nx, nz, h){   // n peker ut fra veien
    const gb = gbAt((ax + bx) / 2, (az + bz) / 2), top = y0 + h, ox = nx * Wd, oz = nz * Wd, L = Math.hypot(bx - ax, bz - az);
    const a = gb.vert(ax, top, az, 0, 1, 0, 0, 0, WHITE), b = gb.vert(bx, top, bz, 0, 1, 0, L, 0, WHITE), c = gb.vert(bx + ox, top, bz + oz, 0, 1, 0, L, 1, WHITE), d = gb.vert(ax + ox, top, az + oz, 0, 1, 0, 0, 1, WHITE);
    gb.quad(a, d, c, b);
    if (h > 0.03){ const e = gb.vert(ax, y0, az, -nx, 0, -nz, 0, 0, WHITE), f = gb.vert(bx, y0, bz, -nx, 0, -nz, L, 0, WHITE), g2 = gb.vert(bx, top, bz, -nx, 0, -nz, L, 1, WHITE), k = gb.vert(ax, top, az, -nx, 0, -nz, 0, 1, WHITE); gb.quad(e, f, g2, k); }
  }
  for (const r of C.roads){
    if (!CARK.has(r.k) || r.k === 'service' || r.b) continue;
    for (const side of [1, -1]){
      for (let i = 1; i < r.p.length; i++){
        const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue;
        const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz * side, nz = ux * side, off = r.w / 2;
        const n = Math.max(1, Math.ceil(L / 3)); let run = null;
        const flush = () => { if (run && run.t1 > run.t0){ piece(a[0] + ux * run.t0 + nx * off, a[1] + uz * run.t0 + nz * off, a[0] + ux * run.t1 + nx * off, a[1] + uz * run.t1 + nz * off, nx, nz, run.h); } run = null; };
        for (let k = 0; k < n; k++){
          const t0 = L * k / n, t1 = L * (k + 1) / n, tm = (t0 + t1) / 2, x = a[0] + ux * tm + nx * (off + 0.35), z = a[1] + uz * tm + nz * (off + 0.35);
          const h = inAsphalt(x, z) || insideBld(x, z) || !onLand(x, z) ? -1 : nearCross(x - nx * 0.35, z - nz * 0.35) ? 0.02 : H;
          if (run && run.h === h){ run.t1 = t1; if (run.t1 - run.t0 >= 3) flush(); continue; }
          flush(); if (h >= 0) run = { t0, t1, h };
        }
        flush();
      }
    }
  }
  const m = new THREE.MeshLambertMaterial({ map: TX.flat, color: lin('#a4a29a'), side: THREE.DoubleSide });
  for (const gb of cells.values()){ const me = new THREE.Mesh(gb.build(), m); me.receiveShadow = true; scene.add(me); cullAdd(me, 500); }
}
function buildMarkings(){
  const zb = new GB();
  W.crossDrawn=[];
  function stripe(p){
    const points=crossEdges(p);
    if(!points)return;
    W.crossDrawn.push(points);
    ribbon(zb,points,3,GROUND+.035,0,1,1,WHITE);
  }
  const seen = [], dup = (x, z) => { for (const q of seen) if (Math.hypot(q[0] - x, q[1] - z) < 6) return true; seen.push([x, z]); return false; };
  for (const c of [...C.cross].sort((a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0))){
    if (!c.m) continue;
    { const q = c.p ? c.p[Math.floor(c.p.length / 2)] : c.n; if (c.p && c.p.length === 2) { if (dup((c.p[0][0] + c.p[1][0]) / 2, (c.p[0][1] + c.p[1][1]) / 2)) continue; } else if (dup(q[0], q[1])) continue; }
    if (c.p){ stripe(c.p); continue; }
    // punkt-gangfelt: prøv hver vei som går gjennom punktet (ved kryss er nærmeste vei ofte tverrveien)
    { const x = c.n[0], z = c.n[1], cand = roadSegs(x, z, 6).map(([a, b, w]) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, L2 = L * L; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); return { d: Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), ux: dx / L, uz: dz / L, w }; }).filter(r => r.d <= 4).sort((p, q) => p.d - q.d);
      for (const r of cand){ const hw = r.w / 2 + 0.2, P = [[x + r.uz * hw, z - r.ux * hw], [x - r.uz * hw, z + r.ux * hw]]; if (crossEdges(P)){ stripe(P); break; } } }
  }
  const zm = mat(TX.zebra, { off: 10, transparent: true }); scene.add(groundLayer(new THREE.Mesh(zb.build(), zm), 10));
  buildLaneLines(); buildCurbs();
  // lyskryss: én stolpe på hver side av veien, med lys som skifter
  W.signals = [];
  const poleG = new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6).translate(0, 1.7, 0), headG = new THREE.BoxGeometry(0.3, 0.9, 0.25).translate(0, 3.2, 0), lampG = new THREE.CircleGeometry(0.09, 10);
  const poleM = new THREE.MeshLambertMaterial({ color: lin('#2a2c30') }), lampM = ['#ff2a1a', '#ffb000', '#18e070'].map(c => new THREE.MeshBasicMaterial({ color: lin(c) })), offM = new THREE.MeshBasicMaterial({ color: 0x222222 });
  const done = [];
  for (const sgl of C.signals){
    if (done.some(d => Math.hypot(d[0] - sgl[0], d[1] - sgl[1]) < 9)) continue; done.push(sgl);
    const nr = nearestRoad(sgl[0], sgl[1]); if (!nr || nr.d > 8) continue; const o = nr.r.w / 2 + 1.0;
    for (const side of [1, -1]){
      let x = null, z = null;
      for (const t of [0, 4, -4, 7, -7, 10, -10, 14, -14]){ const cx = nr.px + nr.ux * t + nr.uz * o * side, cz = nr.pz + nr.uz * t - nr.ux * o * side; if (!onCarriage(cx, cz, 0.2) && !insideBldSafe(cx, cz)){ x = cx; z = cz; break; } }
      if (x === null) continue;
      const g = new THREE.Group(); g.position.set(x, GROUND + 0.03, z); g.rotation.y = Math.atan2(nr.ux, nr.uz) + (side > 0 ? 0 : Math.PI);
      g.add(new THREE.Mesh(poleG, poleM)); g.add(new THREE.Mesh(headG, poleM));
      const lamps = [0, 1, 2].map(i => { const l = new THREE.Mesh(lampG, offM); l.position.set(0, 3.47 - i * 0.27, 0.13); g.add(l); return l; });
      scene.add(g); W.signals.push({ x, z, ux: nr.ux, uz: nr.uz, lamps, along: Math.abs(nr.ux) > Math.abs(nr.uz) });
    }
  }
  W.lampM = lampM; W.offM = offM;
  // busstopp: skilt og leskur
  /* holdeplasser: stolpe på fortauet, skur bare der fortauet er bredt nok, alltid bort fra kjørebanen */
  const shM = new THREE.MeshLambertMaterial({ color: lin('#30343a') }), glM = new THREE.MeshPhongMaterial({ color: 0x9fc4d8, transparent: true, opacity: 0.35 }), ylM = new THREE.MeshLambertMaterial({ color: lin('#e8c21c') }), sgM = new THREE.MeshLambertMaterial({ color: lin('#2f7d4a') });
  W.stopParts = [];
  for (const st of C.stops){ const nr = nearestRoad(st.x, st.z); if (!nr || nr.d > 14) continue;
    const sd = Math.sign((st.x - nr.px) * nr.uz - (st.z - nr.pz) * nr.ux) || 1, ox = nr.uz * sd, oz = -nr.ux * sd;   // (ox, oz) peker ut fra veien
    const rw = nr.r.w / 2, sw = (sd < 0 ? nr.r.sl : nr.r.sr) || nr.r.sl || (nr.r.w >= 9 ? 3.4 : 2.6);
    let so = 0, sx = 0, sz = 0, found = false;   // første ledige plass på fortauet, litt fram eller tilbake langs veien om nødvendig
    for (const along of [0, 4, -4, 8, -8]) { for (const k of [0.8, 1.1, 1.5]){ if (k > sw - 0.4 && k !== 0.8) break; so = rw + k; sx = nr.px + ox * so + nr.ux * along; sz = nr.pz + oz * so + nr.uz * along;
      if (!insideBldSafe(sx, sz) && !onCarriage(sx, sz, 0.15)){ found = true; break; } } if (found) break; }
    if (!found) continue; st.x = sx; st.z = sz;
    const g = new THREE.Group(); g.position.set(sx, GROUND + 0.03, sz); g.rotation.y = Math.atan2(ox, oz);   // lokal +z ut fra veien, lokal +x langs veien
    const L2W = (lx, lz) => [sx + oz * lx + ox * lz, sz - ox * lx + oz * lz];
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 6).translate(0, 1.3, 0), poleM)); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.04).translate(0, 2.5, 0), sgM));
    g.add(new THREE.Mesh(new THREE.BoxGeometry(12, 0.02, 0.12).translate(0, 0.01, -(so - rw) + 0.08), ylM));   // gul linje på kantsteinen
    const z1 = sw - 0.15 - (so - rw), d = 1.3, z0 = z1 - d; let parts = [[0, 0]];
    if (sw >= 2.2 && z0 > -0.2){
      const ok = x0 => [[x0, z0], [x0 + 3.4, z0], [x0, z1], [x0 + 3.4, z1]].every(([lx, lz]) => { const w = L2W(lx, lz); return !onCarriage(w[0], w[1], 0.1) && !insideBldSafe(w[0], w[1]); });
      const x0 = ok(0.5) ? 0.5 : ok(-3.9) ? -3.9 : null;
      if (x0 !== null){ const xc = x0 + 1.7, zc = (z0 + z1) / 2;
        g.add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, d + 0.2).translate(xc, 2.4, zc), shM));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.05).translate(xc, 1.2, z1), glM));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.2, d).translate(x0 < 0 ? x0 : x0 + 3.4, 1.2, zc), glM));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.4).translate(xc, 0.48, z1 - 0.3), shM));
        for (const lx of [x0 + 0.1, x0 + 3.3]) g.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.4, 0.08).translate(lx, 1.2, z0 + 0.05), shM));
        parts = parts.concat([[x0, z0], [x0 + 3.4, z0], [x0, z1], [x0 + 3.4, z1]]); } }
    const sp = { n: st.n, pts: parts.map(([lx, lz]) => L2W(lx, lz)), shelter: parts.length > 1, f: { x: sx, z: sz, c: oz, s: ox, a: Math.atan2(ox, oz) }, L2W, so, rw, z0, z1, big: nr.r.w >= 9 || ['primary', 'secondary', 'trunk'].includes(nr.r.k) };
    if (sp.shelter){ const x0 = parts[1][0]; sp.wx = x0 < 0 ? x0 : x0 + 3.4; } W.stopParts.push(sp); scene.add(g); }
}
function onCarriage(x, z, r = 0){ if (!W.carr) return false; const W0 = Math.ceil(BB[2] - BB[0]); for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]){ const ix = Math.floor(x + dx - BB[0]), iz = Math.floor(z + dz - BB[1]); if (ix >= 0 && iz >= 0 && ix < W0 && W.carr[iz * W0 + ix]) return true; } return false; }
function lenOf(p){ let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
function insideBldSafe(x, z){ return W.bIndex ? !!insideBld(x, z, 0.3) : false; }
/* lysfaser: veier øst-vest og nord-sør får grønt annenhver gang (30 s syklus) */
function signalState(along, t){ const ph = (t % 30) / 30, mine = along ? ph < 0.5 : ph >= 0.5, local = along ? ph : (ph + 0.5) % 1; return mine ? (local < 0.42 ? 2 : 1) : 0; }
function signalsUpdate(t){ if (!W.signals) return; for (const s of W.signals){ const st = signalState(s.along, t); s.lamps.forEach((l, i) => { l.material = (i === 0 && st === 0) || (i === 1 && st === 1) || (i === 2 && st === 2) ? W.lampM[i] : W.offM; }); } }
function glowTex(){ const c = cnv(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,220,160,.6)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

/* ---------------- bygg ---------------- */
const holyT = t => t === 'church' || t === 'cathedral' || t === 'chapel';
const HOUSEY = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'boathouse', 'cabin', 'hut', 'shed', 'garage', 'farm', 'bungalow']);
const PAL = { wood: ['#f4f1ea', '#f4f1ea', '#f4f1ea', '#efe6cf', '#e9dcc1', '#dfe3e3', '#f1e2b8', '#c9533e', '#e8d3a2', '#d8e0d4'],
  plaster: ['#efe5cf', '#e8d8b8', '#ddd2c0', '#f0e3c4', '#e7c9a8', '#d9d6cf', '#f2ead9', '#cbbfa8', '#e3b9a0', '#d7c4a0', '#ead58f', '#c9d4c2', '#dcbcae', '#c3cfd6', '#f3efe6', '#e2c27a'],
  arch: ['#e9d9b6', '#e6c9a5', '#d9cfbd', '#ead58f', '#dcbcae', '#cdd6c6', '#f0e6d2', '#d6b38c'], funk: ['#f3f0ea', '#e9e5dc', '#dcd9d2', '#e8e0cc', '#d4dbe0'],
  brick: ['#ffffff', '#f0e6e0', '#e6d6cc'], stone: ['#ded6c6', '#cfc6b4', '#e6dfd0'], glass: ['#ffffff', '#e8f0f4'], plain: ['#d6d1c6', '#c9c3b6', '#b9b9b4', '#d8cdb8'] };
function cssCol(s){ try { const c = new THREE.Color(); c.setStyle(s.replace(/^([0-9a-f]{6})$/i, '#$1')); return c.getHexString(); } catch (e) { return null; } }
function styleOf(b){
  const t = b.t, n = (b.n || '').toLowerCase(), L = b.L || Math.max(1, Math.round((b.h - 1) / 3.2)), r = rngSeed(Math.abs(Math.round(b.r[0][0] * 7 + b.r[0][1] * 13)) + 7);
  let kind = 'plaster', roof = 'flat', shop = false, fh = 3.2, bay = 3.0;
  if (HOUSEY.has(t) || ((t === 'apartments' || t === 'residential' || t === 'yes') && L <= 3 && b.r.length <= 8 && r() < 0.75)) { kind = t === 'garage' || t === 'shed' ? 'plain' : 'wood'; roof = 'gable'; fh = 2.9; bay = 2.6; }
  if (t === 'commercial' || t === 'retail' || b.sh || b.am === 'restaurant' || b.am === 'cafe' || b.am === 'bar' || b.am === 'pub'){ kind = r() < 0.6 ? 'plaster' : (r() < 0.5 ? 'brick' : 'stone'); shop = true; roof = 'flat'; }
  if (t === 'office' || t === 'hotel' || t === 'university' || t === 'hospital'){ kind = L >= 9 ? 'glass' : (r() < 0.5 ? 'stone' : 'plaster'); shop = t === 'hotel'; }
  if (t === 'apartments' && L >= 4){ kind = r() < 0.55 ? 'plaster' : (r() < 0.6 ? 'brick' : 'stone'); shop = L >= 4 && r() < 0.55; }
  if (t === 'warehouse' || t === 'industrial' || t === 'garages' || t === 'service' || t === 'storage_tank' || t === 'parking' || t === 'transportation'){ kind = 'plain'; bay = 6; }
  if (t === 'church' || t === 'cathedral' || t === 'chapel'){ kind = 'gothic'; roof = 'gable'; shop = false; fh = 5; bay = 2.6; }
  if (t === 'public' || t === 'civic' || t === 'government' || t === 'townhall' || t === 'school' || n.includes('rådhus')){ kind = r() < 0.5 ? 'stone' : 'brick'; }
  { const cx = b.r[0][0], cz = b.r[0][1];
    if (Math.hypot(cx + 111, cz - 565) < 170 && b.h < 13 && !holyT(t)){ kind = 'wood'; roof = 'gable'; shop = r() < 0.5; fh = 2.9; bay = 2.6; b.__sea = true; }   /* sjøhusene på Fiskebrygga */
    if (cz < -230 && b.h < 10 && !holyT(t) && kind !== 'plain'){ kind = 'wood'; roof = 'gable'; fh = 2.9; bay = 2.6; }   /* Posebyen */
    if (REGION === 'by' && cx > 470 && cx < 900 && cz > -260 && cz < 90 && L >= 3 && !holyT(t) && !b.mat && (t === 'apartments' || t === 'residential' || t === 'yes' || t === 'commercial' || t === 'office')){ kind = 'funk'; roof = 'flat'; b.__tangen = true; }   /* Tangen: moderne blokker (avgrensningen er omtrentlig, MÅ VERIFISERES) */ }
  if (kind === 'plaster' || kind === 'stone'){ const q = r(); if (q < 0.3) kind = 'arch'; else if (q < 0.5 && L >= 3) kind = 'funk'; }
  if (b.mat === 'wood') kind = 'wood'; if (b.mat === 'brick') kind = 'brick'; if (b.mat === 'glass') kind = 'glass';
  if (b.rs === 'gabled' || b.rs === 'hipped' || b.rs === 'half-hipped') roof = 'gable'; if (b.rs === 'flat') roof = 'flat'; if (['pyramidal', 'spire', 'cone', 'dome', 'onion'].includes(b.rs)) roof = 'pyramid';
  const pal = PAL[kind] || PAL.stone; let col = pal[Math.floor(r() * pal.length)]; if (b.c){ const cc = cssCol(b.c); if (cc) col = '#' + cc; }
  if(!b.c && !b.__sea && REGION==='by' && kind==='wood' && b.r[0][1] < -230)
    col=['#f5f2e8','#eceae3','#fff8ea','#e4e4dc','#f4eee0'][Math.abs(Math.round(b.r[0][0]+b.r[0][1]))%5];
  if (b.__tangen && !b.c) col = ['#ecebe7', '#d9d6cf', '#5f5d5a', '#8c8277', '#ecebe7', '#b9b6ae'][Math.floor(r() * 6)];
  if (!b.c && !b.rc && roof === 'gable' && kind === 'wood' && REGION === 'by' && b.r[0][1] < -230) b.rc = ['#9a4a33', '#8c3a2c', '#a85a3c', '#7a3326', '#3b3d42'][Math.abs(Math.round(b.r[0][0] * 3 + b.r[0][1])) % 5];   /* Posebyen: mest teglrøde tak (MÅ VERIFISERES) */
  const holy = holyT(t); if (holy) col = '#e4e1da'; if (b.__sea && !b.c) col = ['#9c2f22', '#c9842e', '#f2efe8', '#7a2a20', '#d9a441', '#f2efe8'][Math.floor(r() * 6)];
  const rc = b.rc && cssCol(b.rc) ? '#' + cssCol(b.rc) : (roof === 'gable' ? ['#8c3a2c', '#7a3326', '#3b3d42', '#2f3236', '#5a5d61', '#9a4a33'][Math.floor(r() * 6)] : ['#a7a8aa', '#9c9a94', '#b3b1aa', '#8f9296'][Math.floor(r() * 4)]);
  const rc2 = holy ? (roof === 'pyramid' ? '#5d8f7a' : '#4a4e53') : (roof === 'pyramid' ? '#4f5357' : rc);
  return { kind, roof, shop, fh, bay, col, rc: rc2, L, holy, tangen: !!b.__tangen };
}
function nearStreet(x, z){ const ix = Math.floor(x - BB[0]), iz = Math.floor(z - BB[1]); if (!W.road || ix < 0 || iz < 0 || ix >= W.rw) return false; return W.road[iz * W.rw + ix] === 1; }
function signedArea(r){ let a = 0; for (let i = 0; i < r.length; i++){ const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
function obb(r){
  let best = null;
  for (let i = 0; i < r.length; i++){ const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let mnu = 1e9, mxu = -1e9, mnv = 1e9, mxv = -1e9;
    for (const p of r){ const u = p[0] * ux + p[1] * uz, v = -p[0] * uz + p[1] * ux; mnu = Math.min(mnu, u); mxu = Math.max(mxu, u); mnv = Math.min(mnv, v); mxv = Math.max(mxv, v); }
    const A = (mxu - mnu) * (mxv - mnv); if (!best || A < best.A) best = { A, ux, uz, mnu, mxu, mnv, mxv }; }
  return best;
}
const SHOPN = ['KAFFEBAREN', 'SØRLANDSBAKST', 'ANTIKVARIAT', 'BLOMSTER', 'FISKEHALLEN', 'APOTEK', 'BOKHANDEL', 'URMAKER', 'PIZZERIA', 'FRISØR', 'IS & VAFLER', 'SKOMAKER', 'KUNST', 'VINBAR', 'SYKKEL', 'BAKERI'];
const AWN = ['#8a1f22', '#1f3d5a', '#2f5a3a', '#3a3a3a', '#7a5a1f', '#5a2a4a'];
function boxQ(g, x, z, y0, y1, sx, sz, col, top = true){   /* akse-rettet boks uten bunn, til takdetaljer */
  const P = [[x - sx, z - sz], [x + sx, z - sz], [x + sx, z + sz], [x - sx, z + sz]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < 4; i++){ const a = P[i], c = P[(i + 1) % 4], [nx, nz] = N[i]; g.quad(g.vert(a[0], y0, a[1], nx, 0, nz, 0, 0, col), g.vert(a[0], y1, a[1], nx, 0, nz, 0, 0.2, col), g.vert(c[0], y1, c[1], nx, 0, nz, 0.2, 0.2, col), g.vert(c[0], y0, c[1], nx, 0, nz, 0.2, 0, col)); }
  if (top) g.quad(g.vert(P[0][0], y1, P[0][1], 0, 1, 0, 0, 0, col), g.vert(P[3][0], y1, P[3][1], 0, 1, 0, 0, 0.2, col), g.vert(P[2][0], y1, P[2][1], 0, 1, 0, 0.2, 0.2, col), g.vert(P[1][0], y1, P[1][1], 0, 1, 0, 0.2, 0, col));
}
function facadeDetail(gbOf, st, a, c, nx, nz, L, base, eave, col){
  fronts(st,a,c,nx,nz,L,base,eave);
  const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, R2 = rngSeed(Math.abs(Math.round(a[0] * 31 + a[1] * 17)) + 3); R2(); R2();   // de første tallene er for like for nabofasader
  const awn = R2() < 0.72;
  if (st.shop && eave - base > 6){
    // markise over butikkvinduene
    const g = gbOf('awn'), ac = lin(AWN[Math.floor(R2() * AWN.length)]), w0 = 0.6, w1 = L - 0.6, y0 = base + 4.15, y1 = base + 3.55, o = awn ? 1.25 : 0;
    const P = (t, out, y) => [a[0] + ux * t + nx * out, y, a[1] + uz * t + nz * out];
    const p0 = P(w0, 0.05, y0), p1 = P(w1, 0.05, y0), p2 = P(w1, o, y1), p3 = P(w0, o, y1);
    if (awn){ const v0 = g.vert(...p0, nx * 0.4, 0.9, nz * 0.4, 0, 0, ac), v1 = g.vert(...p1, nx * 0.4, 0.9, nz * 0.4, (w1 - w0) / 0.6, 0, ac), v2 = g.vert(...p2, nx * 0.4, 0.9, nz * 0.4, (w1 - w0) / 0.6, 1, ac), v3 = g.vert(...p3, nx * 0.4, 0.9, nz * 0.4, 0, 1, ac); g.quad(v0, v1, v2, v3);
    const q0 = g.vert(...p3, nx, 0, nz, 0, 1, ac), q1 = g.vert(...p2, nx, 0, nz, (w1 - w0) / 0.6, 1, ac), q2 = g.vert(p2[0], y1 - 0.25, p2[2], nx, 0, nz, (w1 - w0) / 0.6, 1.2, ac), q3 = g.vert(p3[0], y1 - 0.25, p3[2], nx, 0, nz, 0, 1.2, ac); g.quad(q0, q1, q2, q3); }
    // skilt
    if (L > 5){ const sg = gbOf('sign'), k = Math.floor(R2() * SHOPN.length), sw = Math.min(L * 0.55, 5.5), t0 = (L - sw) / 2, y = base + 4.35, wc = lin('#ffffff');
      const u0 = (k % 4) / 4, v0s = Math.floor(k / 4) / 4; const s0 = P(t0, 0.12, y), s1 = P(t0 + sw, 0.12, y), s2 = P(t0 + sw, 0.12, y + 0.55), s3 = P(t0, 0.12, y + 0.55);
      const e0 = sg.vert(...s0, nx, 0, nz, u0 + 0.25, 1 - v0s - 0.25, wc), e1 = sg.vert(...s1, nx, 0, nz, u0, 1 - v0s - 0.25, wc), e2 = sg.vert(...s2, nx, 0, nz, u0, 1 - v0s, wc), e3 = sg.vert(...s3, nx, 0, nz, u0 + 0.25, 1 - v0s, wc); sg.quad(e0, e1, e2, e3);
      if (L > 7 && R2() < 0.45){ // utstikkerskilt med jernarm, vinkelrett på fasaden
        const t = R2() < 0.5 ? 0.9 : L - 0.9, yb = base + 4.9, h = 0.6, o0 = 0.25, o1 = 1.25, k2 = Math.floor(R2() * SHOPN.length), uu = (k2 % 4) / 4, vv = Math.floor(k2 / 4) / 4;
        const b0 = P(t, o0, yb), b1 = P(t, o1, yb), b2 = P(t, o1, yb + h), b3 = P(t, o0, yb + h);
        sg.quad(sg.vert(...b0, ux, 0, uz, uu, 1 - vv - 0.25, wc), sg.vert(...b1, ux, 0, uz, uu + 0.25, 1 - vv - 0.25, wc), sg.vert(...b2, ux, 0, uz, uu + 0.25, 1 - vv, wc), sg.vert(...b3, ux, 0, uz, uu, 1 - vv, wc));
        const gi = gbOf('trim'), iron = lin('#2a2a2a'), a0 = P(t, 0, yb + h + 0.1), a1 = P(t, o1 + 0.1, yb + h + 0.1);
        gi.quad(gi.vert(a0[0], a0[1] - 0.04, a0[2], 0, 1, 0, 0, 0, iron), gi.vert(a1[0], a1[1] - 0.04, a1[2], 0, 1, 0, 0, 0, iron), gi.vert(a1[0], a1[1] + 0.04, a1[2], 0, 1, 0, 0, 0, iron), gi.vert(a0[0], a0[1] + 0.04, a0[2], 0, 1, 0, 0, 0, iron)); } }
  }
  // balkonger på bygårder
  if (!st.shop && (st.kind === 'plaster' || st.kind === 'brick' || st.kind === 'stone' || st.kind === 'funk' || st.kind === 'arch') && (eave - base) > 9 && (R2() < 0.55 || st.tangen)){
    const g = gbOf('trim'), bc = col.clone().multiplyScalar(0.95), rail = st.tangen ? lin('#8fa6b2') : col.clone().lerp(lin('#ffffff'), 0.35), n = Math.floor(L / (st.bay * 2));   // Tangen: glassrekkverk
    for (let f = 1; base + f * st.fh * 2 + 1 < eave; f++) for (let k = 0; k < n; k++){ if ((k + f) % 2) continue; const t = (k + 0.5) * (L / n), y = base + f * st.fh * 2 - 0.1, hw = 0.75, o = 0.95;
      const P = (dt, out, yy) => [a[0] + ux * (t + dt) + nx * out, yy, a[1] + uz * (t + dt) + nz * out];
      const slab = [P(-hw, 0, y), P(hw, 0, y), P(hw, o, y), P(-hw, o, y)]; const s0 = g.vert(...slab[0], 0, 1, 0, 0, 0, bc), s1 = g.vert(...slab[1], 0, 1, 0, 0, 0, bc), s2 = g.vert(...slab[2], 0, 1, 0, 0, 0, bc), s3 = g.vert(...slab[3], 0, 1, 0, 0, 0, bc); g.quad(s0, s1, s2, s3);
      const fr = [P(-hw, o, y), P(hw, o, y), P(hw, o, y + 1.0), P(-hw, o, y + 1.0)]; const r0 = g.vert(...fr[0], nx, 0, nz, 0, 0, rail), r1 = g.vert(...fr[1], nx, 0, nz, 0, 0, rail), r2 = g.vert(...fr[2], nx, 0, nz, 0, 0, rail), r3 = g.vert(...fr[3], nx, 0, nz, 0, 0, rail); g.quad(r0, r1, r2, r3);
      for (const sd of [-hw, hw]){ const q = [P(sd, 0, y), P(sd, o, y), P(sd, o, y + 1.0), P(sd, 0, y + 1.0)], sh = rail.clone().multiplyScalar(0.8); const w0 = g.vert(...q[0], ux, 0, uz, 0, 0, sh), w1 = g.vert(...q[1], ux, 0, uz, 0, 0, sh), w2 = g.vert(...q[2], ux, 0, uz, 0, 0, sh), w3 = g.vert(...q[3], ux, 0, uz, 0, 0, sh); g.quad(w0, w1, w2, w3); } }
  }
}
const BTILE = REGION === 'flekk' ? 420 : 220;   // spredte småhus på Flekkerøya: større ruter gir færre tegnekall
function buildBuildings(){
  const GBs = {}; let TILE = ''; const gbOf = k => GBs[k + TILE] || (GBs[k + TILE] = Object.assign(new GB(), { mk: k }));
  const colTmp = new THREE.Color();
  W.bIndex = new Map(); const CELL = 24;
  C.bld.forEach((b, bi) => {
    if (b.t === 'roof' || b.t === 'carport') return;
    const lmp = typeof isLmPart === 'function' && isLmPart(b); if ((typeof isDomPart === 'function' && isDomPart(b)) || lmp){ if (!lmp) DOM.parts.push(b); const r = b.r.slice(); if (signedArea(r) < 0) r.reverse(); const bb = [1e9, 1e9, -1e9, -1e9]; for (const p of r){ bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]); }
      const rec = { r, bb, h: b.h, b }; W.bld.push(rec); for (let gx = Math.floor(bb[0] / CELL); gx <= Math.floor(bb[2] / CELL); gx++) for (let gz = Math.floor(bb[1] / CELL); gz <= Math.floor(bb[3] / CELL); gz++){ const k = gx * 10007 + gz; if (!W.bIndex.has(k)) W.bIndex.set(k, []); W.bIndex.get(k).push(rec); } return; }
    const st = styleOf(b), base = GROUND + (b.m || 0), initialTop = GROUND + b.h; let r = b.r.slice(); if (signedArea(r) < 0) r.reverse();
    if (TERR.H){ let lo = 1e9; for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length], n = Math.max(1, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2)); for (let k = 0; k <= n; k++) lo = Math.min(lo, terrD(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n)); } const [mn,mx]=footRange(b);
      b.gy=lo; b.foot=Math.min(mn,lo);
      TERR.anchor=lo;
      if(!b.m && Number.isFinite(mx))b.lift=Math.max(0,mx-lo-b.h+2.6); }
    const top=initialTop+(b.lift||0);
    TILE = '|' + Math.floor(r[0][0] / BTILE) + ',' + Math.floor(r[0][1] / BTILE);
    const col = lin(st.col);
    const ob = obb(r), rectish = ob && Math.abs(signedArea(r)) / ob.A > 0.82, w = ob ? ob.mxv - ob.mnv : 0, l = ob ? ob.mxu - ob.mnu : 0;
    const gable = st.roof === 'gable' && rectish && Math.min(w, l) < 22 && (b.h < 24 || b.pt);
    const pyr = st.roof === 'pyramid', minS = Math.min(w, l) || 4;
    let roofH = gable ? Math.min(Math.min(w, l) * 0.42, 5.5) : 0;
    if (pyr) roofH = b.rh ? +b.rh : (b.m && (b.h - b.m) > minS * 1.2 ? b.h - b.m : Math.min(minS * 1.4, (b.h - (b.m || 0)) * 0.45));
    if (gable && b.rh) roofH = +b.rh;
    const eave = pyr && b.m && roofH >= b.h - b.m - 0.1 ? base : Math.max(base + (b.pt ? 0.5 : 2.4), top - roofH);
    // vegger (ytre ring + gårdsrom)
    const rings = [r, ...(b.i || []).map(h => { const hh = h.slice(); if (signedArea(hh) > 0) hh.reverse(); return hh; })];
    for (const ring of rings){
      let acc = 0;
      for (let i = 0; i < ring.length; i++){
        const a = ring[i], c = ring[(i + 1) % ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.05) continue;
        const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L;   // utover for mot-klokka ring i (x, z)
        if(!b.m && (b.foot<b.gy-.001 || b.lift>0)){
          const g=gbOf('trim'), y=GROUND+b.foot-b.gy-.04, stone=lin('#777469');
          const v=(p,h)=>g.vert(p[0],h,p[1],nx,0,nz,0,0,stone);
          g.quad(v(a,y),v(a,base),v(c,base),v(c,y));
        }
        const seg = (gbk, y0, y1, vOff, fh, bay) => { const g = gbOf(gbk); // Hele vindusfag og etasjer mellom hjørner og gesims.
          const rows=Math.max(1,Math.round((y1-y0)/fh));
          fh=2*(y1-y0)/rows;
          const u0=Math.floor(acc/bay)%2*.5, u1=u0+Math.max(1,Math.round(L/bay))*.5;   /* teksturen har 2 fag × 2 etasjer */
          const v0 = g.vert(a[0], y0, a[1], nx, 0, nz, u0, (y0 - base - vOff) / fh + 0, col), v1 = g.vert(c[0], y0, c[1], nx, 0, nz, u1, (y0 - base - vOff) / fh, col), v2 = g.vert(c[0], y1, c[1], nx, 0, nz, u1, (y1 - base - vOff) / fh, col), v3 = g.vert(a[0], y1, a[1], nx, 0, nz, u0, (y1 - base - vOff) / fh, col); g.quad(v0, v3, v2, v1); };   /* forsiden utover */
        if (eave - base < 0.3) { acc += L; continue; }
        const sh = st.shop && ring === r && L > 3 && (eave - base) > 6;
        if (sh){ seg('shop', base, base + 4.2, 0, 2.1, 4.2); seg(st.kind, base + 4.2, eave, 4.2, st.fh, st.bay); }
        else seg(st.kind, base, eave, 0, st.fh, st.bay);
        if (ring === r && (eave - base) > 5 && st.kind !== 'wood' && st.kind !== 'glass' && st.kind !== 'gothic'){ /* gesims */ const g = gbOf('trim'), tc = col.clone().multiplyScalar(1.08), o = 0.28, y1 = eave - 0.15, y0 = eave - 0.65;
          const ax = a[0] + nx * o, az = a[1] + nz * o, cx2 = c[0] + nx * o, cz2 = c[1] + nz * o;
          let q0 = g.vert(ax, y0, az, nx, 0, nz, 0, 0, tc), q1 = g.vert(cx2, y0, cz2, nx, 0, nz, L / 4, 0, tc), q2 = g.vert(cx2, y1, cz2, nx, 0, nz, L / 4, 0.2, tc), q3 = g.vert(ax, y1, az, nx, 0, nz, 0, 0.2, tc); g.quad(q0, q3, q2, q1);
          q0 = g.vert(a[0], y1, a[1], 0, 1, 0, 0, 0, tc); q1 = g.vert(c[0], y1, c[1], 0, 1, 0, L / 4, 0, tc); q2 = g.vert(cx2, y1, cz2, 0, 1, 0, L / 4, 0.1, tc); q3 = g.vert(ax, y1, az, 0, 1, 0, 0, 0.1, tc); g.i.push(q0, q2, q1, q0, q3, q2);
          q0 = g.vert(ax, y0, az, 0, -1, 0, 0, 0, tc); q1 = g.vert(cx2, y0, cz2, 0, -1, 0, L / 4, 0, tc); q2 = g.vert(c[0], y0, c[1], 0, -1, 0, L / 4, 0.1, tc); q3 = g.vert(a[0], y0, a[1], 0, -1, 0, 0, 0.1, tc); g.i.push(q0, q2, q1, q0, q3, q2); }
        if (ring === r && !(st.shop && L > 3)){ /* sokkel */ const g = gbOf('trim'), pc = col.clone().multiplyScalar(0.62), o = 0.06;
          const q0 = g.vert(a[0] + nx * o, base, a[1] + nz * o, nx, 0, nz, 0, 0, pc), q1 = g.vert(c[0] + nx * o, base, c[1] + nz * o, nx, 0, nz, L / 4, 0, pc), q2 = g.vert(c[0] + nx * o, base + 0.55, c[1] + nz * o, nx, 0, nz, L / 4, 0.15, pc), q3 = g.vert(a[0] + nx * o, base + 0.55, a[1] + nz * o, nx, 0, nz, 0, 0.15, pc); g.quad(q0, q3, q2, q1); }
        if (ring === r && L > 4 && nearStreet((a[0] + c[0]) / 2 + nx * 4, (a[1] + c[1]) / 2 + nz * 4)) facadeDetail(gbOf, st, a, c, nx, nz, L, base, eave, col);
        acc += L;
      }
    }
    // tak
    if (pyr){
      const g = gbOf('tile'), rcol = lin(st.rc); let cx = 0, cz = 0; for (const p of r){ cx += p[0]; cz += p[1]; } cx /= r.length; cz /= r.length;
      for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length];
        const e1 = new THREE.Vector3(c[0] - a[0], 0, c[1] - a[1]), e2 = new THREE.Vector3(cx - a[0], top - eave, cz - a[1]), n = e1.clone().cross(e2).normalize(); if (n.y < 0) n.negate();
        const L = e1.length(); const v0 = g.vert(a[0], eave, a[1], n.x, n.y, n.z, 0, 0, rcol), v1 = g.vert(c[0], eave, c[1], n.x, n.y, n.z, L / 1.2, 0, rcol), v2 = g.vert(cx, top, cz, n.x, n.y, n.z, L / 2.4, (top - eave) / 1.2, rcol); g.i.push(v0, v1, v2); }
      if (st.holy && b.h > 40){ const gc = gbOf('trim'), gold = lin('#c9a227'); const s2 = 0.18, y0 = top, y1 = top + 3.2; for (const [dx, dz] of [[1, 0], [0, 1]]){ const q0 = gc.vert(cx - dx * s2, y0, cz - dz * s2, dz, 0, -dx, 0, 0, gold), q1 = gc.vert(cx + dx * s2, y0, cz + dz * s2, dz, 0, -dx, 0, 0, gold), q2 = gc.vert(cx + dx * s2, y1, cz + dz * s2, dz, 0, -dx, 0, 0, gold), q3 = gc.vert(cx - dx * s2, y1, cz - dz * s2, dz, 0, -dx, 0, 0, gold); gc.quad(q0, q1, q2, q3); }
        const q0 = gc.vert(cx - 1, y0 + 2.2, cz, 0, 0, 1, 0, 0, gold), q1 = gc.vert(cx + 1, y0 + 2.2, cz, 0, 0, 1, 0, 0, gold), q2 = gc.vert(cx + 1, y0 + 2.6, cz, 0, 0, 1, 0, 0, gold), q3 = gc.vert(cx - 1, y0 + 2.6, cz, 0, 0, 1, 0, 0, gold); gc.quad(q0, q1, q2, q3); }
    } else if (gable){
      const ov = 0.45, { ux, uz, mnu, mxu, mnv, mxv } = ob; const along = (mxu - mnu) >= (mxv - mnv);
      const P = (u, v, y) => [u * ux - v * uz, y, u * uz + v * ux];
      let corners, ridgeA, ridgeB;
      if (along){ const vm = (mnv + mxv) / 2; corners = [P(mnu - ov, mnv - ov, eave - 0.25), P(mxu + ov, mnv - ov, eave - 0.25), P(mxu + ov, mxv + ov, eave - 0.25), P(mnu - ov, mxv + ov, eave - 0.25)]; ridgeA = P(mnu - ov, vm, top); ridgeB = P(mxu + ov, vm, top); }
      else { const um = (mnu + mxu) / 2; corners = [P(mnu - ov, mxv + ov, eave - 0.25), P(mnu - ov, mnv - ov, eave - 0.25), P(mxu + ov, mnv - ov, eave - 0.25), P(mxu + ov, mxv + ov, eave - 0.25)]; ridgeA = P(um, mxv + ov, top); ridgeB = P(um, mnv - ov, top); }
      const g = gbOf('tile'), rcol = lin(st.rc);
      const face = (p0, p1, p2, p3) => { const e1 = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]), e2 = new THREE.Vector3(p3[0] - p0[0], p3[1] - p0[1], p3[2] - p0[2]), n = e1.clone().cross(e2).normalize(); if (n.y < 0) n.negate();
        const L1 = e1.length(), L2 = e2.length(); const a = g.vert(...p0, n.x, n.y, n.z, 0, 0, rcol), b2 = g.vert(...p1, n.x, n.y, n.z, L1 / 1.2, 0, rcol), c2 = g.vert(...p2, n.x, n.y, n.z, L1 / 1.2, L2 / 1.2, rcol), d = g.vert(...p3, n.x, n.y, n.z, 0, L2 / 1.2, rcol); g.i.push(a, b2, c2, a, c2, d, a, c2, b2, a, d, c2); };
      face(corners[0], corners[1], ridgeB, ridgeA); face(corners[2], corners[3], ridgeA, ridgeB);
      // gavler
      const gw = gbOf(st.kind); const tri = (p0, p1, p2) => { const e1 = new THREE.Vector3(p1[0] - p0[0], 0, p1[2] - p0[2]); const n = new THREE.Vector3(-e1.z, 0, e1.x).normalize(); const a = gw.vert(p0[0], eave, p0[2], n.x, 0, n.z, 0, 0, col), b2 = gw.vert(p1[0], eave, p1[2], n.x, 0, n.z, 1, 0, col), c2 = gw.vert(p2[0], top - 0.2, p2[2], n.x, 0, n.z, 0.5, 0.6, col); gw.i.push(a, b2, c2, a, c2, b2); };
      const inset = (p, q) => [p[0] + (q[0] - p[0]) * 0.0, p[1], p[2] + (q[2] - p[2]) * 0.0];
      tri(inset(corners[3], corners[2]), inset(corners[0], corners[1]), ridgeA); tri(inset(corners[1], corners[0]), inset(corners[2], corners[3]), ridgeB);
      { // takrenner langs begge takfotene og nedløp i to hjørner
        const gt = gbOf('trim'), gc = lin(st.kind === 'wood' ? '#3c3f42' : '#6d7073'), d = 0.13;
        const run = (p, q) => { const L = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = (q[2] - p[2]) / L, nz = -(q[0] - p[0]) / L, cx = (p[0] + q[0]) / 2, cz = (p[2] + q[2]) / 2;
          const sg = (cx - (corners[0][0] + corners[2][0]) / 2) * nx + (cz - (corners[0][2] + corners[2][2]) / 2) * nz > 0 ? 1 : -1, ox = nx * sg * d, oz = nz * sg * d, y = p[1] - 0.04;
          gt.quad(gt.vert(p[0] + ox, y - d, p[2] + oz, ox, 0, oz, 0, 0, gc), gt.vert(q[0] + ox, y - d, q[2] + oz, ox, 0, oz, 0, 0, gc), gt.vert(q[0] + ox, y + 0.02, q[2] + oz, ox, 0, oz, 0, 0, gc), gt.vert(p[0] + ox, y + 0.02, p[2] + oz, ox, 0, oz, 0, 0, gc));
          gt.quad(gt.vert(p[0], y - d, p[2], 0, -1, 0, 0, 0, gc), gt.vert(q[0], y - d, q[2], 0, -1, 0, 0, 0, gc), gt.vert(q[0] + ox, y - d, q[2] + oz, 0, -1, 0, 0, 0, gc), gt.vert(p[0] + ox, y - d, p[2] + oz, 0, -1, 0, 0, 0, gc));
          const dp = [p[0] + ox * 0.5 + (q[0] - p[0]) / L * 0.25, p[2] + oz * 0.5 + (q[2] - p[2]) / L * 0.25]; boxQ(gt, dp[0], dp[1], base, y - d, 0.05, 0.05, gc, false); };
        run(corners[0], corners[1]); run(corners[2], corners[3]); }
      // pipe
      if (R() < 0.6){ const cx = (ridgeA[0] + ridgeB[0]) / 2 + (R() - 0.5) * 2, cz = (ridgeA[2] + ridgeB[2]) / 2 + (R() - 0.5) * 2, gch = gbOf('plain'), cc = lin(['#7a4a3a', '#8b8680', '#6a4034', '#9a948c'][Math.abs(Math.round(cx * 7 + cz * 13)) % 4]);   /* farge fra posisjon, så tilfeldighetene for resten av byen ikke forskyves */
        boxQ(gbOf('trim'), cx, cz, top + 1.4, top + 1.52, 0.45, 0.45, lin('#3a3c3e'));
        const hh = 1.4, s = 0.35; for (const [dx, dz, nx, nz] of [[1, 0, 1, 0], [-1, 0, -1, 0], [0, 1, 0, 1], [0, -1, 0, -1]]){ const ax = cx + dx * s - dz * s, az = cz + dz * s + dx * s, bx = cx + dx * s + dz * s, bz = cz + dz * s - dx * s;
          const v0 = gch.vert(ax, top - 1, az, nx, 0, nz, 0, 0, cc), v1 = gch.vert(bx, top - 1, bz, nx, 0, nz, 0.2, 0, cc), v2 = gch.vert(bx, top + hh, bz, nx, 0, nz, 0.2, 0.3, cc), v3 = gch.vert(ax, top + hh, az, nx, 0, nz, 0, 0.3, cc); gch.i.push(v0, v1, v2, v0, v2, v3, v0, v2, v1, v0, v3, v2); } }
    } else {
      // flatt tak med brystning
      const g = gbOf('flat'), rcol = lin(st.rc);
      if (b.h > 6 && !b.pt){ // takbokser: trapperom, ventilasjon og vifter, flere jo større taket er
        const A = Math.abs(signedArea(r)), n = A < 90 ? 0 : Math.min(4, 1 + Math.floor(A / 300)), gt = gbOf('trim'), ob2 = ob, R = rngSeed(Math.abs(Math.round(r[0][0] * 53 + r[0][1] * 29)) + 7); R(); R();   // egen generator, så resten av byen ikke forskyves
        for (let k = 0, tries = 0; k < n && tries < 30 && ob2; tries++){
          const u = ob2.mnu + 2 + R() * Math.max(0.1, ob2.mxu - ob2.mnu - 4), v = ob2.mnv + 2 + R() * Math.max(0.1, ob2.mxv - ob2.mnv - 4), x = u * ob2.ux - v * ob2.uz, z = u * ob2.uz + v * ob2.ux;
          const big = k === 0 && A > 250, sx = big ? 1.6 + R() : 0.4 + R() * 0.7, sz = big ? 1.3 + R() * 0.8 : 0.4 + R() * 0.7, h = big ? 2.3 : 0.5 + R() * 0.8;
          if (!pip(x - sx - 0.8, z - sz - 0.8, r) || !pip(x + sx + 0.8, z + sz + 0.8, r) || !pip(x - sx - 0.8, z + sz + 0.8, r) || !pip(x + sx + 0.8, z - sz - 0.8, r)) continue;
          boxQ(gt, x, z, top, top + h, sx, sz, lin(big ? st.col : ['#9a9c9e', '#7f8284', '#b4b2ac'][k % 3]).multiplyScalar(big ? 0.9 : 1)); k++; } }
      try {
        const contour = r.map(p => new THREE.Vector2(p[0], p[1])), holes = (b.i || []).map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
        const tris = THREE.ShapeUtils.triangulateShape(contour, holes), all = contour.concat(...holes);
        const o = g.v; for (const p of all) g.vert(p.x, top, p.y, 0, 1, 0, p.x / 3, p.y / 3, rcol);
        for (const t of tris) g.i.push(o + t[0], o + t[2], o + t[1]);
      } catch (e) {}
      if (b.h > 4){ const gp = gbOf(st.kind); let acc = 0; for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.05) continue; const nx = (c[1] - a[1]) / L, nz = -(c[0] - a[0]) / L;
        { const gt = gbOf('trim'), cc = col.clone().lerp(lin('#d8d6d0'), 0.5), y = top + 0.7; gt.quad(gt.vert(a[0] + nx * 0.06, y, a[1] + nz * 0.06, 0, 1, 0, 0, 0, cc), gt.vert(c[0] + nx * 0.06, y, c[1] + nz * 0.06, 0, 1, 0, 0, 0, cc), gt.vert(c[0] - nx * 0.25, y, c[1] - nz * 0.25, 0, 1, 0, 0, 0, cc), gt.vert(a[0] - nx * 0.25, y, a[1] - nz * 0.25, 0, 1, 0, 0, 0, cc)); }   /* beslag på brystningen */
        const v0 = gp.vert(a[0], top, a[1], nx, 0, nz, acc / st.bay, 0.02, col), v1 = gp.vert(c[0], top, c[1], nx, 0, nz, (acc + L) / st.bay, 0.02, col), v2 = gp.vert(c[0], top + 0.7, c[1], nx, 0, nz, (acc + L) / st.bay, 0.06, col), v3 = gp.vert(a[0], top + 0.7, a[1], nx, 0, nz, acc / st.bay, 0.06, col); gp.quad(v0, v3, v2, v1); acc += L; } }
    }
    TERR.anchor = null;
    // indeks for kollisjon
    const bb = [1e9, 1e9, -1e9, -1e9]; for (const p of r){ bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]); }
    const rec = { r, bb, h: b.h, b }; W.bld.push(rec);
    for (let gx = Math.floor(bb[0] / CELL); gx <= Math.floor(bb[2] / CELL); gx++) for (let gz = Math.floor(bb[1] / CELL); gz <= Math.floor(bb[3] / CELL); gz++){ const k = gx * 10007 + gz; if (!W.bIndex.has(k)) W.bIndex.set(k, []); W.bIndex.get(k).push(rec); }
  });
  W.CELL = CELL;
  const fm = k => { const f = TX['f_' + k]; const m = new THREE.MeshLambertMaterial({ map: f.map, vertexColors: true, emissiveMap: f.em, emissive: 0x000000 }); return m; };
  const awnC = cnv(64, 64), ag = awnC.getContext('2d'); for (let i = 0; i < 64; i += 16){ ag.fillStyle = '#ffffff'; ag.fillRect(i, 0, 8, 64); ag.fillStyle = '#d9d2c4'; ag.fillRect(i + 8, 0, 8, 64); }
  const sgC = cnv(1024, 256), sg2 = sgC.getContext('2d'); SHOPN.forEach((n, k) => { const x = (k % 4) * 256, y = Math.floor(k / 4) * 64; sg2.fillStyle = ['#1d2430', '#3a1f1f', '#1f3a2a', '#2a2a2a'][k % 4]; sg2.fillRect(x, y, 256, 64); sg2.strokeStyle = '#c9a24a'; sg2.lineWidth = 3; sg2.strokeRect(x + 4, y + 4, 248, 56); sg2.fillStyle = '#f4ead2'; sg2.font = 'bold 26px Georgia, serif'; sg2.textAlign = 'center'; sg2.textBaseline = 'middle'; sg2.fillText(n, x + 128, y + 34); });
  const mats = { awn: new THREE.MeshLambertMaterial({ map: tex(awnC), vertexColors: true, side: THREE.DoubleSide }), sign: new THREE.MeshLambertMaterial({ map: tex(sgC), side: THREE.DoubleSide, emissive: 0x000000, emissiveMap: tex(sgC) }), gothic: fm('gothic'), wood: fm('wood'), plaster: fm('plaster'), arch: fm('arch'), funk: fm('funk'), brick: fm('brick'), glass: fm('glass'), plain: fm('plain'), stone: fm('stone'),
    shop: new THREE.MeshLambertMaterial({ map: TX.shop.map, vertexColors: true, emissiveMap: TX.shop.em, emissive: 0x000000 }),
    tile: new THREE.MeshLambertMaterial({ map: TX.tile, vertexColors: true, side: THREE.DoubleSide }), trim: new THREE.MeshLambertMaterial({ map: TX.flat, vertexColors: true, color: 0xdddddd, side: THREE.DoubleSide }), flat: new THREE.MeshLambertMaterial({ map: TX.flat, vertexColors: true, side: THREE.DoubleSide }) };
  W.bmats = mats;
  for (const k in GBs){ const m = new THREE.Mesh(GBs[k].build(), mats[GBs[k].mk]); m.castShadow = true; m.receiveShadow = true; scene.add(m); cullAdd(m, 0); }
}
/* kollisjon mot bygg: skyver et punkt med radius rad ut av alle bygg */
function pip(x, z, r){ let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++){ const a = r[i], b = r[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
function nearBld(x, z){ const k = Math.floor(x / W.CELL) * 10007 + Math.floor(z / W.CELL); return W.bIndex.get(k) || []; }
function insideBld(x, z, pad = 0){
  for (const rec of nearBld(x, z)){ const bb = rec.bb; if (x < bb[0] - pad || x > bb[2] + pad || z < bb[1] - pad || z > bb[3] + pad) continue; if (pip(x, z, rec.r)) return rec; }
  return null;
}
function pushOut(x, z, rad){
  for (let it = 0; it < 3; it++){
    let moved = false;
    for (const rec of nearBld(x, z)){
      const bb = rec.bb; if (x < bb[0] - rad || x > bb[2] + rad || z < bb[1] - rad || z > bb[3] + rad) continue;
      const r = rec.r, inside = pip(x, z, r); let best = 1e9, bx = 0, bz = 0;
      for (let i = 0; i < r.length; i++){ const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t));
        const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz); if (d < best){ best = d; bx = px; bz = pz; } }
      if (inside || best < rad){ const d = best || 0.0001; let nx = (x - bx) / d, nz = (z - bz) / d; if (inside){ nx = -nx; nz = -nz; } x = bx + nx * rad; z = bz + nz * rad; moved = true; }
    }
    if (!moved) break;
  }
  return [x, z];
}
/* land: rasterkart 1 px = 1 m (land + brygger + bruer) */
function buildMasks(){
  const w = Math.ceil(BB[2] - BB[0]), h = Math.ceil(BB[3] - BB[1]), c = cnv(w, h), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const T = p => [p[0] - BB[0], p[1] - BB[1]];
  g.fillStyle = '#fff'; for (const [r, holes] of C.land){ g.beginPath(); for (const ring of [r, ...holes]){ ring.forEach((p, i) => { const q = T(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.closePath(); } g.fill('evenodd'); }
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const p of C.piers){ g.lineWidth = Math.max(2.5, p.w); g.beginPath(); p.p.forEach((q, i) => { const t = T(q); i ? g.lineTo(t[0], t[1]) : g.moveTo(t[0], t[1]); }); g.stroke(); }
  for (const r of C.roads) if (r.b){ g.lineWidth = r.w + 2; g.beginPath(); r.p.forEach((q, i) => { const t = T(q); i ? g.lineTo(t[0], t[1]) : g.moveTo(t[0], t[1]); }); g.stroke(); }
  for (const a of C.areas) if (a.k === 'quay'){ g.beginPath(); a.r.forEach((q, i) => { const t = T(q); i ? g.lineTo(t[0], t[1]) : g.moveTo(t[0], t[1]); }); g.fill(); }
  const d = g.getImageData(0, 0, w, h).data, m = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 185 ? 1 : 0;
  // Nær vannkanten må også nabocellene ha dekning. Behold smale broer.
  const safe=m.slice();
  for(let i=w;i<m.length-w;i++)if(m[i] && (!m[i-1]||!m[i+1]||!m[i-w]||!m[i+w])){
    const x=BB[0]+i%w+.5,z=BB[1]+Math.floor(i/w)+.5;
    if(!C.piers.some(p=>p.p.some(([a,b])=>Math.hypot(a-x,b-z)<4)) && !nearStreet(x,z))safe[i]=0;
  }
  W.land = safe; W.mw = w; W.mh = h;
}
function onLand(x, z){ const ix = Math.floor(x - BB[0]), iz = Math.floor(z - BB[1]); if (ix < 0 || iz < 0 || ix >= W.mw || iz >= W.mh) return false; return W.land[iz * W.mw + ix] === 1; }
function walkable(x, z, pad = 0.3){ return onLand(x, z) && !insideBld(x, z) && (pad <= 0 || (!insideBld(x + pad, z) && !insideBld(x - pad, z) && !insideBld(x, z + pad) && !insideBld(x, z - pad))); }

/* ---------------- trær ---------------- */
function buildTrees(){
  const pos = C.trees.map(t => [t[0], t[1], 0.9 + R() * 0.5]);
  for (const a of C.areas){
    if (a.k !== 'grass' && a.k !== 'wood') continue;
    const r = a.r; let A = Math.abs(signedArea(r)); const dens = a.k === 'wood' ? 1 / 55 : 1 / 260; let n = Math.min(a.k === 'wood' ? 900 : 60, Math.floor(A * dens));
    let mnx = 1e9, mnz = 1e9, mxx = -1e9, mxz = -1e9; for (const p of r){ mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mnz = Math.min(mnz, p[1]); mxz = Math.max(mxz, p[1]); }
    const odd = a.k === 'wood' && REGION !== 'flekk' && (mnz + mxz) / 2 > 880;   // furuskog på Odderøya: tettere, i flekker med lysninger, ikke i bratte svaberg
    if (odd) n = G.gfx === 'low' ? 600 : G.gfx === 'mid' ? 1500 : 2400;
    for (let k = 0, tries = 0; k < n && tries < n * 6; tries++){ const x = mnx + R() * (mxx - mnx), z = mnz + R() * (mxz - mnz); if (!pip(x, z, r) || insideBld(x, z, 1.5) || !onLand(x, z)) continue;
      if (odd){ const pn = Math.sin(x * 0.045 + Math.sin(z * 0.03) * 2) * Math.sin(z * 0.05 + Math.sin(x * 0.027) * 1.5); if (pn < -0.15 || groundY(x, z) < 3.5 || Math.abs(groundY(x + 2, z) - groundY(x - 2, z)) + Math.abs(groundY(x, z + 2) - groundY(x, z - 2)) > 2.2 || nearStreet(x, z)) continue; }
      pos.push(odd ? [x, z, 0.85 + R() * 0.55, R() < 0.8 ? 1 : 0] : [x, z, 0.8 + R() * 0.8]); k++; }
  }
  // Kontroller også OSM-trær. Avstand til fasaden testes rundt stammen.
  const clear=([x,z])=>onLand(x,z) && !onCarriage(x,z,.7) && !insideBld(x,z)
    && ![[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>insideBld(x+u,z+v));
  const valid=pos.filter(clear);
  pos.length=0;
  for(const p of valid) pos.push(p);
  const lim = G.gfx === 'low' ? 1100 : G.gfx === 'mid' ? 2800 : 4800; pos.length = Math.min(pos.length, lim);
  const trunk = new THREE.CylinderGeometry(0.16, 0.24, 3.6, 6).translate(0, 1.45, 0);
  const lobes=[[0,4.35,0,1.9],[.4,5.9,.2,1.52]];
  if(G.gfx!=='low') lobes.push([-.97,5,.22,1.17],[.9,4.35,-.6,1.24],[.32,4.5,1.08,1.05]);
  const makeLeaves=parts=>mergeGeos(parts.map(([x,y,z,r])=>{
    const part=new THREE.IcosahedronGeometry(r,0);
    // Runde normaler på løvet uten flere flater.
    const pos=part.attributes.position, n=part.attributes.normal;
    for(let i=0;i<pos.count;i++){
      const v=new THREE.Vector3().fromBufferAttribute(pos,i).normalize();
      v.lerp(new THREE.Vector3().fromBufferAttribute(n,i),.28).normalize();
      n.setXYZ(i,v.x,v.y,v.z);
    }
    return part.translate(x,y,z);
  }));
  const crown=makeLeaves(lobes.slice(0,3));
  const tm = new THREE.InstancedMesh(trunk, new THREE.MeshLambertMaterial({ color: 0xffffff }), pos.length), cm = new THREE.InstancedMesh(crown, new THREE.MeshLambertMaterial({ color: 0xffffff }), pos.length);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  pos.forEach((p, i) => { const s = p[2], narrow=i%4===1, pine = p[3] === 1, rot = R() * 6.28;
    if (pine){ // furu: høy, rødbrun stamme og flat krone høyt oppe
      M.compose(new THREE.Vector3(p[0], GROUND, p[1]), Q.setFromAxisAngle(Y, rot), new THREE.Vector3(s * 0.9, s * 1.75, s * 0.9)); tm.setMatrixAt(i, M);
      M.compose(new THREE.Vector3(p[0], GROUND + 3.1 * s, p[1]), Q, new THREE.Vector3(s * 0.95, s * 0.62, s * 0.95)); cm.setMatrixAt(i, M);
      R(); col.copy(lin(['#2f4a30', '#3a5535', '#33502f'][i % 3])); cm.setColorAt(i, col); tm.setColorAt && tm.setColorAt(i, lin('#8a5a3a')); return; }
    M.compose(new THREE.Vector3(p[0], GROUND, p[1]), Q.setFromAxisAngle(Y, rot), new THREE.Vector3(s, s, s)); tm.setMatrixAt(i, M);
    M.scale(new THREE.Vector3(narrow ? .65:1.06, narrow?1.22:.92+(i%5)*.035, narrow ? .68:1));
    cm.setMatrixAt(i, M);
    col.copy(lin(['#4c673c','#648045','#385b45','#718848','#47673a'][Math.floor(R() * 5)])); cm.setColorAt(i, col); tm.setColorAt && tm.setColorAt(i, lin('#5a4330')); });
  tm.castShadow = cm.castShadow = G.gfx === 'high'; scene.add(tm, cm);
  W.treeMesh = { tm, cm }; grove(pos,tm,cm);
}

/* ---------------- himmel og lys etter klokkeslett ---------------- */
let skyMesh;
function buildSky(){
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, lin: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float lin; varying vec3 vP; void main(){ float h = max(vP.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.55)); float s = max(dot(vP, sunDir), 0.0); c += sunCol * (pow(s, 600.0) * 4.0 + pow(s, 12.0) * 0.35); c = mix(c, hor * 0.7, step(vP.y, 0.0) * 0.6); c = mix(c, pow(max(c, vec3(0.0)), vec3(2.2)), lin); gl_FragColor = vec4(c, 1.0); }' });
  skyMesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), m); skyMesh.renderOrder = -10; skyMesh.frustumCulled = false; scene.add(skyMesh);
  skyMesh.onBeforeRender = (r, s, cam) => { skyMesh.position.copy(cam.position); skyMesh.updateMatrixWorld(); };   // følger kameraet, også på Flekkerøya
}
function lerpC(a, b, t){ return new THREE.Color(a).lerp(new THREE.Color(b), t); }
function setTime(h){
  G.hour = h;
  const winter=SEASON.mode==='winter', rise=winter?9:4.3, span=winter?6.7:18.4;
  const el=Math.sin(Math.PI*Math.max(-.5,Math.min(1.5,(h-rise)/span)))*(winter ? .26:.8);   /* sørlandssommer: sol opp ca. 04:20, ned ca. 22:40 */
  const sunEl = h > rise && h < rise+span ? Math.max(0.02, el) : Math.min(-0.04, el - 0.06), az = (h / 24) * Math.PI * 2 + Math.PI;
  const dir = new THREE.Vector3(Math.sin(az) * Math.cos(Math.asin(Math.max(sunEl, 0.05))), Math.max(sunEl, 0.05), Math.cos(az) * Math.cos(Math.asin(Math.max(sunEl, 0.05)))).normalize();
  const dusk = Math.max(0, 1 - Math.abs(sunEl - 0.08) / 0.25), night = Math.max(0, Math.min(1, (0.05 - sunEl) / 0.18));
  const top = lerpC(lerpC('#547fad', '#50688e', dusk), '#06101e', night), hor = lerpC(lerpC('#cfe3f2', '#ffbd89', dusk), '#13203a', night);
  skyMesh.material.uniforms.top.value.copy(top).convertSRGBToLinear(); skyMesh.material.uniforms.hor.value.copy(hor).convertSRGBToLinear();
  skyMesh.material.uniforms.sunDir.value.copy(dir); skyMesh.material.uniforms.sunCol.value.copy(lerpC('#fff4e0', '#ff8a40', dusk)).multiplyScalar(1 - night).convertSRGBToLinear();
  sun.color.copy(lerpC('#fff2dc', '#ffae6a', dusk)); sun.intensity = 1.63 * (1 - night) * Math.max(0.25, Math.min(1, sunEl * 4 + 0.3)) + night * 0.12;
  if (night > 0.5) sun.color.set('#9fb4e0');
  hemi.color.copy(lerpC(lerpC('#d7e6ff', '#ffd2b0', dusk), '#3a4d74', night)); hemi.groundColor.copy(lerpC('#6a5b4a', '#262420', night)); hemi.intensity = 0.75 - night * 0.22;
  scene.fog.color.copy(hor).convertSRGBToLinear().lerp(new THREE.Color(0, 0, 0), night * 0.3); scene.fog.near = 120 - night * 60; scene.fog.far = 1500 - night * 700;
  G.sunDir = dir; G.night = night;
  const em = night > 0.2 ? Math.min(1, (night - 0.2) * 2) : 0;
  for (const k in W.bmats) if (W.bmats[k].emissiveMap){ W.bmats[k].emissive.setScalar(em * (k === 'sign' ? 1.0 : k === 'shop' ? 0.78 : 0.85)); }
  if(W.pools){ W.pools.visible=em>.01; W.pools.material.opacity=.36*em; }
  if (W.glow) W.glow.material.opacity = em; if (W.lampHead) W.lampHead.material.emissive.setScalar(em * 0.9); if (W.parkHead) W.parkHead.material.emissive.setRGB(em, em * 0.82, em * 0.55);
  W.water.color.copy(lerpC('#19505b', '#091c28', night)).convertSRGBToLinear();
  renderer.toneMappingExposure = 1.0 + night * 0.35;
}
function buildWorld(){ makeTextures(); buildSky(); buildGround(); buildRoads(); buildBuildings(); buildMarkings(); buildMasks(); buildTrees(); setTime(G.hour); }
