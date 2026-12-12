'use strict';
/* ====================== folk med roller og rutiner (OPPDRAG_RUNDE3 del 6) ======================
   Hver fotgjenger får en rolle som henger sammen med klokka og stedet: pendler, handlende, turist, jogger, hundelufter,
   pensjonist, skoleelev, politi (to og to), uteliv og bud. Fiskere står på bryggene. Tettheten følger tida på døgnet.
   Folk går til side for deg, reagerer hvis du løper inn i dem, og husker at du har snakket med dem.
   Figurene er de samme to modellene som før: nye figurer med flere kroppstyper krever nye modellfiler (se QUALITY_AUDIT). */
const PEOPLE = { sayT: 0, fish: null, dogGeo: null };
const ROLE = {
  pendler:   { v: [1.35, 1.6], jacket: 0.6, top: ['#1d2430', '#2e3e5c', '#4a5560', '#2a2a2a', '#3d5a6e'], bot: ['#1d2430', '#2a2a2a', '#3a3a40'], hat: 0.15,
    lines: ['Jeg rekker bussen hvis jeg går nå.', 'Lang dag på kontoret. Lang dag i morgen også.', 'Kvadraturen er fin, men det er alltid kø ved Lundsbroa.', 'Morgenkaffen på Torvet er dagens høydepunkt.'] },
  handlende: { v: [1.0, 1.35], top: ['#8a7a5a', '#c9b79a', '#5a2a2a', '#7a3a2a', '#244a3a', '#6b6158'], bot: ['#2a2a2a', '#3a2f28', '#4a5560'], hat: 0.1,
    lines: ['Det er salg i Markens i dag.', 'Jeg skulle bare kjøpe én ting. Nå har jeg fire poser.', 'Har du sett den nye klesbutikken? Dyr, men fin.', 'Bakeriet ved Torvet har de beste skolebollene.'] },
  turist:    { v: [0.85, 1.15], top: ['#c9b79a', '#d8d0bc', '#3d5a6e', '#c94a3a', '#e8c14a'], bot: ['#c9b79a', '#4a5560', '#2e3138'], hat: 0.45,
    lines: ['Unnskyld, hvor er Fiskebrygga?', 'For en vakker by. Er alle husene hvite?', 'Vi kom med ferja i morges.', 'Kan du ta et bilde av oss? Nei? Greit.'] },
  jogger:    { v: [3.3, 3.8], top: ['#c94a3a', '#2a5a8a', '#e8c14a', '#3a7a4a', '#1c1d20'], bot: ['#1c1d20', '#2a2a2a'], hat: 0, run: true,
    lines: ['Kan ikke snakke nå!', 'Fem kilometer igjen.', 'Odderøya rundt hver morgen. Du burde prøve.'] },
  hund:      { v: [0.8, 1.05], top: ['#3a4a3c', '#6b6158', '#2e3e5c', '#5a4030'], bot: ['#2a2a2a', '#3a2f28'], hat: 0.2, dog: true,
    lines: ['Han biter ikke. Han bare bjeffer på måker.', 'Vi går samme runde i Wergelandsparken hver dag.', 'Hun heter Bella. Si hei, Bella.'] },
  pensjonist:{ v: [0.65, 0.9], top: ['#6b6158', '#8a7a5a', '#4a5560', '#5a4a3a'], bot: ['#3a3a40', '#4a4540'], hat: 0.55, old: true,
    lines: ['Jeg husker da Torvet var full av hester og vogner. Nei, det gjør jeg ikke. Men far gjorde.', 'Ungdommen i dag har så dårlig tid.', 'Det har kommet mange rare båter til byen i sommer.', 'Jeg sitter her hver dag. Jeg ser alt som skjer.'] },
  elev:      { v: [1.25, 1.55], top: ['#c94a3a', '#2a5a8a', '#e8c14a', '#3a7a4a', '#8a4a8a', '#1c1d20'], bot: ['#2e3e5c', '#2a2a2a'], hat: 0, young: true,
    lines: ['Vi har fri i dag!', 'Læreren sier at det finnes tunneler under Kvadraturen.', 'Er du politi? Du ser ut som politi.'] },
  politi:    { v: [1.05, 1.15], top: ['#14243a'], bot: ['#14243a'], hat: 1, hatC: '#14243a', police: true, jacket: 1, tie: '#0a0f18',
    lines: ['Alt i orden her?', 'Vi har økt patruljeringen i Kvadraturen. Ikke spør hvorfor.', 'Gå videre, takk.'] },
  uteliv:    { v: [1.0, 1.35], top: ['#111111', '#5a2a2a', '#2a2a2a', '#8a1f22', '#c9b79a'], bot: ['#111111', '#2a2a2a'], hat: 0.05,
    lines: ['Kommer du på fest? Nei? Kjedelig.', 'Salongen slipper ikke inn hvem som helst.', 'Det er en bar i Markens som er åpen til fire.'] },
  bud:       { v: [2.2, 2.5], top: ['#e8c14a'], bot: ['#2a2a2a'], hat: 0,
    lines: ['Har dårlig tid, pakke til Tangen!', 'Bud & Bølge AS, vi leverer alt.'] },
};
const REPEAT = ['Jeg har sagt det jeg vet.', 'Du igjen? Jeg har ikke mer å si.', 'Som jeg sa i stad …', 'Hei igjen.'];
const pick = a => a[Math.floor(Math.random() * a.length)];
/* hvilke roller som er ute nå, etter klokka og stedet */
function roleMix(x, z){
  const h = G.hour, night = h < 6 || h >= 23, eve = h >= 19 || h < 2, day = h >= 8 && h < 16, rush = (h >= 7 && h < 9) || (h >= 15 && h < 17.5);
  const markens = Math.abs(x + 300) < 260 && Math.abs(z + 60) < 160, sea = (P.fisk && Math.hypot(x - P.fisk.x, z - P.fisk.z) < 260) || (P.strand && Math.hypot(x - P.strand.x, z - P.strand.z) < 300) || z > 1000;
  const w = { pendler: rush ? 5 : night ? 0.5 : 1.5, handlende: night ? 0 : (h >= 10 && h < 19 ? (markens ? 6 : 3) : 0.5), turist: night ? 0.2 : (sea ? 4 : 2.5), jogger: (h >= 6 && h < 9) || (h >= 17 && h < 21) ? (sea ? 3 : 1.2) : 0.3,
    hund: night ? 0.3 : 1.4, pensjonist: day ? 1.8 : 0.2, elev: day ? 1.6 : 0, politi: 0.35, uteliv: eve ? (markens ? 6 : 3) : 0, bud: night ? 0.1 : 0.6 };
  let sum = 0; for (const k in w) sum += w[k]; let r = Math.random() * sum; for (const k in w){ r -= w[k]; if (r <= 0) return k; } return 'pendler';
}
/* tetthet etter klokka */
function densityNow(){ const h = G.hour; return h < 5 ? 0.25 : h < 7 ? 0.45 : h < 10 ? 0.8 : h < 19 ? 1 : h < 23 ? 0.75 : 0.4; }
const NPC_MAX0 = NPC.max;

