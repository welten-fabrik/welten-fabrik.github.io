// Spielregeln ohne Anzeige: Arbeiter, Kisten, Aufzug, Träger und Preise. Alle Funktionen bekommen den Spielstand S.
const STUFEN = 10;
const PREISE = { wert: 5, wertX: 2.3, frei: 600, freiX: 3.3, koch: 16, kochEtage: 8, kochX: 1.085, kiste: 6, kisteX: 3.2, traeger: 24, traegerX: 1.15, aufzug: 50, aufzugX: 2.8, lager: 50, lagerX: 4.2, chef: 90, chefX: 2.2, chefUnten: 120, chefUntenX: 5 };
const ZEIT = [4, 3.6, 3.2, 2.8, 2.2, 1.5];          // Sekunden je Stück, Level 0 bis 5
const STUECK = [1, 2, 4];                            // Mensch, Halbroboter, Roboter
const TEAM_MAX = 89, RUECKWEG = .25;
const KISTENPLATZ = [5, 10, 20, 50, 100, 200, 500], AUFZUG = [1, 2, 3, 5, 8, 12, 18, 26, 38, 55, 80, 115, 160, 220, 300], LAGER = [5, 10, 20, 50, 100, 200, 400, 800];
const BERUF = ['Koch', 'Mechaniker', 'Schneider', 'Techniker', 'Bastler', 'Tischler', 'Werker', 'Goldschmied', 'Monteur', 'Forscher'];
const nullen = () => Array(STUFEN).fill(0), frei5 = () => Array(5).fill(-1);
const neueEtage = (m = 0) => ({ l: 0, b: 1, m, k: 0, c: frei5(), q: 0 });
const neuerAufzug = (m = 0) => ({ b: 1, m, p: 0, d: 0, ziel: 0, t: 0, last: nullen() });
const neuerVerkauf = (m = 0) => ({ l: 0, b: 1, m, lager: nullen(), c: frei5(), art: Array(5).fill(0), n: Array(5).fill(0), wert: Array(5).fill(0), q: 0 });
const summe = l => l.reduce((s, x) => s + x, 0);

// Aus der Zahl der Ausbauschritte wird das Team: art 0 Mensch, 1 Halbroboter, 2 Roboter, lv 0 bis 5
const team = l => {
  if (l <= 5) return [{ art: 0, lv: l }];
  if (l < 30) { const k = 2 + Math.floor((l - 6) / 6), lv = (l - 6) % 6; return Array.from({ length: k }, (_, i) => ({ art: 0, lv: i < k - 1 ? 5 : lv })); }
  const x = l - 30, art = 1 + Math.floor(x / 30), k = Math.floor(x % 30 / 6), lv = x % 6;
  return Array.from({ length: 5 }, (_, i) => i < k ? { art, lv: 5 } : i === k ? { art, lv } : { art: art - 1, lv: 5 });
};
// Was der nächste Schritt bringt: {neu, nr, art} oder null
const naechster = l => { if (l >= TEAM_MAX) return null; const a = team(l), b = team(l + 1); for (let i = 0; i < b.length; i++) { if (!a[i] || a[i].art !== b[i].art) return { neu: true, nr: i + 1, art: b[i].art }; if (a[i].lv !== b[i].lv) return { neu: false, nr: i + 1, art: b[i].art }; } return null; };

