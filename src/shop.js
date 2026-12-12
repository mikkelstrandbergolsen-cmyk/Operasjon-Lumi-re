'use strict';
/* ====================== butikker (OPPDRAG_RUNDE3 del 5) ======================
   Dører på butikkbygg (fra OSM-butikker og butikkfronter i Markens og Dronningens gate), parodinavn på skilt over døra,
   åpningstider, interiør som bygges når du går inn og frigis når du går ut, ekspeditør bak disken og kjøpsmeny.
   Kjøp havner i telefonens inventar (PHONE.inv) og lagres i lk-fri-save (feltet ph). */
const SHOPS = { list: [], cur: null, zoom: false };
const SHOP_T = {
  clothes:  { n: 'Klær', names: ['Kappe & Kjole', 'Markens Mote', 'Sørlandsk Snitt', 'Herre & Hatt', 'Tweed & Tråd', 'Friluft Sør'], open: [10, 19], floor: '#c9c2b4', wall: '#efe9df', acc: '#2f3a44' },
  grocery:  { n: 'Dagligvare', names: ['Matkroken', 'Kvikk-Mat', 'Sør-Handel', 'Dagligvare Lumière'], open: [7, 23], floor: '#d8d8d2', wall: '#f2f2ee', acc: '#2f6a3a' },
  kiosk:    { n: 'Kiosk', names: ['Natt & Dag Kiosk', 'Hjørnekiosken', 'Sør-Kiosk', 'Suvenir Sør'], open: [0, 24], floor: '#cfcac0', wall: '#f0ebe0', acc: '#b3262e' },
  cafe:     { n: 'Kafé', names: ['Bakst & Bønne', 'Kafé Fyrlykta', 'Brygga Bakeri', 'Kaffekroken', 'Café Vestergap', 'Grillbaren', 'Pølse & Pita'], open: [7, 20], floor: '#a8835a', wall: '#efe4d2', acc: '#5a3e2a' },
  pharmacy: { n: 'Apotek', names: ['Sør-Apotek', 'Apoteket Ugla'], open: [9, 20], floor: '#e4e8e8', wall: '#f6f8f8', acc: '#2a7a5a' },
  hair:     { n: 'Frisør', names: ['Saks & Skjegg', 'Frisør Krøll', 'Barber Bølge'], open: [9, 18], floor: '#2a2a2c', wall: '#e8e2d8', acc: '#c9a45c' },
  books:    { n: 'Bokhandel', names: ['Bok & Blekk', 'Kvadraturen Bokhandel'], open: [10, 19], floor: '#8a6a48', wall: '#eee4d0', acc: '#7a2f2f' },
  electro:  { n: 'Elektronikk', names: ['Sør-Elektro', 'Kabel & Kontakt'], open: [10, 20], floor: '#bfc4c8', wall: '#f2f4f5', acc: '#1f3f5a' },
  q:        { n: 'Spesialutstyr', names: ['Q-verkstedet'], open: [10, 22], floor: '#3a3a3a', wall: '#2a2c30', acc: '#c9a45c' },
  florist:  { n: 'Blomster', names: ['Blomsterbua', 'Rose & Rips'], open: [9, 18], floor: '#b8a890', wall: '#f1efe6', acc: '#3f6a3a' },
  car:      { n: 'Bilforhandler', names: ['Sør-Bil'], open: [9, 17], floor: '#d0d2d4', wall: '#f4f5f6', acc: '#1c1d20' },
  estate:   { n: 'Eiendomsmegler', names: ['Sørlandsmegleren', 'Megler Kvadrat'], open: [9, 17], floor: '#b9b2a6', wall: '#f3f1ec', acc: '#14284a' },
};
const OSM2SHOP = { clothes: 'clothes', outdoor: 'clothes', supermarket: 'grocery', convenience: 'kiosk', kiosk: 'kiosk', gift: 'kiosk', bakery: 'cafe', cafe: 'cafe', coffee: 'cafe', fast_food: 'cafe',
  pharmacy: 'pharmacy', hairdresser: 'hair', books: 'books', mobile_phone: 'electro', florist: 'florist', estate_agent: 'estate' };
