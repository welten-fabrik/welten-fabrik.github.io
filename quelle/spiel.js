{
const $ = id => document.getElementById(id);
const N = 10, WELTZAHL = WELTEN.length, SCHLUESSEL = 'welten-fabrik-1';
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Balance ---------- */
const MEILEN = [10, 25, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000];
const freiPreis = i => i ? 60 * 8 ** (i - 1) : 0;
const grad = () => S.w + S.r;                       // Weltnummer + eigene Neustarts dieser Welt
const tempo = () => 5 ** grad();                    // jeder Neustart: ×5
const stufenBonus = l => 2 ** MEILEN.filter(m => l >= m).length;
const leistung = (i, l) => 1.5 * 5 ** i * l * stufenBonus(l);   // Ware pro Sekunde
const etagenPreis = i => l => (i ? freiPreis(i) * .12 : 4) * 1.1 ** (l - 1);
const wegLeistung = l => 4 * 1.2 ** (l - 1);        // Aufzug und Verkauf
const wegPreis = l => 10 * 1.23 ** (l - 1);
const anwerbPreis = z => z === 'f' ? 30 * 2.5 ** S.hn.f : 50 * 6 ** S.hn[z];   // steigt mit jedem Anwerben in dieser Welt
// Spätere Welten starten fünfmal schneller als Welt 1, ihre hohen Stufen kosten dafür etwas mehr.
const preis = x => {
  const g = grad(); if (!g) return Math.ceil(x);
  const steigung = Math.log(1.5 + .5 * g) / Math.log(freiPreis(N - 1) / 10);
  return Math.ceil(5 ** (g - 1) * x * Math.max(1, x / 10) ** steigung);
};

/* ---------- Spielstand ---------- */
// Jede Welt hat eigenes Geld, eigene Etagen und eigene Manager. S = aktive Welt + Einstellungen, S.andere = ruhende Welten.
const WELTFELDER = ['w', 'r', 'geld', 'verdient', 'f', 'a', 'v2', 'mg', 'nid', 'hn', 'sitz', 'wz'];
const frischeWelt = (w, r = 0) => ({ w, r, geld: 0, verdient: 0, f: [{ l: 1, m: 0, t: -1, k: 0 }], a: { l: 1, m: 0, p: 0, d: 0, last: 0 }, v2: { l: 1, m: 0, t: -1, last: 0, lager: 0 },
  mg: [], nid: 1, hn: { f: 0, a: 0, v2: 0 }, sitz: [], wz: Date.now() });
const neuesSpiel = (alt = {}) => ({ v: 1, gen: alt.gen || 0, ton: alt.ton ?? true, menge: 1, offen: 0, sp: 0, aus: alt.aus || {}, zu: alt.zu || [], andere: {}, turbo: 0, pause: 0, zeit: Date.now(), ...frischeWelt(0) });
let S = neuesSpiel();
const rang = s => [s.gen, s.offen, s.sp, s.f.length, s.verdient];
const weiter = (a, b) => { const x = rang(a), y = rang(b); for (let i = 0; i < 5; i++) if (x[i] !== y[i]) return x[i] > y[i]; return a.zeit > b.zeit; };
const gueltig = s => s && s.v === 1 && Number.isInteger(s.w) && s.w >= 0 && Array.isArray(s.f) && s.f.length && s.f.length <= N && Number.isFinite(s.geld) && s.a && s.v2;
const posten = s => [...s.f.map(o => ['f', o]), ['a', s.a], ['v2', s.v2]];
const PLATZARTEN = ['f', 'a', 'v2'];
// Aussehen: S.aus = eigene Änderungen, S.zu = ausgeschaltete (die ersten zehn sind immer dabei). Fähigkeit und Aussehen hängen nicht zusammen.
const zufallsLook = s => { const l = LOOKS.map((_, i) => i).filter(i => i < FEST || !s.zu?.includes(i)); return l[Math.floor(Math.random() * l.length)]; };
const lookVon = n => S.aus[n] ? { ...LOOKS[n], ...S.aus[n] } : LOOKS[n];
const chefName = c => lookVon(c.n).name;
const neuerChef = (s, z, kp) => { const m = { id: s.nid++, z, r: wuerfle(), fa: wuerfleFaehig(), n: zufallsLook(s), kp, an: 0, cd: 0 }; s.mg.push(m); return m; };
const nachruesten = s => {
  if (s.offen === undefined) {                       // Stand der ersten Fassung: „Manager ja/nein“, Welten nur nacheinander
    const runde = Math.floor(s.w / WELTZAHL); s.w %= WELTZAHL; Object.assign(s, { r: runde * WELTZAHL, offen: runde ? 9 : s.w, sp: 0, andere: {}, mg: [], nid: 1, hn: { f: 0, a: 0, v2: 0 }, sitz: [], wz: s.zeit });
    for (let w = 0; w <= s.offen; w++) if (w !== s.w) s.andere[w] = frischeWelt(w, 1);
    for (const [z, o] of posten(s)) if (o.m) { o.m = neuerChef(s, z, z === 'f' ? 30 : 50).id; s.hn[z]++; }
  }
  const ganz = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
  s.zu = Array.isArray(s.zu) ? s.zu.filter(i => ganz(i, LOOKS.length) && i >= FEST) : [];
  s.aus = Object.fromEntries(Object.entries(s.aus || {}).filter(([i, l]) => LOOKS[i] && l).map(([i, l]) => [i, Object.fromEntries(Object.entries(l).filter(([k, v]) => k === 'name' ? typeof v === 'string' && v.length <= 18 : TEILE[k] && ganz(v, (TEILE[k].farben || TEILE[k].n).length)))]));
  for (const x of [s, ...Object.values(s.andere)]) {
    x.mg = x.mg.filter(m => m && Number.isInteger(m.id) && SELTEN[m.r] && FAEHIG[m.fa] && PLATZARTEN.includes(m.z) && LOOKS[m.n] && Number.isFinite(m.kp));
    for (const [z, o] of posten(x)) if (!x.mg.some(m => m.id === o.m && m.z === z)) o.m = 0;
  }
  return s;
};
let wolke = null, wolkeBereit = false, wolkeZuletzt = 0;
const sichern = (auchWolke) => {
  S.zeit = S.wz = Date.now(); const j = JSON.stringify(S);
  try { localStorage.setItem(SCHLUESSEL, j); } catch {}
  if (wolke && wolkeBereit && (auchWolke || Date.now() - wolkeZuletzt > 30000)) { wolkeZuletzt = Date.now(); wolke.set({ j }).catch(() => {}); }
};

/* ---------- Zahlen ---------- */
const NAMEN = ['', 'K', 'Mio', 'Mrd', 'Bio', 'Brd', 'Trio', 'Trd'];
const zahl = x => {
  if (x < 1000) return x < 10 && x % 1 > .05 ? x.toFixed(1).replace('.', ',') : String(Math.floor(x));
  let e = Math.floor(Math.log10(x) / 3 + 1e-9); let v = x / 1000 ** e;
  if (v >= 999.5) { v /= 1000; e++; }
  const n = NAMEN[e] || String.fromCharCode(97 + Math.floor((e - 8) / 26) % 26, 97 + (e - 8) % 26);
  return (v < 10 ? (Math.floor(v * 100) / 100).toFixed(2) : v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : String(Math.floor(v))).replace('.', ',') + ' ' + n;
};

/* ---------- Ton ---------- */
let ac;
const klang = (f, d = .09, art = 'triangle', bis = f) => {
  if (!S.ton) return;
  try { ac ||= new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = art; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(bis, t + d);
    g.gain.setValueAtTime(.07, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); } catch {}
};
const fanfare = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => klang(f, .2), i * 90));