/* Preise */
const stueckpreis = i => Math.floor(PREISE.wert * PREISE.wertX ** i + .5);
const freiPreis = i => i ? PREISE.frei * PREISE.freiX ** (i - 1) : 0;
const grad = S => S.w + S.r, tempoVon = S => 5 ** grad(S);   // Weltnummer + eigene Neustarts: je ×5
const preis = (S, x) => { const g = grad(S); if (!g) return Math.ceil(x); return Math.ceil(5 ** (g - 1) * x * Math.max(1, x / 10) ** (Math.log(1.5 + .5 * g) / Math.log(freiPreis(STUFEN - 1) / 10))); };
const grundpreis = (z, i, was, l) => {              // null = fertig ausgebaut
  const P = PREISE;
  if (was === 'l') return l >= TEAM_MAX ? null : z === 'f' ? (i ? stueckpreis(i) * P.kochEtage : P.koch) * P.kochX ** l : P.traeger * P.traegerX ** l;
  if (z === 'f') return KISTENPLATZ[l] ? stueckpreis(i) * P.kiste * P.kisteX ** (l - 1) : null;
  if (z === 'a') return AUFZUG[l] ? P.aufzug * P.aufzugX ** (l - 1) : null;
  return LAGER[l] ? P.lager * P.lagerX ** (l - 1) : null;
};
const anwerbPreis = (S, z) => preis(S, z === 'f' ? PREISE.chef * PREISE.chefX ** S.hn.f : PREISE.chefUnten * PREISE.chefUntenX ** S.hn[z]);
const chefGrundpreis = (S, z) => preis(S, z === 'f' ? PREISE.chef : PREISE.chefUnten);
const platzIn = (S, z, i) => z === 'f' ? S.f[i] : S[z];
const paket = (S, z, i, was, menge) => {            // {n, s} für die gewählte Menge, null = fertig. Kisten und Aufzug immer einzeln.
  const o = platzIn(S, z, i), ende = was === 'b' ? 1 : menge === 'max' ? TEAM_MAX : menge; let n = 0, s = 0;
  while (n < ende) { const g = grundpreis(z, i, was, o[was] + n); if (g === null) break; const p = preis(S, g); if (menge === 'max' && n && s + p > S.geld) break; s += p; n++; }
  return n ? { n, s } : null;
};

/* Leistung */
const chefVon = (S, o) => o.m ? S.mg.find(m => m.id === o.m) : null;
const wirkt = (S, o, art) => { const c = chefVon(S, o); return c && c.an > 0 && FAEHIG[c.fa].art === art ? 1 + staerke(c) : 1; };
const kap = { f: (S, i) => KISTENPLATZ[S.f[i].b - 1], a: (S, aktiv = true) => Math.floor(AUFZUG[S.a.b - 1] * (aktiv ? wirkt(S, S.a, 'menge') : 1) + .5), v2: S => LAGER[S.v2.b - 1] };
const teamRate = (l, zusatz) => team(l).reduce((s, u) => s + STUECK[u.art] / (ZEIT[u.lv] * (1 + zusatz)), 0);
const etageRate = (S, i, aktiv = true) => teamRate(S.f[i].l, 0) * (aktiv ? wirkt(S, S.f[i], 'tempo') * wirkt(S, S.f[i], 'menge') : 1);
const fahrt = n => .67 + .27 * (n - 1);              // Etagen pro Sekunde
const aufzugRate = (S, aktiv = true) => kap.a(S, aktiv) / (2 * S.f.length / fahrt(S.f.length) + 1) * (aktiv ? wirkt(S, S.a, 'tempo') : 1);
const verkaufRate = (S, aktiv = true) => teamRate(S.v2.l, RUECKWEG) * (aktiv ? wirkt(S, S.v2, 'tempo') * wirkt(S, S.v2, 'menge') : 1);
// auto = nur was ohne Tippen läuft, ohne zeitweise Fähigkeiten
const fluss = (S, auto) => ({ p: S.f.reduce((s, f, i) => s + (f.m || !auto ? etageRate(S, i, !auto) : 0), 0), a: S.a.m || !auto ? aufzugRate(S, !auto) : 0, v2: S.v2.m || !auto ? verkaufRate(S, !auto) : 0 });
const einkommenVon = (S, auto) => {                 // teure Ware wird zuerst befördert
  const x = fluss(S, auto); let frei = Math.min(x.a, x.v2), g = 0;
  for (let i = S.f.length - 1; i >= 0; i--) if (S.f[i].m || !auto) { const n = Math.min(frei, etageRate(S, i, !auto)); frei -= n; g += n * stueckpreis(i) * (auto ? 1 : wirkt(S, S.f[i], 'geld')); }
  return g * tempoVon(S) * (auto ? 1 : wirkt(S, S.a, 'geld') * wirkt(S, S.v2, 'geld'));
};
const engpass = S => { const x = fluss(S, false), m = Math.min(x.p, x.a, x.v2); return x.a === m && x.a < x.p && AUFZUG[S.a.b] ? 'a' : x.v2 === m && x.v2 < x.p && S.v2.l < TEAM_MAX ? 'v2' : 'f'; };