/* ---------- hund (enkel lavpolyfigur) ---------- */
function dogMesh(){
  if (!PEOPLE.dogGeo){ const P = [], c = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); P.push(...g.attributes.position.array); g.dispose(); };
    c(0.22, 0.2, 0.55, 0, 0.36, 0); c(0.17, 0.17, 0.22, 0, 0.5, 0.33); c(0.08, 0.08, 0.1, 0, 0.47, 0.47); c(0.05, 0.1, 0.05, -0.06, 0.62, 0.3); c(0.05, 0.1, 0.05, 0.06, 0.62, 0.3); c(0.04, 0.04, 0.22, 0, 0.45, -0.34);
    for (const [x, z] of [[-0.08, 0.2], [0.08, 0.2], [-0.08, -0.2], [0.08, -0.2]]) c(0.06, 0.28, 0.06, x, 0.14, z);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); PEOPLE.dogGeo = g; }
  const m = new THREE.Mesh(PEOPLE.dogGeo, new THREE.MeshLambertMaterial({ color: lin(pick(['#c9a46a', '#2a2420', '#e8e2d6', '#8a5a3a', '#4a4a4a'])) })); m.castShadow = G.gfx === 'high'; scene.add(m); return m;
}

/* ---------- spawn med rolle ---------- */
npcSpawn = function(){
  for (let tries = 0; tries < 40; tries++){
    const l = W.lanes[Math.floor(Math.random() * W.lanes.length)], s = Math.random() * l.len, p = laneAt(l, s), d = Math.hypot(p[0] - PL.x, p[1] - PL.z);
    if (d < 18 || d > 100 || !onLand(p[0], p[1]) || insideBld(p[0], p[1])) continue;
    const role = roleMix(p[0], p[1]); npcMake(role, l, s, Math.random() < 0.5 ? 1 : -1, (Math.random() - 0.5) * Math.min(1.2, l.w * 0.6));
    if (role === 'politi'){ const a = PEOPLE.last; npcMake('politi', l, s - a.dir * 1.1, a.dir, a.side + (a.side > 0 ? -0.7 : 0.7), a); }
    if (role === 'elev') for (let i = 0; i < 1 + Math.floor(Math.random() * 2); i++){ const a = PEOPLE.last; npcMake('elev', l, s - a.dir * (0.8 + i * 0.7), a.dir, (Math.random() - 0.5) * 1.0, a); }
    return;
  }
};
function npcMake(role, l, s, dir, side, lead){
  const R = ROLE[role], k = R.police ? (Math.random() < 0.6 ? 'm' : 'f') : Math.random() < 0.5 ? 'm' : 'f';
  const h0 = R.young ? (k === 'm' ? 1.5 : 1.45) : (k === 'm' ? 1.72 : 1.62), look = { top: pick(R.top), bot: pick(R.bot), hat: Math.random() < R.hat, hatC: R.hatC || pick(['#3a3a3c', '#5a4030', '#d8cfb8', '#2a2a2a']), beard: !R.young && k === 'm' && Math.random() < (R.old ? 0.5 : 0.3), height: h0 + Math.random() * (R.young ? 0.1 : 0.14), jacket: Math.random() < (R.jacket !== undefined ? R.jacket : R.old ? 0.45 : 0.2), tieC: R.tie, tie: R.tie ? true : Math.random() < 0.5, shoe: pick(['#1c1a18', '#1c1a18', '#3a2a1e', '#d8d4cc', '#5a4a3a']), sleeve: SEASON.mode === 'summer' && !R.police && Math.random() < 0.35 ? 0 : 1, wide: 0.9 + Math.random() * 0.1 };
  let n = NPC.list.find(o => o.dead && o.av.k === k && !o.group);
  if (n){ n.dead = false; n.av.look(look); n.av.g.visible = true; } else { n = { av: new Avatar(k, look) }; NPC.list.push(n); }
  if (n.dog){ n.dog.visible = false; }
  Object.assign(n, { lane: l, s: Math.max(0, Math.min(l.len, s)), dir, v: R.v[0] + Math.random() * (R.v[1] - R.v[0]), side, stop: 0, talk: 0, role, lead: lead || null, talked: 0, bump: 0, look2: 0,
    name: R.police ? 'Politibetjent' : (k === 'm' ? NAMES_M : NAMES_F)[Math.floor(Math.random() * 15)],
    line: role === 'pendler' || role === 'handlende' || role === 'pensjonist' ? (Math.random() < 0.45 ? pick(RUMORS) : pick(R.lines)) : pick(R.lines) });
  if (R.dog){ if (!n.dog) n.dog = dogMesh(); n.dog.visible = true; n.dogP = null; }
  PEOPLE.last = n; return n;
}

