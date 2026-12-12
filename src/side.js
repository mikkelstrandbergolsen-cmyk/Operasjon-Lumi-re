'use strict';
/* ====================== SIDEOPPDRAG (LORE_OG_OPPDRAG del 7) ======================
   12 korte oppdrag, hvert gitt av én informant når tilliten er minst 2 (★★).
   De kjører på samme motor som hovedoppdragene: curM() i story.js peker på sideoppdraget mens det pågår.
   Hovedoppdraget står på vent (steg, mål og figurer beholdes) og fortsetter der det slapp.
   Nye stegtyper her: choice (valg med følger), when (vent til et klokkeslett), nextday (kom tilbake en annen dag),
   drive (sett deg i en bil), cargo (kjør til et sted, gjerne på tid), need (skaff en ting), look (sikt med kikkert eller blikk).
   Steg kan ha if: 'flagg' eller not: 'flagg' for å bare kjøres etter et bestemt valg.
   Lagring: hx().side = { done: [ids] } i lk-save (nytt felt, gamle lagringer virker som før). Et sideoppdrag som er i gang, lagres ikke:
   lastes spillet på nytt, kan det startes igjen fra informanten. Alle personer, firmaer og hendelser her er oppdiktet. */
const SQS = { };
function sqx(){ const x = hx(); if (!x.side) x.side = { done: [] }; return x.side; }
const inf = id => INFS.find(I => I.id === id);
const infAt = id => { const I = inf(id); return I && (I.p || (I.p = I.at())); };
/* et punkt i sjøen et stykke ut fra p (for fyrlys og yachten) */
function seaPoint(p, dist){   // fritt vann med fri sikt fra p (terrenget mellom må ligge lavere enn øyehøyden)
  const eye = groundY(p.x, p.z) + 1.6; let fall = null;
  for (let a = 0; a < 48; a++){ const ang = a / 48 * 6.283, sx = Math.sin(ang), sz = Math.cos(ang), x = p.x + sx * dist, z = p.z + sz * dist; if (onLand(x, z)) continue;
    let ok = true; for (let t = 3; t < dist; t += 4){ const qx = p.x + sx * t, qz = p.z + sz * t, h = eye + (GROUND + 3 - eye) * (t / dist) - 1; if (groundY(qx, qz) > h || insideBld(qx, qz)){ ok = false; break; } }
    if (ok) return { x, z }; if (!fall) fall = { x, z }; }
  return fall || { x: p.x, z: p.z + dist }; }

