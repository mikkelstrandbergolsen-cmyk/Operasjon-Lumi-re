'use strict';
/* ====================== MENNESKER, SPILLER, KAMERA, BILER ====================== */
const AV = { ready: false, tpl: {}, clips: {}, pool: [] };
function avBuf(s){ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }
function avLoad(){
  const ld = new THREE.GLTFLoader(), parse = k => new Promise((ok, no) => ld.parse(avBuf(AV3_DATA[k]), '', ok, no));
  return Promise.all([parse('man'), parse('woman'), parse('anims')]).then(([m, w, a]) => {
    for (const [k, g] of [['m', m], ['f', w]]){
      const root = g.scene; root.updateMatrixWorld(true);
      const bone = re => { let b = null; root.traverse(o => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; }, wp = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const head = bone(/HeadTop_End$/) || bone(/Head$/), fl = bone(/LeftToe_?End$/) || bone(/LeftFoot$/), fr = bone(/RightToe_?End$/) || bone(/RightFoot$/);
      const y0 = Math.min(wp(fl).y, wp(fr).y), top = wp(head).y + (/End$/.test(head.name) ? 0 : 0.12 * (wp(head).y - y0));
      root.traverse(o => { if (o.isMesh){ o.castShadow = true; o.frustumCulled = false; } });
      AV.tpl[k] = { root, h: top - y0, y0 };
      AV.clips[k] = {}; for (const c of a.animations) AV.clips[k][c.name] = avBake(a.scene, c, root);
    }
    AV.ready = true;
  });
}
/* retargeting via verdensrommet, med A-/T-positur-justering */
function avBake(src, clip, tgt){
  const key = n => n.replace(/^mixamorig:?/, '');
  const sb = {}; src.traverse(o => { if (o.isBone || /mixamorig/.test(o.name)) sb[key(o.name)] = o; });
  src.updateMatrixWorld(true); tgt.updateMatrixWorld(true);
  const wq = o => { const q = new THREE.Quaternion(); o.getWorldQuaternion(q); return q; }, wpos = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  const srcRest = {}; for (const n in sb) srcRest[n] = wq(sb[n]);
  const tb = []; tgt.traverse(o => { if (o.isBone) tb.push(o); });
  const tRestW = new Map(), tRestL = new Map(); for (const b of tb){ tRestW.set(b, wq(b)); tRestL.set(b, b.quaternion.clone()); }
  const kid = o => o.children.find(c => c.isBone || /mixamorig/.test(c.name));
  for (const b of tb){ const s0 = sb[key(b.name)], tc = kid(b), sc = s0 && kid(s0); if (!s0 || !tc || !sc || !/Arm|ForeArm|Hand|Shoulder|UpLeg|Leg|Foot/.test(b.name)) continue;
    const dt = wpos(tc).sub(wpos(b)).normalize(), ds = wpos(sc).sub(wpos(s0)).normalize(); tRestW.set(b, new THREE.Quaternion().setFromUnitVectors(dt, ds).multiply(tRestW.get(b))); }
  const mixer = new THREE.AnimationMixer(src), act = mixer.clipAction(clip); act.play();
  const fps = 30, n = Math.max(2, Math.round(clip.duration * fps) + 1), times = new Float32Array(n), vals = new Map(); for (const b of tb) vals.set(b, new Float32Array(n * 4));
  const newW = new Map(), inv = new THREE.Quaternion();
  for (let f = 0; f < n; f++){
    const t = Math.min(clip.duration, f / fps); times[f] = t; mixer.setTime(t); src.updateMatrixWorld(true); newW.clear();
    for (const b of tb){ const pW = b.parent && newW.has(b.parent) ? newW.get(b.parent) : (b.parent ? wq(b.parent) : new THREE.Quaternion()); const s0 = sb[key(b.name)];
      const w = s0 ? wq(s0).multiply(inv.copy(srcRest[key(b.name)]).invert()).multiply(tRestW.get(b)) : pW.clone().multiply(tRestL.get(b));
      newW.set(b, w); const l = inv.copy(pW).invert().multiply(w); l.normalize(); l.toArray(vals.get(b), f * 4); }
  }
  act.stop(); mixer.uncacheRoot(src);
  return new THREE.AnimationClip(clip.name, clip.duration, tb.map(b => new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', times, vals.get(b))));
}
const OUTFITS = ['#1d2430', '#3a2f28', '#5a2a2a', '#244a3a', '#2e3e5c', '#6b6158', '#8a7a5a', '#2a2a2a', '#4a5560', '#7a3a2a', '#c9b79a', '#3d5a6e'];
/* klær i gråtoner, slik at fargevalget i karakterredigereren blir den faktiske fargen */
const GRAY = new Map();
function grayTex(t){
  if (GRAY.has(t)) return GRAY.get(t); const im = t.image; if (!im || !im.width){ return t; }
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data; let sum = 0; const n = p.length / 4;
  for (let i = 0; i < p.length; i += 4) sum += 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2];
  const k = 180 / Math.max(1, sum / n);
  for (let i = 0; i < p.length; i += 4){ const l = Math.min(255, (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) * k); p[i] = p[i + 1] = p[i + 2] = l; }
  g.putImageData(d, 0, 0); const o = new THREE.CanvasTexture(c); o.flipY = t.flipY; o.encoding = t.encoding; o.wrapS = t.wrapS; o.wrapT = t.wrapT; o.anisotropy = MAXANI; GRAY.set(t, o); return o;
}
function simpleFigure(k, look){
  const g = new THREE.Group(), cloth = new THREE.MeshLambertMaterial({ color: lin(look.top || '#2b2f36') }), legs = new THREE.MeshLambertMaterial({ color: lin(look.bot || '#22252b') }), skin = new THREE.MeshLambertMaterial({ color: lin('#e6b99a') });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.62, 10), cloth); body.position.y = 1.18; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), skin); head.position.y = 1.62; g.add(head);
  const lg = []; for (const x of [-0.09, 0.09]){ const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.86, 8).translate(0, -0.43, 0), legs); l.position.set(x, 0.87, 0); g.add(l); lg.push(l); }
  const ar = []; for (const x of [-0.25, 0.25]){ const a = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.6, 8).translate(0, -0.3, 0), cloth); a.position.set(x, 1.46, 0); g.add(a); ar.push(a); }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.userData = { lg, ar }; return g;
}
class Avatar {
  constructor(k, look = {}){
    if (!AV.ready){ this.k = k; this.simple = true; this.g = simpleFigure(k, look); this.g.scale.setScalar((look.height || 1.78) / 1.78); scene.add(this.g); this.ph = Math.random() * 6; this.st = 'idle'; this.mats = {}; return; }
    const T = AV.tpl[k]; this.k = k; this.root = THREE.SkeletonUtils.clone(T.root); this.mats = {};
    this.root.traverse(o => { if (o.isMesh){ o.material = o.material.clone(); this.mats[o.material.name] = o.material; o.castShadow = G.gfx !== 'low'; o.frustumCulled = false; } });
    if (k === 'm') for (const n of ['Wolf3D_Outfit_Top', 'Wolf3D_Outfit_Bottom']){ const m = this.mats[n]; if (m && m.map){ m.map = grayTex(m.map); m.needsUpdate = true; } }
    this.g = new THREE.Group(); this.g.add(this.root); scene.add(this.g);
    this.mixer = new THREE.AnimationMixer(this.root); this.act = {}; this.st = 'idle';
    for (const n of ['idle', 'walk', 'run']){ const a = this.mixer.clipAction(AV.clips[k][n]); a.play(); a.setEffectiveWeight(n === 'idle' ? 1 : 0); this.act[n] = a; }
    this.act.idle.time = Math.random() * 3; this.act.walk.time = Math.random();
    const height = look.height || (k === 'm' ? 1.80 : 1.68); this.s = height / T.h; this.y0 = T.y0; this.g.scale.set(this.s * (look.wide || 1.05), this.s, this.s * (look.wide || 1.05));
    this.look(look);
  }
  look(L){ if (this.simple || this.k !== 'm') return; const mix = (hex, t) => new THREE.Color(1, 1, 1).lerp(new THREE.Color(hex), t);
    const top = this.mats.Wolf3D_Outfit_Top, bot = this.mats.Wolf3D_Outfit_Bottom; if (L.top && top) top.color.copy(lin(L.top)).multiplyScalar(1.6); if (L.bot && bot) bot.color.copy(lin(L.bot)).multiplyScalar(1.6);
    if (this.mats.Wolf3D_Headwear){ this.mats.Wolf3D_Headwear.visible = true; if (L.hatC) this.mats.Wolf3D_Headwear.color.copy(new THREE.Color(L.hatC)); } if (this.mats.Wolf3D_Beard) this.mats.Wolf3D_Beard.visible = !!L.beard; }
  set(st){ if (this.simple){ this.st = st; return; } if (this.st === st) return; const f = this.act[this.st], t = this.act[st]; t.enabled = true; t.setEffectiveWeight(1); if (st !== 'idle' && f === this.act.idle) t.time = 0; f.crossFadeTo(t, 0.25, false); this.st = st; }
  place(x, z, a, speed){ if (this.simple){ this.g.position.set(x, GROUND + 0.1, z); this.g.rotation.y = a; this.sp = speed; return; }
    this.g.position.set(x, GROUND + 0.1 - this.y0 * this.s, z); this.g.rotation.y = a;
    this.set(speed > 3.2 ? 'run' : speed > 0.25 ? 'walk' : 'idle'); this.act.walk.timeScale = Math.max(0.6, Math.min(1.6, speed / 1.45)); this.act.run.timeScale = Math.max(0.7, Math.min(1.25, speed / 5.4)); }
  update(dt){ if (this.simple){ this.ph += dt * (this.sp || 0) * 3.2; const w = Math.min(1, (this.sp || 0) / 2) * 0.6, u = this.g.userData; u.lg[0].rotation.x = Math.sin(this.ph) * w; u.lg[1].rotation.x = -Math.sin(this.ph) * w; u.ar[0].rotation.x = -Math.sin(this.ph) * w; u.ar[1].rotation.x = Math.sin(this.ph) * w; return; } this.mixer.update(dt); }
  dispose(){ if (this.g.parent) this.g.parent.remove(this.g); else scene.remove(this.g);
    // frigi det som hører til akkurat denne figuren: beintekstur (lages av three.js per skjelett), klonede materialer og animasjoner.
    // Geometri og teksturer deles med malen og skal ikke frigis.
    if (this.simple || this.gone) return; this.gone = true;
    if (this.mixer){ this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.root); }
    const sk = new Set(); this.root.traverse(o => { if (o.isSkinnedMesh && o.skeleton) sk.add(o.skeleton); if (o.isMesh) o.material.dispose(); });
    for (const k of sk){ if (k.dispose) k.dispose(); else if (k.boneTexture){ k.boneTexture.dispose(); k.boneTexture = null; } } }
}