/* varer: type food (stamina), outfit, gear (utstyr), clue (ledetråd), eat (spises på stedet), service (frisør), car */
const WARES = {
  grocery: [['brod', 'Brød', 'Grovbrød, nybakt.', 35, { type: 'food', v: 0.4 }], ['brunost', 'Brunost', 'Søt og seig.', 89, { type: 'food', v: 0.35 }], ['eple', 'Eple', 'Norsk, sprøtt.', 12, { type: 'food', v: 0.2 }],
    ['brus', 'Brusland', 'Brus med appelsinsmak.', 25, { type: 'food', drink: true, v: 0.25 }], ['kaffe', 'Kaffe', 'Sterk. Holder deg våken.', 49, { type: 'food', drink: true, v: 0.3, awake: 4 }], ['middag', 'Ferdigmiddag', 'Fiskegrateng. Mett lenge.', 79, { type: 'food', v: 0.8 }]],
  kiosk: [['polse', 'Pølse i brød', 'Med sennep og løk.', 45, { type: 'food', v: 0.5 }], ['sjoko', 'Sjokolade', 'Melkesjokolade.', 22, { type: 'food', v: 0.25 }], ['brus', 'Brusland', 'Brus med appelsinsmak.', 29, { type: 'food', drink: true, v: 0.25 }],
    ['kaffe', 'Kaffe å gå', 'Holder deg våken.', 35, { type: 'food', drink: true, v: 0.2, awake: 3 }], ['avis', 'Sør-Posten', 'Dagens avis. Les den i telefonen.', 30, { type: 'paper' }]],
  cafe: [['e-kaffe', 'Kaffe her', 'Sett deg og drikk. 15 minutter.', 42, { type: 'eat', v: 0.3, awake: 4 }], ['e-bolle', 'Skolebolle', 'Sett deg og spis.', 39, { type: 'eat', v: 0.45 }],
    ['e-reke', 'Rekesmørbrød', 'Sett deg og spis et ordentlig måltid.', 145, { type: 'eat', v: 1, awake: 1 }], ['kake', 'Sitronkake å ta med', 'Til senere.', 55, { type: 'food', v: 0.4 }]],
  pharmacy: [['vitamin', 'Vitaminer', 'Full stamina med én gang.', 129, { type: 'food', v: 1 }], ['hodepine', 'Hodepinetabletter', 'Tar bort trøttheten en stund.', 69, { type: 'food', v: 0.1, awake: 8 }], ['plaster', 'Plaster', 'For gnagsår etter lange dager.', 39, { type: 'food', v: 0.2 }]],
  clothes: [['o-marine', 'Marinedress', 'Mørkeblå, smal snitt.', 1990, { type: 'outfit', top: '#1f2a44', bot: '#1b1f2a' }], ['o-sommer', 'Lys sommerdress', 'Lin, perfekt på brygga.', 1790, { type: 'outfit', top: '#d8d0bc', bot: '#c9c0aa', tieC: '#3d5a6e' }],
    ['o-smoking', 'Smoking', 'For arkivet.', 2990, { type: 'outfit', top: '#111111', bot: '#111111', tieC: '#050505' }], ['o-tweed', 'Tweedjakke', 'Brun tweed og mørke bukser.', 1490, { type: 'outfit', top: '#6a5a44', bot: '#3a3530' }],
    ['o-skinn', 'Skinnjakke', 'Svart skinn. Mindre spion, mer rocker.', 1690, { type: 'outfit', top: '#2a2420', bot: '#20222a', tie: false }], ['o-regn', 'Regnjakke', 'Gul. Du blir lagt merke til.', 990, { type: 'outfit', top: '#c9a24a', bot: '#2e3138', tie: false }]],
  hair: [['s-barber', 'Barbering', 'Glattbarbert.', 349, { type: 'service', look: { beard: false } }], ['s-skjegg', 'Skjeggstell', 'Kort, velstelt skjegg.', 249, { type: 'service', look: { beard: true } }],
    ['s-hatt1', 'Ny hatt: grå', 'Klassisk filthatt.', 499, { type: 'service', look: { hat: true, hatC: '#3a3a3c' } }], ['s-hatt2', 'Ny hatt: brun', 'Brun filthatt.', 499, { type: 'service', look: { hat: true, hatC: '#5a4030' } }],
    ['s-hatt3', 'Ny hatt: lys', 'Lys sommerhatt.', 549, { type: 'service', look: { hat: true, hatC: '#d8cfb8' } }]],
  books: [['c-historie', 'Byens historie', 'En gammel bok. Noen har skrevet i margen.', 249, { type: 'clue', clue: ['Notat i margen', '«L. – fyret – tre korte, én lang.» Skrevet med blekk, nylig.'] }],
    ['c-sjokart', 'Sjøkart over Vestergapet', 'Et brukt kart med blyantstreker.', 390, { type: 'clue', clue: ['Sjøkartet', 'Noen har markert en ankringsplass i le bak Odderøya og skrevet «02:00».'] }],
    ['krim', 'Krimroman', 'Spenning til sengekanten.', 179, { type: 'food', v: 0, awake: -2 }]],
  electro: [['telelinse', 'Telelinse til telefonen', 'Fotojobber kan tas på nesten dobbel avstand.', 1490, { type: 'gear' }], ['powerbank', 'Powerbank', 'Telefonen går aldri tom.', 299, { type: 'gear' }]],
  q: [['kikkert', 'Kikkert', 'Hold Z (eller Bruk i telefonen) for å zoome inn.', 1200, { type: 'gear', use: true }], ['sporing', 'Sporingsbrikke', 'Når du skygger noen, kan du holde større avstand.', 1500, { type: 'gear' }],
    ['dirk', 'Dirk', 'Åpner enkle låser. Q sier at den kommer til nytte.', 900, { type: 'gear' }], ['telelinse', 'Telelinse', 'Fotojobber kan tas på nesten dobbel avstand.', 1490, { type: 'gear' }]],
  florist: [['blomster', 'Rosebukett', 'Røde roser. En god gave.', 299, { type: 'gear' }], ['tulipan', 'Tulipaner', 'Gule tulipaner.', 199, { type: 'gear' }]],
  car: [['car-hatch', 'Liten bykjører', 'Grå, kvikk og lett å parkere. Står utenfor hjemmet ditt.', 45000, { type: 'car', car: 'hatch', col: '#7a8088' }],
    ['car-sedan', 'Sedan', 'Mørkeblå og stillegående. Står utenfor hjemmet ditt.', 89000, { type: 'car', car: 'sedan', col: '#14284a' }], ['car-van', 'Varebil', 'Hvit. Plass til alt. Står utenfor hjemmet ditt.', 69000, { type: 'car', car: 'van', col: '#f2f2f0' }]],
  estate: [],
};
const has = id => PHONE.inv.some(i => i.id === id);
function shopOpen(s){ const [a, b] = SHOP_T[s.t].open; return a === 0 && b === 24 || (G.hour >= a && G.hour < b); }