/* ---------- Figuren ---------- */
const HAUT = ['#f3c19b', '#c98a5b', '#8a5a3a', '#e8ab7f', '#6b4429'], HAAR = ['#3a2417', '#b5702a', '#1f1a18', '#8a3a1c', '#d9b15a'];
const mensch = (n, kleid = 'var(--uni)', muetze = true) => {
  const h = HAUT[n % 5], r = HAAR[(n * 3 + 1) % 5];
  return `<svg class="mensch" viewBox="0 0 32 46" aria-hidden="true"><rect x="9" y="35" width="6" height="10" rx="2" fill="#2f3339"/><rect x="17" y="35" width="6" height="10" rx="2" fill="#2f3339"/>
  <rect x="3" y="22" width="6" height="13" rx="3" fill="${kleid}"/><rect x="23" y="22" width="6" height="13" rx="3" fill="${kleid}"/><circle cx="6" cy="35" r="3" fill="${h}"/><circle cx="26" cy="35" r="3" fill="${h}"/>
  <path d="M7 24Q7 19 12 19H20Q25 19 25 24V38H7Z" fill="${kleid}"/>${muetze ? '<path d="M11 25H21V38H11Z" fill="#fff"/>' : '<path d="M7 24Q7 19 12 19V38H7Z" fill="#fff3"/>'}
  <circle cx="16" cy="12" r="8.5" fill="${h}"/><path d="M7 12Q6 2 16 2.500T25 12Q22 7 16 7T7 12Z" fill="${r}"/>
  ${muetze ? '<path d="M7.500 8Q7 0 16 0T24.500 8Z" fill="var(--acc)"/><rect x="6" y="7" width="20" height="3" rx="1.500" fill="var(--decke)"/>' : ''}
  <circle cx="13" cy="13" r="1.200" fill="#241812"/><circle cx="19" cy="13" r="1.200" fill="#241812"/><path d="M13 16.500Q16 19 19 16.500" fill="none" stroke="#241812" stroke-width="1.300" stroke-linecap="round"/></svg>`;
};
const MASCHINE = `<svg viewBox="0 0 70 68" aria-hidden="true"><rect x="46" y="0" width="10" height="16" fill="#66707a"/><rect x="44" y="0" width="14" height="4" rx="2" fill="#8b959e"/><path d="M8 20Q8 12 16 12H70V68H8Z" fill="var(--uni)"/><path d="M8 20Q8 12 16 12H22V68H8Z" fill="#fff3"/><rect x="8" y="58" width="62" height="10" fill="#0004"/><rect x="19" y="18" width="40" height="38" rx="8" fill="#0005"/><rect x="21" y="19" width="36" height="35" rx="7" fill="#fff"/><path d="M0 42H12V58H0Z" fill="#66707a"/><path d="M0 42H12V46H0Z" fill="#8b959e"/><circle cx="64" cy="24" r="3" fill="var(--acc)"/><circle cx="64" cy="34" r="3" fill="#fff8"/></svg>`;
const MUSTER = {
  kachel: 'conic-gradient(var(--wand2) 25%,#0000 0 50%,var(--wand2) 0 75%,#0000 0) 0 0/28px 28px',
  streifen: 'repeating-linear-gradient(90deg,var(--wand2) 0 16px,#0000 16px 38px)',
  punkte: 'radial-gradient(circle,var(--wand2) 5px,#0000 5.500px) 0 0/26px 26px',
  gitter: 'linear-gradient(var(--wand2) 3px,#0000 0) 0 0/34px 34px,linear-gradient(90deg,var(--wand2) 3px,#0000 0) 0 0/34px 34px',
  dielen: 'repeating-linear-gradient(var(--wand2) 0 3px,#0000 3px 22px)',
  rauten: 'conic-gradient(from 45deg at 50% 50%,var(--wand2) 25%,#0000 0) 0 0/26px 26px',
};
const fernbild = w => {
  const c = WELTEN[w].c, nacht = w === 9, svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1600 220'>` + (nacht
    ? [...Array(60)].map((_, i) => `<circle cx='${(i * 397) % 1600}' cy='${(i * 83) % 150}' r='${1 + i % 3 * .7}' fill='#fff'/>`).join('') + `<circle cx='560' cy='60' r='38' fill='#7db4e8'/><path d='M536 44q20-14 34 2t-10 22-24-24M566 78q14-10 24 0-8 14-24 12z' fill='#5fae6a'/><path d='M0 220V176Q200 140 420 172T860 160T1260 172T1600 150V220Z' fill='#7a706c'/><path d='M0 220V198Q300 170 700 196T1600 186V220Z' fill='#93877f'/>`
    : `<circle cx='560' cy='54' r='30' fill='#fff' fill-opacity='.85'/><g fill='#fff' fill-opacity='.75'><path d='M690 70q4-22 28-18 10-18 32-6 26-4 24 24zM960 44q4-18 24-14 10-16 30-4 22-2 20 18zM300 60q4-22 28-18 10-18 32-6 26-4 24 24zM1240 80q4-22 28-18 10-18 32-6 26-4 24 24z'/></g><g fill='${c.decke}' fill-opacity='.2'>${[...Array(27)].map((_, i) => { const h = 50 + (i * 47) % 78; return `<rect x='${i * 60}' y='${220 - h}' width='${38 + i * 13 % 22}' height='${h}'/>`; }).join('')}</g><path d='M0 220V190Q200 158 420 186T860 176T1260 188T1600 172V220Z' fill='${c.decke}' fill-opacity='.28'/>`) + '</svg>';
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};
const haus = w => { const b = 172, st = 8, s = b / st;
  return `<svg class="haus" viewBox="0 0 172 128" aria-hidden="true"><rect x="8" y="20" width="156" height="108" fill="var(--wand)"/><rect x="8" y="20" width="16" height="108" fill="#fff7"/><rect x="146" y="20" width="18" height="108" fill="#0002"/><rect x="2" y="12" width="168" height="26" rx="5" fill="var(--decke)"/><rect x="2" y="12" width="168" height="5" rx="2.500" fill="#fff4"/>
  <text x="86" y="31" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="16" fill="#fff">${WELTEN[w].laden}</text>
  ${[...Array(st)].map((_, i) => `<path d="M${i * s} 38H${(i + 1) * s}V54A${s / 2} 9 0 0 1 ${i * s} 54Z" fill="${i % 2 ? '#fff' : 'var(--uni)'}"/>`).join('')}<path d="M0 38H172V43H0Z" fill="#0002"/>
  <rect x="18" y="70" width="34" height="58" rx="3" fill="var(--decke)"/><rect x="23" y="75" width="24" height="30" rx="2" fill="#ffe9a6"/><circle cx="47" cy="110" r="2" fill="var(--acc)"/>
  <rect x="62" y="70" width="92" height="40" rx="3" fill="#ffe9a6"/><path d="M62 70H96L74 110H62Z" fill="#fff9"/><rect x="58" y="108" width="100" height="8" rx="2" fill="var(--decke)"/></svg><div class="dach">${bild(w, 0)}</div>`; };