/* ---------------- input ---------------- */
const IN = { keys: {}, jx: 0, jy: 0, run: false, camDX: 0, camDY: 0, act: false, photo: false, wheel: 0 };
addEventListener('keydown', e => { IN.keys[e.code] = true; if (e.code === 'KeyE') IN.act = true; if (e.code === 'KeyF') IN.photo = true; if (e.code === 'KeyV') toggleView(); if (e.code === 'KeyM' || e.code === 'Tab'){ e.preventDefault(); phoneToggle(); } if (e.code === 'Escape'){ if (HL.open) infoClose(); else if (PHONE.open) phoneToggle(false); else if (!phoneFreeEnd()) UI.togglePause(); } });
addEventListener('keyup', e => { IN.keys[e.code] = false; });
function initPointer(){
  const el = renderer.domElement; let drag = null; el.tabIndex = 0; el.style.outline = 'none'; addEventListener('pointerdown', () => { try { window.focus(); el.focus({ preventScroll: true }); } catch (e) {} });
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || e.clientX > innerWidth * 0.4) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id){ IN.camDX += e.clientX - drag.x; IN.camDY += e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; } });
  addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) drag = null; });
  el.addEventListener('wheel', e => { IN.wheel += Math.sign(e.deltaY); }, { passive: true });
  // joystikk
  const J = document.getElementById('joy'), K = document.getElementById('joyk'); let jid = null, cx = 0, cy = 0;
  J.addEventListener('pointerdown', e => { jid = e.pointerId; const r = J.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; J.setPointerCapture(jid); mv(e); });
  const mv = e => { if (e.pointerId !== jid) return; let dx = e.clientX - cx, dy = e.clientY - cy; const d = Math.hypot(dx, dy), m = 46; if (d > m){ dx *= m / d; dy *= m / d; } IN.jx = dx / m; IN.jy = dy / m; IN.run = d > m * 0.98 && IN.runLock; K.style.transform = `translate(${dx}px,${dy}px)`; };
  J.addEventListener('pointermove', mv); const end = e => { if (e.pointerId !== jid) return; jid = null; IN.jx = IN.jy = 0; K.style.transform = ''; }; J.addEventListener('pointerup', end); J.addEventListener('pointercancel', end);
  const hold = (id, on, off) => { const b = document.getElementById(id); b.addEventListener('pointerdown', e => { e.preventDefault(); on(); }); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); };
  hold('b-run', () => { IN.runBtn = true; }, () => { IN.runBtn = false; });
  document.getElementById('b-act').addEventListener('pointerdown', e => { e.preventDefault(); IN.act = true; });
  document.getElementById('b-photo').addEventListener('pointerdown', e => { e.preventDefault(); IN.photo = true; });
}