/* ---------- plassering ---------- */
function distSeg(px, pz, a, b){ const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2)); return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t); }
function doorOn(rec, px, pz){
  const r = rec.r; let best = null;
  for (let i = 0; i < r.length; i++){ const a = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 3.2) continue;
    const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, nx = uz, nz = -ux;
    let t = (px - a[0]) * ux + (pz - a[1]) * uz; t = Math.max(1.4, Math.min(L - 1.4, t)); const wx = a[0] + ux * t, wz = a[1] + uz * t, ox = wx + nx * 1.3, oz = wz + nz * 1.3;
    if (!walkable(ox, oz, 0.35) || onCarriage(ox, oz, 0.1)) continue; const sc = Math.hypot(px - wx, pz - wz);
    if (!best || sc < best.sc) best = { x: ox, z: oz, wx, wz, nx, nz, ux, uz, sc }; }
  return best;
}
function pickShops(){
  const used = [], out = [], cnt = {}, ok = d => d && !used.some(u => Math.hypot(u.wx - d.wx, u.wz - d.wz) < 7) && !(HOME.door && Math.hypot(HOME.door.x - d.x, HOME.door.z - d.z) < 8) && !(CAS.door && Math.hypot(CAS.door.x - d.x, CAS.door.z - d.z) < 12);
  const add = (t, rec, d) => { const T = SHOP_T[t], i = cnt[t] = (cnt[t] || 0) + 1; used.push(d); out.push({ t, rec, door: d, name: T.names[(i - 1) % T.names.length], seed: out.length * 7919 + 13 }); };
  for (const p of C.poi){ const t = OSM2SHOP[p.k]; if (!t || out.length >= 52) continue; let rec = insideBld(p.x, p.z, 1.5); if (!rec){ for (const r of nearBld(p.x, p.z)){ const d = Math.hypot((r.bb[0] + r.bb[2]) / 2 - p.x, (r.bb[1] + r.bb[3]) / 2 - p.z); if (d < 25 && (!rec || d < rec.__d)){ rec = r; r.__d = d; } } }
    if (!rec || rec.b.pt || holyT(rec.b.t)) continue; const d = doorOn(rec, p.x, p.z); if (ok(d)) add(t, rec, d); }
  /* butikkfronter langs handlegatene uten OSM-butikk */
  const streets = C.roads.filter(r => r.n && /^(Markens gate|Dronningens gate|Rådhusgata|Kirkegata|Gyldenløves gate|Skippergata)$/.test(r.n));
  const fill = ['clothes', 'kiosk', 'books', 'electro', 'florist', 'cafe', 'clothes', 'hair', 'grocery', 'cafe', 'clothes', 'electro'];
  let fi = 0;
  for (const r of streets){ for (let i = 1; i < r.p.length && out.length < 60; i++){ const a = r.p[i - 1], b = r.p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let s = 6; s < L && out.length < 60; s += 28){ const x = a[0] + (b[0] - a[0]) * s / L, z = a[1] + (b[1] - a[1]) * s / L, nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L;
        for (const sd of [1, -1]){ const px = x + nx * sd * (r.w / 2 + 4), pz = z + nz * sd * (r.w / 2 + 4), rec = insideBld(px, pz, 0.5); if (!rec || rec.b.pt || rec.b.h < 7 || holyT(rec.b.t)) continue;
          const d = doorOn(rec, x, z); if (d && distSeg(d.wx, d.wz, a, b) < r.w / 2 + 6 && ok(d)){ add(fill[fi++ % fill.length], rec, d); break; } } } } }
  /* spesialbutikker: Q-verkstedet i en bakgate, bilforhandleren ved en bred hovedvei */
  const spec = (t, tx, tz) => { let best = null; for (const rec of W.bld){ const b = rec.b; if (b.pt || holyT(b.t) || b.h < 6 || b.h > 20) continue; const cx = (rec.bb[0] + rec.bb[2]) / 2, cz = (rec.bb[1] + rec.bb[3]) / 2, dd = Math.hypot(cx - tx, cz - tz); if (dd > 260 || (best && dd > best.dd)) continue; const d = doorOn(rec, cx, cz); if (ok(d)) best = { rec, d, dd }; } if (best) add(t, best.rec, best.d); };
  if (REGION === 'by'){ spec('q', 60, 150); spec('car', -330, 60); if (!out.some(s => s.t === 'florist')) spec('florist', -60, 80); if (!out.some(s => s.t === 'estate')) spec('estate', -120, 40); }
  SHOPS.list = out.slice(0, 64);
}