/* ---------- oppførsel hver ramme ---------- */
npcUpdate = function(dt){
  if (!AV.ready) return;
  NPC.max = Math.max(3, Math.round(NPC_MAX0 * densityNow()));
  const alive = NPC.list.filter(n => !n.dead && !n.group).length; if (alive < NPC.max && Math.random() < 0.4) npcSpawn();
  const plRun = PL.speed > 3.4 && !DRIVE.on, open = typeof SHOPS !== 'undefined' ? SHOPS.list : [];
  for (const n of NPC.list){
    if (n.dead || n.group) continue;
    if (n.talk > 0) n.talk -= dt; if (n.bump > 0) n.bump -= dt;
    /* følger lederen (politi i par, skoleelever i flokk) */
    if (n.lead){ if (n.lead.dead){ n.lead = null; } else { n.lane = n.lead.lane; n.dir = n.lead.dir; const want = n.lead.s - n.dir * 1.1; n.s += (want - n.s) * Math.min(1, dt * 2); n.stop = n.lead.stop; } }
    else if (n.stop > 0){ n.stop -= dt; } else n.s += n.dir * n.v * dt;
    if (n.s < 0 || n.s > n.lane.len){
      const endP = laneAt(n.lane, n.s < 0 ? 0 : n.lane.len), nb = (W.laneEnds.get(W.laneKey(endP[0], endP[1])) || []).filter(([i]) => W.lanes[i] !== n.lane);
      if (nb.length){ const [i, end] = nb[Math.floor(Math.random() * nb.length)]; n.lane = W.lanes[i]; n.s = end ? n.lane.len : 0; n.dir = end ? -1 : 1; } else { n.dir *= -1; n.s = Math.max(0, Math.min(n.lane.len, n.s)); }
      if (!n.lead && n.role !== 'jogger' && n.role !== 'bud' && Math.random() < (n.role === 'pensjonist' ? 0.4 : 0.12)) n.stop = 2 + Math.random() * (n.role === 'pensjonist' ? 12 : 5);
    }
    const p = laneAt(n.lane, n.s); let side = n.side;
    /* går til side for spilleren */
    const ax = PL.x - p[0], az = PL.z - p[1], fwd = (ax * p[2] + az * p[3]) * n.dir, lat = -ax * p[3] + az * p[2];
    if (fwd > -0.5 && fwd < 3 && Math.abs(lat - side) < 0.9 && !DRIVE.on){ n.dodge = Math.max(-1.4, Math.min(1.4, lat > side ? lat - 1.0 : lat + 1.0)); } else if (n.dodge != null){ n.dodge *= Math.max(0, 1 - dt * 1.5); if (Math.abs(n.dodge - side) < 0.05) n.dodge = null; }
    if (n.dodge != null) side += (n.dodge - side) * 0.8;
    let x = p[0] - p[3] * side, z = p[1] + p[2] * side;
    if (insideBld(x,z)){
      [x,z]=pushOut(x,z,.3);
      if(insideBld(x,z)||onCarriage(x,z)||Math.hypot(x-p[0],z-p[1])>3.5){
        n.dir*=-1; n.s=Math.max(0,Math.min(n.lane.len,n.s+n.dir*.45));continue;
      }
    }
    const dpl = Math.hypot(x - PL.x, z - PL.z);
    /* løper du inn i noen, snur de seg og sier fra */
    if (plRun && dpl < 1.0 && n.bump <= 0){ n.bump = 4; n.stop = Math.max(n.stop, 1.5); peopleSay(n.name, pick(['Hei, se deg for!', 'Pass deg!', 'Oi! Hva er det som haster?', 'Unnskyld meg?'])); }
    /* turister stopper og ser på landemerker */
    if (n.role === 'turist' && n.stop <= 0 && !n.lead && Math.random() < dt * 0.6){ for (const k of ['dom', 'fisk', 'kilden', 'fort', 'silo', 'torvet']){ const L = P[k]; if (L && Math.hypot(L.x - x, L.z - z) < 45){ n.stop = 4 + Math.random() * 4; n.look2 = Math.atan2(L.x - x, L.z - z); break; } } }
    /* handlende går inn i åpne butikker */
    if (n.role === 'handlende' && !n.lead && dpl > 12 && (G.frame + n.s | 0) % 20 === 0) for (const sh of open){ if (Math.hypot(sh.door.x - x, sh.door.z - z) < 2.2 && shopOpen(sh)){ n.dead = true; n.av.g.visible = false; if (n.dog) n.dog.visible = false; break; } }
    if (n.dead) continue;
    const a = n.talk > 0 || n.bump > 3 ? Math.atan2(PL.x - x, PL.z - z) : n.stop > 0 && n.look2 ? n.look2 : Math.atan2(p[2] * n.dir, p[3] * n.dir);
    if (n.stop <= 0) n.look2 = 0;
    const sp = n.stop > 0 ? 0 : n.lead ? n.lead.v : n.v;
    n.x = x; n.z = z; n.av.place(x, z, a, sp);
    if (n.dog && n.dog.visible){ const tx = x + Math.sin(a) * 1.2 - Math.cos(a) * 0.5, tz = z + Math.cos(a) * 1.2 + Math.sin(a) * 0.5; if (!n.dogP) n.dogP = [tx, tz]; n.dogP[0] += (tx - n.dogP[0]) * Math.min(1, dt * 3); n.dogP[1] += (tz - n.dogP[1]) * Math.min(1, dt * 3);
      n.dog.position.set(n.dogP[0], GROUND + (sp > 0 ? Math.abs(Math.sin(G.t * 9)) * 0.03 : 0), n.dogP[1]); n.dog.rotation.y = a; }
    if (dpl > 140){ n.dead = true; n.av.g.visible = false; if (n.dog) n.dog.visible = false; continue; }
    if (dpl < 60 || Math.random() < 0.35) n.av.update(dpl < 60 ? dt : dt * 2.8);
  }
  fishersUpdate(dt);
};
function peopleSay(name, t){ const el = document.getElementById('subt'); if (!el || !SET.sub) return; el.innerHTML = `<b>${esc(name)}</b>${esc(t)}`; el.classList.add('on'); clearTimeout(SUBT.h); SUBT.h = setTimeout(() => el.classList.remove('on'), 2200); SUBT.t = 3; }