/* ---------- Manager: Wirkung ---------- */
const platz = (z, i) => z === 'f' ? S.f[i] : S[z];
const chef = o => o.m ? S.mg.find(m => m.id === o.m) : null;
const wirkt = (o, art) => { const c = chef(o); return c && c.an > 0 && FAEHIG[c.fa].art === art ? 1 + staerke(c) : 1; };
const etageJetzt = (i, aktiv = true) => leistung(i, S.f[i].l) * (aktiv ? wirkt(S.f[i], 'tempo') * wirkt(S.f[i], 'menge') : 1);
const wegJetzt = (z, aktiv = true) => wegLeistung(S[z].l) * (aktiv ? wirkt(S[z], 'tempo') * wirkt(S[z], 'menge') : 1);
// Geld-Fähigkeit: Aufzug und Verkauf zählen voll, eine Etage nach ihrem Anteil an der Produktion
const geldFaktor = () => { let ges = 0, mehr = 0; S.f.forEach((f, i) => { const x = etageJetzt(i); ges += x; mehr += x * (wirkt(f, 'geld') - 1); }); return (1 + mehr / ges) * wirkt(S.a, 'geld') * wirkt(S.v2, 'geld'); };
const zuender = c => { if (c.an > 0 || c.cd > 0) return false; c.an = dauer(c); return true; };
function chefUhr(dt) {
  for (const [, o] of posten(S)) { const c = chef(o); if (c && c.r >= AUTO_AB) zuender(c); }
  for (const c of S.mg) if (c.an > 0) { c.an -= dt; if (c.an <= 0) { c.an = 0; c.cd = ERHOLUNG; } } else if (c.cd > 0) c.cd = Math.max(0, c.cd - dt);
}
const uhr = s => s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : `${Math.ceil(s)} s`;
const kopfbild = c => `<span class="kopfbild s${c.r}">${avatar(lookVon(c.n), fotos[c.n])}</span>`;
let ausV = 0;                                       // zählt Änderungen am Aussehen, damit Bilder neu gezeichnet werden
const ortName = (z, i) => z === 'f' ? wort(i) : z === 'a' ? 'Aufzug' : 'Verkauf';

/* ---------- Kaufen ---------- */
const paket = (grund, l, menge = S.menge) => {     // {n, summe} für die gewählte Menge
  if (menge !== 'max') { let s = 0; for (let k = 0; k < menge; k++) s += preis(grund(l + k)); return { n: menge, s }; }
  let n = 0, s = 0; while (n < 500) { const p = preis(grund(l + n)); if (s + p > S.geld) break; s += p; n++; }
  return n ? { n, s } : { n: 1, s: preis(grund(l)) };
};
const zahle = p => { if (S.geld < p) { klang(170, .1, 'square', 120); return false; } S.geld -= p; return true; };
const melde = t => { const m = $('meldung'); m.textContent = t; m.classList.add('da'); clearTimeout(melde.t); melde.t = setTimeout(() => m.classList.remove('da'), 2200); };
const wort = i => WELTEN[S.w % WELTZAHL].p[i][0].replace(/\u00ad/g, '');

function ausbau(ziel, i) {
  const o = ziel === 'f' ? S.f[i] : S[ziel], p = paket(ziel === 'f' ? etagenPreis(i) : wegPreis, o.l);
  if (!zahle(p.s)) return;
  const vor = stufenBonus(o.l); o.l += p.n; klang(520, .08, 'triangle', 780);
  if (ziel === 'f') { const f = stufenBonus(o.l) / vor; if (f > 1) { melde(`${wort(i)} erreicht Lv. ${o.l}: Leistung ×${f}`); fanfare(); mannschaft(i); } }
  anzeige();
}
function freischalten() {
  const i = S.f.length; if (i >= N || !zahle(preis(freiPreis(i)))) return;
  const frueher = S.sitz[i], frei = reserve('f').some(m => m.id === frueher);   // nach einem Neustart kehrt der frühere Manager zurück
  S.f.push({ l: 1, m: frei ? frueher : 0, t: -1, k: 0 }); fanfare(); melde(`Stufe ${i + 1}: Du produzierst jetzt ${wort(i)}`);
  bauEtage(i); bauNaechste(); kopf(); anzeige(); sichern(true);
}

/* ---------- Aufbau der Seite ---------- */
const E = [];   // Elemente je Etage
const W = () => S.w % WELTZAHL;
const mannschaft = i => { const n = 1 + (S.f[i].l >= 10) + (S.f[i].l >= 50); if (E[i].n !== n) { E[i].n = n; E[i].crew.innerHTML = [...Array(n)].map((_, k) => mensch(i * 2 + k)).join(''); } };
function bauEtage(i) {
  const d = document.createElement('div'); d.className = 'etage';
  d.innerHTML = `<div class="szene"><div class="name">${WELTEN[W()].p[i][0]}</div>
    <div class="arbeiter"></div><div class="masch">${MASCHINE}${bild(W(), i)}</div><div class="band"></div>${'x'.repeat(3).replace(/x/g, `<div class="ware">${bild(W(), i)}</div>`)}
    <div class="stapel">${bild(W(), i)}</div><div class="kiste"><b></b></div>
    <button class="druck" aria-label="${wort(i)} herstellen"><span class="tipp">Tippen!</span></button><div class="posten"></div></div>
    <div class="pult"><h3></h3><div><div class="bis"><i></i></div><small></small></div><button class="kauf"><small></small><span></span></button></div><span class="eng">Engpass</span>`;
  $('etagen').append(d);
  const q = s => d.querySelector(s), e = E[i] = { d, szene: q('.szene'), crew: q('.arbeiter'), ware: [...d.querySelectorAll('.ware')], stapel: q('.stapel'), kiste: q('.kiste b'), druck: q('.druck'), posten: q('.posten'), lv: q('.pult h3'), bis: q('.bis i'), rate: q('.pult div small'), kauf: q('.kauf'), kaufN: q('.kauf small'), kaufP: q('.kauf span') };
  e.druck.onclick = () => { const f = S.f[i]; if (f.t < 0) f.t = 0; else f.t += .13; klang(300 + i * 30, .05); };
  e.kauf.onclick = () => ausbau('f', i);
  mannschaft(i);
}
function bauNaechste() {
  const i = S.f.length, w = W(), z = $('naechste');
  if (i < N) {
    z.innerHTML = `<div class="bau"><div class="oben"><div>${bild(w, i)}</div><div><h3>Stufe ${i + 1}: ${WELTEN[w].p[i][0]}</h3><p>Neue Etage mit fünffacher Grundleistung</p></div></div>
      <button class="gross" id="frei"><i></i><span></span></button>${i < N - 1 ? `<div class="bald" aria-label="Weitere Stufen">${[...Array(N - i - 1)].map((_, k) => bild(w, i + 1 + k)).join('')}</div>` : ''}</div>`;
    $('frei').onclick = freischalten;
  } else {
    const neu = S.offen === w && w < WELTZAHL - 1, n = w + 1;
    z.innerHTML = `<div class="bau"><div class="oben"><div>${bild(neu ? n : w, 0)}</div><div><h3>Stufe 10 geschafft!</h3><p>${neu ? `Setz ${WELTEN[w].name} zurück und eröffne die Welt „${WELTEN[n].name}“.` : `Setz ${WELTEN[w].name} zurück und spiele die Welt noch einmal mit fünffachem Tempo.`} Deine Manager bleiben hier.</p></div></div><button class="gross geht" id="reise">${neu ? `Neue Welt: ${WELTEN[n].name}` : 'Neu starten mit Tempo ×5'}</button></div>`;
    $('reise').onclick = reiseFrage;
  }
}
const farben = (el, c) => { for (const k in c) el.style.setProperty('--' + k, c[k]); };
function weltliste() {
  const h = WELTEN.map((x, i) => { const hier = i === S.w, zu = i > S.offen, a = hier ? S : S.andere[i], t = zu ? '' : `×${zahl(5 ** (i + a.r))}`;
    const text = hier ? `Du bist hier, Stufe ${S.f.length} von 10` : zu ? `${wortVon(i, 0)} bis ${wortVon(i, 9)}` : `Hinreisen, Stufe ${a.f.length} von 10`;
    return `<${hier || zu ? 'div' : `button data-w="${i}"`} class="welt ${zu ? 'zu' : ''} ${hier ? 'hier' : ''}" style="background:${x.c.acc}"><span class="wb">${bild(i, 0)}</span><span><b>${x.name}</b><small>${text}</small></span><strong>${t || 'Zu'}</strong></${hier || zu ? 'div' : 'button'}>`; }).join('');
  document.querySelectorAll('.weltliste').forEach(l => l.innerHTML = h);
}
const wortVon = (w, i) => WELTEN[w].p[i][0].replace(/\u00ad/g, '');
function kopf() {
  $('weltname').textContent = `${WELTEN[W()].name}: Stufe ${S.f.length}`;
  $('pips').innerHTML = [...Array(N)].map((_, i) => `<i class="${i < S.f.length ? 'an' : ''}"></i>`).join('');
  $('weltnr').textContent = `${W() + 1} / ${WELTZAHL}`; weltliste();
}
const pult = {};
function bauWelt() {
  const w = W(), c = WELTEN[w].c; farben(document.documentElement, c); document.documentElement.style.setProperty('--muster', MUSTER[WELTEN[w].muster]);
  $('ferne').style.backgroundImage = fernbild(w); $('laden').innerHTML = haus(w);
  $('kunden').innerHTML = [7, 4, 1].map((n, i) => mensch(n, ['#2f7fb5', '#e8a13a', '#5a9e4b'][i], false)).join('');
  $('bote').innerHTML = mensch(1) + `<div class="last">${bild(w, 0)}</div>`;
  $('kabine').innerHTML = mensch(2) + `<div class="last">${bild(w, 0)}</div><b></b><span class="tipp">Tippen!</span>`;
  $('buero').innerHTML = [['a', 'Aufzug'], ['v2', 'Verkauf']].map(([k, n]) => `<div class="pult" id="p-${k}"><span class="eng">Engpass</span><h3>${n}<span></span></h3><p></p><div class="posten"></div><button class="kauf"><small></small><span></span></button></div>`).join('');
  for (const k of ['a', 'v2']) { const q = s => $('p-' + k).querySelector(s); pult[k] = { d: $('p-' + k), lv: q('h3 span'), rate: q('p'), posten: q('.posten'), kauf: q('.kauf'), kaufN: q('.kauf small'), kaufP: q('.kauf span') };
    pult[k].kauf.onclick = () => ausbau(k); }
  E.length = 0; $('etagen').innerHTML = ''; S.f.forEach((_, i) => bauEtage(i));
  bauNaechste(); kopf(); anzeige();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', c.erde);
}