/* ---------- dører og skilt (to sammenslåtte masker) ---------- */
function shopSigns(){
  const N = SHOPS.list.length; if (!N) return;
  const c = cnv(1024, 1024), g = c.getContext('2d');
  SHOPS.list.forEach((s, i) => { const T = SHOP_T[s.t], x = (i % 4) * 256, y = Math.floor(i / 4) * 64; g.fillStyle = T.acc; g.fillRect(x, y, 256, 64); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.strokeRect(x + 4, y + 4, 248, 56);
    g.fillStyle = s.t === 'q' ? '#c9a45c' : '#f6f1e6'; let fs = 30; g.font = `bold ${fs}px Georgia, serif`; while (g.measureText(s.name).width > 228 && fs > 14){ fs -= 2; g.font = `bold ${fs}px Georgia, serif`; }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.name, x + 128, y + 34); });
  const P = [], U = [], CO = [], P2 = [], C2 = [];
  const quad = (arr, s, u0, u1, y0, y1, off, uv, col) => { const d = s.door, ax = d.wx + d.ux * u0 + d.nx * off, az = d.wz + d.uz * u0 + d.nz * off, bx = d.wx + d.ux * u1 + d.nx * off, bz = d.wz + d.uz * u1 + d.nz * off;
    /* framsiden peker langs normalen ut fra veggen */
    arr.push(bx, GROUND + y0, bz, ax, GROUND + y0, az, ax, GROUND + y1, az, bx, GROUND + y0, bz, ax, GROUND + y1, az, bx, GROUND + y1, bz);
    if (uv) U.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[1], uv[2], uv[3], uv[0], uv[3]); if (col) for (let k = 0; k < 6; k++) col.push(...col.c); };
  SHOPS.list.forEach((s, i) => { const u0 = (i % 4) / 4, v0 = 1 - Math.floor(i / 4) / 16; quad(P, s, -1.35, 1.35, 2.55, 3.1, 0.09, [u0 + 0.002, v0 - 1 / 16 + 0.002, u0 + 0.248, v0 - 0.002]);
    const dc = C2; dc.c = [0.05, 0.06, 0.07]; quad(P2, s, -0.62, 0.62, 0.02, 2.3, 0.05, null, dc); const fc = C2; fc.c = new THREE.Color(SHOP_T[s.t].acc).toArray(); quad(P2, s, -0.72, -0.62, 0.02, 2.4, 0.06, null, fc); quad(P2, s, 0.62, 0.72, 0.02, 2.4, 0.06, null, fc); quad(P2, s, -0.72, 0.72, 2.3, 2.4, 0.06, null, fc); });
  const g1 = new THREE.BufferGeometry(); g1.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g1.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g1.computeVertexNormals();
  const t = tex(c); t.anisotropy = 4; SHOPS.signM = new THREE.MeshLambertMaterial({ map: t, emissiveMap: t, emissive: 0x000000, side: THREE.DoubleSide });
  const m1 = new THREE.Mesh(g1, SHOPS.signM); scene.add(m1);
  const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(C2.slice(0, P2.length), 3)); g2.computeVertexNormals();
  SHOPS.doorM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x444444, emissive: 0x000000, side: THREE.DoubleSide }); scene.add(new THREE.Mesh(g2, SHOPS.doorM));
}
{ const _st = setTime; setTime = function(h){ _st(h); if (SHOPS.signM){ const n = h < 6.5 || h > 19.5 ? 1 : h < 7.5 ? 7.5 - h : h > 18.5 ? h - 18.5 : 0; SHOPS.signM.emissive.setScalar(0.55 * n); SHOPS.doorM.emissive.setRGB(0.32 * n, 0.25 * n, 0.14 * n); } }; }