const SQ = [
  { id: 's1', giver: 'kjell', title: 'Kioskens gjeld', sub: 'Markens', reward: 1500,
    pitch: 'Kjell skylder penger til feil folk. Han ser seg over skuldra hele tida.',
    spawn: [{ id: 's1_inn', name: 'Innkreveren', k: 'm', look: { top: '#2b2b2b', bot: '#1d1d1d', jacket: true, hat: true, hatC: '#1a1a1a', height: 1.86, wide: 1 }, at: () => spotNear(-560, -150) }],
    steps: [
      { type: 'cut', lines: [['Kjell «Kiosken»', 'Jeg lånte tre tusen av Brødrene Bie i vinter. Nå vil de ha seks.'], ['Kjell «Kiosken»', 'Han som krever inn, står nede i Markens hver ettermiddag. Kan du snakke med ham? Jeg tør ikke.']] },
      { type: 'goto', at: () => spotNear(-560, -150), r: 25, text: 'Finn innkreveren nede i Markens' },
      { type: 'talk', who: 's1_inn', text: 'Snakk med innkreveren', lines: [['Innkreveren', 'Kioskmannen sender en venn. Søtt.'], ['Innkreveren', 'Seks tusen, eller så blir det ikke flere aviser i den kiosken.']] },
      { type: 'choice', q: 'Hva gjør du?', opts: [{ t: 'Betal 3 000 kr nå og si at resten er renter han ikke får', flag: 'pay', cost: 3000 }, { t: 'Si at politiet kjenner til lånet', flag: 'bluff' }] },
      { type: 'cut', if: 'pay', lines: [['Innkreveren', '…Greit. Halve er bedre enn ingenting. Si til Kjell at vi er skuls.']] },
      { type: 'cut', if: 'bluff', lines: [['Innkreveren', 'Politiet? Hah.'], ['', 'Han ser seg rundt likevel. Så går han, raskere enn han kom.'], ['Innkreveren', 'Vi snakkes, kioskmann.']] },
      { type: 'goto', at: () => infAt('kjell'), r: 4, text: 'Gå tilbake til Kjell' },
      { type: 'cut', lines: [['Kjell «Kiosken»', 'Er han borte? Sånn helt?'], ['Kjell «Kiosken»', 'Her. Og et tips gratis: Brødrene Bie låner penger til folk som skal på kasinoet. Alltid samme kveld.']] }] },

  { id: 's2', giver: 'elev', title: 'Den stjålne sykkelen', sub: 'Gravane', reward: 1000,
    pitch: 'Sykkelen hennes ble stjålet ved Gravane. Hun sier det sitter noe rart loddet fast på den.',
    spawn: [{ id: 's2_tyv', name: 'Gutt med hettegenser', k: 'm', look: { top: '#3a3f46', bot: '#22252a', sleeve: 1, height: 1.7 }, at: () => spotNear(40, 520) }],
    steps: [
      { type: 'cut', lines: [['Elev fra Kvadraturen', 'Noen tok sykkelen min ved Gravane. Den blå, med en messingplate loddet på styret.'], ['Elev fra Kvadraturen', 'Platen fant jeg i en mur. Den har et fyrtårn på seg. Jeg vil ha den tilbake.']] },
      { type: 'search', at: () => spotNear(-50, 490), r: 30, text: 'Let etter spor ved Gravane' },
      { type: 'cut', lines: [['', 'En avbitt sykkellås. Ferske spor mot Gravaneparken.']] },
      { type: 'goto', at: () => spotNear(30, 500), r: 18, text: 'Følg sporene mot Gravaneparken' },
      { type: 'chase', who: 's2_tyv', to: () => spotNear(300, 420), time: 35, text: 'Ta igjen tyven!', fail: 'Tyven slapp unna. Prøv igjen.' },
      { type: 'cut', lines: [['Gutt med hettegenser', 'Ok, ok! Den står bak parken. Jeg ville bare ha den platen. En mann på Fiskebrygga betaler for sånne.'], ['', 'Du skrur løs messingplaten. Fyrtårnet med tre stråler.']] },
      { type: 'goto', at: () => infAt('elev'), r: 4, text: 'Gi sykkelen tilbake' },
      { type: 'cut', lines: [['Elev fra Kvadraturen', 'Takk! Platen kan du beholde. Det sto noe på baksiden: «Gravane, der vannet gikk».']] }],
    after: () => sideMark('gravane') },

  { id: 's3', giver: 'fisker2', title: 'Turisten som ble borte', sub: 'Fiskebrygga', reward: 1800,
    pitch: 'En turist har ikke kommet tilbake til båten sin. Han tok bilder på brygga om natta.',
    spawn: [{ id: 's3_tur', name: 'Turisten', k: 'm', look: { top: '#c9772f', bot: '#5a6470', sleeve: 0, hat: true, hatC: '#d8cfa6', height: 1.8 }, at: () => spotNear(53, 1060) }],
    steps: [
      { type: 'cut', lines: [['Kona på Fiskebrygga', 'En turist leide båtplass hos oss. I natt sto han her med kamera da en båt la til uten lys.'], ['Kona på Fiskebrygga', 'I dag er han borte. Båten hans ligger her ennå.']] },
      { type: 'search', at: () => P.fisk, r: 35, text: 'Let etter kameraet hans på brygga' },
      { type: 'cut', lines: [['', 'Siste bilde: to menn i grå frakker bærer en kasse fra en båt uten navn. Klokka i hjørnet viser 02:14.'], ['', 'Bak på kameraet: en lapp med «Kanalbyen» skrevet i hast.']] },
      { type: 'goto', at: () => P.kanal, r: 30, text: 'Let etter turisten i Kanalbyen' },
      { type: 'talk', who: 's3_tur', text: 'Snakk med turisten', lines: [['Turisten', 'Du har kameraet mitt? Gudskjelov. De fulgte etter meg hele natta.'], ['Turisten', 'Jeg tør ikke gå alene. Kan du følge meg til gjestehavna?']] },
      { type: 'escort', who: 's3_tur', to: () => P.gjest, text: 'Følg turisten til gjestehavna', lag: 'Turisten ble hengende etter. Vent på ham!', fail: 'Du mistet turisten.' },
      { type: 'cut', lines: [['Turisten', 'Jeg seiler i morgen tidlig. Behold bildet. Du ser ut som en som trenger det mer enn meg.']] }] },

  { id: 's4', giver: 'frisor', title: 'Musikalen', sub: 'Kilden', reward: 1600,
    pitch: 'En av sangerne i sommermusikalen får trusselbrev. Frisøren hennes er bekymret.',
    spawn: [{ id: 's4_liv', name: 'Sangerinnen', k: 'f', look: { top: '#7a1f3d', bot: '#2a2a2a', hair: 0, hairC: '#c99a5b', height: 1.68 }, at: () => off(P.kilden, 10, 6) },
      { id: 's4_v1', name: 'Scenevakt', k: 'm', look: { top: '#151515', bot: '#151515', height: 1.82 }, at: () => off(P.kilden, -14, -8) },
      { id: 's4_v2', name: 'Scenevakt', k: 'm', look: { top: '#151515', bot: '#151515', height: 1.8 }, at: () => off(P.kilden, -26, 4) }],
    steps: [
      { type: 'cut', lines: [['Frisøren', 'Hun kom hit i går og gråt. Tre brev på tre dager, alle lagt i garderoben hennes.'], ['Frisøren', 'Snakk med henne ved Kilden før prøven.']] },
      { type: 'talk', who: 's4_liv', text: 'Snakk med sangerinnen ved Kilden', lines: [['Sangerinnen', 'Det siste brevet ligger i garderoben bak scenen. Jeg tør ikke ta det.'], ['Sangerinnen', 'Vaktene slipper ingen inn. Pass deg for dem.']] },
      { type: 'stealth', goal: () => off(P.kilden, -22, -4), guards: ['s4_v1', 's4_v2'], text: 'Snik deg inn og hent brevet', take: 'Ta brevet [E]', fail: 'En scenevakt så deg!' },
      { type: 'cut', lines: [['', '«Syng ikke sangen om brannen.» Under står et lite fyrtårn med tre stråler.'], ['Sangerinnen', 'Sangen om brannen? Det er bare en vise fra 1892. Hvem bryr seg om den i dag?']] },
      { type: 'choice', q: 'Hva råder du henne til?', opts: [{ t: 'Syng den. De vil skremme, ikke skade.', flag: 'sing' }, { t: 'Dropp sangen denne gangen.', flag: 'drop' }] },
      { type: 'cut', if: 'sing', lines: [['Sangerinnen', 'Da synger jeg den høyere enn noen gang.']] },
      { type: 'cut', if: 'drop', lines: [['Sangerinnen', 'Kanskje det er klokt. Men jeg skal finne ut hvem som skrev dette.']] }] },

  { id: 's5', giver: 'arne', title: 'Fyrlista', sub: 'Odderøya fyr', reward: 1200,
    pitch: 'Arne sier at fyret på Odderøya blinker feil om natta. Faren hans jobbet der.',
    steps: [
      { type: 'cut', lines: [['Arne «Fiskeren»', 'Faren min jobbet på fyret med bestefaren din. Han kunne fyrlista utenat.'], ['Arne «Fiskeren»', 'Nå blinker lysene ute i leia et mønster som ikke står i noen liste. Gå opp til fyret når det er mørkt og se selv.']] },
      { type: 'when', from: 22, to: 4, text: 'Vent til det er mørkt' },
      { type: 'goto', at: () => P.fyr, r: 18, text: 'Gå til Odderøya fyr' },
      { type: 'look', at: () => SQS.light || (SQS.light = seaPoint(P.fyr, 900)), light: true, text: 'Se ut mot leia og finn lyset som blinker', hint: 'Hold blikket på lyset og trykk [E]' },
      { type: 'choice', q: 'Hvilket mønster ser du?', opts: [{ t: 'Tre korte, én lang', flag: 'ok' }, { t: 'To lange, to korte', flag: 'feil' }] },
      { type: 'cut', if: 'ok', lines: [['', 'Tre korte, én lang. Det samme som står i Brannboka.']] },
      { type: 'cut', if: 'feil', lines: [['', 'Du ser igjen. Nei: tre korte, én lang. Det samme som står i Brannboka.']] },
      { type: 'goto', at: () => infAt('arne'), r: 4, text: 'Fortell Arne hva du så' },
      { type: 'cut', lines: [['Arne «Fiskeren»', 'Tre korte, én lang. Far kalte det «Ordenens hilsen». Han sa det aldri høyt mer enn én gang.']] }] },

  { id: 's6', giver: 'havn', title: 'Skipperen', sub: 'Gjestehavna', reward: 1700,
    pitch: 'En seilbåt kom inn til gjestehavna i natt uten noen om bord.',
    spawn: [{ id: 's6_sk', name: 'Skipperen', k: 'm', look: { top: '#1f3550', bot: '#c9c2b0', beard: true, hat: true, hatC: '#1f3550', height: 1.78 }, at: () => off(P.tangen, 6, 4) }],
    steps: [
      { type: 'cut', lines: [['Havnebetjenten', 'Seilbåten der borte drev inn ved firetida. Seilene oppe, ingen om bord.'], ['Havnebetjenten', 'Jeg har ikke ringt politiet ennå. Ta en titt først?']] },
      { type: 'search', at: () => P.gjest, r: 22, text: 'Let etter loggboka på brygga' },
      { type: 'cut', lines: [['', 'Siste linje i loggboka: «02:14. Tre korte, én lang. Vi følger. Går i land på Tangen.»']] },
      { type: 'goto', at: () => P.tangen, r: 25, text: 'Gå ut på Tangen' },
      { type: 'talk', who: 's6_sk', text: 'Snakk med skipperen', lines: [['Skipperen', 'De lovte meg ti tusen for å følge lysene inn. Så kom en gummibåt og tok lasten.'], ['Skipperen', 'Jeg hoppet i sjøen og svømte hit. Båten får de beholde. Jeg vil hjem.']] },
      { type: 'choice', q: 'Hva gjør du med skipperen?', opts: [{ t: 'Ring havnebetjenten og få ham trygt hjem', flag: 'help' }, { t: 'Spør hvem som betalte ham', flag: 'press' }] },
      { type: 'cut', if: 'help', lines: [['Skipperen', 'Takk. Hvis du ser en hvit yacht ute i leia, så hold deg langt unna.']] },
      { type: 'cut', if: 'press', lines: [['Skipperen', 'En dame. Pent kledd, kort grått hår. Hun betalte kontant og smilte hele tida.']] }] },

  { id: 's7', giver: 'vakt', title: 'Lysene i silo 17', sub: 'Kunstsiloen', reward: 1500,
    pitch: 'Vakta på Kunstsiloen ser lys i en av siloene om natta. Han tør ikke gå inn alene.',
    spawn: [{ id: 's7_v1', name: 'Nattevakt', k: 'm', look: { top: '#2a2a2a', bot: '#2a2a2a', hat: true, hatC: '#2a2a2a' }, at: () => off(P.silo, 10, 8) },
      { id: 's7_v2', name: 'Nattevakt', k: 'm', look: { top: '#2a2a2a', bot: '#2a2a2a', hat: true, hatC: '#2a2a2a' }, at: () => off(P.silo, -12, 10) },
      { id: 's7_tob', name: 'Tobias', k: 'm', look: { top: '#5a4e3a', bot: '#3d3a33', beard: true, hat: true, hatC: '#3d3a33', height: 1.72 }, at: () => off(P.silo, -4, 18) }],
    steps: [
      { type: 'cut', lines: [['Vakta på Kunstsiloen', 'Hver natt et lys i silo 17. Den skal være tom.'], ['Vakta på Kunstsiloen', 'Vaktselskapet sender en patrulje i natt. Kommer du deg forbi dem, ser du hvem det er.']] },
      { type: 'when', from: 22, to: 4, text: 'Vent til det er natt' },
      { type: 'goto', at: () => P.silo, r: 30, text: 'Gå til Kunstsiloen' },
      { type: 'stealth', goal: () => off(P.silo, -4, 16), guards: ['s7_v1', 's7_v2'], text: 'Snik deg forbi patruljen til lyset', take: 'Se hvem som er der [E]', fail: 'Patruljen så deg!' },
      { type: 'talk', who: 's7_tob', text: 'Snakk med mannen ved lyset', lines: [['Tobias', 'Ikke rop. Jeg jobbet her da det var kornsilo. Nå har jeg ingen andre steder.'], ['Tobias', 'På nittitallet kom det kasser om natta som ikke var korn. Jeg så merket på dem: et fyrtårn.']] },
      { type: 'choice', q: 'Hva gjør du med Tobias?', opts: [{ t: 'La ham være i fred og si ingenting', flag: 'quiet' }, { t: 'Fortell vakta, så han får hjelp', flag: 'tell' }] },
      { type: 'cut', if: 'quiet', lines: [['Tobias', 'Takk. Hvis du trenger et sted å gjemme deg, vet du hvor jeg bor.']] },
      { type: 'cut', if: 'tell', lines: [['Vakta på Kunstsiloen', 'En gammel arbeider? Jeg ringer kommunen i morgen. De har et rom til sånne som ham.']] }] },

  { id: 's8', giver: 'pensjonist', title: 'Pensjonisten', sub: 'Wergelandsparken', reward: 2000,
    pitch: 'Pensjonisten på benken vil spille sjakk. Han sier han vet alt om 1892.',
    steps: [
      { type: 'cut', lines: [['Pensjonisten på benken', 'Sjakk? Sett deg. Jeg spiller hvit, jeg har spilt hvit siden 1961.'], ['', 'Dere spiller. Han vinner på tjue trekk.'], ['Pensjonisten på benken', 'Bestefaren min var brannmann i 1892. Han sa at én del av byen brant ekstra godt. Kom tilbake i morgen.']] },
      { type: 'nextday', text: 'Kom tilbake til parken en annen dag' },
      { type: 'goto', at: () => infAt('pensjonist'), r: 4, text: 'Spill sjakk med pensjonisten igjen' },
      { type: 'cut', lines: [['Pensjonisten på benken', 'Du igjen. Bra.'], ['', 'Dere spiller. Det blir remis.'], ['Pensjonisten på benken', 'Etter brannen kjøpte et lite selskap tomtene for en slikk og ingenting. Navnet sto aldri i avisa. Kom i morgen.']] },
      { type: 'nextday', text: 'Kom tilbake til parken en annen dag' },
      { type: 'goto', at: () => infAt('pensjonist'), r: 4, text: 'Siste parti sjakk' },
      { type: 'cut', lines: [['', 'Denne gangen vinner du. Han smiler.'], ['Pensjonisten på benken', 'Tjenestejenta i huset der brannen startet skrev dagbok. Hun het Marte. Finn sidene hennes, så finner du sannheten.'], ['Pensjonisten på benken', 'To av dem ligger ved kirka og i Otterdalsparken. Ingen har lett der på hundre år.']] }],
    after: () => { sideMark('dom'); sideMark('otter'); } },

  { id: 's9', giver: 'taxi', title: 'Sør-Taxi nattskift', sub: 'Hele byen', reward: 2200,
    pitch: 'Taxisjåføren er syk i natt. Han trenger noen som tar en fast kunde for ham.',
    steps: [
      { type: 'cut', lines: [['Sør-Taxi-sjåfør', 'Én kunde ringer hver natt. Samme dame, samme adresse. Hun gir godt med tips.'], ['Sør-Taxi-sjåfør', 'Ta en av bilene som står parkert her, så er du sjåfør i natt. Hent henne i Markens etter klokka ti.']] },
      { type: 'when', from: 22, to: 4, text: 'Vent til kvelden' },
      { type: 'drive', text: 'Sett deg i en parkert bil [E ved bilen]' },
      { type: 'cargo', at: () => spotNear(-420, -150), r: 14, text: 'Kjør til Markens og hent kunden' },
      { type: 'cut', lines: [['Kvinnen i grå kåpe', 'Hovedbatteriet på Odderøya. Og fort, er du snill.']] },
      { type: 'cargo', at: () => P.batteri, r: 30, time: 150, text: 'Kjør kunden til Hovedbatteriet', fail: 'Kunden gikk av og tok en annen taxi.' },
      { type: 'cut', lines: [['Kvinnen i grå kåpe', 'Takk. Vent ikke på meg.'], ['', 'Hun går mot de gamle kanontunnelene. Lommelykten hennes blinker tre korte, én lang. Så er hun borte.']] }] },

  { id: 's10', giver: 'kirke', title: 'Bryllupet', sub: 'Domkirken', reward: 1800,
    pitch: 'Kirketjeneren mener en av bryllupsgjestene ikke er den han sier.',
    spawn: [{ id: 's10_gj', name: 'Bryllupsgjest', k: 'm', look: { top: '#1a1a1a', bot: '#1a1a1a', jacket: true, tie: true, tieC: '#8a1f2a', hat: true, hatC: '#1a1a1a', height: 1.84 }, at: () => off(P.dom, 16, -6) },
      { id: 's10_gr', name: 'Mann i grå frakk', k: 'm', look: { top: '#6a6d70', bot: '#3a3c3f', jacket: true, hat: true, hatC: '#4a4c4f', height: 1.8 }, at: () => off(P.kino, 6, 0) }],
    steps: [
      { type: 'cut', lines: [['Kirketjeneren', 'Det er bryllup i dag. Én gjest står ikke på lista og har ikke sett på brudeparet én gang.'], ['Kirketjeneren', 'Ta et bilde av ham, så skal jeg spørre familien.']] },
      { type: 'photo', who: ['s10_gj'], maxD: 40, minD: 6, text: 'Ta bilde av gjesten utenfor Domkirken [F]' },
      { type: 'cut', lines: [['Kirketjeneren', 'Ingen i familien kjenner ham. Og nå går han. Følg etter, men hold avstand.']] },
      { type: 'tail', who: 's10_gj', to: () => off(P.kino, 2, 0), min: 6, max: 34, text: 'Skygg gjesten', fail: 'Gjesten oppdaget deg.', lost: 'Du mistet gjesten.' },
      { type: 'photo', who: ['s10_gj', 's10_gr'], maxD: 45, minD: 6, text: 'Ta bilde av de to sammen [F]' },
      { type: 'cut', lines: [['', 'De bytter konvolutter. Den grå frakken har en messingnål med et fyrtårn.'], ['Kirketjeneren', 'Bryllup er gode steder å møtes. Ingen spør hvem du er når du har dress.']] }] },

  { id: 's11', giver: 'sjafor', title: 'Stranda', sub: 'Bystranda', reward: 1400,
    pitch: 'Passasjerene hans blir ranet ved Bystranda. Lommetyvene har et system.',
    spawn: [{ id: 's11_off', name: 'Turist uten lommebok', k: 'f', look: { top: '#e0b54a', bot: '#3a6a8a', sleeve: 0, height: 1.66 }, at: () => off(P.strand, 6, 4) },
      { id: 's11_tyv', name: 'Lommetyv', k: 'm', look: { top: '#3a4a3a', bot: '#2a2a2a', sleeve: 0, hat: true, hatC: '#2a3a2a', height: 1.74 }, at: () => off(P.strand, -20, 10) },
      { id: 's11_mot', name: 'Mottakeren', k: 'm', look: { top: '#4a4a4a', bot: '#2a2a2a', jacket: true, height: 1.8 }, at: () => off(P.tangen, -6, 2) }],
    steps: [
      { type: 'cut', lines: [['Bussjåfør på linje M1', 'Hver dag går noen av bussen ved stranda og kommer tilbake uten lommebok.'], ['Bussjåfør på linje M1', 'Det er alltid samme fyr i grønn t-skjorte i nærheten.']] },
      { type: 'talk', who: 's11_off', text: 'Snakk med turisten ved Bystranda', lines: [['Turist uten lommebok', 'Han dultet borti meg og ba om unnskyldning. To minutter etter var lommeboka borte.'], ['Turist uten lommebok', 'Der! Han i grønt!']] },
      { type: 'chase', who: 's11_tyv', to: () => off(P.tangen, -10, 0), time: 30, text: 'Ta lommetyven!', fail: 'Lommetyven forsvant i folkemengden.' },
      { type: 'cut', lines: [['Lommetyv', 'Jeg beholder ingenting! Jeg leverer alt til en kar på Tangen. Han betaler hundre per lommebok.']] },
      { type: 'talk', who: 's11_mot', text: 'Finn mottakeren på Tangen', lines: [['Mottakeren', 'Lommebøker? Nei, det er kortene vi vil ha. Navn og adresser.'], ['Mottakeren', 'Noen betaler godt for å vite hvem som besøker byen. Ikke spør meg hvem.']] },
      { type: 'cut', lines: [['', 'Han slipper en bunt lommebøker og løper. Turisten får sin tilbake.']] }] },

  { id: 's12', giver: 'bartender', title: 'Den hvite yachten', sub: 'Bystranda', reward: 2500,
    pitch: 'En hvit yacht ligger ute i leia. Bartenderen vil vite hvem som er om bord når Lacroix ikke er det.',
    steps: [
      { type: 'cut', lines: [['Bartenderen i Markens', 'Mannskapet fra den hvite yachten drikker hos meg. De sier at sjefen ikke er Lacroix.'], ['Bartenderen i Markens', 'Du trenger kikkert. Fra Bystranda ser du rett ut i leia.']] },
      { type: 'need', item: 'kikkert', text: 'Kjøp en kikkert i Q-verkstedet' },
      { type: 'goto', at: () => P.strand, r: 20, text: 'Gå ned på Bystranda' },
      { type: 'look', at: () => SQS.yacht || (SQS.yacht = seaPoint(P.strand, 380)), yacht: true, zoom: true, text: 'Finn yachten med kikkerten (hold Z)', hint: 'Hold kikkerten på yachten og trykk [E]' },
      { type: 'cut', lines: [['', 'På dekk: en kvinne med kort, grått hår og en kaffekopp i hånda. Hun ser rett mot land, som om hun vet at du ser.'], ['', 'Du har sett henne før. Du er bare ikke sikker på hvor.']] },
      { type: 'goto', at: () => infAt('bartender'), r: 4, text: 'Fortell bartenderen hva du så' },
      { type: 'cut', lines: [['Bartenderen i Markens', 'Kort grått hår og kaffe? Da vet jeg ikke om jeg vil vite mer. Pass på deg selv.']] }] },
];