/* ---------- Simulation ---------- */
const TAKT = 3;
let verkauft = 0;
const fahrt = () => { const n = S.f.length, v = 1.4 + .3 * n; return { n, v, T: 2 * n / v + .6 }; };
function schritt(dt) {
  S.f.forEach((f, i) => {
    if (f.t < 0 && f.m) f.t = 0;
    if (f.t >= 0) { f.t += dt * wirkt(f, 'tempo') / TAKT; if (f.t >= 1) { f.k += leistung(i, f.l) * wirkt(f, 'menge') * TAKT; f.t = f.m ? f.t % 1 : -1; } }
  });
  const a = S.a, { n, v, T } = fahrt(), kap = wegLeistung(a.l) * T * wirkt(a, 'menge'), da = dt * wirkt(a, 'tempo');
  if (a.d === 0 && a.m && S.f.some(f => f.k > 0)) a.d = 1;
  if (a.d === 1) {
    const alt = a.p; a.p = Math.min(n, a.p + v * da);
    for (let i = 0; i < n; i++) if (i + 1 > alt && i + 1 <= a.p + 1e-9) { const x = Math.min(S.f[i].k, kap - a.last); a.last += x; S.f[i].k -= x; }
    if (a.p >= n || a.last >= kap * .9999) a.d = 2;
  } else if (a.d === 2) { a.p -= v * da; if (a.p <= 0) { a.p = 0; a.d = 3; a.t = .6; } }
  else if (a.d === 3) { a.t -= da; if (a.t <= 0) { S.v2.lager += a.last; a.last = 0; a.d = 0; } }
  const k = S.v2, vk = wegLeistung(k.l) * TAKT * wirkt(k, 'menge');
  if (k.t < 0 && k.m && k.lager > 0) k.t = 0;
  if (k.t === 0 && !k.last) { k.last = Math.min(k.lager, vk); k.lager -= k.last; }
  if (k.t >= 0) {
    k.t += dt * wirkt(k, 'tempo') / TAKT;
    if (k.t >= .5 && k.last) { const g = k.last * tempo() * geldFaktor(); S.geld += g; S.verdient += g; verkauft += g; k.last = 0; k.fertig = 1; }
    if (k.t >= 1) { k.t = k.m && k.lager > 0 ? 1e-9 : -1; if (k.t > 0) { k.last = Math.min(k.lager, vk); k.lager -= k.last; } }
  }
}
// auto = nur was ohne Tippen läuft, ohne zeitweise Fähigkeiten (für Abwesenheit)
const fluss = auto => ({ p: S.f.reduce((s, f, i) => s + (f.m || !auto ? etageJetzt(i, !auto) : 0), 0), a: S.a.m || !auto ? wegJetzt('a', !auto) : 0, v2: S.v2.m || !auto ? wegJetzt('v2', !auto) : 0 });
const einkommen = auto => { const x = fluss(auto); return Math.min(x.p, x.a, x.v2) * tempo() * (auto ? 1 : geldFaktor()); };
function abwesend(sek) {
  sek = Math.min(sek, 8 * 3600); const g = einkommen(true) * sek; if (sek < 60 || g < 1) return;
  S.geld += g; S.verdient += g;
  const h = Math.floor(sek / 3600), m = Math.floor(sek % 3600 / 60);
  $('offtext').textContent = `Deine Manager haben ${h ? h + ' Std. ' : ''}${m} Min. weitergearbeitet und verdient:`;
  $('offgeld').textContent = zahl(g); if (!$('dzurueck').open) $('dzurueck').showModal();
}