/* ---------- interiør ---------- */
function rnd(seed){ let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
function mergeBoxes(list){ /* list: [w,h,d,x,y,z,hex] -> én maske med fargede bokser */
  const P = [], N = [], Cc = [], c = new THREE.Color();
  for (const [w, h, d, x, y, z, col] of list){ const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y + h / 2, z); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(col); for (let i = 0; i < g.attributes.position.count; i++) Cc.push(c.r, c.g, c.b); g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); return g; }
function buildShop(s){
  const T = SHOP_T[s.t], R = rnd(s.seed), I = { door: s.door, boxes: [], label: s.name + ' – ' + SHOP_T[s.t].n.toLowerCase(), W: s.t === 'car' ? 13 : 8 + Math.floor(R() * 4), D: s.t === 'car' ? 10.5 : 6.5 + Math.floor(R() * 3), H: 3.3, camD: 2.2, camY: 1.9, shop: s };
  const S = new THREE.Scene(); I.scene = S; S.background = new THREE.Color(0x0b0d10); const Wd = I.W, D = I.D, H = I.H;
  S.add(new THREE.HemisphereLight(0xfff6ea, 0x6a5e50, 0.75)); for (const x of [-Wd / 4, Wd / 4]){ const l = new THREE.PointLight(0xfff0d8, 0.6, 12, 2); l.position.set(x, H - 0.4, 0); S.add(l); }
  const L = c => new THREE.MeshLambertMaterial({ color: lin(c) }), tint = (c, k) => '#' + new THREE.Color(c).offsetHSL((R() - 0.5) * 0.06, 0, (R() - 0.5) * k).getHexString();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(-Math.PI / 2), L(tint(T.floor, 0.08))); S.add(fl);
  const wm = L(tint(T.wall, 0.06)); for (const [w, x, z, ry] of [[Wd, 0, -D / 2, 0], [Wd, 0, D / 2, Math.PI], [D, -Wd / 2, 0, Math.PI / 2], [D, Wd / 2, 0, -Math.PI / 2]]){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wm); m.position.set(x, H / 2, z); m.rotation.y = ry; S.add(m); }
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(Wd, D).rotateX(Math.PI / 2), L('#f4f2ee')); ce.position.y = H; S.add(ce);
  const B = [], solid = (w, d, x, z) => I.boxes.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]), acc = T.acc;
  /* disk og ekspeditør */
  const cx = (R() - 0.5) * (Wd - 4), cz = -D / 2 + 1.5; B.push([2.4, 1.0, 0.6, cx, 0, cz, acc], [2.5, 0.05, 0.7, cx, 1.0, cz, '#d8d2c6'], [0.35, 0.25, 0.3, cx + 0.7, 1.05, cz, '#1c1c1e']); solid(2.4, 0.6, cx, cz);
  I.counter = { x: cx, z: cz + 0.9 }; I.clerkAt = { x: cx, z: cz - 0.65 };
  /* hyller langs veggene med varer */
  const goods = s.t === 'pharmacy' ? ['#ffffff', '#e8f0f0', '#2a7a5a', '#c8d8e0'] : s.t === 'books' ? ['#7a2f2f', '#2f4a6a', '#c9a24a', '#3f6a3a', '#e8e2d6'] : s.t === 'electro' || s.t === 'q' ? ['#1c1d20', '#3a3f46', '#9aa0a6', '#c9a45c'] : ['#c94a3a', '#e8c14a', '#3a7a4a', '#2a5a8a', '#f2efe8', '#8a4a8a'];
  const shelf = (x, z, w, rot) => { const sw = rot ? 0.45 : w, sd = rot ? w : 0.45; B.push([sw, 2.0, sd, x, 0, z, tint('#7a6a58', 0.1)]); solid(sw, sd, x, z);
    for (let k = 0; k < 4; k++){ const y = 0.25 + k * 0.45; let u = -w / 2 + 0.12; while (u < w / 2 - 0.15){ const bw = 0.1 + R() * 0.18, bh = 0.15 + R() * 0.22; if (R() < 0.88) B.push([rot ? 0.3 : bw, bh, rot ? bw : 0.3, rot ? x : x + u + bw / 2, y, rot ? z + u + bw / 2 : z, goods[Math.floor(R() * goods.length)]]); u += bw + 0.03; } } };
  if (s.t === 'clothes'){ for (let i = 0; i < 3; i++){ const x = -Wd / 2 + 2 + i * (Wd - 4) / 2, z = 0.6; B.push([1.6, 0.04, 0.04, x, 1.5, z, '#9a9a9a'], [0.04, 1.5, 0.04, x - 0.78, 0, z, '#9a9a9a'], [0.04, 1.5, 0.04, x + 0.78, 0, z, '#9a9a9a']); solid(1.6, 0.6, x, z);
      for (let k = 0; k < 8; k++) B.push([0.06, 0.8, 0.5, x - 0.7 + k * 0.2, 0.68, z, ['#1f2a44', '#d8d0bc', '#111111', '#6a5a44', '#2a2420', '#c9a24a'][Math.floor(R() * 6)]]); }
    shelf(-Wd / 2 + 0.3, -0.5, 3, true); B.push([0.05, 1.8, 0.6, Wd / 2 - 0.05, 0.2, 0.5, '#9ab0c0']); }
  else if (s.t === 'cafe'){ for (let i = 0; i < 4; i++){ const x = -Wd / 2 + 1.6 + (i % 2) * 2.6, z = -0.2 + Math.floor(i / 2) * 2.0; B.push([0.8, 0.04, 0.8, x, 0.74, z, '#d8c8a8'], [0.08, 0.74, 0.08, x, 0, z, '#2a2a2a']); solid(0.8, 0.8, x, z);
      for (const dz of [-0.6, 0.6]) B.push([0.4, 0.04, 0.4, x, 0.45, z + dz, acc], [0.4, 0.45, 0.04, x, 0.47, z + dz * 1.3, acc], [0.05, 0.45, 0.05, x, 0, z + dz, '#2a2a2a']); }
    B.push([1.2, 0.5, 0.5, cx - 1.6, 1.0, cz, '#f2efe8']); I.seat = { x: -Wd / 2 + 1.6, z: 0.4 }; }
  else if (s.t === 'hair'){ for (let i = 0; i < 2; i++){ const x = -1.5 + i * 3; B.push([0.6, 0.5, 0.6, x, 0, -0.6, '#1c1c1e'], [0.6, 0.7, 0.1, x, 0.5, -0.88, '#1c1c1e'], [1.0, 1.3, 0.04, x, 0.9, -D / 2 + 0.03, '#b8c6ce']); solid(0.6, 0.6, x, -0.6); } }
  else if (s.t === 'car'){ const car = carModel('#8a1f22', 'sedan'); if (car.parent) car.parent.remove(car); car.position.set(2.2, 0.02, 0.2); car.rotation.y = 0.9; S.add(car); I.boxes.push([0, -2.2, 4.4, 2.6]); I.car = car; }
  else if (s.t === 'estate'){ for (let i = 0; i < 4; i++){ const x = -Wd / 2 + 1.4 + i * 1.8; B.push([1.2, 0.9, 0.03, x, 1.1, -D / 2 + 0.03, ['#c9d6de', '#e8d6b8', '#b8c8a8', '#d8c0b0'][i]]); } B.push([1.4, 0.74, 0.8, 0, 0, 0.4, '#5a3e2a']); solid(1.4, 0.8, 0, 0.4); }
  else if (s.t === 'q'){ B.push([3, 0.9, 0.8, 0, 0, 0.4, '#1c1d20'], [0.5, 0.12, 0.3, -0.8, 0.9, 0.4, '#c9a45c'], [0.2, 0.2, 0.5, 0.3, 0.9, 0.4, '#3a3f46'], [0.6, 0.05, 0.4, 1.0, 0.9, 0.4, '#9aa0a6']); solid(3, 0.8, 0, 0.4); for (const x of [-Wd / 2 + 0.3, Wd / 2 - 0.3]) shelf(x, 0, D - 3, true); }
  if (s.t !== 'q' && s.t !== 'car' && s.t !== 'estate'){ shelf(Wd / 2 - 0.3, -0.2, D - 3.2, true); if (s.t !== 'clothes' && s.t !== 'cafe' && s.t !== 'hair'){ shelf(-Wd / 2 + 0.3, -0.2, D - 3.2, true); shelf(-0.3, 1.0, Math.min(4, Wd - 4), false); } }
  /* vindu mot gata ved døra og dør */
  B.push([1.1, 2.2, 0.06, 0, 0, D / 2 - 0.04, '#1a2430'], [Wd * 0.3, 1.6, 0.04, -Wd * 0.28, 0.6, D / 2 - 0.03, '#8aa4b8'], [Wd * 0.3, 1.6, 0.04, Wd * 0.28, 0.6, D / 2 - 0.03, '#8aa4b8']);
  const merged = new THREE.Mesh(mergeBoxes(B), new THREE.MeshLambertMaterial({ vertexColors: true })); S.add(merged);
  I.exitAt = { x: 0, z: D / 2 - 0.8 };
  /* ekspeditør */
  if (AV.ready){ const k = R() < 0.5 ? 'm' : 'f', av = new Avatar(k, { top: acc, bot: '#1a1a1a', hat: false, beard: R() < 0.3 }); if (av.g.parent) av.g.parent.remove(av.g); S.add(av.g); I.clerk = av; }
  I.update = dt => shopUpdate(I, dt);
  return I;
}
function shopDispose(I){ if (!I || !I.scene) return; if (I.clerk) I.clerk.dispose(); I.scene.traverse(o => { if (o.isMesh){ o.geometry.dispose(); for (const m of [].concat(o.material)){ if (m.map && m.map !== SHOPS.signM.map) m.map.dispose(); m.dispose(); } } }); I.scene = null; }
function shopEnter(s){ if (INTS.shop) shopDispose(INTS.shop); const I = buildShop(s); INTS.shop = I; SHOPS.cur = s; enterInterior('shop'); }
{ const _ex = exitInterior; exitInterior = function(silent){ const k = G.inside; _ex(silent); if (k === 'shop' && INTS.shop){ shopDispose(INTS.shop); delete INTS.shop; SHOPS.cur = null; } }; }
function shopUpdate(I, dt){
  if (I.clerk){ const a = Math.atan2(PL.x - I.clerkAt.x, PL.z - I.clerkAt.z); I.clerk.place(I.clerkAt.x, I.clerkAt.z, a, 0); I.clerk.g.position.y -= GROUND + 0.08; I.clerk.update(dt); }
  if (HL.open || UI.dlg) return;
  if (Math.hypot(PL.x - I.counter.x, PL.z - I.counter.z) < 1.3){ UI.hint(I.shop.t === 'estate' ? 'Snakk med megleren [E]' : I.shop.t === 'hair' ? 'Snakk med frisøren [E]' : 'Handle [E]'); if (IN.act){ IN.act = false; shopMenu(I.shop); } }
}
function shopDoorCheck(){
  if (G.inside || STORY.cine || DRIVE.on) return false; let best = null, bd = 1.5;
  for (const s of SHOPS.list){ const d = Math.hypot(PL.x - s.door.x, PL.z - s.door.z); if (d < bd){ bd = d; best = s; } }
  if (!best) return false;
  if (!shopOpen(best)){ const o = SHOP_T[best.t].open[0]; UI.hint(`${best.name}: stengt. Åpner kl. ${String(o).padStart(2, '0')}.`); return true; }
  UI.hint(`Gå inn: ${best.name} [E]`); if (IN.act){ IN.act = false; shopEnter(best); } return true;
}