/* ---------- start, slutt og lagring ---------- */
function sideAvail(I){ const L = lo(), Q = SQ.find(q => q.giver === I.id); if (!Q || sqx().done.includes(Q.id)) return null; return (L.trust[I.id] || 1) >= 2 ? Q : null; }
function sideMark(id){ const L = lo(); if (!L.marks.includes(id) && !L.act.includes(id)){ L.act.push(id); const m = LORE.marks.find(m => m.id === id); setTimeout(() => UI.toast('Nytt lysmerke på kartet: ' + (m ? m.place : id) + '.'), 1800); } }
function sqStart(Q){
  if (STORY.side){ UI.toast('Gjør ferdig sideoppdraget du har.'); return; }
  const MS = curM() && curM().steps[STORY.step]; if (MS && ['tail', 'chase', 'escort', 'stealth', 'photo', 'poker', 'casino'].includes(MS.type)){ UI.toast('Ikke nå. Gjør ferdig det du holder på med.'); return; }   // søk kan stå på vent
  const ot = document.getElementById('obj-t');
  STORY.side = { id: Q.id, M: { title: Q.title, sub: Q.sub, reward: Q.reward, steps: Q.steps, spawn: Q.spawn }, Q, f: {},
    main: { step: STORY.step, st: STORY.st, target: STORY.target, obj: ot ? ot.textContent : '', photo: document.body.classList.contains('photo') }, c0: (STORY.cones || []).length };
  STORY.st = {}; STORY.step = -1; spawnList(Q.spawn); UI.banner('Sideoppdrag · ' + Q.sub, Q.title); nextStep();
}
/* rydder bare sideoppdragets egne figurer og gjenstander */
function sideClear(){ for (const k in STORY.actors) if (/^s\d+_/.test(k)){ STORY.actors[k].remove(); delete STORY.actors[k]; } const c0 = STORY.side ? STORY.side.c0 : 0, cs = STORY.cones || []; for (const c of cs.slice(c0)) scene.remove(c); STORY.cones = cs.slice(0, c0); UI.meter(-1); UI.timer(-1); document.body.classList.remove('photo'); if (SQS.lightM){ scene.remove(SQS.lightM); SQS.lightM = null; } }
/* valgene huskes i sqx().f (f.eks. trygt hus i S7) */
function sideEndRun(ok){
  const sd = STORY.side; if (!sd) return; sideClear(); STORY.side = null;
  const m = sd.main; STORY.step = m.step; STORY.st = m.st || {}; STORY.cine = null; UI.objective(m.obj, m.target); if (m.photo) document.body.classList.add('photo');
  if (!ok) return;
  const Q = sd.Q, L = lo(); sqx().done.push(Q.id); (sqx().f || (sqx().f = {}))[Q.id] = Object.keys(sd.f); PHONE.label = 'Sideoppdrag: ' + Q.title; STORY.money += Q.reward;
  L.trust[Q.giver] = Math.min(5, (L.trust[Q.giver] || 1) + 1); if (Q.after) Q.after();
  evAdd('side_' + Q.id); UI.toast(`Sideoppdrag fullført: ${Q.title}  +${Q.reward.toLocaleString('nb-NO')} kr`); storySave();
}
function sideAbort(){ if (!STORY.side) return; UI.toast('Sideoppdraget er avbrutt. Informanten venter på deg.'); sideEndRun(false); }

