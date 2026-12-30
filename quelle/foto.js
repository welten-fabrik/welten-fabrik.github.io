// Gesicht aus einem Foto ausschneiden und auf dem Gerät speichern. Es wird nichts hochgeladen.
const FOTO_B = 240, FOTO_H = 300;                    // Größe des ausgeschnittenen Kopfes
const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
let finder = null;
const gesichtsfinder = () => finder ||= (async () => {
  const basis = new URL('gesicht/', document.baseURI).href, { FaceLandmarker } = await import(basis + 'vision_bundle.mjs');
  return FaceLandmarker.createFromOptions({ wasmLoaderPath: basis + 'vision_wasm_internal.js', wasmBinaryPath: basis + 'vision_wasm_internal.wasm' },
    { baseOptions: { modelAssetPath: basis + 'face_landmarker.task', delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 6, minFaceDetectionConfidence: .4 });
})().catch(e => { finder = null; throw e; });

const leinwand = (b, h) => Object.assign(document.createElement('canvas'), { width: b, height: h });
// Datei lesen und auf höchstens 1280 Pixel verkleinern (dreht Handyfotos dabei richtig herum)
const fotoLesen = async datei => {
  const url = URL.createObjectURL(datei), img = new Image();
  try { img.src = url; await img.decode(); const f = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = leinwand(Math.round(img.naturalWidth * f), Math.round(img.naturalHeight * f));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(url); }
};
// Alle Gesichter, das größte zuerst: Umriss als Punkte und Drehwinkel nach den Augen
const gesichterFinden = async bild => {
  const f = await gesichtsfinder(), funde = [];
  const suche = (quelle, dx, dy, zoom) => { for (const l of f.detect(quelle).faceLandmarks) {
    const P = i => ({ x: l[i].x * quelle.width / zoom + dx, y: l[i].y * quelle.height / zoom + dy }), a = P(33), b = P(263), umriss = OVAL.map(P), xs = umriss.map(p => p.x), ys = umriss.map(p => p.y);
    const br = Math.max(...xs) - Math.min(...xs), ho = Math.max(...ys) - Math.min(...ys), mx = Math.min(...xs) + br / 2, my = Math.min(...ys) + ho / 2;
    if (!funde.some(g => Math.hypot(g.mx - mx, g.my - my) < Math.max(br, g.br) * .5)) funde.push({ umriss, winkel: Math.atan2(b.y - a.y, b.x - a.x), flaeche: br * ho, mx, my, br }); } };
  suche(bild, 0, 0, 1);
  if (!funde.length) for (const teil of [.6, .36]) {   // kleine Gesichter: überlappende Ausschnitte vergrößert absuchen
    const b = Math.round(bild.width * teil), h = Math.round(bild.height * teil), n = teil > .5 ? 3 : 4, zoom = Math.min(3, 640 / Math.max(b, h));
    for (let i = 0; i < n * n; i++) { const x = (bild.width - b) * (i % n) / (n - 1), y = (bild.height - h) * Math.floor(i / n) / (n - 1), c = leinwand(Math.round(b * zoom), Math.round(h * zoom));
      c.getContext('2d').drawImage(bild, x, y, b, h, 0, 0, c.width, c.height); suche(c, x, y, zoom); await new Promise(r => setTimeout(r)); }
    if (funde.length) break;
  }
  return funde.sort((a, b) => b.flaeche - a.flaeche);
};
// Gesicht gerade drehen, entlang des Umrisses ausschneiden, Rest wird durchsichtig
const ausschneiden = (bild, g) => {
  const co = Math.cos(-g.winkel), si = Math.sin(-g.winkel), dreh = p => ({ x: p.x * co - p.y * si, y: p.x * si + p.y * co }), pk = g.umriss.map(dreh);
  const x0 = Math.min(...pk.map(p => p.x)), x1 = Math.max(...pk.map(p => p.x)), y0 = Math.min(...pk.map(p => p.y)), y1 = Math.max(...pk.map(p => p.y)), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const s = Math.min((FOTO_B - 4) / (x1 - x0), (FOTO_H - 4) / (y1 - y0)), ox = FOTO_B / 2 - mx * s, oy = FOTO_H - 2 - y1 * s, eng = .985;   // Kinn sitzt immer unten, minimal enger gegen Hintergrundränder
  const q = pk.map(p => ({ x: (mx + (p.x - mx) * eng) * s + ox, y: (my + (p.y - my) * eng) * s + oy })), c = leinwand(FOTO_B, FOTO_H), k = c.getContext('2d'), n = q.length, mitte = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2];
  k.beginPath(); k.moveTo(...mitte(q[n - 1], q[0])); q.forEach((p, i) => k.quadraticCurveTo(p.x, p.y, ...mitte(p, q[(i + 1) % n]))); k.closePath(); k.clip();
  k.imageSmoothingQuality = 'high'; k.translate(ox, oy); k.scale(s, s); k.rotate(-g.winkel); k.drawImage(bild, 0, 0); return c;
};
// Von Hand: Foto liegt unter einer festen Kopfform und wird verschoben, gezoomt, gedreht
const kopfform = (k, breite = 1) => { const b = (FOTO_B / 2 - 4) * breite, x = FOTO_B / 2; k.beginPath(); k.moveTo(x, 4); k.bezierCurveTo(x + b * .95, 4, x + b * 1.12, 120, x + b * .93, 185); k.bezierCurveTo(x + b * .78, 250, x + b * .4, FOTO_H - 4, x, FOTO_H - 4); k.bezierCurveTo(x - b * .4, FOTO_H - 4, x - b * .78, 250, x - b * .93, 185); k.bezierCurveTo(x - b * 1.12, 120, x - b * .95, 4, x, 4); k.closePath(); };
const fotoMalen = (k, bild, l) => { k.save(); k.translate(FOTO_B / 2 + l.x, FOTO_H / 2 + l.y); k.rotate(l.r); k.scale(l.s, l.s); k.drawImage(bild, -bild.width / 2, -bild.height / 2); k.restore(); };
const handSchnitt = (bild, l) => { const c = leinwand(FOTO_B, FOTO_H), k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; kopfform(k, l.b); k.clip(); fotoMalen(k, bild, l); return c; };
// Startlage fürs Schneiden von Hand, möglichst schon auf dem gefundenen Gesicht
const startLage = (bild, g) => { if (!g) return { x: 0, y: 0, r: 0, b: .92, s: Math.max(FOTO_B / bild.width, FOTO_H / bild.height) };
  const xs = g.umriss.map(p => p.x), ys = g.umriss.map(p => p.y), mx = (Math.min(...xs) + Math.max(...xs)) / 2 - bild.width / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2 - bild.height / 2, s = FOTO_H * .86 / (Math.max(...ys) - Math.min(...ys)), r = -g.winkel;
  return { x: -(mx * Math.cos(r) - my * Math.sin(r)) * s, y: -(mx * Math.sin(r) + my * Math.cos(r)) * s, r, s, b: .92 }; };

