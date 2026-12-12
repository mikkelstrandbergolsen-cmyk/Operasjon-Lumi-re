'use strict';
/* ====================== årstid: sommer (standard) eller vinter ======================
   Vinter viser kunstisbanen «Kompis» på Torvet (44 × 22,5 m), med vant, fire lysmaster som lyser til kl. 22,
   skøyteutleie og folk på skøyter. I tillegg julelys i Markens, snø på tak og bakke, snøfall og pust som damp.
   Kilde for isbanen: visitnorway.no («Isbane på Torvet i Kristiansand»). Plasseringen på Torvet MÅ VERIFISERES.
   Innstillingen lagres i lk-fri-season, ikke i lagringen. Historien foregår om sommeren, så sommer er standard. */
const SEASON = { mode: (() => { try { return localStorage.getItem('lk-fri-season'); } catch (e) { return null; } })() || 'summer',
  rink: { x: -42, z: -14, ax: [-0.687, 0.727], bx: [-0.727, -0.687], hl: 22, hw: 11.25 }, skaters: [], skates: false, vel: [0, 0], last: null, hinted: false, puffs: [], puffT: 0 };
const isWinter = () => SEASON.mode === 'winter';
function rinkLocal(x, z){ const K = SEASON.rink, dx = x - K.x, dz = z - K.z; return [dx * K.ax[0] + dz * K.ax[1], dx * K.bx[0] + dz * K.bx[1]]; }
function rinkWorld(u, v){ const K = SEASON.rink; return [K.x + K.ax[0] * u + K.bx[0] * v, K.z + K.ax[1] * u + K.bx[1] * v]; }
function onIce(x, z, m = 0){ const [u, v] = rinkLocal(x, z), K = SEASON.rink; return Math.abs(u) < K.hl - m && Math.abs(v) < K.hw - m; }
function snowCanvas(base, k){ const c = base || cnv(256, 256), g = c.getContext('2d'); g.fillStyle = `rgba(244,247,250,${k})`; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 2500; i++){ const v = 200 + Math.random() * 55; g.fillStyle = `rgba(${v},${v + 3},${v + 8},${0.25 * k})`; g.fillRect(Math.random() * c.width, Math.random() * c.height, 1 + Math.random() * 2, 1 + Math.random() * 2); } return c; }

