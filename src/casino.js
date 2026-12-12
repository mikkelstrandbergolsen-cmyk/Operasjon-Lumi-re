'use strict';
// Salong Lumière og havnearkivet
const CAS = { door: null, scene: null, boxes: [], W: 26, D: 18, H: 5.2, label: 'Salong Lumière', camD: 3.2, camY: 2.4, tables: [] };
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
  x.shadowColor = '#ffcf6a'; x.shadowBlur = 30; x.fillStyle = '#ffd77a'; x.font = 'bold 120px Georgia, serif'; x.textAlign = 'center'; x.fillText('SALONG', 512, 140); x.font = 'italic 64px Georgia, serif'; x.fillStyle = '#ff5a5a'; x.shadowColor = '#ff3030'; x.fillText('Lumière', 512, 215);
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
  P.casino = { x: door.x + door.nx * 1.5, z: door.z + door.nz * 1.5, name: 'Salong Lumière' };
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
  const felt=L('#493020'), rail=Ph('#3a2214',50), gold=Ph('#c9a227',90);
  for(const x of [-5,5]){
    box(3,1,1.2,rail,x,0,2,true);
    box(3.1,.04,1.3,gold,x,1,2);
    box(.75,.06,.55,L('#fff1cc'),x,1.04,2);
    cyl(.11,.47,gold,x-.85,1.04,2);
    cyl(.28,.25,new THREE.MeshBasicMaterial({color:0xffd88a}),x-.85,1.51,2);
    CAS.tables.push({x,z:3.1});
  }
  { const x = 8.5, z = -5; const top = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.1, 40), felt); top.scale.set(1.5, 1, 1); top.position.set(x, 0.9, z); S.add(top);
    const rl = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 8, 40).rotateX(Math.PI / 2), rail); rl.scale.set(1.5, 1, 1); rl.position.set(x, 0.95, z); S.add(rl); cyl(0.5, 0.88, rail, x, 0, z, 16);
    CAS.boxes.push([x - 2.2, z - 1.5, x + 2.2, z + 1.5]);
    for (const [px, pz] of [[x - 4, z + 2.6], [x + 4, z + 2.6], [x - 4, z - 2.6]]){ cyl(0.05, 1.0, gold, px, 0, pz, 8); }
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 8, 6).rotateZ(Math.PI / 2), L('#8a1020')); rope.position.set(x, 0.9, z + 2.6); S.add(rope);
    CAS.tables.push({x:5.7,z:-4.4}); }
  // inngang, palmer, speil
  box(2.4, 2.8, 0.08, Ph('#1a1410'), 0, 0, D / 2 - 0.05); CAS.exitAt = { x: 0, z: D / 2 - 1.0 };
  for (const x of [-Wd / 2 + 1, Wd / 2 - 1]){ cyl(0.35, 0.6, gold, x, 0, D / 2 - 1, 16, true); const pl = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.6, 7), L('#24502a')); pl.position.set(x, 1.4, D / 2 - 1); S.add(pl); }
  CAS.people = [];
}
function casinoPopulate(){
  if (CAS.popd || !AV.ready || !CAS.scene) return; CAS.popd = true;
  const put = (k, look, x, z, a, name) => { const av = new Avatar(k, look); scene.remove(av.g); CAS.scene.add(av.g); av.place(x, z, a, 0); av.g.position.y -= GROUND + 0.08; CAS.people.push({ av, x, z, a, name }); CAS.boxes.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]); };
  const antrekk = { top: '#111111', bot: '#111111', hat: false, beard: false };
  put('m', antrekk, 7,-4, -1.57,'Lacroix'); put('f',antrekk,5,1,0,'Vera');
}
function D_CAS(){ return CAS.D; }
CAS.update = (dt) => {
  casinoPopulate(); for (const p of CAS.people){ p.av.place(p.x, p.z, p.a, 0); p.av.g.position.y -= GROUND + 0.08; p.av.update(dt); }
  if (UI.dlg) return;
  const step=curM()?.steps[STORY.step];
  if(step?.type!=='casino') return;
  const t=CAS.tables[step.desk];
  if(Math.hypot(PL.x-t.x,PL.z-t.z)<1.65){
    UI.hint(step.text+' [E]');
    if(IN.act){ STORY.cine=null; UI.dialog(step.lines,nextStep); }
  }
};
function casinoDoorCheck(){
  if (!CAS.door || G.inside || STORY.cine) return false;
  if (CAS.glow) CAS.glow.material.opacity = 0.3 + Math.sin(G.t * 3) * 0.2;
  if (Math.hypot(PL.x - CAS.door.x - CAS.door.nx * 1.5, PL.z - CAS.door.z - CAS.door.nz * 1.5) < 2.2){ UI.hint('Gå inn på Salong Lumière [E]'); if (IN.act) enterInterior('casino'); return true; }
  return false;
}

