'use strict';
/* ====================== OPPSTART OG HOVEDLØKKE ====================== */
const $ = id => document.getElementById(id);
function loading(t, p){ $('ld-t').textContent = t; $('ld-f').style.width = (p * 100) + '%'; return new Promise(r => setTimeout(r, 30)); }
async function boot(){
  try { G.mode = localStorage.getItem('lk-fri-cam') || 'chase'; } catch (e) {}
  await loading('Starter grafikk…', 0.05); initRenderer(); await terrainLoad();
  await loading('Bygger kysten, kaiene og gatene…', 0.15); makeTextures(); buildSky(); buildGround(); buildRoads();
  await loading('Reiser ' + C.bld.length + ' bygg i ekte størrelse…', 0.35); buildBuildings(); buildLandmarks(); landmarksOnTerrain(); buildMasks(); buildMarkings();
  await loading('Planter trær og legger kart…', 0.55); try { buildFiskebrygga(); } catch (e){ console.warn('[fiskebrygga]', e); } try { buildFountains(); } catch (e){ console.warn('[fontener]', e); } buildTrees(); try { buildSeason(); } catch (e){ console.warn('[årstid]', e); } try { buildStreet(); } catch (e){ console.warn('[gata]', e); } moor(); coastWater(); cloudSky(); terrTiles(); try { postInit(); } catch (e){ console.warn('[post]', e); } setTime(G.hour);
  await loading('Lager kart og ruter…', 0.65); prepLanes(); buildPathGrid(); UI.buildMap(); UI.mapInit && UI.mapInit(); places(); pickHome(); pickCasino();
  await loading('Vekker innbyggerne (motion capture)…', 0.8); try { await avLoad(); } catch (e) { console.warn('[avatar]', e); }
  lookLoad(); PL.av = new Avatar(PL.k, PL.look); if (!AV.ready) console.warn('[avatar] bruker enkle figurer');
  initPointer(); initMouseLook(); editInit(); cloudInit(); UI.sync();
  await loading('Klar', 1);
  $('loader').hidden = true; lobby(true);
  requestAnimationFrame(loop);
}
let lobbyOn = false;
/* landemerkene står på én høyde i stedet for å bøyes etter bakken */
function landmarksOnTerrain(){ if (!TERR.H) return; for (const k in LM.groups){ const g = LM.groups[k], b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); terrFlatten(g, terrD(c.x, c.z)); } }
/* kameraet følger terrenget: logikken regner flatt, så hele kameraet flyttes opp med bakken under spilleren */
{ const _cu = cameraUpdate; let lastDy = 0;
  cameraUpdate = function(dt){ camera.position.y -= lastDy; _cu(dt); lastDy = 0; if (G.inside || !TERR.H) return;
    let dy = STORY.cine ? terrD(STORY.cine.lx, STORY.cine.lz) : terrD(PL.x, PL.z); camera.position.y += dy;
    const gmin = groundY(camera.position.x, camera.position.z) + 0.45; if (camera.position.y < gmin){ dy += gmin - camera.position.y; camera.position.y = gmin; }
    lastDy = dy; }; }