/* ---------- kjøpsmeny ---------- */
function wareIcon(id, it){ const c = it.top || ({ food: '#c9a24a', eat: '#a8835a', gear: '#3a3f46', clue: '#7a2f2f', service: '#5a6e86', car: it.col, paper: '#e8e2d6' })[it.type] || '#888';
  return `<i class="shop-ic" style="background:${c}">${it.type === 'outfit' && it.bot ? `<u style="background:${it.bot}"></u>` : ''}</i>`; }
function shopMenu(s){
  if (s.t === 'estate'){ infoPanel(s.name, '<p>«Akkurat nå har vi ingen leiligheter som passer en mann i din bransje. Kom tilbake når du har gjort deg ferdig med den saken du holder på med.»</p><p class="pnl-note">Bedre leiligheter kommer senere i spillet.</p>'); return; }
  const list = WARES[s.t] || [];
  let h = `<p class="pnl-k">Du har ${STORY.money.toLocaleString('nb-NO')} kr</p><div class="shop-list">`;
  list.forEach(([id, n, d, pr, it], i) => { const owned = (it.type === 'gear' || it.type === 'outfit' || it.type === 'clue') && (has(id) || (it.type === 'outfit' && outfits().some(o => o.id === id))) || (it.type === 'car' && hx().car && hx().car.id === id);
    h += `<div class="shop-row">${wareIcon(id, it)}<div><b>${esc(n)}</b><span>${esc(d)}</span></div><em>${pr.toLocaleString('nb-NO')} kr</em><button class="pnl-row shop-buy${owned ? ' own' : ''}" data-i="${i}" ${owned || pr > STORY.money ? 'disabled' : ''}>${owned ? 'Har' : 'Kjøp'}</button></div>`; });
  HL.pick = i => { shopBuy(s, list[i]); shopMenu(s); };
  infoPanel(s.name, h + '</div>');
}
function shopBuy(s, w){
  const [id, n, d, pr, it] = w; if (STORY.money < pr){ UI.toast('Du har ikke nok penger.'); return; }
  STORY.money -= pr; PHONE.label = s.name + ': ' + n;
  if (it.type === 'eat'){ const f = document.getElementById('fade'); f.classList.add('on'); setTimeout(() => { G.hour = (G.hour + 0.25) % 24; setTime(G.hour); PL.stam = Math.min(1, PL.stam + it.v); hx().awake = Math.max(0, hx().awake - (it.awake || 0)); f.classList.remove('on'); UI.toast('Du satt en stund og spiste. Stamina fylt opp.'); }, 700); }
  else if (it.type === 'outfit'){ outfits().push({ id, n, top: it.top, bot: it.bot, tie: it.tie, tieC: it.tieC }); UI.toast(n + ' er hengt i garderoben hjemme.'); }
  else if (it.type === 'service'){ Object.assign(PL.look, it.look); if (PL.av) PL.av.look(PL.look); lookSave(); UI.toast('Ferdig. Ta en titt i et vindu.'); }
  else if (it.type === 'clue'){ (hx().clues || (hx().clues = [])).push({ n: it.clue[0], d: it.clue[1] }); PHONE.inv.push({ id, n, d, type: 'clue' }); UI.toast('Ny ledetråd på tavla hjemme: ' + it.clue[0]); }
  else if (it.type === 'car'){ hx().car = { id, type: it.car, col: it.col }; ownCarPlace(); UI.toast(n + ' er levert utenfor hjemmet ditt.'); }
  else if (it.type === 'paper'){ const ex = PHONE.inv.find(i => i.id === 'avis'); if (ex) ex.q = (ex.q || 1) + 1; else PHONE.inv.push({ id: 'avis', n, d, type: 'paper', use: true, q: 1 }); UI.toast('Avisen ligger i telefonen.'); }
  else { const ex = PHONE.inv.find(i => i.id === id); if (ex && it.type === 'food') ex.q = (ex.q || 1) + 1; else if (!ex) PHONE.inv.push(Object.assign({ id, n, d, q: 1, use: it.type === 'food' || !!it.use }, it)); UI.toast(n + ' er lagt i inventaret.'); }
  gearApply(); storySave();
}
/* utstyr: sporingsbrikke gir lengre snor når du skygger */
function gearApply(){ if (typeof MISSIONS === 'undefined') return; for (const M of MISSIONS) for (const S of M.steps) if (S.type === 'tail'){ if (S.max0 == null) S.max0 = S.max; S.max = has('sporing') ? Math.round(S.max0 * 1.4) : S.max0; } }
/* egen bil: står ved hjemmet og kan kjøres som de andre */
function ownCarPlace(){ const c = PHONE.extra && PHONE.extra.car; if (!c || !DRIVE.spots || !HOME.door) return; let sp = DRIVE.spots.find(p => p.own);
  if (!sp){ let best = null, bd = 1e9; for (const p of DRIVE.spots){ const d = Math.hypot(p.x - HOME.door.x, p.z - HOME.door.z); if (d < bd){ bd = d; best = p; } } sp = best; }
  if (!sp) return; if (sp.m && (sp.col !== c.col || sp.type !== c.type)){ disposeGroup(sp.m); sp.m = null; } sp.own = true; sp.col = c.col; sp.type = c.type; }
