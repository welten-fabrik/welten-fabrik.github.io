{
const $ = id => document.getElementById(id);
const N = STUFEN, WELTZAHL = WELTEN.length, SCHLUESSEL = 'welten-fabrik-1';
const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Kurzformen: die Regeln aus regeln.js für den aktuellen Spielstand
const tempo = () => tempoVon(S), kosten = x => preis(S, x), einkommen = auto => einkommenVon(S, auto);

/* ---------- Spielstand ---------- */
// Jede Welt hat eigenes Geld, eigene Etagen und eigene Manager. S = aktive Welt + Einstellungen, S.andere = ruhende Welten.
const WELTFELDER = ['w', 'r', 'geld', 'verdient', 'f', 'a', 'v2', 'mg', 'nid', 'hn', 'sitz', 'wz'];
const frischeWelt = (w, r = 0) => ({ w, r, geld: 0, verdient: 0, f: [neueEtage()], a: neuerAufzug(), v2: neuerVerkauf(), mg: [], nid: 1, hn: { f: 0, a: 0, v2: 0 }, sitz: [], wz: Date.now() });
const neuesSpiel = (alt = {}) => ({ v: 2, gen: alt.gen || 0, ton: alt.ton ?? true, menge: 1, offen: 0, sp: 0, aus: alt.aus || {}, zu: alt.zu || [], andere: {}, zahlen: alt.zahlen ?? true, turbo: 0, pause: 0, zeit: Date.now(), ...frischeWelt(0) });
let S = neuesSpiel();
const rang = s => [s.gen, s.offen, s.sp, s.f.length, s.verdient];
const weiter = (a, b) => { const x = rang(a), y = rang(b); for (let i = 0; i < 5; i++) if (x[i] !== y[i]) return x[i] > y[i]; return a.zeit > b.zeit; };
const gueltig = s => s && (s.v === 1 || s.v === 2) && Number.isInteger(s.w) && s.w >= 0 && Array.isArray(s.f) && s.f.length && s.f.length <= N && Number.isFinite(s.geld) && s.a && s.v2;
const posten = s => [...s.f.map(o => ['f', o]), ['a', s.a], ['v2', s.v2]];
const PLATZARTEN = ['f', 'a', 'v2'];
// Aussehen: S.aus = eigene Änderungen, S.zu = ausgeschaltete (die ersten zehn sind immer dabei). Fähigkeit und Aussehen hängen nicht zusammen.
const zufallsLook = s => { const l = LOOKS.map((_, i) => i).filter(i => i < FEST || !s.zu?.includes(i)); return l[Math.floor(Math.random() * l.length)]; };
const lookVon = n => S.aus[n] ? { ...LOOKS[n], ...S.aus[n] } : LOOKS[n];
const chefName = c => lookVon(c.n).name;
const neuerChef = (s, z, kp) => { const m = { id: s.nid++, z, r: wuerfle(), fa: wuerfleFaehig(), n: zufallsLook(s), kp, an: 0, cd: 0 }; s.mg.push(m); return m; };
let umgestellt = false;                             // Stand aus der Zeit vor den Köchen: Hinweis zeigen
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
    if (pruefeWelt(x)) umgestellt = true;
  }
  s.v = 2; s.zahlen ??= true; return s;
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
// Halbroboter: rechte Seite aus Metall. Roboter: ganz aus Metall.
const arbeiter = (art, n) => art === 0 ? mensch(n) : art === 1 ? mensch(n).replace('</svg>', '<path d="M16 19H20Q25 19 25 24V38H16Z" fill="#a9b5bf"/><rect x="23" y="22" width="6" height="13" rx="2" fill="#8b99a5"/><circle cx="26" cy="35.500" r="3" fill="#4aa8f0"/><rect x="17" y="35" width="6" height="10" rx="1.500" fill="#8b99a5"/><path d="M16 9.500H24.400Q25 16 20.500 19.300Q18.500 20.600 16 20.500Z" fill="#a9b5bf"/><circle cx="19.500" cy="13" r="2.400" fill="#241812"/><circle cx="19.500" cy="13" r="1.300" fill="#ff4a30"/><circle cx="18.500" cy="28" r="1.200" fill="#4aa8f0"/></svg>')
  : '<svg class="mensch" viewBox="0 0 32 46" aria-hidden="true"><path d="M16 5V1.500" stroke="#5d6975" stroke-width="1.600"/><circle cx="16" cy="1.800" r="1.800" fill="#ff4a30"/><rect x="6" y="4.500" width="20" height="14" rx="4" fill="#c2ced8"/><rect x="6" y="4.500" width="6" height="14" rx="3" fill="#fff6"/><rect x="8.500" y="8" width="15" height="7" rx="3" fill="#241812"/><circle cx="12.500" cy="11.500" r="1.900" fill="#50dcff"/><circle cx="19.500" cy="11.500" r="1.900" fill="#50dcff"/><rect x="14" y="18" width="4" height="3" fill="#5d6975"/><rect x="5" y="20.500" width="22" height="17" rx="4" fill="#a9b5bf"/><rect x="5" y="20.500" width="6" height="17" rx="3" fill="#fff5"/><rect x="11" y="24" width="10" height="7" rx="2" fill="var(--uni)"/><circle cx="16" cy="27.500" r="1.800" fill="#50dcff"/><rect x="1" y="22" width="4.500" height="12" rx="2" fill="#7d8b97"/><rect x="26.500" y="22" width="4.500" height="12" rx="2" fill="#7d8b97"/><rect x="7" y="37.500" width="18" height="7" rx="3.500" fill="#4a545e"/><circle cx="11" cy="41" r="1.500" fill="#a9b5bf"/><circle cx="16" cy="41" r="1.500" fill="#a9b5bf"/><circle cx="21" cy="41" r="1.500" fill="#a9b5bf"/></svg>';
