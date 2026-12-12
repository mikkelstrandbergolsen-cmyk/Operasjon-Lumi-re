'use strict';
/* ====================== LYD (Web Audio, alt lages i kode) ======================
   Bakgrunn: bytrafikk, stemmer, bølger og måker ved sjøen. Skritt, bilmotor, kollisjon, horn.
   Musikk: jazz inne på arkivet, spenningsmusikk under action-steg i oppdrag. Av/på i pausemenyen (lagres i lk-fri-sound). */
const SND = { on: true, ctx: null, t: 0, stepPh: 0, scan: 0, voices: [], jazz: { next: 0, beat: 0 }, tense: { next: 0, n: 0 }, gullT: 4, amt: { traffic: 0, crowd: 0, water: 0 } };
try { SND.on = localStorage.getItem('lk-fri-sound') !== 'off'; } catch (e) {}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function sndInit(){
  if (SND.ctx){ if (SND.ctx.state === 'suspended') SND.ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  let c; try { c = SND.ctx = new AC(); } catch (e) { return; }
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(c.destination);
  const g = (to, v) => { const n = c.createGain(); n.gain.value = v; n.connect(to); return n; };
  SND.master = g(comp, SND.on ? 0.9 : 0); SND.sfx = g(SND.master, 1.0); SND.amb = g(SND.master, 1.3); SND.mus = g(SND.master, 1.3);
  // støybuffere: hvit og brun
  const len = c.sampleRate * 2, wb = c.createBuffer(1, len, c.sampleRate), bb = c.createBuffer(1, len, c.sampleRate), w = wb.getChannelData(0), b = bb.getChannelData(0); let last = 0;
  for (let i = 0; i < len; i++){ w[i] = Math.random() * 2 - 1; last = (last + 0.02 * w[i]) / 1.02; b[i] = last * 3.5; }
  SND.white = wb; SND.brown = bb;
  const loop = (buf, rate) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1; s.start(0, Math.random() * 1.9); return s; };
  const filt = (type, f, q) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q) n.Q.value = q; return n; };
  // trafikk: dyp brum + dekksus
  SND.trafG = g(SND.amb, 0); const tl = filt('lowpass', 260); loop(SND.brown).connect(tl); tl.connect(SND.trafG);
  const th = filt('bandpass', 750, 0.6), thg = g(SND.trafG, 0.18); loop(SND.white, 0.9).connect(th); th.connect(thg);
  // stemmer: noen "folk" som snakker (sagtann gjennom vokalfiltre) + litt sorl
  SND.crowdG = g(SND.amb, 0); const cl = filt('lowpass', 2200); cl.connect(SND.crowdG);
  for (let i = 0; i < 4; i++){ const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120 + i * 40; const f1 = filt('bandpass', 700, 6), f2 = filt('bandpass', 1300, 8), e = c.createGain(); e.gain.value = 0;
    o.connect(f1); o.connect(f2); f1.connect(e); f2.connect(e); e.connect(cl); o.start(); SND.voices.push({ o, f1, f2, e, next: Math.random(), base: i % 2 ? 195 + Math.random() * 40 : 105 + Math.random() * 30 }); }
  const mur = filt('bandpass', 480, 0.9), murg = g(SND.crowdG, 0.35); loop(SND.white, 0.7).connect(mur); mur.connect(murg);
  // bølger: brun støy med dønning + skumsus
  SND.waveG = g(SND.amb, 0); const wl = filt('lowpass', 520); loop(SND.brown, 0.8).connect(wl); wl.connect(SND.waveG);
  SND.foamG = g(SND.amb, 0); const fh = filt('highpass', 2500); loop(SND.white, 0.6).connect(fh); fh.connect(SND.foamG);
  // fontener: plasking (hvit støy gjennom båndpass), styrt av avstanden til nærmeste fontene
  SND.rainG=g(SND.amb,0);const rainFilter=filt('highpass',2600,.5);loop(SND.white,.85).connect(rainFilter);rainFilter.connect(SND.rainG);
  SND.windG=g(SND.amb,0);const windFilter=filt('lowpass',370,.67);loop(SND.white,.62).connect(windFilter);windFilter.connect(SND.windG);
  SND.fontG = g(SND.amb, 0); const fb = filt('bandpass', 1900, 0.7); loop(SND.white, 1.1).connect(fb); fb.connect(SND.fontG);
  // bilmotor
  SND.engG = g(SND.sfx, 0); SND.engF = filt('lowpass', 400, 2); SND.engF.connect(SND.engG);
  SND.eng1 = c.createOscillator(); SND.eng1.type = 'sawtooth'; SND.eng2 = c.createOscillator(); SND.eng2.type = 'square'; SND.eng1.connect(SND.engF); const e2 = g(SND.engF, 0.4); SND.eng2.connect(e2);
  SND.eng1.frequency.value = 40; SND.eng2.frequency.value = 20; SND.eng1.start(); SND.eng2.start();
  SND.jazzG = g(SND.mus, 0); SND.tenseG = g(SND.mus, 0);
  const rv = SND.rev = c.createConvolver(), ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);   // enkel romklang til musikken
  for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
  rv.buffer = ir; const rg = g(SND.mus, 0.22); rv.connect(rg); SND.jazzG.connect(rv); SND.tenseG.connect(rv);
}
addEventListener('pointerdown', sndInit); addEventListener('keydown', sndInit); addEventListener('touchend', sndInit);
function sndSet(on){ SND.on = on; try { localStorage.setItem('lk-fri-sound', on ? 'on' : 'off'); } catch (e) {} if (SND.master) SND.master.gain.setTargetAtTime(on ? 0.9 : 0, SND.ctx.currentTime, 0.05); UI.sync && UI.sync(); }

