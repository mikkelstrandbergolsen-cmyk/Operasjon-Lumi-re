'use strict';
/* ====================== VARME (LORE_OG_OPPDRAG del 3.5) ======================
   Ordenen legger merke til deg når du roter i hemmelighetene. Varme 0–100, lagret i PHONE.extra.heat (nytt felt i lk-save).
   Stiger av: lysmerker, sideoppdrag (mest de som graver i ordenen), hovedoppdrag, fartsbøter, storgevinst på kasinoet.
   Synker av: tid, å ligge lavt hjemme, trygt hus (Tobias i silo 17, hvis du lot ham være), nytt antrekk (én gang per spilldag),
   å riste av seg eller konfrontere en skygge.
   Nivåer og følger:
     25  «Lagt merke til»: varsel i HUD og avisa.
     50  «Skygget»: en mann i grå frakk følger etter deg. Rist ham av (over 75 m i 12 s) eller konfronter ham.
     75  «Jaktet»: telefonen avlyttes (meldinger kommer forsinket), og en svart bil venter utenfor hjemmet. */
const HEAT = { lvl: 0, sh: null, car: null, q: [], warned: false, nextSh: 0 };
const HEAT_LV = [[0, ''], [25, 'Lagt merke til'], [50, 'Skygget'], [75, 'Jaktet']];
function ht(){ const x = hx(); if (!x.heat) x.heat = { v: 0, od: -1 }; return x.heat; }
function heatLevel(v){ let l = 0; for (let i = 0; i < HEAT_LV.length; i++) if (v >= HEAT_LV[i][0]) l = i; return l; }
function heatAdd(n, why){
  if (!PHONE.extra) return; const H = ht(), before = heatLevel(H.v);
  H.v = Math.max(0, Math.min(100, H.v + n)); const after = heatLevel(H.v);
  if (after > before) UI.toast(after === 1 ? 'Noen har lagt merke til deg.' : after === 2 ? 'Du blir skygget. Se deg over skuldra.' : 'Ordenen jakter på deg. Telefonen din er ikke trygg lenger.');
  else if (after < before && after === 0) UI.toast('Det har roet seg. Ingen ser etter deg nå.');
  heatHud();
}
function heatHud(){ const el = document.getElementById('heat'); if (!el) return; const v = PHONE.extra ? ht().v : 0, l = heatLevel(v); el.hidden = l === 0 || lobbyOn; el.className = 'chip heat h' + l; el.textContent = HEAT_LV[l][1]; el.title = 'Varme ' + Math.round(v) + ' av 100'; }

/* ---------- kilder ---------- */
const HEAT_EV = { merke: 6, fart: 3, kasino: 4, side_s5: 10, side_s7: 8, side_s9: 10, side_s10: 10, side_s12: 12 };
{ const _ea = evAdd; evAdd = function(k){ _ea(k); const n = HEAT_EV[k] != null ? HEAT_EV[k] : /^side_/.test(k) ? 5 : 0; if (n) heatAdd(n, k); }; }

/* ---------- nedkjøling: tid, hjemme, trygt hus ---------- */
function safeHouse(){ const s = typeof sqx === 'function' && sqx().f && sqx().f.s7; return s && s.includes('quiet') ? off(P.silo, -4, 16) : null; }
/* nytt antrekk: én gang per spilldag */
{ const _ls = lookSave; lookSave = function(){ _ls(); if (!PHONE.extra || lobbyOn) return; const H = ht(), key = PL.look.top + '|' + PL.look.bot; if (H.ok === key) return; H.ok = key;
  if (H.v > 0 && H.od !== lo().day){ H.od = lo().day; heatAdd(-15); UI.toast('Nytt antrekk. Skyggene ser etter noen andre.'); } }; }

/* ---------- avlytting: meldinger kommer forsinket når du er jaktet ---------- */
{ const _pm = phoneMsg; phoneMsg = function(from, text, opt = {}){
  if (PHONE.extra && !opt.me && !opt.late && heatLevel(ht().v) >= 3){ HEAT.q.push({ at: G.t + 40 + Math.random() * 60, a: [from, text, Object.assign({}, opt, { late: true })] });
    if (!HEAT.warned){ HEAT.warned = true; setTimeout(() => UI.toast('Telefonen oppfører seg rart. Meldinger kommer forsinket.'), 400); } return; }
  return _pm(from, text, opt); }; }