const PFEIL = '<svg class="pfeil" viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1L19 11H13.500V21H6.500V11H1Z"/></svg>';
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
const platz = (z, i) => platzIn(S, z, i), chef = o => chefVon(S, o);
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
const zahle = p => { if (S.geld < p) { klang(170, .1, 'square', 120); return false; } S.geld -= p; return true; };
const melde = t => { const m = $('meldung'); m.textContent = t; m.classList.add('da'); clearTimeout(melde.t); melde.t = setTimeout(() => m.classList.remove('da'), 2200); };
const wort = i => WELTEN[S.w % WELTZAHL].p[i][0].replace(/\u00ad/g, '');

const artName = (z, art) => art === 1 ? 'Halbroboter' : art === 2 ? 'Roboter' : z === 'f' ? BERUF[S.w] : 'Träger';
// Beschriftung: was der nächste Ausbau bringt
const ausbauText = (z, i, was) => {
  const o = platz(z, i);
  if (was === 'b') { const n = (z === 'f' ? KISTENPLATZ : z === 'a' ? AUFZUG : LAGER)[o.b]; return n ? `${z === 'a' ? 'Kabine' : 'Kiste'}: ${n}` : null; }
  const n = naechster(o.l); return n ? `${n.neu && n.nr > 1 && !n.art ? 'Neu: ' : ''}${artName(z, n.art)} ${n.nr}` : null;
};
function ausbau(z, i, was) {
  const o = platz(z, i), p = paket(S, z, i, was, S.menge); if (!p || !zahle(p.s)) return;
  const neu = was === 'l' && naechster(o.l)?.neu; o[was] += p.n; if (neu) fanfare(); else klang(520, .08, 'triangle', 780);
  mannschaft(); anzeige();
}
function freischalten() {
  const i = S.f.length; if (i >= N) return reiseFrage(); if (!zahle(kosten(freiPreis(i)))) return;
  const frueher = S.sitz[i], frei = reserve('f').some(m => m.id === frueher);   // nach einem Neustart kehrt der frühere Manager zurück
  S.f.push(neueEtage(frei ? frueher : 0)); fanfare(); melde(`Stufe ${i + 1}: Du produzierst jetzt ${wort(i)}`);
  bauEtage(i); bauNaechste(); kopf(); anzeige(); sichern(true);
}