/* ---------- små lydbiter ---------- */
function noiseHit(t, dur, type, f, q, vol, out, rate){
  const c = SND.ctx, s = c.createBufferSource(); s.buffer = SND.white; s.playbackRate.value = rate || 1; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1;
  const e = c.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(e); e.connect(out || SND.sfx); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
}
function tone(t, f, dur, type, vol, out, f2, att){
  const c = SND.ctx, o = c.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const e = c.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + (att || 0.005)); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(e); e.connect(out || SND.sfx); o.start(t); o.stop(t + dur + 0.05); return o;
}
function footstep(run, indoor){ const t = SND.ctx.currentTime, v = run ? 0.32 : 0.2;
  noiseHit(t, run ? 0.07 : 0.09, 'bandpass', indoor ? 700 : 1500 + Math.random() * 500, 1.3, v);
  tone(t, indoor ? 120 : 90, 0.07, 'sine', v * 0.7, SND.sfx, 50); }
function gull(){ const c = SND.ctx; let t = c.currentTime + 0.05; const n = 2 + Math.floor(Math.random() * 3), base = 1500 + Math.random() * 500;
  let out = SND.amb; if (c.createStereoPanner){ out = c.createStereoPanner(); out.pan.value = Math.random() * 1.6 - 0.8; out.connect(SND.amb); }
  const vol = 0.05 + SND.amt.water * 0.08;
  for (let i = 0; i < n; i++){ const d = 0.22 + Math.random() * 0.15, o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(base * 0.8, t); o.frequency.linearRampToValueAtTime(base * 1.25, t + 0.04); o.frequency.exponentialRampToValueAtTime(base * 0.6, t + d);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = base * 1.1; bp.Q.value = 3; const e = c.createGain();
    e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + 0.03); e.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(bp); bp.connect(e); e.connect(out); o.start(t); o.stop(t + d + 0.05); t += d + 0.06 + Math.random() * 0.12; } }
SND.door = () => { if (!SND.ctx) return; const t = SND.ctx.currentTime; noiseHit(t, 0.12, 'lowpass', 600, 1, 0.5); tone(t, 70, 0.15, 'sine', 0.5, SND.sfx, 40); };
SND.crash = (k) => { if (!SND.ctx) return; const t = SND.ctx.currentTime; noiseHit(t, 0.35 + k * 0.3, 'lowpass', 900, 0.8, 0.4 + k * 0.5, SND.sfx, 0.6); tone(t, 90, 0.3, 'sine', 0.6 * k + 0.2, SND.sfx, 35);
  if (k > 0.4) noiseHit(t + 0.02, 0.5, 'highpass', 4000, 1, 0.15 * k); };
