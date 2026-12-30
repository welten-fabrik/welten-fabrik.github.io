// Manager: Seltenheiten, Fähigkeiten, Namen und Bilder
// plus = Stärke der Fähigkeit, dauer = Sekunden
const SELTEN = [
  { n: 'Common',     p: 50, c: '#a3acb4', plus: .2,  dauer: 60 },
  { n: 'Rare',       p: 25, c: '#4aa8f0', plus: .2,  dauer: 180 },
  { n: 'Super Rare', p: 15, c: '#3ccf9a', plus: .35, dauer: 180 },
  { n: 'Epic',       p: 8,  c: '#c77af0', plus: .5,  dauer: 180 },
  { n: 'Legendary',  p: 2,  c: '#ffbe2e', plus: .7,  dauer: 420 },
];
const ERHOLUNG = 180, AUTO_AB = 3;   // Sekunden Pause; ab Epic startet die Fähigkeit von selbst
// art = was verstärkt wird, w = Häufigkeit. „Doppelt“ ist selten und immer +100 %, hält dafür nur halb so lang.
const KISTE = 'p24 3L44 13V35L24 45L4 35V13Z|#241812;p24 7L39 14L24 21L9 14Z|#f0bf85;p8 17L22 24V40L8 33Z|#d99a55;p40 17L26 24V40L40 33Z|#a8652f';
const MUENZE = 'c24 24 21|#241812;c24 24 17.5|#ffc936;c24 24 13|#f2ac1c;p24 12L27.5 20L36 20.800L29.500 26.500L31.500 35L24 30.500L16.500 35L18.500 26.500L12 20.800L20.500 20Z|#fff3b8';
const FAEHIG = {
  tempo:  { n: 'Geschwindigkeit', art: 'tempo', w: 30, b: 'p27 3L9 27H21L17 45L39 19H26L31 3Z|#241812;p27 6L13 25H24L20 38L34 21H23Z|#ffe14d' },
  menge:  { n: 'Menge', art: 'menge', w: 27, b: KISTE },
  geld:   { n: 'Geld', art: 'geld', w: 27, b: MUENZE },
  dmenge: { n: 'Doppelte Menge', art: 'menge', w: 8, doppelt: 1, b: KISTE },
  dgeld:  { n: 'Doppeltes Geld', art: 'geld', w: 8, doppelt: 1, b: MUENZE },
};
const staerke = c => FAEHIG[c.fa].doppelt ? 1 : SELTEN[c.r].plus;
const dauer = c => SELTEN[c.r].dauer * (FAEHIG[c.fa].doppelt ? .5 : 1);
const faehigName = c => FAEHIG[c.fa].doppelt ? FAEHIG[c.fa].n : `${FAEHIG[c.fa].n} +${Math.round(SELTEN[c.r].plus * 100)} %`;
const dauerText = c => { const d = dauer(c); return d < 60 ? `${d} Sekunden` : d === 60 ? '1 Minute' : `${String(d / 60).replace('.', ',')} Minuten`; };
const CHEFNAMEN = ['Kim Krause', 'Toni Trapp', 'Sascha Sommer', 'Charlie Schnell', 'Mika Münz', 'Robin Rast', 'Noa Nagel', 'Alex Anker', 'Jona Jubel', 'Luca Lampe', 'Eli Eifer', 'Nika Nordwind', 'Momo Mut', 'Bela Berg', 'Juna Juwel', 'Fips Funke', 'Sam Sause', 'Kai Kiste', 'Jules Jacke', 'Ulli Umsatz', 'Conny Clever', 'Andy Amsel', 'Chris Chance', 'Pau Pfiffig'];
const ziehe = liste => { let x = Math.random() * liste.reduce((s, e) => s + e[1], 0); for (const [k, w] of liste) if ((x -= w) < 0) return k; return liste[0][0]; };
const wuerfle = () => ziehe(SELTEN.map((s, r) => [r, s.p]));
const wuerfleFaehig = () => ziehe(Object.entries(FAEHIG).map(([k, f]) => [k, f.w]));
const faehigBild = fa => `<svg class="bild" viewBox="0 0 48 48" aria-hidden="true">${zeichne(FAEHIG[fa].b)}${FAEHIG[fa].doppelt ? '<g font-family="Lilita One,sans-serif" font-size="24"><text x="24" y="49" fill="#fff" stroke="#241812" stroke-width="6" paint-order="stroke" stroke-linejoin="round">×2</text></g>' : ''}</svg>`;