function buildSeason(){
  if (!isWinter()) return;
  const K = SEASON.rink, G0 = GROUND, grp = new THREE.Group(), rot = Math.atan2(-K.ax[1], K.ax[0]);
  grp.position.set(K.x, 0, K.z); grp.rotation.y = rot; scene.add(grp); SEASON.grp = grp;   // lokal x langs banen, lokal z på tvers
  // isen: blank med svake riper
  const ic = cnv(512, 256), ig = ic.getContext('2d'); ig.fillStyle = '#b9d3e2'; ig.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 260; i++){ ig.strokeStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.4})`; ig.lineWidth = 0.6; ig.beginPath(); const x = Math.random() * 512, y = Math.random() * 256, a = Math.random() * 6.3, l = 10 + Math.random() * 60; ig.moveTo(x, y); ig.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.2, x + Math.cos(a) * l, y + Math.sin(a) * l * 0.4); ig.stroke(); }
  ig.strokeStyle = 'rgba(200,40,50,.55)'; ig.lineWidth = 3; ig.beginPath(); ig.moveTo(256, 0); ig.lineTo(256, 256); ig.stroke(); ig.strokeStyle = 'rgba(40,80,190,.45)'; ig.beginPath(); ig.arc(256, 128, 42, 0, 6.3); ig.stroke();
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(K.hl * 2, K.hw * 2).rotateX(-Math.PI / 2), new THREE.MeshPhongMaterial({ map: tex(ic), shininess: 220, specular: 0xeaf4fa, reflectivity: 0.6 }));
  ice.position.y = G0 + 0.07; ice.receiveShadow = true; grp.add(ice);
  // vant med port mot utleien
  const white = new THREE.MeshLambertMaterial({ color: lin('#f1f2f0') }), blue = new THREE.MeshLambertMaterial({ color: lin('#2457a8') }), H = 1.1;
  const board = (x0, x1, z0, z1) => { const w = Math.abs(x1 - x0) || 0.12, d = Math.abs(z1 - z0) || 0.12, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), white); b.position.set(cx, G0 + H / 2, cz); b.castShadow = G.gfx !== 'low'; grp.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.08, d + 0.04), blue); t.position.set(cx, G0 + H, cz); grp.add(t); };
  board(-K.hl, K.hl, -K.hw, -K.hw); board(-K.hl, -K.hl, -K.hw, K.hw); board(K.hl, K.hl, -K.hw, K.hw); board(-K.hl, -1.2, K.hw, K.hw); board(1.2, K.hl, K.hw, K.hw);
  // fire lysmaster
  SEASON.lamps = []; const poleM = new THREE.MeshLambertMaterial({ color: lin('#5c6066') });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const x = sx * (K.hl + 1.6), z = sz * (K.hw + 1.6);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 13, 8), poleM); p.position.set(x, G0 + 6.5, z); p.castShadow = G.gfx !== 'low'; grp.add(p);
    const hm = new THREE.MeshLambertMaterial({ color: 0x777777, emissive: 0x000000 }), h = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 0.6), hm); h.position.set(x - sx * 0.5, G0 + 13, z - sz * 0.3); h.lookAt(grp.localToWorld(new THREE.Vector3(0, 0, 0))); grp.add(h);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xfff4dc, transparent: true, depthWrite: false, opacity: 0 })); gl.scale.set(7, 7, 1); gl.position.copy(h.position); grp.add(gl); SEASON.lamps.push({ hm, gl }); }
  if (G.gfx !== 'low'){ SEASON.light = new THREE.PointLight(0xfff2dc, 0, 60, 1.6); SEASON.light.position.set(0, G0 + 12, 0); grp.add(SEASON.light); }
  // skøyteutleie (parodinavn) ved porten
  const hut = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 2.4), new THREE.MeshLambertMaterial({ color: lin('#8c2f26') })); hut.position.set(0, G0 + 1.3, K.hw + 3.4); hut.castShadow = G.gfx !== 'low'; grp.add(hut);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 2.8), new THREE.MeshLambertMaterial({ color: lin('#f4f6f8') })); roof.position.set(0, G0 + 2.7, K.hw + 3.4); grp.add(roof);
  const sc = cnv(512, 96), sg = sc.getContext('2d'); sg.fillStyle = '#f3ead6'; sg.fillRect(0, 0, 512, 96); sg.fillStyle = '#7a1f19'; sg.font = 'bold 40px Georgia, serif'; sg.textAlign = 'center'; sg.fillText('Glid & Grei', 256, 46); sg.font = '24px Georgia, serif'; sg.fillText('Skøyteutleie', 256, 80);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshLambertMaterial({ map: tex(sc) })); sign.position.set(0, G0 + 2.25, K.hw + 2.18); sign.rotation.y = Math.PI; grp.add(sign);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), new THREE.MeshLambertMaterial({ color: lin('#ffd9a0'), emissive: lin('#3a2a10') })); win.position.set(0, G0 + 1.35, K.hw + 2.18); win.rotation.y = Math.PI; grp.add(win);
  SEASON.hut = rinkWorld(0, K.hw + 1.4);
  // snø på tak, bakke og trær
  for (const k of ['tile', 'flat']) if (W.bmats && W.bmats[k]){ const m = W.bmats[k]; m.map = tex(snowCanvas(null, 1)); m.vertexColors = false; m.color.set(0xffffff); m.needsUpdate = true; }
  for (const t of [TX.grass, TX.rock]) if (t && t.image && t.image.getContext){ snowCanvas(t.image, 0.88); t.needsUpdate = true; }
  for (const t of [TX.walk, TX.cobble, TX.ground]) if (t && t.image && t.image.getContext){ snowCanvas(t.image, 0.32); t.needsUpdate = true; }
  if (W.treeMesh){ const cm = W.treeMesh.cm, c = new THREE.Color(); if (cm.instanceColor){ for (let i = 0; i < cm.count; i++){ cm.getColorAt(i, c); c.lerp(new THREE.Color(0xf2f5f7), 0.6); cm.setColorAt(i, c); } cm.instanceColor.needsUpdate = true; } else cm.material.color.set(0xe8eef0); }
  // snøfall rundt kameraet
  const N = G.gfx === 'low' ? 500 : G.gfx === 'mid' ? 1100 : 1800, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++){ sp[i * 3] = (Math.random() - 0.5) * 70; sp[i * 3 + 1] = Math.random() * 30; sp[i * 3 + 2] = (Math.random() - 0.5) * 70; }
  const sg2 = new THREE.BufferGeometry(); sg2.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  SEASON.snow = new THREE.Points(sg2, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })); SEASON.snow.frustumCulled = false; scene.add(SEASON.snow);
  // pust som damp: små skyer foran munnen
  const pm = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 });
  for (let i = 0; i < 6; i++){ const s = new THREE.Sprite(pm.clone()); s.visible = false; scene.add(s); SEASON.puffs.push({ s, t: 9 }); }
  // julelys i Markens: lysslynger på tvers av gata
  const bulbs = []; for (const r of C.roads){ if (r.n !== 'Markens gate') continue;
    for (let i = 1; i < r.p.length; i++){ const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 4) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx, hw = r.w / 2 + 1.2;
      for (let s = 4; s < L - 2; s += 9){ const cx = a[0] + tx * s, cz = a[1] + tz * s;
        for (let k = 0; k <= 24; k++){ const f = k / 24, o = -hw + 2 * hw * f, y = G0 + 6.6 - Math.sin(Math.PI * f) * 0.9; bulbs.push(cx + nx * o, y, cz + nz * o); } } } }
  if (bulbs.length){ const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bulbs, 3));
    SEASON.bulbs = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffe0a0, size: 0.22, transparent: true, opacity: 0.5, depthWrite: false })); scene.add(SEASON.bulbs); }
  seasonLights();
}
function seasonLights(){ if (!isWinter() || !SEASON.lamps) return; const n = G.night || 0, lit = G.hour >= 15 && G.hour < 22;   // desembermørke fra rundt 15
  for (const l of SEASON.lamps){ l.hm.emissive.set(lit ? 0xfff2d8 : 0x000000); l.gl.material.opacity = lit ? 0.9 : 0; }
  if (SEASON.light) SEASON.light.intensity = lit ? 1.6 : 0; if (SEASON.bulbs) SEASON.bulbs.material.opacity = 0.35 + Math.min(1, n * 1.5) * 0.65; }
{ const _st = setTime; setTime = function(h){ _st(h); seasonLights(); }; }

function seasonUpdate(dt){
  if (!isWinter() || !SEASON.hut || typeof PL === 'undefined') return;
  const K = SEASON.rink, cam = camera.position, out = !G.inside;
  // snøfall følger kameraet
  if (SEASON.snow){ SEASON.snow.visible = out; const p = SEASON.snow.geometry.attributes.position, a = p.array;
    for (let i = 0; i < a.length; i += 3){ a[i + 1] -= dt * (1.1 + (i % 7) * 0.08); a[i] += Math.sin(G.t * 0.7 + i) * dt * 0.25; if (a[i + 1] < 0) a[i + 1] += 30; }
    p.needsUpdate = true; SEASON.snow.position.set(Math.round(cam.x / 10) * 10, Math.max(0, cam.y - 12), Math.round(cam.z / 10) * 10); }
  // spilleren: vant, skøyter og gli
  const last = SEASON.last || [PL.x, PL.z];
  if (out && !STORY.cine){
    const wasIn = onIce(last[0], last[1]), isIn = onIce(PL.x, PL.z), [u, v] = rinkLocal(PL.x, PL.z), gate = Math.abs(u) < 1.1;
    if (wasIn !== isIn && !gate){ PL.x = last[0]; PL.z = last[1]; SEASON.vel = [0, 0]; }   // vantet stopper deg, bortsett fra i porten
    else if (isIn && SEASON.skates){
      const want = [(PL.x - last[0]) / Math.max(dt, 1e-3) * 1.35, (PL.z - last[1]) / Math.max(dt, 1e-3) * 1.35], k = Math.min(1, dt * 1.3), V = SEASON.vel;
      V[0] += (want[0] - V[0]) * k; V[1] += (want[1] - V[1]) * k; const sp = Math.hypot(V[0], V[1]); if (sp > 7.5){ V[0] *= 7.5 / sp; V[1] *= 7.5 / sp; }
      let nx = last[0] + V[0] * dt, nz = last[1] + V[1] * dt; const [nu, nv] = rinkLocal(nx, nz);
      if (Math.abs(nu) > K.hl - 0.4 || Math.abs(nv) > K.hw - 0.4){ const vu = V[0] * K.ax[0] + V[1] * K.ax[1], vv = V[0] * K.bx[0] + V[1] * K.bx[1], bu = Math.abs(nu) > K.hl - 0.4 ? -vu * 0.4 : vu, bv = Math.abs(nv) > K.hw - 0.4 ? -vv * 0.4 : vv;
        V[0] = K.ax[0] * bu + K.bx[0] * bv; V[1] = K.ax[1] * bu + K.bx[1] * bv; nx = last[0]; nz = last[1]; }
      PL.x = nx; PL.z = nz; if (PL.av){ PL.av.place(PL.x, PL.z, PL.a, Math.min(1.3, Math.hypot(V[0], V[1]) * 0.35)); } }
    else if (isIn){ PL.x = last[0] + (PL.x - last[0]) * 0.55; PL.z = last[1] + (PL.z - last[1]) * 0.55; SEASON.vel = [0, 0]; }   // glatt uten skøyter
    else SEASON.vel = [0, 0];
    // utleie
    const dh = Math.hypot(PL.x - SEASON.hut[0], PL.z - SEASON.hut[1]);
    if (dh < 2.2){ UI.hint(SEASON.skates ? 'Lever skøytene [E]' : 'Lei skøyter – 50 kr [E]'); SEASON.hinted = true;
      if (IN.act){ if (SEASON.skates){ SEASON.skates = false; UI.toast('Skøytene er levert.'); } else if (STORY.money >= 50){ STORY.money -= 50; SEASON.skates = true; UI.toast('Glid & Grei: god tur på isen!'); } else UI.toast('Du har ikke råd til skøyter.'); IN.act = false; } }
    else if (SEASON.hinted){ SEASON.hinted = false; UI.hint(''); }
    if (SEASON.skates && Math.hypot(PL.x - K.x, PL.z - K.z) > 60){ SEASON.skates = false; UI.toast('Skøytene ble levert tilbake.'); }
  }
  SEASON.last = [PL.x, PL.z];
  // folk på skøyter
  const near = out && Math.hypot(cam.x - K.x, cam.z - K.z) < 130;
  if (near && AV.ready && !SEASON.skaters.length){ const n = G.gfx === 'low' ? 3 : 6;
    for (let i = 0; i < n; i++){ const k = i % 2 ? 'f' : 'm', look = { top: OUTFITS[(i * 3) % OUTFITS.length], bot: OUTFITS[(i * 5 + 1) % OUTFITS.length], hat: i % 3 === 0, height: (k === 'm' ? 1.72 : 1.62) + (i % 3) * 0.05 };
      SEASON.skaters.push({ av: new Avatar(k, look), a: 15 + (i % 3) * 2, b: 6 + (i % 2) * 2.2, ph: i / n * Math.PI * 2, w: (2.4 + (i % 4) * 0.35) / (17 + (i % 3) * 2) * (i === 4 ? -1 : 1) }); } }
  for (const s of SEASON.skaters){ s.av.g.visible = near; if (!near) continue; s.ph += s.w * dt;
    const u = Math.cos(s.ph) * s.a, v = Math.sin(s.ph) * s.b, du = -Math.sin(s.ph) * s.a * Math.sign(s.w), dv = Math.cos(s.ph) * s.b * Math.sign(s.w), [x, z] = rinkWorld(u, v);
    const hx = K.ax[0] * du + K.bx[0] * dv, hz = K.ax[1] * du + K.bx[1] * dv; s.av.place(x, z, Math.atan2(hx, hz), 1.05); s.av.update(dt * 0.8); }
  // pust: en sky hvert 1,6 sekund foran munnen (utendørs)
  SEASON.puffT -= dt; if (out && PL.av && SEASON.puffT <= 0){ SEASON.puffT = 1.6; const p = SEASON.puffs.find(q => q.t >= 1.2); if (p){ p.t = 0; p.s.visible = true; p.s.position.set(PL.x + Math.sin(PL.a) * 0.28, GROUND + 1.62 * ((PL.av.g.scale && PL.av.g.scale.y) || 1), PL.z + Math.cos(PL.a) * 0.28); p.vx = Math.sin(PL.a) * 0.35; p.vz = Math.cos(PL.a) * 0.35; } }
  for (const p of SEASON.puffs){ if (p.t >= 1.2){ p.s.visible = false; continue; } p.t += dt; const f = p.t / 1.2; p.s.scale.setScalar(0.12 + f * 0.45); p.s.material.opacity = 0.45 * (1 - f); p.s.position.x += p.vx * dt; p.s.position.z += p.vz * dt; p.s.position.y += dt * 0.12; }
}