function lobby(on){
  lobbyOn = on; $('lobby').hidden = !on; document.body.classList.toggle('inlobby', on); G.paused = on;
  const s = storyLoad(); $('b-cont').hidden = !s; $('b-new').textContent = s ? 'Nytt spill' : 'Start';
  if (s) $('lb-prog').textContent = s.done ? 'Kapittel 1 fullført' : `Fortsett: ${MISSIONS[Math.min(s.idx, MISSIONS.length - 1)].title}`; else $('lb-prog').textContent = '';
  if (on) setTime(19.3);
}
function startGame(cont){
  const s = cont ? storyLoad() : null; lobby(false);
  if (G.inside) HOMEexit();
  if (s){ STORY.money = s.money; PL.x = HOME.door.x; PL.z = HOME.door.z; startMission(s.idx, false); HOMEenter(); }
  else { STORY.money = 2500; startMission(0, true); }
  PL.yaw = Math.PI * 0.75;
}
let last = 0, frames = 0, fpsT = 0;
function loop(t){
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (t - last) / 1000 || 0.016); last = t; G.t += dt;
  if (W.water){ coastTick(dt); W.tide.value=G.t*.032; TX.waterN.offset.set(G.t*.009,G.t*.005); }
  if (EDIT.on){ editFrame(dt); renderer.render(scene, camera); return; }
  if (lobbyOn){
    const a = G.t * 0.045, R0 = 520, LC = REGION === 'flekk' ? [150, 7250] : [-40, 260]; camera.position.set(LC[0] + Math.cos(a) * R0, 210, LC[1] + Math.sin(a) * R0); camera.lookAt(LC[0], 0, LC[1]);
    sun.position.set(camera.position.x + G.sunDir.x * 400, G.sunDir.y * 400, camera.position.z + G.sunDir.z * 400); sun.target.position.set(LC[0], 0, LC[1]);
    renderFrame(scene); return;
  }
  if (!G.paused){
    playerUpdate(dt); npcUpdate(dt); carsUpdate(dt); busUpdate(dt); storyUpdate(dt); signalsUpdate(G.t); fountainsUpdate(dt); streetUpdate(); seasonUpdate(dt);
    groupsUpdate(dt); npcTalkCheck(); phoneUpdate(); subtitleTick(dt); homeLifeTick(dt); shopTick(dt); loreTick(dt);
    if (G.inside) homeUpdate(dt);
    else if (casinoDoorCheck()) {}
    else if (mailboxCheck()) {}
    else if (shopDoorCheck()) {}
    else if (busStopCheck()) {}
    else if (regionDockCheck()) {}
    else if (HOME.door && !STORY.cine && Math.hypot(PL.x - HOME.door.x, PL.z - HOME.door.z) < 1.8){ UI.hint('Gå inn hjemme [E]'); if (IN.act) HOMEenter(); }
    if (HOME.glow) HOME.glow.material.opacity = 0.3 + Math.sin(G.t * 3) * 0.2;
    G.hour += dt / 240; if (G.hour >= 24) G.hour -= 24; if ((frames & 63) === 0) setTime(G.hour);
  }
  IN.act = false; IN.photo = false;
  cameraUpdate(dt);
  sun.position.set(PL.x + G.sunDir.x * 300, G.sunDir.y * 300, PL.z + G.sunDir.z * 300); sun.target.position.set(PL.x, GROUND, PL.z); { const ty = terrD(PL.x, PL.z); sun.position.y += ty; sun.target.position.y += ty; } const hv = homeView(); TERR.u.s.value.z = G.inside && !hv ? 0 : 1;
  renderFrame(G.inside && !hv ? curInt().scene : scene);
  if (PHONE.snap) phoneSnap(); fpsTick(dt); dynRes(dt); if (!G.inside){ cullTick(dt); if(W.treeDetail) W.treeDetail(); } document.body.classList.toggle('cine', !!(UI.dlg || STORY.cine));
  UI.hud(); if ((frames & 3) === 0) UI.mini(); frames++;
  if ((frames & 255) === 0 && !G.paused && !lobbyOn){ PL._sx = PL.x; storySave(); }
}
addEventListener('DOMContentLoaded', () => {
  $('b-new').onclick = () => { if (storyLoad() && !confirmNew()) return; try { localStorage.removeItem('lk-fri-save'); } catch (e) {} startGame(false); };
  $('b-cont').onclick = () => startGame(true);
  $('b-menu').onclick = () => UI.togglePause(true); $('b-resume').onclick = () => UI.togglePause(false);
  $('b-pphone').onclick = () => { UI.togglePause(false); phoneToggle(true); }; $('b-mapclose').onclick = () => UI.toggleMap(false); $('b-taxi').onclick = () => UI.taxi();
  $('b-pmap').onclick = () => { UI.togglePause(false); UI.toggleMap(true); };
  $('b-restart').onclick = () => { UI.togglePause(false); startMission(STORY.idx, true); };
  $('b-lobby').onclick = () => { UI.togglePause(false); storySave(); lobby(true); };
  for (const b of document.querySelectorAll('[data-cam]')) b.onclick = () => { G.mode = b.dataset.cam; try { localStorage.setItem('lk-fri-cam', G.mode); } catch (e) {} UI.sync(); };
  for (const b of document.querySelectorAll('[data-season]')) b.onclick = () => { try { localStorage.setItem('lk-fri-season', b.dataset.season); } catch (e) {} location.reload(); };
  for (const b of document.querySelectorAll('[data-gfx]')) b.onclick = () => { try { localStorage.setItem('lk-fri-gfx', b.dataset.gfx); } catch (e) {} location.reload(); };
  boot();
});
function confirmNew(){ return window.__noConfirm || confirm('Starte på nytt? Fremdriften din blir slettet.'); }