/* Speicher: IndexedDB auf dem Gerät, im Spiel als blob-Adressen */
const fotos = {};
const fotoDB = () => new Promise((ok, no) => { const r = indexedDB.open('welten-fabrik-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('foto'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const fotoTat = async (art, tu) => { const db = await fotoDB(); try { return await new Promise((ok, no) => { const t = db.transaction('foto', art), r = tu(t.objectStore('foto')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
const alsBlobUrl = daten => { const [kopf, b64] = daten.split(','), roh = atob(b64), a = new Uint8Array(roh.length); for (let i = 0; i < roh.length; i++) a[i] = roh.charCodeAt(i); return URL.createObjectURL(new Blob([a], { type: kopf.match(/:(.*?);/)[1] })); };
const fotosLaden = async () => { const ids = await fotoTat('readonly', s => s.getAllKeys()); for (const id of ids) { const d = await fotoTat('readonly', s => s.get(id)); if (typeof d === 'string' && d.startsWith('data:image/')) fotos[id] = alsBlobUrl(d); } return ids.length; };
const fotoSetzen = async (id, daten) => { if (daten) await fotoTat('readwrite', s => s.put(daten, id)); else await fotoTat('readwrite', s => s.delete(id)); if (fotos[id]) URL.revokeObjectURL(fotos[id]); if (daten) fotos[id] = alsBlobUrl(daten); else delete fotos[id]; };