/* Ablauf */
const mitBonus = (o, n, faktor) => { o.q += n * (faktor - 1); const extra = Math.floor(o.q + 1e-6); o.q -= extra; return n + extra; };   // +20 % sammeln sich zu ganzen Stücken
const freierArbeiter = (S, i, t = team(S.f[i].l)) => {   // fängt nur an, wenn das Stück danach in die Kiste passt
  const f = S.f[i]; let voll = f.k; t.forEach((u, k) => { if (f.c[k] >= 0) voll += STUECK[u.art]; });
  return t.findIndex((u, k) => f.c[k] < 0 && voll + STUECK[u.art] <= kap.f(S, i));
};
const hoechste = S => { for (let i = S.f.length; i > 0; i--) if (S.f[i - 1].k > 0) return i; return 0; };
const traegerLos = (S, k, u) => {
  const s = S.v2; if (!summe(s.lager)) return false;
  const will = mitBonus(s, STUECK[u.art], wirkt(S, s, 'menge')); let n = 0, wert = 0, art = -1;
  for (let i = STUFEN - 1; i >= 0; i--) { const x = Math.min(s.lager[i], will - n); if (x > 0) { if (art < 0) art = i; s.lager[i] -= x; n += x; wert += x * stueckpreis(i) * (S.f[i] ? wirkt(S, S.f[i], 'geld') : 1); } }
  s.c[k] = 0; s.n[k] = n; s.wert[k] = wert; s.art[k] = art; return true;
};
const schrittVon = (S, dt) => {                     // gibt das verdiente Geld zurück
  S.f.forEach((f, i) => {
    const t = team(f.l), eil = wirkt(S, f, 'tempo');
    t.forEach((u, k) => { if (f.c[k] >= 0 && (f.c[k] += dt * eil / ZEIT[u.lv]) >= 1) { f.k = Math.min(kap.f(S, i), f.k + mitBonus(f, STUECK[u.art], wirkt(S, f, 'menge'))); f.c[k] = -1; } });
    if (f.m) for (let n = 0; n < t.length; n++) { const k = freierArbeiter(S, i, t); if (k < 0) break; f.c[k] = 0; }
  });
  const a = S.a, v = fahrt(S.f.length) * dt * wirkt(S, a, 'tempo'), voll = kap.a(S);
  const lade = i => { const x = Math.min(S.f[i - 1].k, voll - summe(a.last)); if (x > 0) { a.last[i - 1] += x; S.f[i - 1].k -= x; } };
  if (a.d === 0 && a.m && hoechste(S)) { a.d = 1; a.ziel = hoechste(S); }
  if (a.d === 1) { a.ziel = Math.max(a.ziel, hoechste(S)); a.p = Math.min(a.ziel, a.p + v); if (a.p >= a.ziel) { a.d = 2; a.t = .5; lade(a.ziel); } }
  else if (a.d === 2) { a.t -= dt; if (a.t <= 0) { lade(a.ziel); a.d = 3; } }
  else if (a.d === 3) { const alt = a.p; a.p = Math.max(0, a.p - v); for (let i = Math.min(S.f.length, Math.ceil(alt)); i > 0; i--) if (i < alt && i >= a.p) lade(i); if (a.p <= 0) { a.d = 4; a.t = .5; } }
  else if (a.d === 4 && (a.t -= dt) <= 0) {
    let frei = kap.v2(S) - summe(S.v2.lager);
    for (let i = STUFEN - 1; i >= 0; i--) { const x = Math.min(a.last[i], frei); a.last[i] -= x; S.v2.lager[i] += x; frei -= x; }
    if (!summe(a.last)) a.d = 0;                     // sonst wartet der Aufzug, bis im Lager Platz ist
  }
  const s = S.v2, eil = wirkt(S, s, 'tempo'); let verdient = 0;
  team(s.l).forEach((u, k) => {
    if (s.c[k] >= 0) { s.c[k] += dt * eil / ZEIT[u.lv];
      if (s.c[k] >= 1 && s.n[k]) { verdient += s.wert[k] * tempoVon(S) * wirkt(S, a, 'geld') * wirkt(S, s, 'geld'); s.n[k] = s.wert[k] = 0; }
      if (s.c[k] >= 1 + RUECKWEG) s.c[k] = -1; }
    if (s.c[k] < 0 && s.m) traegerLos(S, k, u);
  });
  S.geld += verdient; S.verdient += verdient; return verdient;
};
// Ein Tipp startet einen freien Arbeiter, den Aufzug oder einen freien Träger
const tippe = (S, z, i) => {
  if (z === 'f') { const k = freierArbeiter(S, i); if (k < 0) return false; S.f[i].c[k] = 0; return true; }
  if (z === 'a') { if (S.a.d || !hoechste(S)) return false; S.a.d = 1; S.a.ziel = hoechste(S); return true; }
  const t = team(S.v2.l), k = t.findIndex((_, n) => S.v2.c[n] < 0); return k >= 0 && traegerLos(S, k, t[k]);
};
const wartet = (S, z, i) => z === 'f' ? freierArbeiter(S, i) >= 0 : z === 'a' ? !S.a.d && !!hoechste(S) : !!summe(S.v2.lager) && team(S.v2.l).some((_, k) => S.v2.c[k] < 0);

