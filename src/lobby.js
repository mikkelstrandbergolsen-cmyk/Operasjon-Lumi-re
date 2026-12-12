'use strict';
/* ====================== HOVEDMENY: innlogging, skylagring og karakterredigering ====================== */

/* ---------- karakter ---------- */
const LOOK_KEY = 'lk-look';
const SW_TOP = ['#1d1f24', '#4a4f5a', '#6b4a2f', '#2f3d55', '#5a2a2a', '#3d4a3a', '#c9c2b4', '#8a6a3a'];
const SW_BOT = ['#1a1b1f', '#2e3138', '#3a3226', '#25304a', '#4a4a4a', '#6a6255'];
const SW_HAIR = ['#1a1410', '#2a1e16', '#3b2a1e', '#5a4330', '#8a6a44', '#b89a6a', '#6a3a22', '#8a8a86'];
const HAIR_N = { m: ['Kortklipt', 'Sideskill'], f: ['Langt', 'Knute', 'Kortklipt'] };
const SW_HAT = ['#3a3a3c', '#1b1b1d', '#5a4632', '#2a3550', '#6e2a2a', '#d8d2c4'];
function lookLoad(){ try { const s = JSON.parse(localStorage.getItem(LOOK_KEY) || 'null'); if (s && typeof s === 'object'){ PL.k = s.k === 'f' ? 'f' : 'm'; Object.assign(PL.look, s.look || {}); } } catch (e) {} if (!PL.k) PL.k = 'm'; }
function lookSave(){ try { localStorage.setItem(LOOK_KEY, JSON.stringify({ k: PL.k, look: PL.look })); localStorage.setItem(CLOUD_T, String(Date.now())); } catch (e) {} cloudSoon(); }
function rebuildPlayer(){ const old = PL.av, parent = old && old.g.parent; if (old){ old.dispose(); if (parent) parent.remove(old.g); } PL.av = new Avatar(PL.k, PL.look); if (parent && parent !== scene){ scene.remove(PL.av.g); parent.add(PL.av.g); } if (EDIT.on) editPlace(); }

const EDIT = { on: false, a: 0.4, drag: null };
function editPlace(){ const d = HOME.door || { x: -40, z: 10, nx: 0, nz: 1 }; EDIT.x = d.x + (d.nx || 0) * 1.2; EDIT.z = d.z + (d.nz || 0) * 1.2; EDIT.face = Math.atan2(d.nx || 0, d.nz || 1); PL.av.place(EDIT.x, EDIT.z, EDIT.face, 0); PL.av.g.visible = true; }
function editOpen(on){
  EDIT.on = on; $('editor').hidden = !on; document.body.classList.toggle('editing', on);
  if (on){ setTime(15.5); editPlace(); editUI(); } else { setTime(19.3); lookSave(); }
}
function editUI(){
  const sw = (id, list, key) => { const el = $(id); el.innerHTML = ''; for (const c of list){ const b = document.createElement('button'); b.className = 'sw' + (PL.look[key] === c ? ' on' : ''); b.style.background = c; b.setAttribute('aria-label', c); b.onclick = () => { PL.look[key] = c; if (key === 'hatC') PL.look.hat = true; PL.av.look(PL.look); editUI(); }; el.appendChild(b); } };
  sw('ed-top', SW_TOP, 'top'); sw('ed-bot', SW_BOT, 'bot'); sw('ed-hatc', SW_HAT, 'hatC'); sw('ed-hairc', SW_HAIR, 'hairC');
  const hn = HAIR_N[PL.k], he = $('ed-hair'); he.innerHTML = ''; hn.forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.className = ((PL.look.hair || 0) % hn.length) === i ? 'on' : ''; b.onclick = () => { PL.look.hair = i; PL.av.look(PL.look); editUI(); }; he.appendChild(b); });
  for (const b of document.querySelectorAll('#ed-skin [data-s]')) b.classList.toggle('on', +b.dataset.s === (PL.look.skin || 0));
  for (const b of document.querySelectorAll('[data-k]')) b.classList.toggle('on', b.dataset.k === PL.k);
  $('ed-hat').classList.toggle('on', PL.look.hat !== false); $('ed-beard').classList.toggle('on', !!PL.look.beard);
  const h = PL.look.height || (PL.k === 'm' ? 1.80 : 1.68); $('ed-h').value = h; $('ed-hv').textContent = h.toFixed(2).replace('.', ',') + ' m';
  $('ed-row-beard').classList.toggle('off', PL.k !== 'm');
}
function editInit(){
  for (const b of document.querySelectorAll('[data-k]')) b.onclick = () => { if (PL.k === b.dataset.k) return; PL.k = b.dataset.k; delete PL.look.height; rebuildPlayer(); editUI(); };
  $('ed-hat').onclick = () => { PL.look.hat = PL.look.hat === false; PL.av.look(PL.look); editUI(); };
  $('ed-beard').onclick = () => { PL.look.beard = !PL.look.beard; PL.av.look(PL.look); editUI(); };
  for (const b of document.querySelectorAll('#ed-skin [data-s]')) b.onclick = () => { PL.look.skin = +b.dataset.s; PL.av.look(PL.look); editUI(); };
  $('ed-h').oninput = e => { PL.look.height = +e.target.value; $('ed-hv').textContent = PL.look.height.toFixed(2).replace('.', ',') + ' m'; };
  $('ed-h').onchange = () => rebuildPlayer();
  $('ed-done').onclick = () => editOpen(false);
  $('b-look').onclick = () => editOpen(true);
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { if (EDIT.on) EDIT.drag = e.clientX; });
  addEventListener('pointermove', e => { if (EDIT.on && EDIT.drag !== null){ EDIT.a -= (e.clientX - EDIT.drag) * 0.01; EDIT.drag = e.clientX; } });
  addEventListener('pointerup', () => { EDIT.drag = null; });
}
function editFrame(dt){
  if (EDIT.drag === null) EDIT.a += dt * 0.15;
  const a = EDIT.face + EDIT.a, h = (PL.look.height || 1.78), R0 = 3.1;
  const ty = terrD(EDIT.x, EDIT.z); camera.position.set(EDIT.x + Math.sin(a) * R0, GROUND + ty + h * 0.62, EDIT.z + Math.cos(a) * R0);
  camera.lookAt(EDIT.x, GROUND + ty + h * 0.55, EDIT.z);
  PL.av.place(EDIT.x, EDIT.z, EDIT.face, 0); PL.av.update(dt);
  sun.position.set(EDIT.x + G.sunDir.x * 300, G.sunDir.y * 300, EDIT.z + G.sunDir.z * 300); sun.target.position.set(EDIT.x, GROUND, EDIT.z);
}