/* ---------- fiskere på bryggene ---------- */
function fishersUpdate(dt){
  if (!PEOPLE.fish){ PEOPLE.fish = []; for (const pr of C.piers || []){ if (PEOPLE.fish.length >= 14) break; const a = pr.p[0], b = pr.p[pr.p.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 8) continue;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz, nz = -ux, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, w = (pr.w || 3) / 2 - 0.4;
      for (const sd of [1, -1]){ const x = mx + nx * sd * w, z = mz + nz * sd * w; if (!onLand(x + nx * sd * 1.5, z + nz * sd * 1.5)){ PEOPLE.fish.push({ x, z, face: Math.atan2(nx * sd, nz * sd), live: null }); break; } } } }
  const day = G.hour > 5 && G.hour < 22;
  for (const f of PEOPLE.fish){ const d = Math.hypot(f.x - PL.x, f.z - PL.z);
    if (d < 80 && day && !f.live && AV.ready){ const look = { top: pick(['#3a4a3c', '#2f4a5c', '#c9a24a', '#6b6158']), bot: '#2a2a2a', hat: Math.random() < 0.6, hatC: '#3a4a3c', beard: Math.random() < 0.6, height: 1.72 + Math.random() * 0.1 };
      const o = { av: new Avatar('m', look), group: true, x: f.x, z: f.z, face: f.face, name: pick(NAMES_M), line: pick(['Makrellen biter i dag.', 'Jeg har stått her i tretti år. Den båten der har jeg aldri sett før.', 'Fisken er borte når de store båtene kommer om natta.', 'Hysj. Du skremmer fisken.']), talk: 0, role: 'fisker' };
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 2.6, 5).translate(0, 1.3, 0).rotateX(0.9), new THREE.MeshLambertMaterial({ color: 0x2a2a2a })); rod.position.set(0.25, 0.95, 0.15); o.av.g.add(rod); o.rod = rod;
      o.av.place(f.x, f.z, f.face, 0); f.live = o; NPC.list.push(o); }
    else if (f.live && (d > 110 || !day)){ const o = f.live; o.av.g.remove(o.rod); o.rod.geometry.dispose(); o.rod.material.dispose(); o.av.dispose(); o.dead = true; const i = NPC.list.indexOf(o); if (i >= 0) NPC.list.splice(i, 1); f.live = null; }
    if (f.live && d < 80){ const o = f.live; o.av.place(o.x, o.z, o.talk > 0 ? Math.atan2(PL.x - o.x, PL.z - o.z) : o.face, 0); o.av.update(dt); if (o.talk > 0) o.talk -= dt; } }
}

/* ---------- samtaler: rollen styrer replikken, og folk husker deg ---------- */
{ const _tc = npcTalkCheck; npcTalkCheck = function(){
  if (UI.dlg || STORY.cine || G.inside) return;
  const hint = document.getElementById('hint'); if (hint && !hint.hidden && hint.textContent) return;
  let best = null, bd = 2.2; for (const n of NPC.list){ if (n.dead || n.x === undefined) continue; const d = Math.hypot(n.x - PL.x, n.z - PL.z); if (d < bd){ bd = d; best = n; } }
  if (!best) return; if (!best.talked) return _tc();
  UI.hint('Snakk med ' + best.name + ' [E]');
  if (IN.act){ IN.act = false; best.talk = 4; best.stop = 4; UI.dialog([[best.name, pick(REPEAT)]], () => {}); } }; }
{ const _dl = UI.dialog; UI.dialog = function(lines, cb){ const r = _dl.call(UI, lines, cb); try { const nm = lines && lines[0] && lines[0][0]; for (const n of NPC.list) if (!n.dead && n.name === nm && n.talk > 0) n.talked++; } catch (e) {} return r; }; }