/* Spielstände: prüfen und Stände aus der Zeit vor den Köchen übernehmen */
const zahlOk = (v, min, max, sonst) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : sonst;
const listeOk = (l, muster) => muster.map((w, i) => Number.isFinite(l?.[i]) ? l[i] : w);
const pruefeWelt = x => {
  const alt = x.a.b === undefined;                  // alte Fassung: Level statt Köche und Kisten
  if (alt) {
    const lv = o => zahlOk(o.l, 1, 1e4, 1);
    x.f = x.f.map(f => ({ ...neueEtage(f.m || 0), l: Math.min(29, Math.floor(lv(f) / 4)), b: Math.min(4, 1 + Math.floor(lv(f) / 15)) }));
    x.a = { ...neuerAufzug(x.a.m || 0), b: Math.min(10, 1 + Math.floor(lv(x.a) / 8)) };
    x.v2 = { ...neuerVerkauf(x.v2.m || 0), l: Math.min(59, Math.floor(lv(x.v2) * .7)), b: Math.min(5, 1 + Math.floor(lv(x.v2) / 12)) };
    x.geld = Math.min(x.geld, x.f.length < STUFEN ? preis(x, freiPreis(x.f.length)) * .5 : 0);   // altes Geld wäre nach den neuen Preisen viel zu viel
    x.verdient = Math.min(x.verdient, x.geld);
    x.hn = { f: Math.min(x.hn?.f || 0, x.f.length), a: Math.min(x.hn?.a || 0, 3), v2: Math.min(x.hn?.v2 || 0, 3) };
    for (const m of x.mg) m.kp = Math.min(m.kp, chefGrundpreis(x, m.z));
  }
  x.f = x.f.map(f => { const n = neueEtage(f.m || 0); return { ...n, l: zahlOk(Math.floor(f.l), 0, TEAM_MAX, 0), b: zahlOk(Math.floor(f.b), 1, KISTENPLATZ.length, 1), k: zahlOk(f.k, 0, 500, 0), q: zahlOk(f.q, 0, 9, 0), c: listeOk(f.c, n.c) }; });
  const a = neuerAufzug(x.a.m || 0), s = neuerVerkauf(x.v2.m || 0);
  x.a = { ...a, b: zahlOk(Math.floor(x.a.b), 1, AUFZUG.length, 1), p: zahlOk(x.a.p, 0, STUFEN, 0), d: zahlOk(x.a.d, 0, 4, 0), ziel: zahlOk(x.a.ziel, 0, x.f.length, 0), t: zahlOk(x.a.t, 0, 1, 0), last: listeOk(x.a.last, a.last) };
  if (x.a.d && !x.a.ziel) { x.a.d = 0; x.a.p = 0; }
  x.v2 = { ...s, l: zahlOk(Math.floor(x.v2.l), 0, TEAM_MAX, 0), b: zahlOk(Math.floor(x.v2.b), 1, LAGER.length, 1), q: zahlOk(x.v2.q, 0, 9, 0), lager: listeOk(x.v2.lager, s.lager), c: listeOk(x.v2.c, s.c), art: listeOk(x.v2.art, s.art), n: listeOk(x.v2.n, s.n), wert: listeOk(x.v2.wert, s.wert) };
  return alt;
};