/* ---------- Anzeige ---------- */
const setze = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const klasse = (el, k, an) => { if (el.classList.contains(k) !== an) el.classList.toggle(k, an); };
function anzeige() {
  setze($('stand'), zahl(S.geld)); setze($('rate'), `${zahl(einkommen(false) * (S.turbo > 0 ? 2 : 1))} pro Sek.`);
  const x = fluss(false), min = Math.min(x.p, x.a, x.v2), t = tempo();
  const knopf = (e, grund, o) => { const p = paket(grund, o.l); setze(e.kaufN, `+${p.n} Lv.`); setze(e.kaufP, zahl(p.s)); klasse(e.kauf, 'geht', S.geld >= p.s); };
  for (const k of ['a', 'v2']) { const e = pult[k], o = S[k]; setze(e.lv, `Lv. ${o.l}`); setze(e.rate, `${zahl(wegJetzt(k) * t)}/s`); knopf(e, wegPreis, o); postenZeigen(e.posten, k);
    klasse(e.d, 'istengpass', x[k] === min && x[k] < x.p && (k === 'a' || x.a !== x.v2)); }
  S.f.forEach((f, i) => { const e = E[i]; setze(e.lv, `Lv. ${f.l}`); setze(e.rate, `${zahl(etageJetzt(i) * t)}/s`);
    const bis = MEILEN.find(m => m > f.l) || f.l, ab = [...MEILEN].reverse().find(m => m <= f.l) || 0; e.bis.style.width = `${bis > ab ? (f.l - ab) / (bis - ab) * 100 : 100}%`;
    knopf(e, etagenPreis(i), f); setze(e.kiste, zahl(f.k * t)); postenZeigen(e.posten, 'f', i);
    e.stapel.style.transform = `translateY(${f.k > 0 ? -Math.min(8, 2 + Math.log10(1 + f.k / leistung(i, f.l)) * 4) : 30}px)`; });
  // Etagen sind der Engpass, wenn Aufzug und Verkauf mehr schaffen: markiere die neueste
  E.forEach((e, i) => klasse(e.d, 'istengpass', i === S.f.length - 1 && x.p === min && x.p < x.a && !!S.a.m && !!S.v2.m));
  const fr = $('frei'); if (fr) { const p = preis(freiPreis(S.f.length)); klasse(fr, 'geht', S.geld >= p); setze(fr.lastChild, `Freischalten für ${zahl(p)}`); fr.firstChild.style.width = Math.min(100, S.geld / p * 100) + '%'; }
  setze($('lagerwert'), zahl(S.v2.lager * t)); setze($('kabine').querySelector('b'), zahl(S.a.last * t));
  setze($('menge').lastChild, S.menge === 'max' ? 'Max' : '×' + S.menge);
  const tb = $('turbo'); setze(tb.children[1], S.turbo > 0 ? 'Läuft noch' : S.pause > 0 ? 'Wieder in' : 'Stoßzeit');
  setze(tb.children[2], S.turbo > 0 ? `${Math.ceil(S.turbo)} s` : S.pause > 0 ? `${Math.floor(S.pause / 60)}:${String(Math.ceil(S.pause) % 60).padStart(2, '0')}` : 'Tempo ×2');
  tb.firstChild.style.transform = `scaleX(${S.turbo > 0 ? S.turbo / 60 : S.pause > 0 ? 1 - S.pause / 240 : 1})`;
  if ($('dchef').open) chefKnoepfe();
}
let H = 122, H0 = 180, weg = 200, bandweite = [];
function masse() { const e = E[0]; H = e.d.offsetHeight; H0 = $('buero').offsetHeight; weg = $('laden').offsetLeft + 4; $('schacht').style.height = H0 + H * S.f.length + 'px'; const b = e.szene.offsetWidth; bandweite = [38, b - 74]; }
function male() {
  S.f.forEach((f, i) => { const e = E[i], an = f.t >= 0; klasse(e.szene, 'laeuft', an); klasse(e.druck, 'ruht', !an && !f.m);
    e.ware.forEach((w, k) => { const u = an && k < e.n ? (f.t - .3 - k * .12) / .46 : -1, da = u > 0 && u < 1; w.style.opacity = da ? 1 : 0; if (da) w.style.transform = `translate(${bandweite[1] + (bandweite[0] - bandweite[1]) * u}px,${u > .85 ? -(1 - Math.abs(u - .92) / .08) * 9 : 0}px)`; }); });
  const a = S.a, y = a.p < 1 ? a.p * H0 : H0 + (a.p - 1) * H; $('kabine').style.transform = `translateY(${y}px)`; $('seil').style.transform = `scaleY(${(y + 30) / (H0 + H * S.f.length)})`;
  $('kabine').querySelector('.last').style.opacity = a.last > 0 ? 1 : 0; klasse($('kabine'), 'ruht', a.d === 0 && !a.m && S.f.some(f => f.k > 0));
  const k = S.v2, hin = k.t < 0 ? 0 : k.t < .5 ? k.t * 2 : 2 - k.t * 2; const b = $('bote');
  b.style.transform = `translate(${40 + (weg - 40) * hin}px,${k.t >= 0 && !ruhig ? -Math.abs(Math.sin(k.t * 30)) * 3 : 0}px)`; b.lastChild.style.opacity = k.last > 0 ? 1 : 0;
  klasse($('tippladen'), 'ruht', k.t < 0 && !k.m && k.lager > 0);
  if (verkauft) { const p = document.createElement('span'); p.className = 'plus'; p.textContent = '+' + zahl(verkauft); p.style.cssText = `left:${weg - 10}px;bottom:78px`; verkauft = 0; $('platz').append(p); setTimeout(() => p.remove(), 1100); }
}