/* ---------------- spiller og kamera ---------------- */
const PL = { x: -40, z: 10, a: 0, speed: 0, stam: 1, av: null, yaw: Math.PI, pitch: 0.18, dist: 4.2, look: { top: '#4a4f5a', bot: '#2e3138', hat: true, mix: 1, hatC: '#3a3a3c' } };
function toggleView(){ G.mode = G.mode === 'chase' ? 'fp' : 'chase'; try { localStorage.setItem('lk-cam', G.mode); } catch (e) {} UI.sync && UI.sync(); }
function playerUpdate(dt){
  let ix = (IN.keys.KeyD || IN.keys.ArrowRight ? 1 : 0) - (IN.keys.KeyA || IN.keys.ArrowLeft ? 1 : 0) + IN.jx;
  let iz = (IN.keys.KeyS || IN.keys.ArrowDown ? 1 : 0) - (IN.keys.KeyW || IN.keys.ArrowUp ? 1 : 0) + IN.jy;
  const m = Math.min(1, Math.hypot(ix, iz)); const lock = STORY.lockMove && STORY.lockMove();
  const wantRun = (IN.keys.ShiftLeft || IN.keys.ShiftRight || IN.runBtn) && PL.stam > 0.05;
  let target = lock ? 0 : m * (wantRun ? (G.tired ? 6.2 : 7.4) : 2.9);
  if (wantRun && m > 0.1 && !lock) PL.stam = Math.max(0, PL.stam - dt * 0.09); else PL.stam = Math.min(1, PL.stam + dt * 0.12);
  PL.speed += (target - PL.speed) * Math.min(1, dt * 6);
  if (m > 0.05 && !lock){
    // retning relativt til kameraet: W = rett frem der kameraet ser, D = til høyre
    const fx = -Math.sin(PL.yaw), fz = -Math.cos(PL.yaw), rx = Math.cos(PL.yaw), rz = -Math.sin(PL.yaw);
    let dx = fx * -iz + rx * ix, dz = fz * -iz + rz * ix; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    let nx = PL.x + dx * PL.speed * dt, nz = PL.z + dz * PL.speed * dt;
    if (G.inside){ [nx, nz] = homeCollide(nx, nz); PL.x = nx; PL.z = nz; }
    else {
    [nx, nz] = pushOut(nx, nz, 0.32);
    if (STREET.props.size) [nx, nz] = propPush(nx, nz, 0.3);
    for (const k in STORY.actors){ const a = STORY.actors[k], ex = nx - a.x, ez = nz - a.z, e = Math.hypot(ex, ez); if (e < 0.75 && e > 0.001){ nx = a.x + ex / e * 0.75; nz = a.z + ez / e * 0.75; } }
    for (const n of NPC.list){ if (n.dead || n.x === undefined) continue; const ex = nx - n.x, ez = nz - n.z, e = Math.hypot(ex, ez); if (e < 0.6 && e > 0.001){ nx = n.x + ex / e * 0.6; nz = n.z + ez / e * 0.6; } }
    if (onLand(nx, nz)){ PL.x = nx; PL.z = nz; } else if (onLand(nx, PL.z)) PL.x = pushOut(nx, PL.z, 0.32)[0]; else if (onLand(PL.x, nz)) PL.z = pushOut(PL.x, nz, 0.32)[1];
    }
    const fa = Math.atan2(dx, dz); let d = fa - PL.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; PL.a += d * Math.min(1, dt * 12);
  }
  if (PL.av){ PL.av.place(PL.x, PL.z, PL.a, PL.speed); PL.av.update(dt); PL.av.g.visible = G.mode !== 'fp'; if (G.inside) PL.av.g.position.y -= GROUND + 0.08; }
}
const camTmp = new THREE.Vector3();
function cameraUpdate(dt){
  PL.yaw -= IN.camDX * 0.0042 * SET.sens; PL.pitch = Math.max(-0.45, Math.min(1.05, PL.pitch + IN.camDY * 0.0032 * SET.sens * (SET.inv ? -1 : 1))); IN.camDX = IN.camDY = 0;
  PL.dist = Math.max(2.2, Math.min(14, PL.dist + IN.wheel * 0.6)); IN.wheel = 0;
  if (G.inside && !STORY.cine){ homeCamera(dt); return; }
  if (STORY.cine){ const c = STORY.cine; camera.position.lerp(camTmp.set(c.x, c.y, c.z), Math.min(1, dt * 2.5)); camera.lookAt(c.lx, c.ly, c.lz); return; }
  const fwdX = -Math.sin(PL.yaw), fwdZ = -Math.cos(PL.yaw);
  if (G.mode === 'fp'){
    camera.position.set(PL.x + Math.sin(PL.a) * 0.12, GROUND + 1.68, PL.z + Math.cos(PL.a) * 0.12);
    camera.lookAt(camera.position.x + fwdX * Math.cos(PL.pitch - 0.18), camera.position.y - Math.sin(PL.pitch - 0.18), camera.position.z + fwdZ * Math.cos(PL.pitch - 0.18));
    return;
  }
  const head = GROUND + 1.55; let d = PL.dist;
  // ikke la kameraet gå inn i vegger
  for (let k = 0.6; k <= PL.dist; k += 0.4){ const x = PL.x - fwdX * k * Math.cos(PL.pitch), z = PL.z - fwdZ * k * Math.cos(PL.pitch); if (insideBld(x, z, 0.3)){ d = Math.max(1.2, k - 0.5); break; } }
  const tx = PL.x - fwdX * d * Math.cos(PL.pitch), tz = PL.z - fwdZ * d * Math.cos(PL.pitch), ty = head + d * Math.sin(PL.pitch) + 0.3;
  camera.position.lerp(camTmp.set(tx, Math.max(GROUND + 0.4, ty), tz), Math.min(1, dt * 10));
  camera.lookAt(PL.x + fwdX * 0.6, head, PL.z + fwdZ * 0.6);
}