/* ---------- skyggen: mann i grå frakk ---------- */
function shadowSpawn(){
  const back = PL.yaw, bx = PL.x + Math.sin(back) * 30, bz = PL.z + Math.cos(back) * 30, p = spotNear(bx, bz);   // bak spilleren (kameraet ser framover)
  if (Math.hypot(p.x - PL.x, p.z - PL.z) < 15) return;
  const a = new Actor({ id: 'skygge', name: '', k: 'm', look: { top: '#6a6d70', bot: '#3a3c3f', jacket: true, hat: true, hatC: '#4a4c4f', height: 1.82, wide: 1 }, at: p });
  a.tag.style.display = 'none'; HEAT.sh = { a, t: 0, far: 0, life: 200 + Math.random() * 80, rp: 0, leave: false };
}
function shadowGone(){ const s = HEAT.sh; if (!s) return; s.a.remove(); HEAT.sh = null; HEAT.nextSh = G.t + 90; }
function shadowTick(dt){
  const s = HEAT.sh; if (!s) return; const a = s.a, d = Math.hypot(a.x - PL.x, a.z - PL.z); s.t += dt;
  if (s.leave){ a.update(dt); if (a.done || d > 90) shadowGone(); return; }
  // hold 14–22 m avstand, raskere hvis han er i ferd med å miste deg
  if ((s.rp -= dt) <= 0){ s.rp = 1.4; const k = Math.max(0, d - 17) / Math.max(d, 1); if (d > 22) a.walkTo(a.x + (PL.x - a.x) * k, a.z + (PL.z - a.z) * k, d > 40 ? 3.6 : 1.7); else if (d < 12){ a.mode = 'idle'; a.path = null; } }
  if (a.mode !== 'path') a.mode = 'face'; a.update(dt);
  if (d > 75){ s.far += dt; if (s.far > 12){ UI.toast('Du ristet av deg skyggen.'); heatAdd(-8); shadowGone(); return; } } else s.far = 0;
  if (d < 3 && !UI.dlg && !STORY.cine){ const h = document.getElementById('hint'); if (!h.textContent || h.hidden) UI.hint('Konfronter mannen i grå frakk [E]');
    if (IN.act){ IN.act = false; a.mode = 'face'; STORY.cine = cineFor(a); UI.dialog([['Mann i grå frakk', 'Jeg bare går tur. Det er lov, er det ikke?'], ['Mann i grå frakk', 'Men et godt råd, gratis: noen hemmeligheter er tyngre enn de ser ut.'], ['', 'Han snur og går. Han ser seg ikke tilbake.']], () => { heatAdd(-12); s.leave = true; const p = spotNear(a.x + (a.x - PL.x) * 6, a.z + (a.z - PL.z) * 6); a.walkTo(p.x, p.z, 1.6); }); } }
  if (s.t > s.life){ s.leave = true; const p = spotNear(a.x + (a.x - PL.x) * 4, a.z + (a.z - PL.z) * 4); a.walkTo(p.x, p.z, 1.5); }
}

/* ---------- bilen utenfor hjemmet ---------- */
function homeCarTick(want){
  if (!HOME.door) return; const d = Math.hypot(HOME.door.x - PL.x, HOME.door.z - PL.z);
  if (want && !HEAT.car && d < 120 && d > 25 && !G.inside){ const r = nearestRoad(HOME.door.x, HOME.door.z); if (!r) return; const w = (r.r.w || 7) / 2 - 1.1, sx = HOME.door.x - r.px, sz = HOME.door.z - r.pz, side = (sx * -r.uz + sz * r.ux) > 0 ? 1 : -1;
    const x = r.px - r.uz * w * side, z = r.pz + r.ux * w * side, m = carModel('#0b0c10', 'sedan'); m.position.set(x, GROUND + 0.05, z); m.rotation.y = Math.atan2(r.ux, r.uz);
    const man = new Avatar('m', { top: '#6a6d70', bot: '#3a3c3f', jacket: true, hat: true, hatC: '#4a4c4f', height: 1.84 }); const mx = x - r.uz * 1.6 * side, mz = z + r.ux * 1.6 * side;
    HEAT.car = { m, man, x: mx, z: mz }; man.place(mx, mz, Math.atan2(HOME.door.x - mx, HOME.door.z - mz), 0); }
  else if (HEAT.car && !want){ disposeGroup(HEAT.car.m); HEAT.car.man.dispose(); HEAT.car = null; }
  if (HEAT.car && !G.inside){ HEAT.car.man.place(HEAT.car.x, HEAT.car.z, Math.atan2(PL.x - HEAT.car.x, PL.z - HEAT.car.z), 0); HEAT.car.man.update(1 / 60); HEAT.car.man.g.visible = d < 140; HEAT.car.m.visible = d < 200; }
}
{ const _he = HOMEenter; HOMEenter = function(){ _he(); if (HEAT.car) setTimeout(() => UI.toast('En svart bil står parkert utenfor. Noen vet hvor du bor.'), 700); }; }