/* ---------- skylagring (Firebase; virker bare på GitHub Pages-adressen) ---------- */
const CLOUD = { on: /github\.io$/.test(location.hostname) || /[?&]cloud=1/.test(location.search), ready: false, user: null, db: null, timer: 0, busy: false, pending: null };
const CLOUD_CFG = {
  apiKey: 'AIzaSyAbMAZWU5msXLQXc49gR6IDahgR8nV4Ccs',
  authDomain: 'operasjon-lumiere.firebaseapp.com',
  projectId: 'operasjon-lumiere',
  storageBucket: 'operasjon-lumiere.firebasestorage.app',
  messagingSenderId: '465038762994',
  appId: '1:465038762994:web:8d3aed2b0d3da20080c16b'
};
const CLOUD_T = 'lk-local-t';
function cloudLocalT(){ try { return +localStorage.getItem(CLOUD_T) || 0; } catch (e) { return 0; } }
function cloudStatus(txt){
  const name = CLOUD.user ? (CLOUD.user.displayName || CLOUD.user.email || 'kontoen din') : '';
  for (const id of ['b-google', 'b-email']){ const b = $(id); b.hidden = !!CLOUD.user; b.disabled = !CLOUD.ready; }
  $('b-logout').hidden = !CLOUD.user;
  const msg = txt || (!CLOUD.on ? 'Innlogging og skylagring virker i GitHub-versjonen av spillet. Her lagres fremdriften i nettleseren.'
    : CLOUD.failed ? 'Skylagring er utilgjengelig akkurat nå.' : CLOUD.user ? 'Lagres i skyen som ' + name
    : CLOUD.ready ? 'Logg inn for å lagre i skyen og spille videre på andre enheter.' : 'Kobler til skylagring…');
  $('lb-cloud').textContent = msg;
}
const AUTH_ERR = { 'auth/invalid-email': 'E-postadressen ser ikke riktig ut.', 'auth/missing-password': 'Skriv inn et passord.', 'auth/weak-password': 'Passordet må ha minst 6 tegn.', 'auth/email-already-in-use': 'Det finnes allerede en konto med denne e-posten. Logg inn i stedet.', 'auth/invalid-credential': 'Feil e-post eller passord.', 'auth/wrong-password': 'Feil e-post eller passord.', 'auth/user-not-found': 'Fant ingen konto med denne e-posten.', 'auth/too-many-requests': 'For mange forsøk. Vent litt og prøv igjen.', 'auth/network-request-failed': 'Ingen nettforbindelse.', 'auth/unauthorized-domain': 'Domenet er ikke godkjent i Firebase (Authentication → Settings → Authorized domains).' };
function cloudEmailBox(){
  const box = $('authbox'); let create = false;
  const err = t => { $('ab-err').textContent = t || ''; };
  const setMode = c => { create = c; $('ab-h').textContent = c ? 'Opprett konto' : 'Logg inn'; $('ab-go').textContent = c ? 'Opprett konto' : 'Logg inn'; $('ab-mode').textContent = c ? 'Har du konto? Logg inn' : 'Ny her? Opprett konto'; $('ab-pw').autocomplete = c ? 'new-password' : 'current-password'; err(''); };
  if (!box.dataset.init){ box.dataset.init = 1;
    box.querySelector('.ab-x').onclick = () => { box.hidden = true; };
    box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') box.hidden = true; });
    box.addEventListener('keyup', e => e.stopPropagation());
    $('ab-mode').onclick = () => setMode(!create);
    $('ab-reset').onclick = () => { const m = $('ab-mail').value.trim(); if (!m){ err('Skriv e-posten din først, så sender vi en lenke.'); return; }
      firebase.auth().sendPasswordResetEmail(m).then(() => err('Sjekk innboksen din for en lenke til nytt passord.')).catch(e => err(AUTH_ERR[e.code] || 'Noe gikk galt (' + e.code + ').')); };
    box.querySelector('form').onsubmit = e => { e.preventDefault(); const m = $('ab-mail').value.trim(), pw = $('ab-pw').value, go = $('ab-go'); err(''); go.disabled = true;
      const auth = firebase.auth(), p = create ? auth.createUserWithEmailAndPassword(m, pw) : auth.signInWithEmailAndPassword(m, pw);
      p.then(() => { box.hidden = true; }).catch(e2 => err(AUTH_ERR[e2.code] || 'Noe gikk galt (' + e2.code + ').')).finally(() => { go.disabled = false; }); };
  }
  setMode(false); box.hidden = false; setTimeout(() => $('ab-mail').focus(), 30);
}
function cloudLoadScript(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
function cloudSnapshot(){ try { return { data: localStorage.getItem('lk-save') || '', av: localStorage.getItem(LOOK_KEY) || '', t: cloudLocalT() || Date.now() }; } catch (e) { return null; } }
function cloudPush(){
  if (!CLOUD.user || !CLOUD.db || CLOUD.busy) return;
  const snap = cloudSnapshot(); if (!snap || (!snap.data && !snap.av)) return;
  CLOUD.busy = true;
  CLOUD.db.collection('saves').doc(CLOUD.user.uid).set(snap)
    .then(() => { CLOUD.busy = false; cloudStatus(); })
    .catch(e => { CLOUD.busy = false; console.warn('[sky] lagring feilet', e && e.code); cloudStatus('Kunne ikke lagre i skyen (' + (e && e.code || 'ukjent feil') + ').'); });
}
function cloudSoon(){ if (CLOUD.user){ clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(cloudPush, 4000); } }
function cloudSync(){
  if (!CLOUD.user || !CLOUD.db) return;
  cloudStatus('Henter skylagring…');
  CLOUD.db.collection('saves').doc(CLOUD.user.uid).get().then(snap => {
    const doc = snap.exists ? snap.data() : null;
    if (doc && (doc.data || doc.av) && (+doc.t || 0) > cloudLocalT()){
      try { if (doc.data) localStorage.setItem('lk-save', doc.data); if (doc.av) localStorage.setItem(LOOK_KEY, doc.av); localStorage.setItem(CLOUD_T, String(doc.t || Date.now())); } catch (e) { return; }
      if (lobbyOn){ lookLoad(); rebuildPlayer(); lobby(true); cloudStatus('Hentet lagringen din fra skyen.'); }
      else cloudStatus('Skyen hadde en nyere lagring. Den brukes neste gang du går til hovedmenyen.');
      return;
    }
    cloudPush(); cloudStatus();
  }).catch(e => { console.warn('[sky] henting feilet', e && e.code); cloudStatus('Kunne ikke hente fra skyen (' + (e && e.code || 'ukjent feil') + ').'); });
}
function cloudSignIn(){
  if (!CLOUD.ready) return;
  const auth = firebase.auth(), prov = new firebase.auth.GoogleAuthProvider(); prov.setCustomParameters({ prompt: 'select_account' });
  auth.signInWithPopup(prov).catch(e => {
    const c = e && e.code || '';
    if (c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment') auth.signInWithRedirect(prov);
    else if (c !== 'auth/popup-closed-by-user' && c !== 'auth/cancelled-popup-request') cloudStatus(AUTH_ERR[c] || 'Innlogging feilet (' + c + ').');
  });
}
function cloudInit(){
  $('b-google').onclick = cloudSignIn; $('b-email').onclick = () => CLOUD.ready && cloudEmailBox();
  $('b-logout').onclick = () => { if (CLOUD.ready) firebase.auth().signOut(); };
  cloudStatus();
  if (!CLOUD.on) return;
  const base = 'https://cdn.jsdelivr.net/npm/firebase@10.12.2/';
  cloudLoadScript(base + 'firebase-app-compat.js')
    .then(() => Promise.all([cloudLoadScript(base + 'firebase-auth-compat.js'), cloudLoadScript(base + 'firebase-firestore-compat.js')]))
    .then(() => {
      firebase.initializeApp(CLOUD_CFG);
      CLOUD.db = firebase.firestore(); CLOUD.ready = true;
      firebase.auth().onAuthStateChanged(u => { CLOUD.user = u; cloudStatus(); if (u) cloudSync(); });
      firebase.auth().getRedirectResult().catch(e => cloudStatus(AUTH_ERR[e && e.code] || 'Innlogging feilet (' + (e && e.code) + ').'));
    })
    .catch(() => { CLOUD.failed = true; cloudStatus(); });
}