/* ---------- Manager: Bedienung ---------- */
let wo = ['a', 0];                                  // Arbeitsplatz, dessen Fenster offen ist
const reserve = z => S.mg.filter(m => m.z === z && !posten(S).some(([, o]) => o.m === m.id));
function postenZeigen(el, z, i = 0) {
  const o = platz(z, i), c = chef(o), key = c ? `${c.id}-${c.r}-${ausV}` : 'leer';
  if (el.dataset.key !== String(key)) {
    el.dataset.key = key; klasse(el, 'besetzt', !!c);
    el.innerHTML = c ? `<button class="gesicht" aria-label="Manager ${esc(chefName(c))}, ${SELTEN[c.r].n}: ansehen oder austauschen">${kopfbild(c)}</button><button class="faeh" style="--sel:${SELTEN[c.r].c}" aria-label="Fähigkeit ${faehigName(c)} starten">${faehigBild(c.fa)}<b></b></button><span class="wer"><b>${esc(chefName(c))}</b>${SELTEN[c.r].n}</span>`
      : `<button class="chef"><small>Manager</small><span></span></button>`;
    el.firstChild.onclick = () => chefFenster(z, i);
    if (c) el.children[1].onclick = () => faehigStart(z, i);
  }
  if (c) { const b = el.children[1]; setze(b.lastChild, c.an > 0 ? uhr(c.an) : c.cd > 0 ? uhr(c.cd) : ''); klasse(b, 'an', c.an > 0); klasse(b, 'bereit', !c.an && !c.cd); }
  else { const frei = reserve(z).length, p = preis(anwerbPreis(z)); setze(el.firstChild.lastChild, frei ? 'einsetzen' : zahl(p)); klasse(el.firstChild, 'geht', !!frei || S.geld >= p); }
}
function faehigStart(z, i) {
  const c = chef(platz(z, i)); if (!c) return;
  if (zuender(c)) { klang(500, .3, 'triangle', 1200); melde(`${ortName(z, i)}: ${faehigName(c)}, ${dauerText(c)}`); anzeige(); }
  else melde(c.an > 0 ? `Läuft noch ${uhr(c.an)}` : `Wieder bereit in ${uhr(c.cd)}`);
}
const karte = (c, knopf = '') => `<div class="karte" style="--sel:${SELTEN[c.r].c}">${kopfbild(c)}<div><b>${esc(chefName(c))}</b><em>${SELTEN[c.r].n}</em><small class="kann"><i>${faehigBild(c.fa)}</i><span><strong>${faehigName(c)}</strong>${dauerText(c)}${c.r >= AUTO_AB ? ', startet von selbst' : ''}</span></small></div>${knopf ? `<div class="taten">${knopf}</div>` : ''}</div>`;
const erloes = m => Math.floor(m.kp / 2);
const verkaufKnopf = m => `<button class="vk" data-vk="${m.id}">Verkaufen<small>+${zahl(erloes(m))}</small></button>`;
const aufKnopf = m => m.r < SELTEN.length - 1 ? `<button class="auf" data-auf="${m.id}">Aufwerten<small>mit Werbung</small></button>` : '';
function verkaufen(b, danach) {                     // zweimal tippen, damit nichts aus Versehen weg ist
  if (!b.dataset.ja) { b.dataset.ja = 1; b.firstChild.textContent = 'Wirklich?'; return; }
  const m = S.mg.find(x => x.id === +b.dataset.vk); if (!m) return;
  for (const [, o] of posten(S)) if (o.m === m.id) o.m = 0;
  S.mg = S.mg.filter(x => x !== m); S.geld += erloes(m); klang(700, .15, 'triangle', 500); melde(`${chefName(m)} verkauft: +${zahl(erloes(m))}`); danach(); anzeige(); sichern();
}
function chefFenster(z, i = 0) { wo = [z, i]; chefMalen(); if (!$('dchef').open) $('dchef').showModal(); $('dchef').scrollTop = 0; }
function chefMalen() {
  const [z, i] = wo, c = chef(platz(z, i));
  $('chefort').textContent = `Manager: ${ortName(z, i)}`;
  $('chefjetzt').innerHTML = c ? karte(c, aufKnopf(c) + verkaufKnopf(c)) : `<p class="leer">Hier arbeitet noch niemand. Mit einem Manager läuft ${z === 'f' ? 'diese Etage' : z === 'a' ? 'der Aufzug' : 'die Lieferung in den Laden'} ganz von allein.</p>`;
  $('chefstart').hidden = !c;
  const orte = new Map(posten(S).map(([zz, o], k) => [o.m, zz === 'f' ? wort(k) : ''])), andere = S.mg.filter(m => m.z === z && m !== c).sort((a, b) => b.r - a.r || a.id - b.id);
  $('chefliste').innerHTML = andere.length ? `<h3>Andere Manager</h3>${andere.map(m => karte(m, `<button class="wahl" data-id="${m.id}">${orte.get(m.id) ? `Tauschen<small>${orte.get(m.id)}</small>` : 'Einsetzen'}</button>${aufKnopf(m)}${verkaufKnopf(m)}`)).join('')}` : '';
  document.querySelectorAll('#dchef .vk').forEach(b => b.onclick = () => verkaufen(b, chefMalen));
  $('chefliste').querySelectorAll('.wahl').forEach(b => b.onclick = () => { einsetzen(+b.dataset.id, z, i); chefMalen(); });
  $('bestens').hidden = !S.mg.length || !andere.length; chefKnoepfe();
}
function chefKnoepfe() {
  const [z, i] = wo, c = chef(platz(z, i)), p = preis(anwerbPreis(z));
  if (c) { const b = $('chefstart'); setze(b, c.an > 0 ? `Fähigkeit läuft: ${uhr(c.an)}` : c.cd > 0 ? `Erholt sich: ${uhr(c.cd)}` : `${faehigName(c)} starten`); b.disabled = c.an > 0 || c.cd > 0; }
  setze($('anwerben').lastChild, `Glücksrad drehen für ${zahl(p)}`); klasse($('anwerben'), 'geht', S.geld >= p);
}
function einsetzen(id, z, i) {
  const o = platz(z, i), alt = o.m; if (alt === id) return; const von = posten(S).find(([, x]) => x.m === id);
  if (von) von[1].m = alt; o.m = id; klang(440, .15, 'triangle', 880); anzeige(); sichern();
}
function bestens() {                                // beste Manager auf die wertvollsten Plätze
  for (const z of ['a', 'v2', 'f']) { const pool = S.mg.filter(m => m.z === z).sort((a, b) => b.r - a.r || staerke(b) - staerke(a)), orte = z === 'f' ? [...S.f].reverse() : [S[z]]; orte.forEach((o, k) => o.m = pool[k]?.id || 0); }
  klang(440, .2, 'triangle', 990); chefMalen(); anzeige(); sichern(); melde('Die besten Manager sind im Einsatz');
}
let rad = null;
function anwerben() {
  const [z, i] = wo, kp = preis(anwerbPreis(z)); if (!zahle(kp)) return;
  S.hn[z]++; const c = neuerChef(S, z, kp), o = platz(z, i), leer = !o.m; if (leer) o.m = c.id;
  sichern(true); anzeige();
  const ZIEL = 38, feld = k => k === ZIEL ? c : { id: k, z, r: wuerfle(), n: zufallsLook(S) };
  const st = $('streifen'); st.innerHTML = [...Array(ZIEL + 5)].map((_, k) => { const m = feld(k); return `<div style="--sel:${SELTEN[m.r].c}">${kopfbild(m)}<b>${SELTEN[m.r].n}</b></div>`; }).join('');
  $('raderg').hidden = true; $('radtext').hidden = false; $('drad').style.removeProperty('--sel'); if (!$('drad').open) $('drad').showModal();
  const B = 112, ende = ZIEL * B + B / 2 + (Math.random() - .5) * 70, mitte = st.parentNode.offsetWidth / 2, t0 = performance.now(), D = ruhig ? 1 : 4600; let feldAlt = 0;
  rad = { c, z, i, leer, fertig: false, schluss: false };
  const dreh = jetzt => { if (!rad || rad.fertig || rad.c !== c) return;
    const u = rad.schluss ? 1 : Math.min(1, (jetzt - t0) / D), x = ende * (1 - (1 - u) ** 3.6); st.style.transform = `translateX(${mitte - x}px)`;
    const f = Math.floor(x / B); if (f !== feldAlt) { feldAlt = f; klang(620 + f % 2 * 80, .03, 'square'); }
    if (u < 1) requestAnimationFrame(dreh); else setTimeout(() => radErgebnis(c), rad.schluss || ruhig ? 0 : 350); };
  requestAnimationFrame(dreh);
}
function radErgebnis(c) {
  if (!rad || rad.fertig || rad.c !== c) return; rad.fertig = true;
  $('drad').style.setProperty('--sel', SELTEN[c.r].c); $('radtext').hidden = true; $('raderg').hidden = false;
  $('radkarte').innerHTML = karte(c); $('raeinsatz').textContent = rad.leer ? 'An die Arbeit!' : `Bei ${ortName(rad.z, rad.i)} einsetzen`; $('rareserve').hidden = rad.leer;
  if (c.r >= 2) fanfare(); if (c.r >= 3) setTimeout(fanfare, 420); else if (c.r < 2) klang(523, .2, 'triangle', 700);
  $('raeinsatz').focus({ preventScroll: true });
}
const radZu = () => { rad = null; if ($('drad').open) $('drad').close(); chefMalen(); };
$('anwerben').onclick = anwerben; $('bestens').onclick = bestens; $('chefstart').onclick = () => faehigStart(...wo);
$('radfeld').onclick = () => { if (rad) rad.schluss = true; };
$('drad').addEventListener('cancel', e => { e.preventDefault(); if (rad && !rad.fertig) rad.schluss = true; else radZu(); });
$('raeinsatz').onclick = () => { if (!rad) return; if (!rad.leer) einsetzen(rad.c.id, rad.z, rad.i); radZu(); $('dchef').close(); };
$('rareserve').onclick = radZu;
$('chancen').innerHTML = SELTEN.map(s => `<span style="--sel:${s.c}">${s.n}<b>${s.p} %</b></span>`).join('');