/* ---------- hovedløkka: henges på loreTick ---------- */
{ const _lt = loreTick; loreTick = function(dt){ _lt(dt); if (!PHONE.extra || lobbyOn) return; try { heatTick(dt); } catch (e) { console.warn('[varme]', e); } }; }
function heatTick(dt){
  const H = ht(), hrs = dt / 240, sh = safeHouse(), atSafe = sh && !G.inside && Math.hypot(sh.x - PL.x, sh.z - PL.z) < 6;
  // hovedoppdrag fullført gir varme
  if (HEAT.idx == null) HEAT.idx = STORY.idx; if (STORY.idx > HEAT.idx){ HEAT.idx = STORY.idx; heatAdd(8); }
  const rate = G.inside === 'home' ? (HEAT.car ? 1 : 8) : atSafe ? 14 : 3;
  if (H.v > 0){ const l0 = heatLevel(H.v); H.v = Math.max(0, H.v - rate * hrs); if (heatLevel(H.v) !== l0) heatAdd(0); }
  if (atSafe && H.v > 0){ const h = document.getElementById('hint'); if (!h.textContent || h.hidden) UI.hint('Trygt hus: Tobias holder vakt. Varmen synker.'); }
  const l = heatLevel(H.v);
  // skygge
  const calm = G.inside || DRIVE.on || STORY.cine || UI.dlg || STORY.side && ['tail', 'chase', 'stealth', 'escort'].includes((curM().steps[STORY.step] || {}).type);
  if (!HEAT.sh && l >= 2 && !calm && G.t > HEAT.nextSh && REGION === 'by'){ HEAT.nextSh = G.t + 30; if (Math.random() < 0.5) shadowSpawn(); }
  if (HEAT.sh){ if (G.inside || DRIVE.on || l < 2){ if (l < 2 || G.inside) shadowGone(); } else shadowTick(dt); }
  // bil utenfor hjemmet
  homeCarTick(l >= 3 || (HEAT.car && H.v >= 60));
  // forsinkede meldinger
  if (HEAT.q.length){ const now = G.t; for (const m of HEAT.q.filter(m => m.at <= now)){ HEAT.q.splice(HEAT.q.indexOf(m), 1); phoneMsg(...m.a); } }
  if (l < 3) HEAT.warned = false;
  if ((HEAT.hud = (HEAT.hud || 0) - dt) < 0){ HEAT.hud = 1; heatHud(); }
}
/* nytt spill eller lasting: rydd skygge og bil */
{ const _sg = startGame; startGame = function(cont){ shadowGone(); if (HEAT.car){ disposeGroup(HEAT.car.m); HEAT.car.man.dispose(); HEAT.car = null; } HEAT.q = []; HEAT.idx = null; _sg(cont); if (PHONE.extra) ht().ok = PL.look.top + '|' + PL.look.bot; heatHud(); }; }   // antrekket du starter i, er utgangspunktet
{ const _lb = lobby; lobby = function(on){ _lb(on); heatHud(); }; }
/* avisa skriver om grå frakker når du er skygget */
Object.assign(EV_HEAD, { varme: ['Grå frakker i sentrum?', 'Lesere melder om menn som følger etter folk i Kvadraturen.'] });
{ const _pmk = paperMake; paperMake = function(){ if (PHONE.extra && heatLevel(ht().v) >= 2){ const L = lo(); if (!L.ev.some(e => e.k === 'varme' && e.d >= L.day - 1)) L.ev.push({ k: 'varme', d: L.day }); } return _pmk(); }; }