/* ---------------- fotgjengere ---------------- */
const NPC = { list: [], max: { high: 22, mid: 10, low: 5 }[G.gfx] || 10 };
function laneAt(l, s){   // punkt + retning langs en fotgjengerlinje (med sideforskyvning)
  const p = l.p; let acc = 0;
  for (let i = 1; i < p.length; i++){ const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + L >= s || i === p.length - 1){ const t = Math.max(0, Math.min(1, (s - acc) / (L || 1))), ux = (b[0] - a[0]) / (L || 1), uz = (b[1] - a[1]) / (L || 1);
      return [a[0] + (b[0] - a[0]) * t - uz * l.off, a[1] + (b[1] - a[1]) * t + ux * l.off, ux, uz]; } acc += L; }
  return [p[0][0], p[0][1], 1, 0];
}
function prepLanes(){
  for (const l of W.lanes){ let L = 0; for (let i = 1; i < l.p.length; i++) L += Math.hypot(l.p[i][0] - l.p[i - 1][0], l.p[i][1] - l.p[i - 1][1]); l.len = L; }
  W.lanes = W.lanes.filter(l => l.len > 6);
  W.laneEnds = new Map(); const key = (x, z) => Math.round(x / 4) * 100003 + Math.round(z / 4);
  W.lanes.forEach((l, i) => { for (const [s, end] of [[0, 0], [l.len, 1]]){ const p = laneAt(l, s); const k = key(p[0], p[1]); if (!W.laneEnds.has(k)) W.laneEnds.set(k, []); W.laneEnds.get(k).push([i, end]); } });
  W.laneKey = key;
  for (const l of W.carLanes){ let L = 0; for (let i = 1; i < l.p.length; i++) L += Math.hypot(l.p[i][0] - l.p[i - 1][0], l.p[i][1] - l.p[i - 1][1]); l.len = L; }
  W.carLanes = W.carLanes.filter(l => l.len > 25);
}
function npcSpawn(){
  for (let tries = 0; tries < 40; tries++){
    const l = W.lanes[Math.floor(Math.random() * W.lanes.length)], s = Math.random() * l.len, p = laneAt(l, s), d = Math.hypot(p[0] - PL.x, p[1] - PL.z);
    if (d < 25 || d > 110 || !onLand(p[0], p[1]) || insideBld(p[0], p[1])) continue;
    const k = Math.random() < 0.5 ? 'm' : 'f';
    const look = { top: OUTFITS[Math.floor(Math.random() * OUTFITS.length)], bot: OUTFITS[Math.floor(Math.random() * OUTFITS.length)], hat: Math.random() < 0.3, beard: Math.random() < 0.35, height: (k === 'm' ? 1.72 : 1.62) + Math.random() * 0.14 };
    let av = NPC.list.find(n => n.dead && n.av.k === k);
    if (av){ av.dead = false; av.av.look(look); av.av.g.visible = true; } else { av = { av: new Avatar(k, look) }; NPC.list.push(av); }
    Object.assign(av, { lane: l, s, dir: Math.random() < 0.5 ? 1 : -1, v: 1.2 + Math.random() * 0.45, side: (Math.random() - 0.5) * Math.min(1.2, l.w * 0.6), stop: 0 });
    return;
  }
}
function npcUpdate(dt){
  if (!AV.ready) return;
  const alive = NPC.list.filter(n => !n.dead && !n.group).length; if (alive < NPC.max && Math.random() < 0.4) npcSpawn();
  for (const n of NPC.list){
    if (n.dead || n.group) continue;
    if (n.talk > 0) n.talk -= dt;
    if (n.stop > 0){ n.stop -= dt; } else n.s += n.dir * n.v * dt;
    if (n.s < 0 || n.s > n.lane.len){
      const endP = laneAt(n.lane, n.s < 0 ? 0 : n.lane.len), nb = (W.laneEnds.get(W.laneKey(endP[0], endP[1])) || []).filter(([i]) => W.lanes[i] !== n.lane);
      if (nb.length){ const [i, end] = nb[Math.floor(Math.random() * nb.length)]; n.lane = W.lanes[i]; n.s = end ? n.lane.len : 0; n.dir = end ? -1 : 1; } else { n.dir *= -1; n.s = Math.max(0, Math.min(n.lane.len, n.s)); }
      if (Math.random() < 0.15) n.stop = 2 + Math.random() * 5;
    }
    const p = laneAt(n.lane, n.s), sx = -p[3] * n.side, sz = p[2] * n.side; let x = p[0] + sx, z = p[1] + sz;
    if (insideBld(x, z)) [x, z] = pushOut(x, z, 0.3);
    const a = n.talk > 0 ? Math.atan2(PL.x - x, PL.z - z) : Math.atan2(p[2] * n.dir, p[3] * n.dir);
    n.x = x; n.z = z; n.av.place(x, z, a, n.stop > 0 ? 0 : n.v);
    const d = Math.hypot(x - PL.x, z - PL.z); if (d > 140){ n.dead = true; n.av.g.visible = false; continue; }
    if (d < 60 || Math.random() < 0.35) n.av.update(d < 60 ? dt : dt * 2.8);
  }
}