/* ---------- Aufwerten mit Werbung ---------- */
const FELDER = 10;                                  // ein Gewinnfeld von zehn = 10 %
let auf = null, winkel = 0;
function aufwertenFenster(id) {
  const m = S.mg.find(x => x.id === id); if (!m || m.r >= SELTEN.length - 1) return;
  auf = { m, laeuft: false }; aufMalen(); $('auftext').textContent = 'Eins von zehn Feldern gewinnt. Bei einer Niete behältst du deinen Manager.'; if (!$('dauf').open) $('dauf').showModal();
}
function aufMalen() {
  const m = auf.m, ziel = SELTEN[m.r + 1]; $('aufkarte').innerHTML = karte(m);
  $('auftitel').textContent = ziel ? `${SELTEN[m.r].n} zu ${ziel.n}` : 'Legendary erreicht!'; $('aufrad').hidden = !ziel; $('aufstart').hidden = !ziel;
  if (ziel) $('scheibe').style.setProperty('--sel', ziel.c);
}
async function aufwerten() {
  if (!auf || auf.laeuft) return; const { m } = auf; auf.laeuft = true; $('aufstart').disabled = $('aufzu').disabled = true;
  const gesehen = await werbungZeigen();
  if (!gesehen || !S.mg.includes(m)) { $('auftext').textContent = 'Der Spot lief nicht bis zum Ende, deshalb gibt es keine Drehung.'; return aufFertig(); }
  const feld = Math.floor(Math.random() * FELDER), gewinn = feld === 0; if (gewinn) m.r++; sichern(true);   // Ergebnis steht fest und ist gesichert, bevor sich das Rad dreht
  $('auftext').textContent = 'Das Rad dreht sich …';
  const von = winkel % 360, bis = 360 * 7 - feld * 36 + (Math.random() - .5) * 26, D = ruhig ? 1 : 4500; winkel = bis;
  $('scheibe').animate([{ transform: `rotate(${von}deg)` }, { transform: `rotate(${bis}deg)` }], { duration: D, easing: 'cubic-bezier(.12,.7,.1,1)', fill: 'forwards' });
  if (!ruhig) for (let k = 0; k < 26; k++) setTimeout(() => klang(620 + k % 2 * 80, .03, 'square'), 4000 * (k / 26) ** 2);
  setTimeout(() => {
    if (gewinn) { fanfare(); setTimeout(fanfare, 420); aufMalen(); $('auftext').textContent = `Geschafft! ${chefName(m)} ist jetzt ${SELTEN[m.r].n}.`; }
    else { klang(300, .3, 'triangle', 180); $('auftext').textContent = `Diesmal eine Niete. ${chefName(m)} bleibt ${SELTEN[m.r].n}.`; }
    aufFertig(); }, D + 250);
}
function aufFertig() { auf.laeuft = false; $('aufstart').disabled = $('aufzu').disabled = false; if ($('dchef').open) chefMalen(); if ($('dinv').open) inventar(); anzeige(); }
$('aufstart').onclick = aufwerten; $('aufzu').onclick = () => $('dauf').close();
$('dauf').addEventListener('cancel', e => { if (auf?.laeuft) e.preventDefault(); });
document.addEventListener('click', e => { const b = e.target.closest('[data-auf]'); if (b) aufwertenFenster(+b.dataset.auf); });

/* ---------- Inventar ---------- */
let filter = 'alle', waehlt = 0;
function inventar() {
  const teile = [['alle', 'Alle'], ['f', 'Etagen'], ['a', 'Aufzug'], ['v2', 'Verkauf']], zeigt = m => filter === 'alle' || m.z === filter;
  const sortiert = l => l.filter(zeigt).sort((a, b) => b.r - a.r || staerke(b) - staerke(a) || a.id - b.id);
  $('ifilter').innerHTML = teile.map(([k, n]) => `<button data-f="${k}" class="${k === filter ? 'an' : ''}" aria-pressed="${k === filter}">${n} ${k === 'alle' ? S.mg.length : S.mg.filter(m => m.z === k).length}</button>`).join('');
  const orte = new Map(posten(S).map(([z, o], k) => [o.m, ortName(z, k)])), hier = sortiert(S.mg), art = { f: 'Etagen', a: 'Aufzug', v2: 'Verkauf' };
  let h = `<h3>${WELTEN[S.w].name}</h3>` + (hier.length ? hier.map(m => `<div class="eintrag"><p>${orte.has(m.id) ? `Arbeitet: ${orte.get(m.id)}` : `In Reserve, für ${art[m.z]}`}</p>` + karte(m, `<button class="wahl" data-ein="${m.id}">${m.z === 'f' ? orte.has(m.id) ? 'Versetzen' : 'Einsetzen' : orte.has(m.id) ? 'Im Einsatz' : 'Einsetzen'}</button>${aufKnopf(m)}${verkaufKnopf(m)}`)
    + (waehlt === m.id ? `<div class="wohin"><span>Auf welche Etage?</span>${S.f.map((f, k) => `<button data-et="${k}" style="--sel:${chef(f) ? SELTEN[chef(f).r].c : '#fff'}" aria-label="${wort(k)}">${bild(S.w, k)}</button>`).join('')}</div>` : '') + '</div>').join('')
    : `<p class="leer">${S.mg.length ? 'In dieser Gruppe hast du noch niemanden.' : 'Hier hast du noch keine Manager. Tippe in der Fabrik auf „Manager“, um am Glücksrad zu drehen.'}</p>`);
  for (const [w, a] of Object.entries(S.andere)) { const l = sortiert(a.mg); if (l.length) h += `<h3>${WELTEN[w].name}</h3><p>Diese Manager arbeiten nur in ihrer Welt.</p>` + l.map(m => karte(m)).join(''); }
  $('iliste').innerHTML = h; $('ibest').hidden = !reserve('f').length && !reserve('a').length && !reserve('v2').length;
}
$('ifilter').onclick = e => { const b = e.target.closest('button'); if (b) { filter = b.dataset.f; waehlt = 0; inventar(); } };
$('iliste').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.auf) return;
  if (d.vk) return verkaufen(b, inventar);
  if (d.et) { einsetzen(waehlt, 'f', +d.et); waehlt = 0; return inventar(); }
  const m = S.mg.find(x => x.id === +d.ein); if (!m) return;
  if (m.z === 'f') waehlt = waehlt === m.id ? 0 : m.id; else if (S[m.z].m !== m.id) einsetzen(m.id, m.z, 0);
  inventar(); };
$('ibest').onclick = () => { bestens(); inventar(); };
$('invknopf').onclick = () => { waehlt = 0; inventar(); $('dinv').showModal(); $('dinv').scrollTop = 0; };

/* ---------- Schleife ---------- */
let letzte = Date.now(), text = 0, spar = 0, gastIn = 70, gastDa = 0;
function runde() {
  const jetzt = Date.now(); let dt = (jetzt - letzte) / 1000; letzte = jetzt;
  if (dt > 5) { abwesend(dt); dt = 0; }
  if (dt > 0) {
    S.sp += dt;
    if (S.turbo > 0) { S.turbo -= dt; if (S.turbo <= 0) { S.turbo = 0; S.pause = 240; } } else if (S.pause > 0) S.pause = Math.max(0, S.pause - dt);
    chefUhr(dt);
    let rest = dt * (S.turbo > 0 ? 2 : 1); while (rest > 0) { const s = Math.min(.1, rest); schritt(s); rest -= s; }
    if (gastDa > 0) { gastDa -= dt; if (gastDa <= 0) { $('gast').hidden = true; gastIn = 80 + Math.random() * 60; } }
    else if (S.a.m && S.v2.m && (gastIn -= dt) <= 0) { gastDa = 14; const g = $('gast'); g.innerHTML = mensch(Math.floor(Math.random() * 9), '#2c3646', false) + `<span><small>Stammgast zahlt</small><b>+${zahl(trinkgeld())}</b></span>`; g.hidden = false; }
    if ((spar += dt) > 5) { spar = 0; sichern(); }
  }
  masseAlt !== S.f.length && (masse(), masseAlt = S.f.length);
  male(); if ((text += dt) > .12) { text = 0; anzeige(); }
  requestAnimationFrame(runde);
}
let masseAlt = 0;
const trinkgeld = () => Math.max(10 * tempo(), einkommen(true) * 45);
$('gast').onclick = () => { const g = trinkgeld(); S.geld += g; S.verdient += g; $('gast').hidden = true; gastDa = 0; gastIn = 80 + Math.random() * 60; klang(700, .25, 'triangle', 1400); melde(`Trinkgeld: +${zahl(g)}`); anzeige(); };