/* ---------- Aufbau der Seite ---------- */
const E = [];   // Elemente je Etage
const W = () => S.w % WELTZAHL;
const teamKey = l => team(l).map(u => u.art).join('');
const VIELE = [0, 1, 2, 3, 4];
// Arbeiter und Träger neu aufstellen, wenn sich das Team geändert hat
function mannschaft() {
  S.f.forEach((f, i) => { const e = E[i], k = teamKey(f.l); if (!e || e.team === k) return; e.team = k;
    e.crew.innerHTML = team(f.l).map((u, n) => `<div class="mann art${u.art}">${arbeiter(u.art, i * 2 + n)}<div class="werk">${bild(W(), i)}</div><i class="fort"><u></u></i></div>`).join('');
    e.mann = [...e.crew.children].map(d => ({ d, u: d.querySelector('u'), vor: -1 })); });
  const k = teamKey(S.v2.l); if (boten.team === k) return; boten.team = k;
  $('boten').innerHTML = team(S.v2.l).map((u, n) => `<div class="bote" style="bottom:${12 - n * 2}px;z-index:${3 + n}">${arbeiter(u.art, 1 + n * 3)}<div class="last"></div><b class="zahl"></b></div>`).join('');
  boten.l = [...$('boten').children].map(d => ({ d, last: d.querySelector('.last'), b: d.querySelector('b'), art: -1 }));
}
const boten = { team: '', l: [] };
const kaufKnopf = was => `<button class="kauf" data-was="${was}">${PFEIL}<span><small></small><b></b></span></button>`;
const kaufTeile = d => [...d.querySelectorAll('.kauf')].map(k => ({ k, was: k.dataset.was, n: k.querySelector('small'), p: k.querySelector('b') }));
function bauEtage(i) {
  const d = document.createElement('div'); d.className = 'etage';
  d.innerHTML = `<div class="szene"><div class="name">${WELTEN[W()].p[i][0]}</div><div class="crew"></div><div class="theke"></div>
    <div class="stapel">${VIELE.map(() => bild(W(), i)).join('')}</div><div class="kiste"><b></b></div>
    <button class="druck" aria-label="${wort(i)} herstellen"><span class="tipp">Tippen!</span></button><div class="posten"></div></div>
    <div class="pult"><p></p>${kaufKnopf('l')}${kaufKnopf('b')}</div>`;
  $('etagen').append(d);
  const q = s => d.querySelector(s), e = E[i] = { d, szene: q('.szene'), crew: q('.crew'), stapel: [...q('.stapel').children], kiste: q('.kiste b'), kasten: q('.kiste'), druck: q('.druck'), posten: q('.posten'), info: q('.pult p'), kauf: kaufTeile(d), mann: [], team: '' };
  e.druck.onclick = () => { if (tippe(S, 'f', i)) klang(300 + i * 30, .05); else if (!S.f[i].m && S.f[i].k + 1 > kap.f(S, i)) melde('Die Kiste ist voll. Schick den Aufzug los oder kauf eine größere Kiste.'); };
  for (const k of e.kauf) k.k.onclick = () => ausbau('f', i, k.was);
  mannschaft();
}
function bauNaechste() {
  const i = S.f.length, w = W(), z = $('naechste');
  if (i < N) {
    z.innerHTML = `<div class="bau"><div class="oben"><div>${bild(w, i)}</div><div><h3>Stufe ${i + 1}: ${WELTEN[w].p[i][0]}</h3><p>Bringt ${zahl(stueckpreis(i) * tempo())} pro Stück</p></div></div>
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
  boten.team = '';
  $('kabine').innerHTML = mensch(2) + `<div class="last"></div><b></b><span class="tipp">Tippen!</span>`;
  $('buero').innerHTML = [['a', 'Aufzug'], ['v2', 'Verkauf']].map(([k, n]) => `<div class="pult" id="p-${k}"><h3>${n}<span class="eng">Engpass</span></h3><p></p><div class="posten"></div>${k === 'a' ? kaufKnopf('b') : kaufKnopf('l') + kaufKnopf('b')}</div>`).join('');
  for (const k of ['a', 'v2']) { const q = s => $('p-' + k).querySelector(s); pult[k] = { d: $('p-' + k), info: q('p'), posten: q('.posten'), kauf: kaufTeile($('p-' + k)) };
    for (const x of pult[k].kauf) x.k.onclick = () => ausbau(k, 0, x.was); }
  kabArt = -1;
  E.length = 0; $('etagen').innerHTML = ''; S.f.forEach((_, i) => bauEtage(i));
  mannschaft(); bauNaechste(); kopf(); anzeige();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', c.erde);
}

/* ---------- Simulation ---------- */
let verkauft = 0, kabArt = -1;
const schritt = dt => verkauft += schrittVon(S, dt);
function abwesend(sek) {
  // wer weg ist, verdient ein Viertel, sonst spielt sich die Welt im Schlaf durch
  sek = Math.min(sek, 8 * 3600); const g = einkommen(true) * sek * .25; if (sek < 60 || g < 1) return;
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
  const eng = engpass(S), komma1 = x => x.toFixed(1).replace('.', ',');
  const knoepfe = (l, z, i) => { for (const k of l) { const p = paket(S, z, i, k.was, S.menge), text = p && ausbauText(z, i, k.was); setze(k.n, text || 'Fertig'); setze(k.p, p ? (p.n > 1 ? `${p.n}× ` : '') + zahl(p.s) : 'ausgebaut'); klasse(k.k, 'geht', !!p && S.geld >= p.s); klasse(k.k, 'fertig', !p); } };
  setze(pult.a.info, `${komma1(aufzugRate(S))}/s, dabei ${summe(S.a.last)}/${kap.a(S)}`); setze(pult.v2.info, `${komma1(verkaufRate(S))}/s, Kiste ${summe(S.v2.lager)}/${kap.v2(S)}`);
  for (const k of ['a', 'v2']) { knoepfe(pult[k].kauf, k, 0); postenZeigen(pult[k].posten, k); klasse(pult[k].d, 'istengpass', eng === k); }
  S.f.forEach((f, i) => { const e = E[i], t = team(f.l), gleich = t.filter(u => u.art === t[0].art).length, voll = f.k >= kap.f(S, i);
    setze(e.info, `${gleich}× ${artName('f', t[0].art)}, ${komma1(etageRate(S, i))}/s`); knoepfe(e.kauf, 'f', i); postenZeigen(e.posten, 'f', i);
    setze(e.kiste, S.zahlen ? `${f.k}/${kap.f(S, i)}` : ''); klasse(e.kasten, 'voll', voll && S.zahlen); e.stapel.forEach((b, n) => b.style.opacity = f.k > n ? 1 : 0); });
  const i = S.f.length, ende = i >= N, p = ende ? 0 : kosten(freiPreis(i)), geht = S.geld >= p;
  const fr = $('frei'); if (fr) { klasse(fr, 'geht', geht); setze(fr.lastChild, `Freischalten für ${zahl(p)}`); fr.firstChild.style.width = Math.min(100, S.geld / p * 100) + '%'; }
  if (naechst.i !== `${S.w}-${i}`) { naechst.i = `${S.w}-${i}`; naechst.ging = geht; $('naechst').firstElementChild.innerHTML = bild(W(), ende ? 0 : i); }
  setze($('naechst').querySelector('b'), ende ? 'Stufe 10 geschafft!' : `Neue Etage: ${wort(i)}`); setze($('naechst').querySelector('small'), ende ? 'Weiter geht es hier' : zahl(p)); klasse($('naechst'), 'geht', geht);
  $('naechst').lastElementChild.style.width = (p ? Math.min(100, S.geld / p * 100) : 100) + '%';
  if (geht && !naechst.ging && !ende) melde(`Du kannst jetzt ${wort(i)} freischalten!`); naechst.ging = geht;
  const n = summe(S.v2.lager); setze($('lagerwert'), S.zahlen ? `${n}/${kap.v2(S)}` : ''); klasse($('lagerwert'), 'voll', n >= kap.v2(S)); setze($('kabine').querySelector('b'), S.zahlen ? `${summe(S.a.last)}/${kap.a(S)}` : '');
  setze($('menge').lastChild, S.menge === 'max' ? 'Max' : '×' + S.menge);
  const tb = $('turbo'); setze(tb.children[1], S.turbo > 0 ? 'Läuft noch' : S.pause > 0 ? 'Wieder in' : 'Stoßzeit');
  setze(tb.children[2], S.turbo > 0 ? `${Math.ceil(S.turbo)} s` : S.pause > 0 ? `${Math.floor(S.pause / 60)}:${String(Math.ceil(S.pause) % 60).padStart(2, '0')}` : 'Tempo ×2');
  tb.firstChild.style.transform = `scaleX(${S.turbo > 0 ? S.turbo / 60 : S.pause > 0 ? 1 - S.pause / 240 : 1})`;
  if ($('dchef').open) chefKnoepfe();
}
const naechst = { i: '', ging: true };
let H = 132, H0 = 226, weg = 200;
function masse() { H = E[0].d.offsetHeight; H0 = $('buero').offsetHeight; weg = $('laden').offsetLeft + 4; $('schacht').style.height = H0 + H * S.f.length + 'px'; }
const obersteWare = l => { for (let i = N - 1; i >= 0; i--) if (l[i] > 0) return i; return -1; };
// Fertiges Stück hüpft vom Arbeitsplatz in die Kiste
function flug(e, mann, i) {
  if (ruhig || e.szene.querySelectorAll('.flug').length > 5) return;
  const d = document.createElement('div'), x = e.crew.offsetLeft + mann.d.offsetLeft + mann.d.offsetWidth / 2 - 13; d.className = 'flug'; d.innerHTML = bild(W(), i); e.szene.append(d);
  d.animate([{ transform: `translate(${x}px,0)` }, { transform: `translate(${(x + 14) / 2}px,-26px)`, offset: .5 }, { transform: 'translate(16px,-6px)' }], { duration: 480, easing: 'ease-in-out' }).onfinish = () => d.remove();
}
function male() {
  S.f.forEach((f, i) => { const e = E[i]; klasse(e.druck, 'ruht', !f.m && wartet(S, 'f', i));
    e.mann.forEach((m, k) => { const t = f.c[k], an = t >= 0; klasse(m.d, 'laeuft', an); m.u.style.transform = `scaleX(${an ? Math.min(1, t) : 0})`; if (m.vor > .6 && t < m.vor - .3) flug(e, m, i); m.vor = t; }); });
  const a = S.a, y = a.p < 1 ? a.p * H0 : H0 + (a.p - 1) * H, kab = $('kabine'); kab.style.transform = `translateY(${y}px)`; $('seil').style.transform = `scaleY(${(y + 30) / (H0 + H * S.f.length)})`;
  const art = obersteWare(a.last); if (art !== kabArt) { kabArt = art; kab.querySelector('.last').innerHTML = art < 0 ? '' : bild(W(), art); }
  klasse(kab, 'ruht', !a.m && wartet(S, 'a'));
  const s = S.v2; boten.l.forEach((b, k) => { const t = s.c[k], h = t < 0 ? 0 : t <= 1 ? t : Math.max(0, 1 - (t - 1) / RUECKWEG), hat = t >= 0 && s.n[k] > 0, von = 42 + k * 9;
    b.d.style.transform = `translate(${von + (weg + k * 9 - von) * h}px,${t >= 0 && !ruhig ? -Math.abs(Math.sin(t * 24 + k)) * 3 : 0}px)`;
    const x = hat ? s.art[k] : -1; if (x !== b.art) { b.art = x; b.last.innerHTML = x < 0 ? '' : bild(W(), x); } setze(b.b, hat && S.zahlen ? '×' + s.n[k] : ''); });
  klasse($('tippladen'), 'ruht', !s.m && wartet(S, 'v2'));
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
  else { const frei = reserve(z).length, p = anwerbPreis(S, z); setze(el.firstChild.lastChild, frei ? 'einsetzen' : zahl(p)); klasse(el.firstChild, 'geht', !!frei || S.geld >= p); }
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
  const [z, i] = wo, c = chef(platz(z, i)), p = anwerbPreis(S, z);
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
  const [z, i] = wo, kp = anwerbPreis(S, z); if (!zahle(kp)) return;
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
const trinkgeld = () => Math.max(10 * tempo(), einkommen(true) * 30);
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
    mg.forEach(m => { m.an = m.cd = 0; m.kp = Math.min(m.kp, chefGrundpreis(S, m.z)); });   // sonst gäbe ein Verkauf nach dem Neustart zu viel Startgeld
    if (neu) { S.offen = ziel; wechsle(ziel); }
  }); sichern(true);
};

/* ---------- Bedienung ---------- */
$('kabine').onclick = () => { if (tippe(S, 'a')) klang(240, .08, 'triangle', 200); };
$('tippladen').onclick = () => { if (tippe(S, 'v2')) klang(380, .06); };
$('naechst').onclick = freischalten;
$('menge').onclick = () => { S.menge = { 1: 10, 10: 'max', max: 1 }[S.menge]; klang(480, .05); anzeige(); melde(`Ein Klick kauft jetzt ${S.menge === 'max' ? 'so viele Upgrades, wie dein Geld reicht' : S.menge === 10 ? '10 Upgrades auf einmal' : '1 Upgrade'}`); };
$('turbo').onclick = () => { if (S.turbo > 0 || S.pause > 0) return; S.turbo = 60; fanfare(); melde('Stoßzeit! 60 Sekunden doppeltes Tempo'); anzeige(); };
$('weltknopf').onclick = () => { weltliste(); $('dwelten').showModal(); };
// Codes stehen nur als Prüfsumme im Spiel, damit man sie nicht aus der Seite ablesen kann
const CODES = { '31ff52267efd717ed40dc28a667608065760789f8c74592b9054479f765fba70': 50000 };
async function codeEinloesen() {
  const t = $('code').value.trim().toLowerCase(); if (!t) return; $('code').value = '';
  let summe16 = ''; try { summe16 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join(''); } catch {}
  const g = CODES[summe16]; if (!g) { klang(170, .15, 'square', 120); $('codetext').textContent = 'Dieser Code ist nicht gültig.'; return; }
  S.geld += g; fanfare(); $('codetext').textContent = `Code eingelöst: +${zahl(g)}`; anzeige(); sichern();
}
$('codeok').onclick = codeEinloesen; $('code').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); codeEinloesen(); } };
const zahlenText = () => $('zahlen').textContent = `Zahlen über den Kisten: ${S.zahlen ? 'An' : 'Aus'}`;
$('zahlen').onclick = () => { S.zahlen = !S.zahlen; zahlenText(); anzeige(); sichern(); };
const tonText = () => $('ton').textContent = S.ton ? 'Ton ausschalten' : 'Ton einschalten';
const speicherText = () => $('speicher').textContent = wolkeBereit ? 'Dein Spielstand wird automatisch in deinem Claude-Konto gesichert.' : 'Dein Spielstand wird automatisch in diesem Browser gesichert.';
const neuZeichnen = () => { ausV++; anzeige(); if ($('dchef').open) chefMalen(); if ($('dinv').open) inventar(); };
Gestalter({ stand: () => S, look: lookVon, melde, klang, geaendert: () => { neuZeichnen(); sichern(true); } });
let sicher = 0;
$('menueknopf').onclick = () => { sicher = 0; $('loeschen').textContent = 'Spielstand löschen'; tonText(); zahlenText(); $('codetext').textContent = ''; speicherText(); $('dmenue').showModal(); $('dmenue').scrollTop = 0; };
$('ton').onclick = () => { S.ton = !S.ton; tonText(); klang(600); sichern(); };
$('loeschen').onclick = () => { if (!sicher++) { $('loeschen').textContent = 'Wirklich alles löschen? Nochmal tippen'; return; }
  S = neuesSpiel({ gen: S.gen + 1, ton: S.ton, aus: S.aus, zu: S.zu, zahlen: S.zahlen }); $('dmenue').close(); bauWelt(); masseAlt = 0; scrollTo(0, 0); sichern(true); };
addEventListener('resize', () => masseAlt = 0);
addEventListener('visibilitychange', () => { if (document.hidden) sichern(true); });
addEventListener('pagehide', () => sichern(true));

/* ---------- Start ---------- */
fotosLaden().then(n => n && neuZeichnen()).catch(() => {});   // eigene Fotos liegen nur auf diesem Gerät
function laden(roh) { try { const s = typeof roh === 'string' ? JSON.parse(roh) : roh; return gueltig(s) ? nachruesten(s) : null; } catch { return null; } }
function uebernimm(s) { S = s; if (umgestellt) { umgestellt = false; setTimeout(() => $('dneu').showModal(), 300); } const sek = (Date.now() - S.wz) / 1000; bauWelt(); masseAlt = 0; letzte = Date.now(); if (sek > 5) abwesend(sek); }
function start(heiss) {
  let l = null; try { const roh = localStorage.getItem(SCHLUESSEL); l = laden(roh); if (umgestellt) localStorage.setItem(SCHLUESSEL + '-alt', roh); } catch {}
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
