'use strict';
/* ====================== REGIONER: BYEN OG FLEKKERØYA ======================
   Hver region er en egen bydatafil med samme origo (Torvet): data/city.json (byen) og data/flekk.json (Flekkerøya, akt 2).
   REGION velges i build.py fra localStorage «lk-fri-region». Bytte skjer med sjøtaxi: lagre, sett lk-fri-region og last siden på nytt.
   Oppdragene i akt 1 foregår i byen og står på pause mens du er på Flekkerøya. */
const RG = { dock: null, price: 180, name: { by: 'byen', flekk: 'Flekkerøya' } };
function rgOther(){ return REGION === 'flekk' ? 'by' : 'flekk'; }
/* kaia: ved gjestehavna i byen, ved brygga nærmest Flekkerøy sentrum på øya */
function rgDock(){
  const t = REGION === 'flekk' ? { x: 230, z: 7800 } : (P.gjest || { x: 317, z: 401 }); let best = null;
  for (const p of C.piers){ const n = p.p.length; if (n < 2) continue; for (const [q, r] of [[p.p[0], p.p[1]], [p.p[n - 1], p.p[n - 2]]]){ const d = Math.hypot(q[0] - t.x, q[1] - t.z) + (onLand(q[0] + (q[0] - r[0]) * 0.5, q[1] + (q[1] - r[1]) * 0.5) ? 1e4 : 0); if (d < 450 && (!best || d < best.d)) best = { d, x: q[0], z: q[1], ox: q[0] - r[0], oz: q[1] - r[1] }; } }
  const b = best || Object.assign({ ox: 1, oz: 0 }, t), s = spotNear(b.x, b.z), ol = Math.hypot(b.ox, b.oz) || 1, ux = b.ox / ol, uz = b.oz / ol;   // (ux, uz): ut fra land langs brygga
  RG.dock = { x: s.x - ux * 1.5, z: s.z - uz * 1.5, px: b.x + ux * 4, pz: b.z + uz * 4 }; if (!walkable(RG.dock.x, RG.dock.z, 0.3)){ RG.dock.x = s.x; RG.dock.z = s.z; }
  // skilt og båt
  const g = new THREE.Group(), c = cnv(256, 112), x = c.getContext('2d');
  x.fillStyle = '#123a5a'; x.fillRect(0, 0, 256, 112); x.strokeStyle = '#c9a45c'; x.lineWidth = 4; x.strokeRect(4, 4, 248, 104);
  x.fillStyle = '#f4f1ea'; x.textAlign = 'center'; x.font = 'bold 42px sans-serif'; x.fillText('SJØTAXI', 128, 52); x.font = '22px sans-serif'; x.fillText('Til ' + RG.name[rgOther()] + ' · ' + RG.price + ' kr', 128, 88);
  const sm = new THREE.MeshLambertMaterial({ map: tex(c) }), sign = new THREE.Group(), sf = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.57), sm), sb = sf.clone(); sb.rotation.y = Math.PI; sf.position.z = 0.01; sb.position.z = -0.01; sign.add(sf, sb); sign.position.y = 2.2;   // lesbar fra begge sider
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 6).translate(0, 1.25, 0), new THREE.MeshLambertMaterial({ color: 0x4a4d52 }));
  g.add(sign, pole); g.position.set(RG.dock.x + uz * 1.6 - ux * 1.5, GROUND, RG.dock.z - ux * 1.6 - uz * 1.5); g.rotation.y = Math.atan2(-ux, -uz); scene.add(g);
  const hm = noTerrain(new THREE.MeshLambertMaterial({ color: lin('#f4f1ea') })), cm = noTerrain(new THREE.MeshLambertMaterial({ color: lin('#123a5a') })), boat = new THREE.Group();
  boat.add(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.8, 6.5).translate(0, 0.25, 0), hm), new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 2.2).translate(0, 1.1, -0.6), cm));
  let bp = null; for (const [f, sd] of [[4.5, 2.4], [4.5, -2.4], [3, 3.6], [3, -3.6], [7, 0], [6, 4.5], [6, -4.5], [10, 0]]){ const x = b.x + ux * f - uz * sd, z = b.z + uz * f + ux * sd;   // fritt vann: ikke brygge, ikke land
    let ok = true; for (const [a, c] of [[0, 0], [1.2, 3.2], [-1.2, 3.2], [1.2, -3.2], [-1.2, -3.2]]){ const px = x + uz * a + ux * c, pz = z - ux * a + uz * c; if (onLand(px, pz) || walkable(px, pz, 0.2)){ ok = false; break; } } if (ok){ bp = [x, z]; break; } }
  if (!bp) bp = [b.x + ux * 10, b.z + uz * 10]; boat.position.set(bp[0], 0, bp[1]); boat.rotation.y = Math.atan2(ux, uz); scene.add(boat); RG.boat = boat;
}
function regionDockCheck(){
  if (!RG.dock || G.inside || STORY.cine || UI.dlg) return false;
  if (RG.boat) RG.boat.position.y = Math.sin(G.t * 1.3) * 0.06;
  if (Math.hypot(PL.x - RG.dock.x, PL.z - RG.dock.z) > 3) return false;
  UI.hint('Sjøtaxi til ' + RG.name[rgOther()] + ' [E]'); if (IN.act) rgMenu(); return true;
}
function rgMenu(){
  const to = rgOther(), can = STORY.money >= RG.price;
  infoPanel('Sjøtaxi til ' + RG.name[to], `<p>Turen tar omtrent 25 minutter${to === 'flekk' ? ', sørover forbi Odderøya' : ' tilbake til gjestehavna'}.</p><p class="pnl-note">${to === 'flekk' ? 'Oppdragene i byen venter til du kommer tilbake. Spillet lagres før avreise.' : 'Spillet lagres før avreise.'}</p>`,
    [[can ? 'Reis (' + RG.price + ' kr)' : 'For lite penger', can ? () => rgGo(to) : null, can], ['Bli her', null]]);
}
function rgGo(to){
  STORY.money -= RG.price; G.hour = (G.hour + 0.45) % 24; storySave();
  try { localStorage.setItem('lk-fri-region', to); sessionStorage.setItem('lk-fri-arrive', '1'); sessionStorage.setItem('lk-fri-hour', String(G.hour)); } catch (e) {}
  const o = document.createElement('div'); o.id = 'rg-travel'; o.innerHTML = `<p>Sjøtaxien går til ${RG.name[to]} …</p>`; document.body.appendChild(o);
  setTimeout(() => location.reload(), 900);
}
/* nytt spill starter alltid i byen; ankomst med sjøtaxi setter deg på kaia */
{ const _sg = startGame; startGame = function(cont){
  if (REGION !== 'by' && !cont){ try { localStorage.setItem('lk-fri-region', 'by'); sessionStorage.setItem('lk-fri-new', '1'); } catch (e) {} location.reload(); return; }
  let arrive = false, h = 0; try { arrive = cont && sessionStorage.getItem('lk-fri-arrive') === '1'; sessionStorage.removeItem('lk-fri-arrive'); h = +sessionStorage.getItem('lk-fri-hour'); sessionStorage.removeItem('lk-fri-hour'); } catch (e) {}
  RG.arriving = arrive; _sg(cont); RG.arriving = false; if (!RG.dock) rgDock(); if (arrive && h){ G.hour = h; setTime(h); }
  if (arrive){ if (G.inside) HOMEexit(); PL.x = RG.dock.x; PL.z = RG.dock.z; PL.a = PL.yaw = Math.atan2(PL.x - RG.dock.px, PL.z - RG.dock.pz); }
  if (REGION === 'flekk'){ rgPause(); UI.toast(arrive ? 'Velkommen til Flekkerøya. Sjøtaxien tilbake går fra brygga.' : 'Du er på Flekkerøya.'); }
}; }
{ const _lb = lobby; lobby = function(on){ _lb(on); let n = false; try { n = sessionStorage.getItem('lk-fri-new') === '1'; sessionStorage.removeItem('lk-fri-new'); } catch (e) {} if (on && n) setTimeout(() => startGame(false), 60); }; }
/* oppdragene i byen står stille på Flekkerøya */
function rgPause(){ UI.objective('Oppdraget fortsetter i byen. Ta sjøtaxien fra brygga.', RG.dock ? { x: RG.dock.x, z: RG.dock.z } : null); const d = document.getElementById('obj-d'); if (d) d.textContent = 'Flekkerøya'; }
{ const _su = storyUpdate; storyUpdate = function(dt){ if (REGION === 'by') return _su(dt); UI.hint(''); }; }   // hint tømmes hver ramme slik storyUpdate gjør i byen
{ const _he = HOMEenter; HOMEenter = function(){ if (!RG.arriving) _he(); }; }
{ const _ns = nextStep, _sl = spawnList; nextStep = function(){ if (REGION === 'by') _ns(); }; spawnList = function(l){ if (REGION === 'by') _sl(l); }; }   // ingen oppdragssteg eller figurer fra byen her
{ const _bn = UI.banner; UI.banner = function(sub, title){ if (REGION === 'by') _bn(sub, title); }; }
{ const _sm = startMission; startMission = function(i, intro){ _sm(i, REGION === 'by' ? intro : false); if (REGION !== 'by') rgPause(); }; }
