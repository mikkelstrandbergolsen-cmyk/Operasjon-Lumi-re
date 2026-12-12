'use strict';
/* ====================== telefonen (OPPDRAG_RUNDE3 del 3) ======================
   Hovedmenyen i spillet: skyves opp med Tab eller M (knapp øverst til høyre på mobil). Spillet står stille mens den er oppe.
   Apper: Kart, Meldinger, Oppdrag, Kontakter, Lommebok, Inventar, Kamera, Innstillinger.
   Lagres som feltet ph i lk-fri-save (gamle lagringer uten feltet virker som før). Innstillinger ligger i egne lk-fri-nøkler. */
const PHONE = { open: false, app: null, thread: null, msgs: {}, unread: 0, sent: [], tx: [], inv: [], photos: [], lastMoney: null, label: null, snap: false, free: false };
const CONTACTS = [
  { id: 'ingrid', n: 'Ingrid Vik', d: 'Seksjon S. Kontakten din.' },
  { id: 'taxi', n: 'Sør-Taxi', d: 'Ring for taxi til målet (150 kr).' },
];
/* Ingrids korte beskjeder når et oppdrag starter (fiksjon, passer med oppdragene i story.js) */
const PH_BRIEF = [
  'Velkommen hjem. Lacroix er i byen. Hold lav profil, så tar jeg kontakt.',
  'Det ligger en konvolutt til deg i Wergelandsparken. Ikke la noen se at du henter den.',
  'Kureren er på vei. Hold avstand og ikke mist ham av syne.',
  'Vi trenger bilde av Lacroix sammen med kontakten sin. Kunstsiloen, i kveld.',
  'Regnskapet ligger på Christiansholm. Vaktene er få etter elleve.',
  'Vera Solberg vil snakke. Få henne trygt til gjestehavna.',
  'Finn havnejournalen i Salong Lumière. Vera venter på deg.',
];
const SET = {
  sens: +(lsGet('lk-fri-sens') || 1), inv: lsGet('lk-fri-inv') === '1', fov: +(lsGet('lk-fri-fov') || 62), sub: lsGet('lk-fri-sub') !== '0', fps: lsGet('lk-fri-fps') === '1',
  sfx: lsGet('lk-fri-vsfx') === null ? 1 : +lsGet('lk-fri-vsfx'), mus: lsGet('lk-fri-vmus') === null ? 1 : +lsGet('lk-fri-vmus'),
};
function lsGet(k){ try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v){ try { localStorage.setItem(k, String(v)); } catch (e) {} }
function hhmm(h){ const H = Math.floor(h), M = Math.floor((h - H) * 60); return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- meldinger ---------- */
function phoneMsg(from, text, opt = {}){
  const c = CONTACTS.find(k => k.id === from) || { id: from, n: opt.name || from }; if (!CONTACTS.includes(c) && opt.name) CONTACTS.push({ id: from, n: opt.name, d: opt.desc || '' });
  const th = PHONE.msgs[from] || (PHONE.msgs[from] = { list: [], unread: 0 }); th.list.push({ me: !!opt.me, t: text, h: G.hour });
  if (!opt.silent && !opt.me){ th.unread++; UI.toast('Ny melding fra ' + c.n); phoneBadge(); if (typeof sndBlip === 'function') sndBlip(); }
  if (PHONE.open && PHONE.app === 'msg') phoneRender();
}
function phoneBadge(){ let n = 0; for (const k in PHONE.msgs) n += PHONE.msgs[k].unread; PHONE.unread = n; const b = document.getElementById('ph-badge'); if (b){ b.textContent = n; b.hidden = !n; } }
function phoneMission(i, silent){ if (PHONE.sent.includes(i) || !PH_BRIEF[i]) return; PHONE.sent.push(i); phoneMsg('ingrid', PH_BRIEF[i], { silent }); }

/* ---------- lagring ---------- */
function phoneDump(){ return { m: PHONE.msgs, s: PHONE.sent, tx: PHONE.tx.slice(-40), inv: PHONE.inv, x: PHONE.extra || null, c: CONTACTS.filter(c => c.id !== 'ingrid' && c.id !== 'taxi') }; }
function phoneLoad(d, idx){
  PHONE.msgs = {}; PHONE.sent = []; PHONE.tx = []; PHONE.inv = []; PHONE.extra = null;
  if (d && typeof d === 'object'){ PHONE.msgs = d.m || {}; PHONE.sent = d.s || []; PHONE.tx = d.tx || []; PHONE.inv = d.inv || []; PHONE.extra = d.x || null; for (const c of d.c || []) if (!CONTACTS.some(k => k.id === c.id)) CONTACTS.push(c); }
  for (let i = 0; i <= (idx || 0); i++) phoneMission(i, true);
  PHONE.lastMoney = STORY.money; phoneBadge();
}
{ const _ss = storySave; storySave = function(){ _ss(); try { const s = JSON.parse(localStorage.getItem('lk-fri-save') || 'null'); if (s){ s.ph = phoneDump(); localStorage.setItem('lk-fri-save', JSON.stringify(s)); } } catch (e) {} }; }
{ const _sm = startMission; startMission = function(i, tp){ _sm(i, tp); phoneMission(i, false); }; }
{ const _sg = startGame; startGame = function(cont){ const s = cont ? storyLoad() : null; PHONE.sent = [0, 1, 2, 3, 4, 5, 6, 7];   /* hindre varsel mens spillet starter */
    _sg(cont); phoneLoad(s && s.ph, s ? s.idx : 0); if (!s) { PHONE.msgs = {}; PHONE.sent = []; phoneMission(0, false); } }; }

/* lommebok: alle endringer i pengene logges (merkelapp fra PHONE.label hvis satt rett før) */
function phoneMoneyWatch(){ if (PHONE.lastMoney === null) { PHONE.lastMoney = STORY.money; return; } const d = STORY.money - PHONE.lastMoney; if (!d) return;
  PHONE.tx.push({ d, h: G.hour, l: PHONE.label || (d > 0 ? 'Innbetaling' : 'Betaling') }); if (PHONE.tx.length > 60) PHONE.tx.shift(); PHONE.label = null; PHONE.lastMoney = STORY.money; }

/* ---------- visning ---------- */
const PH_APPS = [
  ['map', 'Kart', '#2f6f8f', 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14'],
  ['msg', 'Meldinger', '#3c8d5a', 'M4 5h16v11H9l-5 4z'],
  ['log', 'Oppdrag', '#8a6a2f', 'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4'],
  ['con', 'Kontakter', '#5a5f8f', 'M12 12a4 4 0 100-8 4 4 0 000 8z M4 21c1-5 15-5 16 0'],
  ['bank', 'Lommebok', '#6f4a8a', 'M3 7h18v12H3z M3 10h18 M16 15h2'],
  ['inv', 'Inventar', '#8f4a3a', 'M4 8h16v12H4z M9 8V5h6v3'],
  ['cam', 'Kamera', '#3a3f46', 'M4 8h4l2-3h4l2 3h4v11H4z M12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z'],
  ['set', 'Innstillinger', '#4a5058', 'M12 15a3 3 0 100-6 3 3 0 000 6z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2'],
];
const icon = (d, s = 26) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
function phoneRender(){
  const sc = document.getElementById('ph-screen'); if (!sc) return; const app = PHONE.app; let h = '';
  document.getElementById('ph-clock').textContent = hhmm(G.hour);
  if (!app){ h = '<div class="ph-grid">' + PH_APPS.map(([k, n, c, d]) => `<button class="ph-app" data-app="${k}"><span class="ph-ic" style="background:${c}">${icon(d)}${k === 'msg' && PHONE.unread ? `<i class="ph-dot">${PHONE.unread}</i>` : ''}</span><span>${n}</span></button>`).join('') + '</div>';
    const t = document.getElementById('obj-t'); if (t && t.textContent) h += `<div class="ph-card"><div class="ph-k">Nå</div><div>${esc(t.textContent)}</div></div>`; }
  else if (app === 'msg' && !PHONE.thread){ h = phHead('Meldinger'); const keys = Object.keys(PHONE.msgs); if (!keys.length) h += '<p class="ph-empty">Ingen meldinger ennå.</p>';
    for (const k of keys){ const th = PHONE.msgs[k], c = CONTACTS.find(q => q.id === k) || { n: k }, last = th.list[th.list.length - 1];
      h += `<button class="ph-row" data-thread="${esc(k)}"><b>${esc(c.n)}${th.unread ? ` <i class="ph-dot">${th.unread}</i>` : ''}</b><span>${esc(last ? last.t : '')}</span></button>`; } }
  else if (app === 'msg'){ const th = PHONE.msgs[PHONE.thread] || { list: [] }, c = CONTACTS.find(q => q.id === PHONE.thread) || { n: PHONE.thread }; th.unread = 0; phoneBadge();
    h = phHead(c.n) + '<div class="ph-chat">' + th.list.map(m => `<div class="ph-b${m.me ? ' me' : ''}">${esc(m.t)}<small>${hhmm(m.h || 0)}</small></div>`).join('') + '</div>'; }
  else if (app === 'log'){ h = phHead('Oppdrag') + '<div class="ph-log">'; for (let i = 0; i < MISSIONS.length; i++){ const M = MISSIONS[i];
      if (i < STORY.idx || STORY.done) h += `<div class="ph-card done"><div class="ph-k">Fullført</div><b>${esc(M.title)}</b><div>${esc(M.sum || '')}</div></div>`;
      else if (i === STORY.idx){ const t = document.getElementById('obj-t'); h += `<div class="ph-card now"><div class="ph-k">Nå</div><b>${esc(M.title)}</b><div>${esc(t ? t.textContent : '')}</div></div>`; } }
    h += '</div>'; }
  else if (app === 'con'){ h = phHead('Kontakter'); for (const c of CONTACTS) h += `<button class="ph-row" data-contact="${esc(c.id)}"><b>${esc(c.n)}</b><span>${esc(c.d || '')}</span></button>`; }
  else if (app === 'bank'){ h = phHead('Lommebok') + `<div class="ph-card"><div class="ph-k">Saldo</div><div class="ph-big">${STORY.money.toLocaleString('nb-NO')} kr</div></div>`;
    if (!PHONE.tx.length) h += '<p class="ph-empty">Ingen bevegelser ennå.</p>';
    for (const t of PHONE.tx.slice().reverse()) h += `<div class="ph-tx"><span>${esc(t.l)}<small>${hhmm(t.h)}</small></span><b class="${t.d < 0 ? 'neg' : 'pos'}">${t.d > 0 ? '+' : '−'}${Math.abs(t.d).toLocaleString('nb-NO')} kr</b></div>`; }
  else if (app === 'inv'){ h = phHead('Inventar'); if (!PHONE.inv.length) h += '<p class="ph-empty">Tomt. Butikker i byen selger mat, klær og utstyr.</p>';
    for (const it of PHONE.inv) h += `<div class="ph-row"><b>${esc(it.n)}${it.q > 1 ? ' × ' + it.q : ''}</b><span>${esc(it.d || '')}</span>${it.use ? `<button class="ph-btn" data-use="${esc(it.id)}">Bruk</button>` : ''}</div>`; }
  else if (app === 'cam'){ h = phHead('Kamera') + '<button class="ph-btn wide" id="ph-shoot">Åpne kameraet</button><p class="ph-empty">F eller FOTO-knappen tar bilde. Esc lukker.</p><div class="ph-gal">' + PHONE.photos.map(p => `<img src="${p}" alt="">`).join('') + '</div>'; }
  else if (app === 'set'){ h = phHead('Innstillinger') + setHTML(); }
  sc.innerHTML = h; sc.scrollTop = app === 'msg' && PHONE.thread ? sc.scrollHeight : 0;
}
const phHead = t => `<div class="ph-head"><button class="ph-backb" data-back="1">‹</button><h4>${esc(t)}</h4></div>`;
function seg(key, opts, cur){ return `<div class="ph-seg">${opts.map(([v, n]) => `<button data-set="${key}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`; }
function slider(key, min, max, step, v){ return `<input type="range" data-set="${key}" min="${min}" max="${max}" step="${step}" value="${v}">`; }
function setHTML(){
  return `<div class="ph-set">
    <div class="ph-k">Grafikk (laster siden på nytt)</div>${seg('gfx', [['low', 'Lav'], ['mid', 'Middels'], ['high', 'Høy'],['ultra','Ultra']], ULTRA?'ultra':G.gfx)}
    <div class="ph-k">Vær</div>${seg('weather',[['sun','Lettskyet'],['cloud','Skyet'],['rain','Nedbør']],weather.mode)}
    <div class="ph-k">Lydeffekter</div>${slider('sfx', 0, 1, 0.05, SET.sfx)}
    <div class="ph-k">Musikk</div>${slider('mus', 0, 1, 0.05, SET.mus)}
    <div class="ph-k">Kamera</div>${seg('cam', [['chase', 'Bak spilleren'], ['fp', 'Førsteperson']], G.mode)}
    <div class="ph-k">Følsomhet</div>${slider('sens', 0.4, 2.2, 0.05, SET.sens)}
    <div class="ph-k">Synsfelt (FOV) <b id="ph-fovv">${SET.fov}°</b></div>${slider('fov', 50, 85, 1, SET.fov)}
    <div class="ph-k">Inverter opp/ned</div>${seg('inv', [['0', 'Nei'], ['1', 'Ja']], SET.inv ? 1 : 0)}
    <div class="ph-k">Undertekster</div>${seg('sub', [['1', 'På'], ['0', 'Av']], SET.sub ? 1 : 0)}
    <div class="ph-k">FPS-måler</div>${seg('fps', [['0', 'Av'], ['1', 'På']], SET.fps ? 1 : 0)}
    <div class="ph-k">Årstid (laster siden på nytt)</div>${seg('season', [['summer', 'Sommer'], ['winter', 'Vinter']], typeof SEASON !== 'undefined' ? SEASON.mode : 'summer')}
    <div class="ph-k">Spill</div><div class="ph-col"><button class="ph-btn" data-act="restart">Start oppdraget på nytt</button><button class="ph-btn" data-act="lobby">Til hovedmenyen</button></div>
    <p class="ph-empty">Tastatur: WASD gå · Shift løp · E handling · F foto · V kamera · Tab/M telefon · Esc pause. I bilen: WASD kjør · mellomrom brems · H tut · E gå ut.</p></div>`;
}
function setApply(){
  if (typeof SND !== 'undefined' && SND.sfx){ SND.sfx.gain.value = SET.sfx; SND.amb.gain.value = 1.3 * SET.sfx; SND.mus.gain.value = 1.3 * SET.mus; }
  if (typeof camera !== 'undefined' && camera && !DRIVE.on){ camera.fov = SET.fov; camera.updateProjectionMatrix(); }
  document.body.classList.toggle('nosub', !SET.sub); const f = document.getElementById('fpsm'); if (f) f.hidden = !SET.fps;
}
function phoneSet(key, v, el){
  if(key==='weather'){weather.mode=v;lsSet('lk-fri-weather',v);POST.envKey=null;setTime(G.hour);}
  if (key === 'gfx'){ lsSet('lk-fri-gfx', v); location.reload(); return; }
  if (key === 'season'){ lsSet('lk-fri-season', v); location.reload(); return; }
  if (key === 'cam'){ G.mode = v; lsSet('lk-fri-cam', v); }
  if (key === 'sfx' || key === 'mus'){ SET[key] = +v; lsSet(key === 'sfx' ? 'lk-fri-vsfx' : 'lk-fri-vmus', v); if (+v > 0 && !SND.on) sndSet(true); }
  if (key === 'sens'){ SET.sens = +v; lsSet('lk-fri-sens', v); }
  if (key === 'fov'){ SET.fov = +v; lsSet('lk-fri-fov', v); const b = document.getElementById('ph-fovv'); if (b) b.textContent = v + '°'; }
  if (key === 'inv'){ SET.inv = v === '1'; lsSet('lk-fri-inv', SET.inv ? 1 : 0); }
  if (key === 'sub'){ SET.sub = v === '1'; lsSet('lk-fri-sub', SET.sub ? 1 : 0); }
  if (key === 'fps'){ SET.fps = v === '1'; lsSet('lk-fri-fps', SET.fps ? 1 : 0); }
  setApply(); if (el && el.tagName === 'BUTTON') phoneRender();
}
function phoneToggle(force){
  if (!document.getElementById('lobby').hidden || UI.dlg) return; const on = force !== undefined ? force : !PHONE.open; if (on === PHONE.open) return;
  if (on && !document.getElementById('bigmap').hidden) UI.toggleMap(false);
  PHONE.open = on; const p = document.getElementById('phone'); p.hidden = false; requestAnimationFrame(() => p.classList.toggle('up', on));
  if (!on) setTimeout(() => { if (!PHONE.open) p.hidden = true; }, 220);
  G.paused = on || !document.getElementById('pause').hidden; if (on){ if (document.exitPointerLock) document.exitPointerLock(); PHONE.app = null; PHONE.thread = null; phoneRender(); }
}
function phoneOpenApp(k){
  if (k === 'map'){ phoneToggle(false); setTimeout(() => UI.toggleMap(true), 60); return; }
  PHONE.app = k; PHONE.thread = null; phoneRender(); }
function phoneInit(){
  const sc = document.getElementById('ph-screen');
  sc.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.app) phoneOpenApp(b.dataset.app);
    else if (b.dataset.back){ if (PHONE.thread) PHONE.thread = null; else PHONE.app = null; phoneRender(); }
    else if (b.dataset.thread){ PHONE.thread = b.dataset.thread; phoneRender(); }
    else if (b.dataset.contact){ const id = b.dataset.contact; if (id === 'taxi'){ phoneToggle(false); UI.taxi(); } else { PHONE.app = 'msg'; PHONE.thread = id; phoneRender(); } }
    else if (b.dataset.set) phoneSet(b.dataset.set, b.dataset.v, b);
    else if (b.dataset.act === 'restart'){ phoneToggle(false); startMission(STORY.idx, true); }
    else if (b.dataset.act === 'lobby'){ phoneToggle(false); storySave(); lobby(true); }
    else if (b.dataset.use){ const it = PHONE.inv.find(i => i.id === b.dataset.use); if (it && typeof itemUse === 'function') itemUse(it); phoneRender(); }
    else if (b.id === 'ph-shoot'){ phoneToggle(false); PHONE.free = true; document.body.classList.add('photo'); UI.toast('Kamera: F tar bilde, Esc avslutter'); } });
  sc.addEventListener('input', e => { const t = e.target; if (t.dataset && t.dataset.set) phoneSet(t.dataset.set, t.value, t); });
  document.getElementById('ph-homeb').onclick = () => { PHONE.app = null; PHONE.thread = null; phoneRender(); };
  document.getElementById('ph-close').onclick = () => phoneToggle(false);
  document.getElementById('b-phone').onclick = () => phoneToggle();
  setApply();
}
/* gratis kamera: et lite bilde lagres i galleriet (bare i denne økta) */
function phoneUpdate(){
  if ((G.frame = (G.frame || 0) + 1) % 15 === 0) phoneMoneyWatch();
  if (PHONE.free && IN.photo && !(curM() && curM().steps[STORY.step] && curM().steps[STORY.step].type === 'photo')){ PHONE.snap = true; UI.flash(); }
}
function phoneSnap(){ PHONE.snap = false; try { const c = cnv(240, Math.round(240 * innerHeight / innerWidth)); c.getContext('2d').drawImage(renderer.domElement, 0, 0, c.width, c.height); PHONE.photos.unshift(c.toDataURL('image/jpeg', 0.7)); if (PHONE.photos.length > 12) PHONE.photos.pop(); UI.toast('Bilde lagret i Kamera'); } catch (e) {} }
function phoneFreeEnd(){ if (!PHONE.free) return false; PHONE.free = false; document.body.classList.remove('photo'); return true; }
/* FPS-måler */
const FPSM = { n: 0, t: 0 };
function fpsTick(dt){ if (!SET.fps) return; FPSM.n++; FPSM.t += dt; if (FPSM.t >= 0.5){ const f = document.getElementById('fpsm'); if (f) f.textContent = Math.round(FPSM.n / FPSM.t) + ' fps'; FPSM.n = 0; FPSM.t = 0; } }