/* ---------- motoren: neste steg, valg og nye stegtyper ---------- */
{ const _ns = nextStep; nextStep = function(){
  const sd = STORY.side; if (!sd) return _ns();
  // hopp over steg som hører til et annet valg
  let S; do { S = sd.M.steps[STORY.step + 1]; if (S && ((S.if && !sd.f[S.if]) || (S.not && sd.f[S.not]))) STORY.step++; else break; } while (true);
  if (!S){ STORY.step = 999; sideEndRun(true); return; }
  _ns(); sideInit(curM().steps[STORY.step]); }; }
function sideInit(S){
  if (!S) return; const st = STORY.st;
  switch (S.type){
    case 'choice': UI.objective(S.q, null); setTimeout(() => infoPanel(S.q, '', S.opts.map(o => [o.t + (o.cost ? '' : ''), () => {
      if (o.cost && STORY.money < o.cost){ UI.toast('Du har ikke nok penger.'); STORY.step--; nextStep(); return; }
      if (o.cost){ PHONE.label = curM().title; STORY.money -= o.cost; } STORY.side.f[o.flag] = true; nextStep(); }, false])), 120); break;
    case 'when': case 'drive': case 'need': case 'nextday': STORY.target = null; UI.objective(S.text, null); st.d = lo().day; break;
    case 'cargo': st.p = S.at(); STORY.target = st.p; st.t = S.time || 0; UI.objective(S.text, st.p); break;
    case 'look': { st.p = S.at(); STORY.target = st.p; UI.objective(S.text, st.p); const g = new THREE.Group();
      if (S.yacht){ const wm = noTerrain(new THREE.MeshLambertMaterial({ color: 0xf4f4f0 })), dm = noTerrain(new THREE.MeshLambertMaterial({ color: 0x2a3440 }));
        g.add(new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, 30).translate(0, 1.0, 0), wm), new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.4, 14).translate(0, 3.4, -2), wm), new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.8, 13).translate(0, 3.6, -2), dm)); }
      if (S.light){ const lm = new THREE.Mesh(new THREE.SphereGeometry(7, 12, 8), noTerrain(new THREE.MeshBasicMaterial({ color: 0xfff2c0, fog: false }))); lm.position.y = 18; g.add(lm); st.lamp = lm; }
      g.position.set(st.p.x, 0, st.p.z); scene.add(g); SQS.lightM = g; break; }
  }
}
{ const _su = storyUpdate; storyUpdate = function(dt){
  _su(dt); const sd = STORY.side; if (!sd || STORY.failing || UI.dlg || POKER.on || HL.open) return; const S = sd.M.steps[STORY.step]; if (!S) return; const st = STORY.st;
  const hint = t => { const h = document.getElementById('hint'); if (!h.textContent || h.hidden) UI.hint(t); };
  switch (S.type){
    case 'when': { const h = G.hour, ok = S.from > S.to ? (h >= S.from || h < S.to) : (h >= S.from && h < S.to); if (ok) return nextStep();
      if (!G.inside){ hint(`Vent til kl. ${S.from} [E]`); if (IN.act){ IN.act = false; const f = document.getElementById('fade'); f.classList.add('on'); setTimeout(() => { setTime(S.from + 0.05); f.classList.remove('on'); }, 600); } } break; }
    case 'nextday': if (lo().day > st.d) nextStep(); break;
    case 'drive': if (DRIVE.on) nextStep(); break;
    case 'need': if (has(S.item)) nextStep(); break;
    case 'cargo': { if (st.t){ st.t -= dt; UI.timer(st.t); if (st.t <= 0){ UI.timer(-1); failStep(S.fail || 'Tida gikk ut.'); return; } }
      const d = Math.hypot(st.p.x - PL.x, st.p.z - PL.z); if (!DRIVE.on){ if (d < S.r * 3) hint('Du må kjøre. Sett deg i bilen igjen.'); } else if (d < S.r){ UI.timer(-1); nextStep(); } break; }
    case 'look': { if (st.lamp){ const k = (G.t * 1.6) % 4; st.lamp.visible = k < 0.25 || (k > 0.5 && k < 0.75) || (k > 1 && k < 1.25) || (k > 1.6 && k < 2.6); }
      const v = new THREE.Vector3(st.p.x, groundY(st.p.x, st.p.z) + (S.light ? 18 : 3), st.p.z).project(camera), on = v.z < 1 && Math.abs(v.x) < 0.22 && Math.abs(v.y) < 0.3, zoomed = camera.fov < 30;
      if (on && (!S.zoom || zoomed)){ hint(S.hint || 'Trykk [E]'); if (IN.act || IN.photo){ IN.act = false; nextStep(); } } else if (on && S.zoom) hint('Hold Z for kikkerten'); break; }
  }
}; }
/* feil i et sideoppdrag starter sideoppdraget på nytt, ikke hovedoppdraget */
{ const _fs = failStep; failStep = function(msg){
  const sd = STORY.side; if (!sd) return _fs(msg);
  UI.toast(msg); STORY.failing = true; const Q = sd.Q;
  setTimeout(() => { sideClear(); sd.f = {}; STORY.st = {}; STORY.step = -1; spawnList(Q.spawn); STORY.failing = false; nextStep(); }, 1400); }; }