/* ---------- Weltwechsel ---------- */
function vorhang(w, text, tun) {
  const v = $('vorhang'); v.style.background = WELTEN[w].c.s1; v.style.color = [3, 7, 9].includes(w) ? '#fff' : '#241812';
  v.innerHTML = `${bild(w, 0)}<h2>${WELTEN[w].name}</h2><p>${text}</p>`; v.hidden = false; fanfare(); tun();
  setTimeout(() => { bauWelt(); masseAlt = 0; scrollTo(0, 0); }, ruhig ? 0 : 700); setTimeout(() => v.hidden = true, ruhig ? 1200 : 2800);
}
// Aktive Welt ablegen und eine andere hervorholen
function wechsle(w) {
  S.wz = Date.now(); S.andere[S.w] = Object.fromEntries(WELTFELDER.map(k => [k, S[k]]));
  Object.assign(S, S.andere[w] || frischeWelt(w)); delete S.andere[w]; verkauft = 0;
}
function reisen(w) {
  if (w === S.w || w > S.offen || !$('vorhang').hidden) return; $('dwelten').close();
  const sek = (Date.now() - (S.andere[w]?.wz || Date.now())) / 1000;
  vorhang(w, `Tempo ×${zahl(5 ** (w + (S.andere[w]?.r || 0)))}`, () => wechsle(w)); sichern(true); setTimeout(() => abwesend(sek), ruhig ? 1300 : 2900);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-w]'); if (b) reisen(+b.dataset.w); });
const oeffnetNeu = () => S.offen === S.w && S.w < WELTZAHL - 1;
function reiseFrage() {
  const neu = oeffnetNeu(), n = neu ? S.w + 1 : S.w, alt = WELTEN[S.w].name; $('reisebild').style.background = WELTEN[n].c.s1; $('reisebild').innerHTML = [0, 4, 9].map(i => bild(n, i)).join('');
  $('reisetitel').textContent = neu ? `Auf zu ${WELTEN[n].name}?` : `${alt} neu starten?`;
  $('reisetext').textContent = `${alt} beginnt wieder bei Stufe 1 mit null Geld, aber mit fünffachem Tempo. Alle Manager, die du dort hast, bleiben dort.${neu ? ` In ${WELTEN[n].name} startest du ganz neu und gewinnst neue Manager. Du kannst jederzeit zurückreisen.` : ''}`;
  $('reisego').textContent = neu ? `${WELTEN[n].name} eröffnen` : 'Neu starten mit Tempo ×5'; $('dreise').showModal();
}
$('reisego').onclick = () => {
  if (S.f.length < N) return; $('dreise').close(); const neu = oeffnetNeu(), ziel = neu ? S.w + 1 : S.w;
  vorhang(ziel, neu ? `Welt ${ziel + 1} von 10 ist offen!` : `Alles auf Anfang, Tempo ×${zahl(tempo() * 5)}`, () => {
    const { mg, nid, sitz, f, a, v2 } = S, alteSitze = f.map(x => x.m); Object.assign(S, frischeWelt(S.w, S.r + 1), { mg, nid, sitz: alteSitze });
    S.f[0].m = alteSitze[0]; S.a.m = a.m; S.v2.m = v2.m;
    mg.forEach(m => { m.an = m.cd = 0; m.kp = Math.min(m.kp, preis(m.z === 'f' ? 30 : 50)); });   // sonst gäbe ein Verkauf nach dem Neustart zu viel Startgeld
    if (neu) { S.offen = ziel; wechsle(ziel); }
  }); sichern(true);
};

/* ---------- Bedienung ---------- */
$('kabine').onclick = () => { if (S.a.d === 0) S.a.d = 1; klang(240, .08, 'triangle', 200); };
$('tippladen').onclick = () => { if (S.v2.t < 0 && S.v2.lager > 0) S.v2.t = 0; klang(380, .06); };
$('menge').onclick = () => { S.menge = { 1: 10, 10: 'max', max: 1 }[S.menge]; klang(480, .05); anzeige(); };
$('turbo').onclick = () => { if (S.turbo > 0 || S.pause > 0) return; S.turbo = 60; fanfare(); melde('Stoßzeit! 60 Sekunden doppeltes Tempo'); anzeige(); };
$('weltknopf').onclick = () => { weltliste(); $('dwelten').showModal(); };
const tonText = () => $('ton').textContent = S.ton ? 'Ton ausschalten' : 'Ton einschalten';
const speicherText = () => $('speicher').textContent = wolkeBereit ? 'Dein Spielstand wird automatisch in deinem Claude-Konto gesichert.' : 'Dein Spielstand wird automatisch in diesem Browser gesichert.';
const neuZeichnen = () => { ausV++; anzeige(); if ($('dchef').open) chefMalen(); if ($('dinv').open) inventar(); };
Gestalter({ stand: () => S, look: lookVon, melde, klang, geaendert: () => { neuZeichnen(); sichern(true); } });
let sicher = 0;
$('menueknopf').onclick = () => { sicher = 0; $('loeschen').textContent = 'Spielstand löschen'; tonText(); speicherText(); $('dmenue').showModal(); };
$('ton').onclick = () => { S.ton = !S.ton; tonText(); klang(600); sichern(); };
$('loeschen').onclick = () => { if (!sicher++) { $('loeschen').textContent = 'Wirklich alles löschen? Nochmal tippen'; return; }
  S = neuesSpiel({ gen: S.gen + 1, ton: S.ton, aus: S.aus, zu: S.zu }); $('dmenue').close(); bauWelt(); masseAlt = 0; scrollTo(0, 0); sichern(true); };
addEventListener('resize', () => masseAlt = 0);
addEventListener('visibilitychange', () => { if (document.hidden) sichern(true); });
addEventListener('pagehide', () => sichern(true));

/* ---------- Start ---------- */
fotosLaden().then(n => n && neuZeichnen()).catch(() => {});   // eigene Fotos liegen nur auf diesem Gerät
function laden(roh) { try { const s = typeof roh === 'string' ? JSON.parse(roh) : roh; return gueltig(s) ? nachruesten(s) : null; } catch { return null; } }
function uebernimm(s) { S = s; const sek = (Date.now() - S.wz) / 1000; bauWelt(); masseAlt = 0; letzte = Date.now(); if (sek > 5) abwesend(sek); }
function start(heiss) {
  let l = null; try { l = laden(localStorage.getItem(SCHLUESSEL)); } catch {}
  const h = laden(heiss?.s); if (h && (!l || weiter(h, l))) l = h;
  if (l) uebernimm(l); else bauWelt();
  requestAnimationFrame(runde); document.fonts?.ready.then(() => masseAlt = 0);
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ s: JSON.stringify({ ...S, zeit: Date.now(), wz: Date.now() }) }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
(async () => {
  if (!window.claude?.use) return;
  const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return;
  const doc = db.doc(`data/users/${id}/stand`), snap = await doc.get();
  if (snap.metadata?.fromCache && !snap.exists) return;
  const c = snap.exists ? laden(snap.data().j) : null; if (c && weiter(c, S)) uebernimm(c);
  wolke = doc; wolkeBereit = true; sichern(true); speicherText();
})().catch(() => {});
}