/* ---------------- biler ---------------- */
const CARS = { list: [], max: { high: 14, mid: 9, low: 4 }[G.gfx] || 9 };
function carModel(col){
  const g = new THREE.Group(), paint = new THREE.MeshPhongMaterial({ color: lin(col), shininess: 70, specular: 0x555555 }), glass = new THREE.MeshPhongMaterial({ color: 0x1b2630, shininess: 120, specular: 0x888888 }), dark = new THREE.MeshLambertMaterial({ color: 0x18191b });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 4.3), paint); body.position.y = 0.62; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.6, 2.2), glass); cab.position.set(0, 1.25, -0.15); g.add(cab);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.9), paint); roof.position.set(0, 1.58, -0.2); g.add(roof);
  for (const [x, z] of [[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.35], [0.85, -1.35]]){ const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).rotateZ(Math.PI / 2), dark); w.position.set(x, 0.34, z); g.add(w); }
  const hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xfff6dd })); hl.position.set(0, 0.75, 2.16); g.add(hl);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.05), new THREE.MeshBasicMaterial({ color: 0xb01818 })); tl.position.set(0, 0.78, -2.16); g.add(tl);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g;
}
function carAt(l, s){ const p = l.p; let acc = 0; for (let i = 1; i < p.length; i++){ const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + L >= s || i === p.length - 1){ const t = Math.max(0, Math.min(1, (s - acc) / (L || 1))); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / (L || 1), (b[1] - a[1]) / (L || 1)]; } acc += L; } return [p[0][0], p[0][1], 1, 0]; }
function carsUpdate(dt){
  if (CARS.list.filter(c => !c.dead).length < CARS.max && Math.random() < 0.08){
    const l = W.carLanes[Math.floor(Math.random() * W.carLanes.length)], s = Math.random() * l.len, p = carAt(l, s), d = Math.hypot(p[0] - PL.x, p[1] - PL.z);
    if (d > 60 && d < 220){ let c = CARS.list.find(c => c.dead); const col = ['#e8e8e6', '#1c1d20', '#7a8088', '#a8b0b8', '#2a3c5c', '#8a1f22', '#3a4a3c', '#d8d4c8'][Math.floor(Math.random() * 8)];
      if (!c){ c = { g: carModel(col) }; CARS.list.push(c); } c.dead = false; c.g.visible = true; c.l = l; c.s = s; c.dir = l.o ? 1 : (Math.random() < 0.5 ? 1 : -1); c.v = 7 + Math.random() * 3; c.cur = c.v; }
  }
  for (const c of CARS.list){
    if (c.dead) continue;
    const p0 = carAt(c.l, c.s), hx = p0[2] * c.dir, hz = p0[3] * c.dir;
    const ax = PL.x - p0[0], az = PL.z - p0[1], ahead = ax * hx + az * hz, side = Math.abs(-ax * hz + az * hx);
    const block = (ahead > 0 && ahead < 9 && side < 2.6) || redAhead(p0[0], p0[1], hx, hz);
    c.cur += ((block ? 0 : c.v) - c.cur) * Math.min(1, dt * (block ? 5 : 1.2));
    c.s += c.dir * c.cur * dt;
    if (c.s < 0 || c.s > c.l.len){ c.dead = true; c.g.visible = false; continue; }
    const p = carAt(c.l, c.s), off = c.l.o ? 0 : c.l.w / 4;
    const x = p[0] - p[3] * c.dir * off, z = p[1] + p[2] * c.dir * off;
    c.g.position.set(x, GROUND + 0.11, z); c.g.rotation.y = Math.atan2(p[2] * c.dir, p[3] * c.dir);
    if (Math.hypot(x - PL.x, z - PL.z) > 260){ c.dead = true; c.g.visible = false; }
  }
}