SND.horn = () => { if (!SND.ctx) return; const t = SND.ctx.currentTime; for (const f of [392, 494]){ const o = tone(t, f, 0.55, 'square', 0.12, SND.sfx, 0, 0.02); } };
SND.engine = (on) => { if (!SND.ctx) return; SND.engG.gain.setTargetAtTime(on ? 0.1 : 0, SND.ctx.currentTime, on ? 0.15 : 0.3); if (on) tone(SND.ctx.currentTime, 60, 0.5, 'sawtooth', 0.15, SND.engF, 110, 0.1); };

/* ---------- jazz på arkivet: walking bass, ride, piano og vibrafon (F-dur, swing) ---------- */
const JZ_BARS = [[[55, 'm7']], [[48, '7']], [[53, 'maj7']], [[50, '7']], [[55, 'm7']], [[48, '7']], [[57, 'm7'], [50, '7']], [[55, 'm7'], [48, '7']]];
const JZ_Q = { m7: [0, 3, 7, 10, 14], '7': [0, 4, 7, 10, 14], maj7: [0, 4, 7, 11, 14] };
function jazzBeat(t, beat, spb){
  const bar = JZ_BARS[Math.floor(beat / 4) % JZ_BARS.length], b = beat % 4, ch = bar.length > 1 && b >= 2 ? bar[1] : bar[0], q = JZ_Q[ch[1]], root = ch[0];
  const nb = JZ_BARS[Math.floor((beat + 1) / 4) % JZ_BARS.length], nextRoot = ((beat + 1) % 4 === 0 ? nb[0] : bar.length > 1 && b === 1 ? bar[1] : ch)[0];
  const out = SND.jazzG, sw = spb * 0.66;
  // bass
  let bn = b === 0 || (bar.length > 1 && b === 2) ? root : b === 3 || (bar.length > 1 && b === 1) ? nextRoot + (Math.random() < 0.5 ? 1 : -1) : root + q[1 + Math.floor(Math.random() * 3)];
  bn -= 12; tone(t, mtof(bn), spb * 0.95, 'triangle', 0.32, out); tone(t, mtof(bn + 12), spb * 0.5, 'sine', 0.08, out);
  // ride: ding, ding-a, ding, ding-a
  noiseHit(t, 0.32, 'bandpass', 7800, 2, b % 2 ? 0.05 : 0.07, out, 1); if (b % 2) noiseHit(t + sw, 0.2, 'bandpass', 7800, 2, 0.04, out, 1);
  if (b % 2) noiseHit(t, 0.05, 'highpass', 6500, 1, 0.05, out);   // hihat på 2 og 4
  // piano: komp på 1 og "og" etter 2
  if ((b === 0 && Math.random() < 0.6) || (b === 1 && Math.random() < 0.7) || (b === 3 && Math.random() < 0.25)){ const tt = b === 1 ? t + sw : t;
    for (const iv of [q[1], q[3], q[4]]){ const f = mtof(root + 12 + iv); tone(tt, f, 0.6, 'sine', 0.05, out); tone(tt, f * 2, 0.3, 'triangle', 0.012, out); } }
  // vibrafon: små fraser
  SND.jazz.phr = SND.jazz.phr > 0 ? SND.jazz.phr - 1 : (Math.random() < 0.08 ? 6 + Math.floor(Math.random() * 6) : 0);
  if (SND.jazz.phr > 0) for (const off of [0, sw]){ if (Math.random() < 0.7){ const n = root + 24 + q[Math.floor(Math.random() * q.length)]; tone(t + off, mtof(n), 0.7, 'sine', 0.06, out); tone(t + off, mtof(n) * 4, 0.12, 'sine', 0.01, out); } }
}
/* ---------- spenningsmusikk: puls i d-moll, lave strykere, pauke ---------- */
const TN_PULSE = [38, 38, 38, 41, 38, 38, 39, 38], TN_PAD = [[50, 53, 57], [50, 53, 57], [46, 50, 53], [49, 52, 57]];
function tenseStep(t, n, s8){
  const out = SND.tenseG;
  tone(t, mtof(TN_PULSE[n % 8]), s8 * 0.9, 'sawtooth', 0.09, out); tone(t, mtof(TN_PULSE[n % 8] - 12), s8 * 0.9, 'sine', 0.16, out);
  if (n % 16 === 0){ const ch = TN_PAD[Math.floor(n / 16) % 4]; for (const m of ch) for (const dt of [-4, 4]){ const o = tone(t, mtof(m) * Math.pow(2, dt / 1200), s8 * 15.5, 'sawtooth', 0.018, out, 0, s8 * 4); } }
  if (n % 32 === 0) tone(t, 75, 0.9, 'sine', 0.35, out, 42);
  if (n % 32 === 28) for (let k = 0; k < 4; k++) tone(t + k * s8 / 2, mtof(74 + (k % 2)), s8 * 0.45, 'triangle', 0.025, out);
}