/* avisen: overskrifter som følger historien */
function readPaper(){ const n = newsNow(); infoPanel('Sør-Posten', `<p class="pnl-big">${esc(n[0])}</p><p>${esc(n[1])}</p><p class="pnl-note">Sør-Posten er en oppdiktet avis.</p>`); }
{ const _iu = itemUse; itemUse = function(it){ if (it.type === 'paper'){ readPaper(); return false; } if (it.id === 'kikkert'){ SHOPS.zoom = !SHOPS.zoom; UI.toast(SHOPS.zoom ? 'Kikkert: zoomet inn. Bruk igjen for å slå av.' : 'Kikkert av.'); return false; } return _iu(it); }; }
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-use]'); if (!b) return; const it = PHONE.inv.find(i => i.id === b.dataset.use); if (!it) return; const shown = itemUse(it); if (it.type === 'paper' || it.id === 'kikkert'){ if (PHONE.open) phoneToggle(false); } phoneRender(); });

/* ---------- hver ramme ---------- */
function shopTick(dt){
  if (!SHOPS.built && W.bld && HOME.door && typeof CAS !== 'undefined'){ SHOPS.built = true; try { pickShops(); shopSigns(); setTime(G.hour); } catch (e) { console.warn('[butikk]', e); } }
  if (DRIVE.spots && PHONE.extra && PHONE.extra.car && !DRIVE.spots.some(p => p.own)) ownCarPlace();
  const zoom = !G.inside && !DRIVE.on && has('kikkert') && (IN.keys.KeyZ || SHOPS.zoom), f = zoom ? 16 : SET.fov;
  if (!DRIVE.on && Math.abs(camera.fov - f) > 0.05){ camera.fov += (f - camera.fov) * Math.min(1, dt * 8); camera.updateProjectionMatrix(); }
  if (PL.av && zoom && camera.fov < 30) PL.av.g.visible = false;   // gjennom kikkerten ser du ikke deg selv (playerUpdate viser figuren igjen neste bilde)
}
{ const _sg4 = startGame; startGame = function(cont){ _sg4(cont); SHOPS.zoom = false; gearApply(); }; }