{ const _si = sndInit; sndInit = function(){ _si(); setApply(); }; }
{ const _sg2 = startGame; startGame = function(cont){ _sg2(cont); setApply(); }; }
addEventListener('DOMContentLoaded', () => { try { phoneInit(); } catch (e) { console.warn('[telefon]', e); } });

/* undertekster: biter av samtalene når du går forbi en gruppe som prater (fiksjon; noen hint om historien) */
const SUBT = { t: 4, h: null, lines: [
  ['', 'Har du sett den store båten ute ved Odderøya? Den har ligget der i tre netter.'], ['', 'Kaffen på Fiskebrygga er blitt dyr, altså.'], ['', 'Han sa at arkivet aldri stenger før sola står opp.'],
  ['', 'Min fetter jobber på havna. Han sier de losser om natta nå.'], ['', 'Skal du på Torvet i morgen? Det er marked.'], ['', 'Jeg hørte noen snakke fransk ved Kunstsiloen i går.'],
  ['', 'Bussen var forsinket igjen. Typisk.'], ['', 'Ikke gå ut på Odderøya alene etter mørkets frembrudd, sier bestemor.'], ['', 'Hvem kjøper egentlig de leilighetene i Kanalbyen?'],
  ['', 'Lyset i fyret blinket rart i natt. Tre korte, én lang.'], ['', 'Det er bare turister i Markens om sommeren.'], ['', 'Noen har malt et lite lysmerke på muren ved festningen.'] ] };
function subtitleTick(dt){ if (!SET.sub || G.inside || UI.dlg || typeof HOT === 'undefined' || !HOT.list) return; SUBT.t -= dt; if (SUBT.t > 0) return; SUBT.t = 5 + Math.random() * 4;
  const near = HOT.list.find(h => h.live && Math.hypot(h.x - PL.x, h.z - PL.z) < 7); const el = document.getElementById('subt'); if (!el) return;
  if (!near){ el.classList.remove('on'); return; } const [n, t] = SUBT.lines[Math.floor(Math.random() * SUBT.lines.length)]; el.innerHTML = (n ? `<b>${esc(n)}</b>` : '') + esc(t); el.classList.add('on'); clearTimeout(SUBT.h); SUBT.h = setTimeout(() => el.classList.remove('on'), 4200); }
