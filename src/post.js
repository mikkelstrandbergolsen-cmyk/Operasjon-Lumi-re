'use strict';
/* ====================== lys og bildebehandling (GRAFIKK_RUNDE 3.1) ======================
   - Miljøkart (kubekart; PMREM kolliderer med Phong i r128) laget fra himmelen: vinduer (maske i fasadeteksturen), glassbygg, vann og billakk speiler himmelen.
     Lages på nytt når tiden på døgnet har endret seg nok. Middels og høy grafikk.
   - Høy grafikk: egen renderkjede med MSAA, bloom (sterk om natta) og en svak noir-fargegradering med vignett.
     Middels: tone mapping og vanlig kantutjevning fra maskinvaren (billigere enn FXAA på mobil). Lav: ingenting.
   - Kontaktskygger: myke mørke flekker under folk og biler. */
const POST = { env: null, envKey: '', composer: null, bloom: null, grade: null, rp: null };

function blobTex(){ if (POST.blobT) return POST.blobT; const c = cnv(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (POST.blobT = new THREE.CanvasTexture(c)); }
function blobMat(){ return POST.blobM || (POST.blobM = new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); }
function blobMesh(w, l){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), blobMat()); m.renderOrder = 30; m.userData.blob = true; return m; }

/* speiling: materialer med userData.env får miljøkartet */
function envify(obj, refl){ if (G.gfx === 'low') return obj; obj.traverse(o => { if (!o.isMesh) return; for (const m of Array.isArray(o.material) ? o.material : [o.material]){
    if (!m || m.userData.blob || !(m.isMeshPhongMaterial || m.isMeshLambertMaterial)) continue; if (m.isMeshPhongMaterial && m.shininess < 60) continue;
    m.userData.env = refl || (m.shininess >= 110 ? 0.5 : 0.28); m.envMap = POST.env; m.combine = THREE.MixOperation; m.reflectivity = m.userData.env; m.needsUpdate = true; } }); return obj; }
function envUpdate(force){
  if (G.gfx === 'low' || !renderer || !skyMesh) return; const key = (Math.round(G.hour * 2) / 2) + '|' + (G.night || 0).toFixed(1); if (!force && key === POST.envKey) return; POST.envKey = key;
  if (!POST.cube){ POST.cubeRT = new THREE.WebGLCubeRenderTarget(G.gfx === 'high' ? 256 : 128, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); POST.cube = new THREE.CubeCamera(1, 5000, POST.cubeRT); POST.env = POST.cubeRT.texture; POST.envScene = new THREE.Scene(); POST.sky = new THREE.Mesh(skyMesh.geometry, skyMesh.material); POST.envScene.add(POST.sky);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3a3d40 })); gnd.position.y = -40; noTerrain(gnd.material); POST.envScene.add(gnd); POST.gnd = gnd; }
  POST.gnd.material.color.setRGB(0.12, 0.12, 0.13).multiplyScalar(1 - (G.night || 0) * 0.8);
  const tm = renderer.toneMapping, lv = skyMesh.material.uniforms.lin.value; renderer.toneMapping = THREE.NoToneMapping; skyMesh.material.uniforms.lin.value = 1; POST.cube.update(renderer, POST.envScene); renderer.toneMapping = tm; skyMesh.material.uniforms.lin.value = lv;
  const set = m => { if (m && m.userData && m.userData.env !== undefined){ m.envMap = POST.env; } };
  scene.traverse(o => { if (o.isMesh) for (const m of Array.isArray(o.material) ? o.material : [o.material]) set(m); });
 }

/* fasadene: vindusmaske fra teksturen (blågrå, mørke piksler = glass) brukes som specularMap, så bare glasset speiler */
function facadeEnv(){
  if (G.gfx === 'low' || !W.bmats) return;
  for (const k in W.bmats){ const m = W.bmats[k]; if (!m.map || !m.map.image || !m.map.image.getContext || k === 'sign' || k === 'awn' || k === 'tile' || k === 'flat' || k === 'trim') continue;
    const src = m.map.image, c = cnv(src.width, src.height), g = c.getContext('2d'), d = src.getContext('2d').getImageData(0, 0, src.width, src.height), o = g.createImageData(src.width, src.height);
    for (let i = 0; i < d.data.length; i += 4){ const r = d.data[i], gg = d.data[i + 1], b = d.data[i + 2], L = 0.3 * r + 0.59 * gg + 0.11 * b, v = (b > r + 6 && L < 150) || (k === 'glass' && b >= r) ? 255 : 0; o.data[i] = o.data[i + 1] = o.data[i + 2] = v; o.data[i + 3] = 255; }
    g.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.copy(m.map.repeat);
    m.specularMap = t; m.userData.env = k === 'glass' ? 0.55 : k === 'shop' ? 0.4 : 0.32; m.envMap = POST.env; m.combine = THREE.MixOperation; m.reflectivity = m.userData.env; m.needsUpdate = true; }
  if (W.water){ W.water.userData.env = 0.22; W.water.envMap = POST.env; W.water.combine = THREE.MixOperation; W.water.reflectivity = 0.22; W.water.needsUpdate = true; }
}