/* ---------------- busser på ekte ruter ---------------- */
const BUS = { list: [], max: G.gfx === 'low' ? 1 : 4 };
function busModel(ref){
  const g = new THREE.Group(), white = new THREE.MeshPhongMaterial({ color: lin('#f2f2ee'), shininess: 60 }), green = new THREE.MeshLambertMaterial({ color: lin('#2f8a4e') }), glass = new THREE.MeshPhongMaterial({ color: 0x1c2833, shininess: 120, specular: 0x777777 }), dark = new THREE.MeshLambertMaterial({ color: 0x18191b });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.55, 2.6, 12), white); body.position.y = 1.65; g.add(body);
  const band = new THREE.Mesh(new THREE.BoxGeometry(2.57, 0.5, 12.02), green); band.position.y = 0.75; g.add(band);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.0, 10.4), glass); win.position.set(0, 2.2, -0.4); g.add(win);
  const fw = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 0.05), glass); fw.position.set(0, 2.0, 6.01); g.add(fw);
  const c = cnv(128, 32), x = c.getContext('2d'); x.fillStyle = '#111'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#ffb300'; x.font = 'bold 22px system-ui'; x.textAlign = 'center'; x.fillText(ref + '  SENTRUM', 64, 24);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.42), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); sign.position.set(0, 2.95, 6.02); g.add(sign);
  for (const [xx, z] of [[-1.15, 4.2], [1.15, 4.2], [-1.15, -3.6], [1.15, -3.6]]){ const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14).rotateZ(Math.PI / 2), dark); w.position.set(xx, 0.5, z); g.add(w); }
  g.traverse(o => { if (o.isMesh) o.castShadow = G.gfx === 'high'; }); scene.add(g); return g;
}
function busUpdate(dt){
  if (!C.bus.length) return;
  if (BUS.list.filter(b => !b.dead).length < BUS.max && Math.random() < 0.05) for (let tries = 0; tries < 8; tries++){
    const r = C.bus[Math.floor(Math.random() * C.bus.length)], L = r.len || (r.len = lenOf(r.p)), s = Math.random() * L, p = carAt({ p: r.p }, s), d = Math.hypot(p[0] - PL.x, p[1] - PL.z);
    if (d > 60 && d < 420){ let b = BUS.list.find(b => b.dead && b.ref === r.r); if (!b){ b = { g: busModel(r.r), ref: r.r }; BUS.list.push(b); } Object.assign(b, { dead: false, r, s, dir: Math.random() < 0.5 ? 1 : -1, v: 0, wait: 0 }); b.g.visible = true; break; }
  }
  for (const b of BUS.list){
    if (b.dead) continue; const p0 = carAt({ p: b.r.p }, b.s), hx = p0[2] * b.dir, hz = p0[3] * b.dir;
    let want = 8.5; if (b.wait > 0){ b.wait -= dt; want = 0; }
    else { for (const st of C.stops){ const ax = st.x - p0[0], az = st.z - p0[1], ahead = ax * hx + az * hz; if (ahead > 0 && ahead < 3 && Math.abs(-ax * hz + az * hx) < 12 && b.lastStop !== st){ b.wait = 6; b.lastStop = st; break; } } }
    if (redAhead(p0[0], p0[1], hx, hz) || playerAhead(p0[0], p0[1], hx, hz, 12)) want = 0;
    b.v += (want - b.v) * Math.min(1, dt * 1.5); b.s += b.dir * b.v * dt;
    if (b.s < 0 || b.s > b.r.len){ b.dead = true; b.g.visible = false; continue; }
    const p = carAt({ p: b.r.p }, b.s), off = 2.0; b.g.position.set(p[0] - p[3] * b.dir * off, GROUND + 0.03, p[1] + p[2] * b.dir * off); b.g.rotation.y = Math.atan2(p[2] * b.dir, p[3] * b.dir);
    if (Math.hypot(p[0] - PL.x, p[1] - PL.z) > 340){ b.dead = true; b.g.visible = false; }
  }
}
function playerAhead(x, z, hx, hz, dist){ const ax = PL.x - x, az = PL.z - z, ahead = ax * hx + az * hz; return ahead > 0 && ahead < dist && Math.abs(-ax * hz + az * hx) < 2.8; }
/* rødt lys foran kjøretøyet? */
function redAhead(x, z, hx, hz){ if (!W.signals) return false; for (const s of W.signals){ const ax = s.x - x, az = s.z - z, ahead = ax * hx + az * hz; if (ahead > 1 && ahead < 11 && Math.abs(-ax * hz + az * hx) < 9){ const along = Math.abs(hx) > Math.abs(hz); if (signalState(along, G.t) === 0) return true; } } return false; }

/* ---------------- musestyring: klikk for å låse musa (PC) ---------------- */
function initMouseLook(){
  const el = renderer.domElement;
  el.addEventListener('click', () => { if (matchMedia('(pointer:fine)').matches && !G.paused && !UI.dlg && document.pointerLockElement !== el && el.requestPointerLock) { try { el.requestPointerLock(); } catch (e) {} } });
  addEventListener('mousemove', e => { if (document.pointerLockElement === el){ IN.camDX += e.movementX * 0.9; IN.camDY += e.movementY * 0.9; } });
  document.addEventListener('pointerlockchange', () => { document.body.classList.toggle('locked', document.pointerLockElement === el); });
}