/* ---------- hovedløkke for lyden ---------- */
let sndLast = 0;
function sndTick(now){
  requestAnimationFrame(sndTick);
  const dt = Math.min(0.1, (now - sndLast) / 1000 || 0.016); sndLast = now;
  if (!SND.ctx || SND.ctx.state !== 'running') return;
  const c = SND.ctx, T = c.currentTime, out = !G.inside, playing = typeof lobbyOn !== 'undefined' && !lobbyOn, paused = !document.getElementById('pause').hidden;
  SND.master.gain.setTargetAtTime(SND.on ? (paused ? 0.35 : 0.9) : 0, T, 0.1);
  // hvor er vi? (sjekkes fire ganger i sekundet)
  SND.scan -= dt; if (SND.scan <= 0 && playing){ SND.scan = 0.25;
    let tr = 0; for (const o of CARS.list) if (!o.dead){ const d = Math.hypot(o.g.position.x - PL.x, o.g.position.z - PL.z); tr += 1 / (1 + (d / 14) ** 2); }
    for (const o of BUS.list) if (!o.dead){ const d = Math.hypot(o.g.position.x - PL.x, o.g.position.z - PL.z); tr += 1.6 / (1 + (d / 16) ** 2); }
    let cr = 0; for (const n of NPC.list) if (!n.dead && n.x !== undefined){ const d = Math.hypot(n.x - PL.x, n.z - PL.z); cr += 1 / (1 + (d / 6) ** 2); }
    let wa = 0; for (let i = 0; i < 12; i++){ const a = i / 12 * 6.283; for (const [R, w] of [[12, 1], [25, 0.8], [45, 0.5]]) if (!onLand(PL.x + Math.cos(a) * R, PL.z + Math.sin(a) * R)) wa += w; }
    let fo = 0; if (typeof FONT !== 'undefined') for (const f of FONT.list){ const d = Math.hypot(f.x - PL.x, f.z - PL.z); fo = Math.max(fo, (f.r / 4) / (1 + (d / 9) ** 2)); }
    SND.amt = { traffic: Math.min(1, tr * 0.45), crowd: Math.min(1, cr * 0.35), water: Math.min(1, wa / 9), fountain: Math.min(1, fo) }; }
  const A = SND.amt, ambK = playing ? (out ? 1 : G.inside === 'home' ? 0.12 : 0) : 0, night = G.hour < 6 || G.hour > 23 ? 0.5 : 1;
  SND.trafG.gain.setTargetAtTime((0.05 + A.traffic * 0.5) * night * ambK, T, 0.4);
  SND.crowdG.gain.setTargetAtTime(A.crowd * 0.5 * ambK * (G.inside ? 0 : 1), T, 0.4);
  const swell = Math.pow((Math.sin(G.t * 0.85) + 1) / 2, 2);
  SND.rainG.gain.setTargetAtTime(weather.rain?.visible?.042*ambK:0,T,.55);
  SND.windG.gain.setTargetAtTime(G.inside?0:ambK*(.03+.12*Math.min(1,terrD(PL.x,PL.z)/55)+.07*A.water)*(.8+.2*Math.sin(T*.41)),T,.7);
  SND.fontG.gain.setTargetAtTime((A.fountain || 0) * 0.22 * ambK * (G.inside ? 0 : 1), T, 0.3);
  SND.waveG.gain.setTargetAtTime(A.water * (0.25 + swell * 0.6) * ambK, T, 0.3); SND.foamG.gain.setTargetAtTime(A.water * swell * 0.06 * ambK, T, 0.3);
  // stemmer: korte stavelser med vokalfiltre
  if (A.crowd > 0.03 && ambK > 0.5) for (const v of SND.voices){ if (T < v.next) continue; const VW = [[800, 1200], [500, 1900], [320, 2300], [500, 900], [350, 800], [650, 1700]], f = VW[Math.floor(Math.random() * VW.length)], d = 0.07 + Math.random() * 0.14;
    v.f1.frequency.setTargetAtTime(f[0], T, 0.02); v.f2.frequency.setTargetAtTime(f[1], T, 0.02); v.o.frequency.setTargetAtTime(v.base * (0.85 + Math.random() * 0.35), T, 0.03);
    v.e.gain.setTargetAtTime(0.05 + Math.random() * 0.06, T, 0.015); v.e.gain.setTargetAtTime(0, T + d, 0.03); v.next = T + d + 0.03 + (Math.random() < 0.12 ? 0.6 + Math.random() * 1.4 : Math.random() * 0.12); }
  // måker
  SND.gullT -= dt; if (SND.gullT <= 0){ SND.gullT = 5 + Math.random() * 10; if (A.water > 0.15 && ambK > 0.5) gull(); }
  // skritt
  if (playing && !G.paused && !DRIVE.on && PL.speed > 0.6){ SND.stepPh += dt * PL.speed / (0.9 + PL.speed * 0.18); if (SND.stepPh >= 1){ SND.stepPh -= 1; footstep(PL.speed > 4.5, !!G.inside); } } else SND.stepPh = 0.6;
  // motor
  if (DRIVE.on){ const v = Math.abs(DRIVE.v), gears = [0, 6, 12, 18, 25, 40]; let gi = 0; while (v > gears[gi + 1]) gi++; const rpm = gi === 0 ? v / 6 : (v - gears[gi]) / (gears[gi + 1] - gears[gi]);
    const f = 32 + rpm * 70 + gi * 6 + DRIVE.gas * 8; SND.eng1.frequency.setTargetAtTime(f, T, 0.05); SND.eng2.frequency.setTargetAtTime(f / 2, T, 0.05);
    SND.engF.frequency.setTargetAtTime(250 + DRIVE.gas * 900 + rpm * 300, T, 0.08); SND.engG.gain.setTargetAtTime(G.paused ? 0 : 0.07 + DRIVE.gas * 0.07, T, 0.1); }
  // musikk
  const inCasino = (G.inside === 'casino' || (G.inside === 'home' && typeof HOME !== 'undefined' && HOME.vinyl)) && playing, M = typeof MISSIONS !== 'undefined' && MISSIONS[STORY.idx], S = M && M.steps[STORY.step];
  const tense = playing && !G.inside && S && ['tail', 'chase', 'stealth', 'escort', 'search', 'photo'].includes(S.type);
  SND.jazzG.gain.setTargetAtTime(inCasino ? 1.4 : 0, T, inCasino ? 0.6 : 0.4); SND.tenseG.gain.setTargetAtTime(tense ? 0.7 : 0, T, tense ? 1.2 : 1.5);
  const J = SND.jazz, spb = 60 / 138; if (inCasino){ if (J.next < T) J.next = T + 0.05; while (J.next < T + 0.25){ jazzBeat(J.next, J.beat++, spb); J.next += spb; } }
  const N = SND.tense, s8 = 60 / 104 / 2; if (tense){ if (N.next < T) N.next = T + 0.05; while (N.next < T + 0.25){ tenseStep(N.next, N.n++, s8); N.next += s8; } } else N.n = 0;
}
requestAnimationFrame(sndTick);
addEventListener('DOMContentLoaded', () => {
  for (const b of document.querySelectorAll('[data-snd]')) b.onclick = () => { sndInit(); sndSet(b.dataset.snd === 'on'); };
  const _sync = UI.sync; UI.sync = () => { _sync && _sync(); for (const b of document.querySelectorAll('[data-snd]')) b.classList.toggle('on', (b.dataset.snd === 'on') === SND.on); };
});