/* noir-gradering: litt mindre metning, mer kontrast, kjølige skygger, varme høylys og vignett. Til slutt sRGB ut. */
const GradeShader = { uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, bloom: { value: 0 }, amt: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tBloom; uniform float bloom; uniform float amt; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); c.rgb += texture2D(tBloom, vUv).rgb * bloom; vec3 x = linearToOutputTexel(vec4(min(c.rgb, vec3(1.0)), 1.0)).rgb;
      float l = dot(x, vec3(0.2126, 0.7152, 0.0722)); vec3 g = mix(vec3(l), x, 0.95);
      g = mix(g, g * vec3(0.95, 0.99, 1.05), (1.0 - smoothstep(0.05, 0.5, l)) * 0.5); g = mix(g, g * vec3(1.03, 1.0, 0.96), smoothstep(0.6, 1.0, l) * 0.5);
      g = (g - 0.5) * 1.05 + 0.5; float v = smoothstep(0.95, 0.4, length(vUv - 0.5)); g *= mix(0.82, 1.0, v);
      gl_FragColor = vec4(mix(x, clamp(g, 0.0, 1.0), amt), 1.0); }` };

/* enkel bloom: lyse piksler -> halv oppløsning -> to runder gaussisk uskarphet (H+V). Resultatet legges til i graderingen. */
const BrightShader = { uniforms: { tDiffuse: { value: null }, thr: { value: 0.85 } }, vertexShader: GradeShader.vertexShader,
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float thr; varying vec2 vUv; void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(thr, thr + 0.15, l), 1.0); }' };
const BlurShader = { uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: GradeShader.vertexShader,
  fragmentShader: 'uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227; s += (texture2D(tDiffuse, vUv + dir * 1.385).rgb + texture2D(tDiffuse, vUv - dir * 1.385).rgb) * 0.316; s += (texture2D(tDiffuse, vUv + dir * 3.231).rgb + texture2D(tDiffuse, vUv - dir * 3.231).rgb) * 0.070; gl_FragColor = vec4(s, 1.0); }' };
class LumBloomPass extends THREE.Pass {
  constructor(w, h){ super(); this.needsSwap = false; const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
    this.a = new THREE.WebGLRenderTarget(1, 1, o); this.b = new THREE.WebGLRenderTarget(1, 1, o); this.setSize(w, h);
    this.bright = new THREE.ShaderMaterial(BrightShader); this.blur = new THREE.ShaderMaterial(BlurShader); this.q = new THREE.FullScreenQuad(null); this.thr = 0.85; }
  setSize(w, h){ this.w = Math.max(1, w >> 1); this.h = Math.max(1, h >> 1); this.a.setSize(this.w, this.h); this.b.setSize(this.w, this.h); }
  render(r, wb, rb){ const q = this.q; this.bright.uniforms.tDiffuse.value = rb.texture; this.bright.uniforms.thr.value = this.thr; q.material = this.bright; r.setRenderTarget(this.a); q.render(r);
    q.material = this.blur; const u = this.blur.uniforms;
    for (let i = 0; i < 2; i++){ const k = 1 + i * 1.5; u.tDiffuse.value = this.a.texture; u.dir.value.set(k / this.w, 0); r.setRenderTarget(this.b); q.render(r); u.tDiffuse.value = this.b.texture; u.dir.value.set(0, k / this.h); r.setRenderTarget(this.a); q.render(r); }
    if (POST.grade) POST.grade.uniforms.tBloom.value = this.a.texture; } }

function postInit(){
  facadeEnv(); envUpdate(true);
  if (G.gfx !== 'high' || !THREE.EffectComposer) return;
  const gl2 = renderer.capabilities.isWebGL2, sz = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = gl2 && THREE.WebGLMultisampleRenderTarget ? new THREE.WebGLMultisampleRenderTarget(sz.x, sz.y, { format: THREE.RGBAFormat }) : new THREE.WebGLRenderTarget(sz.x, sz.y, { format: THREE.RGBAFormat });
  const comp = new THREE.EffectComposer(renderer, rt); comp.setPixelRatio(1); comp.setSize(sz.x, sz.y);
  POST.rp = new THREE.RenderPass(scene, camera); comp.addPass(POST.rp);
  POST.bloom = new LumBloomPass(sz.x, sz.y); comp.addPass(POST.bloom);
  POST.grade = new THREE.ShaderPass(GradeShader); comp.addPass(POST.grade); POST.grade.uniforms.tBloom.value = POST.bloom.a.texture;
  POST.composer = comp; skyMesh.material.uniforms.lin.value = 1;   /* himmelen skriver rå farge; i renderkjeden må den være lineær */
  addEventListener('resize', () => { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); comp.setSize(s.x, s.y); POST.bloom.setSize(s.x, s.y); });
}
/* tegner et bilde: gjennom renderkjeden på høy grafikk, ellers rett */
function renderFrame(sc){
  if (!POST.composer || G.inside === 'home'){ renderer.info.autoReset = true; renderer.render(sc, camera); return; }
  const n = G.night || 0; POST.grade.uniforms.bloom.value = 0.15 + n * 0.85 + (G.inside === 'casino' ? 0.3 : 0); POST.bloom.thr = 0.86 - n * 0.3;
  POST.rp.scene = sc; POST.rp.camera = camera; renderer.info.autoReset = false; renderer.info.reset(); POST.composer.render(); }
{ const _st = setTime; setTime = function(h){ _st(h); envUpdate(false); }; }

/* kontaktskygger under folk og biler */
{ const _place = Avatar.prototype.place;
  Avatar.prototype.place = function(x, z, a, speed){ _place.call(this, x, z, a, speed); if (G.gfx === 'low') return;
    if (!this.blob){ this.blob = blobMesh(0.9, 0.9); this.g.add(this.blob); }
    const s = this.g.scale.y || 1; this.blob.position.y = (GROUND + 0.03 - this.g.position.y) / s; this.blob.rotation.y = 0; }; }
{ const _cm = carModel; carModel = function(...a){ const g = _cm(...a); envify(g); if (G.gfx !== 'low'){ const b = blobMesh(2.4, 5.0); b.position.y = -0.02; g.add(b); } return g; }; }
{ const _bm = busModel; busModel = function(...a){ const g = _bm(...a); envify(g); if (G.gfx !== 'low'){ const b = blobMesh(3.2, 12.5); b.position.y = 0.0; g.add(b); } return g; }; }

/* dynamisk oppløsning: senk pikselforholdet når bildene tar for lang tid (under ca. 45 fps), og hev det igjen når det er luft.
   Hjelper mest på retina-skjermer og iPhone, der GPU-en må fylle mange piksler (vann, himmel, etterbehandling). */
const DYN = { t: 0, n: 0, ok: 0, pr: 0, max: 0, min: 0, block: 99, bt: 0 };
function dynRes(dt){
  if (!renderer || lobbyOn || G.paused || document.hidden) { DYN.t = DYN.n = 0; return; }
  if (!DYN.max){ DYN.max = DYN.pr = renderer.getPixelRatio(); DYN.min = Math.max(0.7, Math.min(1, DYN.max) * 0.75); }
  DYN.bt -= dt; if (DYN.bt <= 0) DYN.block = 99;
  DYN.t += Math.min(dt, 0.1); DYN.n++; if (DYN.t < 1.5) return;
  const avg = DYN.t / DYN.n; DYN.t = DYN.n = 0; let pr = DYN.pr;
  if (avg > 1 / 45 && pr > DYN.min){ DYN.block = pr; DYN.bt = 30; pr = Math.max(DYN.min, pr - 0.25); DYN.ok = 0; }   // nivået som var for tungt, sperres i 30 s
  else if (avg < 1 / 57 && pr < DYN.max && pr + 0.25 < DYN.block){ if (++DYN.ok >= 3){ pr = Math.min(DYN.max, pr + 0.25); DYN.ok = 0; } }
  else DYN.ok = 0;
  if (pr !== DYN.pr){ DYN.pr = pr; renderer.setPixelRatio(pr); dispatchEvent(new Event('resize')); }   // resize-lytterne setter størrelse på lerret og renderkjede
}