/* «SIDEOPPDRAG» i stedet for «OPPDRAG» over målet */
{ const _ob = UI.objective; UI.objective = function(t, tg){ _ob(t, tg); const k = document.getElementById('obj-k'); if (k) k.textContent = STORY.side ? 'SIDEOPPDRAG' : 'OPPDRAG'; }; }
/* informantene tilbyr oppdraget sitt når tilliten er minst 2 */
{ const _it = infTalk; infTalk = function(I){
  _it(I); const Q = sideAvail(I); if (!Q || STORY.side) return;
  const row = document.getElementById('info-btn'), b = document.createElement('button'); b.className = 'pri'; b.textContent = 'Oppdrag: ' + Q.title;
  b.onclick = () => { infoClose(); setTimeout(() => sqStart(Q), 80); }; row.insertBefore(b, row.firstChild);
  const body = document.getElementById('info-b'), p = document.createElement('p'); p.className = 'pnl-note'; p.textContent = Q.pitch; body.appendChild(p); }; }
/* nytt spill, lasting og hovedoppdrag som starter: sideoppdraget avbrytes stille */
{ const _sm = startMission; startMission = function(i, tp){ if (STORY.side){ sideClear(); STORY.side = null; } _sm(i, tp); }; }
/* avisa: overskrifter etter sideoppdragene */
Object.assign(EV_HEAD, {
  side_s1: ['Kioskkrig i Markens?', 'Kjell i kiosken: «Jeg skylder ingen noe lenger.»'], side_s2: ['Sykkeltyv tatt på fersk gjerning', 'Eleven fikk sykkelen tilbake. Platen på styret er borte.'],
  side_s3: ['Savnet turist funnet i Kanalbyen', 'Han seiler videre i dag og vil ikke si hvorfor han gjemte seg.'], side_s4: ['Trusselbrev før musikalpremiere', 'Teatersjefen: «Forestillingen går som planlagt.»'],
  side_s5: ['Fiskere klager på rare fyrlys', 'Ingen feil er meldt på fyrene, men fiskerne er ikke overbevist.'], side_s6: ['Seilbåt drev inn uten mannskap', 'Skipperen er funnet i god behold på Tangen.'],
  side_s7: ['Lys i silo 17 forklart', 'En tidligere arbeider har overnattet i den gamle siloen.'], side_s8: ['Sjakkfeber i Wergelandsparken', 'Pensjonisten på benken har endelig tapt et parti.'],
  side_s9: ['Taxikunde forsvant ved Hovedbatteriet', 'Sjåføren: «Hun betalte og gikk inn i fjellet.»'], side_s10: ['Ukjent gjest i bryllup i Domkirken', 'Familien vet fortsatt ikke hvem han var.'],
  side_s11: ['Lommetyveri ved stranda stanset', 'Turister får lommebøkene tilbake, men kortene mangler.'], side_s12: ['Hvit yacht ligger fortsatt i leia', 'Havnevesenet: «Alle papirer er i orden.»'] });
