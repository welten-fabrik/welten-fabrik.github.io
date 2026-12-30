// Fenster „Aussehen gestalten“: Übersicht mit Schaltern und Editor für ein einzelnes Aussehen
const FEST = 10;                                     // die ersten zehn sind immer dabei
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const Gestalter = ({ stand, look, melde, klang, geaendert }) => {
  const $ = id => document.getElementById(id);
  const REITER = [['kopf', 'Kopf', ['haut', 'form', 'extra']], ['haare', 'Haare', ['haar', 'hf']], ['gesicht', 'Gesicht', ['augen', 'mund', 'bart', 'brille']], ['hut', 'Hut', ['hut', 'hutf']], ['kleid', 'Kleidung', ['kleid', 'kf']], ['foto', 'Foto', []]];
  const UNNOETIG = new Set(['haut', 'form', 'augen', 'mund']);   // ersetzt das Foto
  let e = null, reiter = 'kopf';

  /* Übersicht */
  const an = i => i < FEST || !stand().zu.includes(i);
  const zaehle = () => $('auszahl').textContent = `${LOOKS.filter((_, i) => an(i)).length} von ${LOOKS.length} sind im Glücksrad`;
  const schalter = i => i < FEST ? '<small>Immer dabei</small>' : `<button class="schalter" role="switch" data-schalt="${i}" aria-checked="${an(i)}" aria-label="${esc(look(i).name)} im Glücksrad"><i></i></button>`;
  const liste = () => { $('ausliste').innerHTML = LOOKS.map((_, i) => `<div class="typ ${an(i) ? '' : 'aus'}"><button class="typbild" data-gestalte="${i}" aria-label="${esc(look(i).name)} gestalten">${avatar(look(i), fotos[i])}</button><b>${esc(look(i).name)}</b>${schalter(i)}</div>`).join(''); zaehle(); };
  const alle = ein => { stand().zu = ein ? [] : LOOKS.map((_, i) => i).filter(i => i >= FEST); liste(); geaendert(); klang(ein ? 660 : 330, .1); };
  $('ausan').onclick = () => alle(true); $('ausaus').onclick = () => alle(false);
  $('ausliste').onclick = ev => { const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.gestalte) return oeffne(+b.dataset.gestalte);
    const i = +b.dataset.schalt, s = stand(); s.zu = an(i) ? [...s.zu, i] : s.zu.filter(x => x !== i); b.setAttribute('aria-checked', an(i)); b.closest('.typ').classList.toggle('aus', !an(i)); zaehle(); geaendert(); klang(an(i) ? 660 : 330, .06); };
  $('ausknopf').onclick = () => { $('dmenue').close(); liste(); $('daus').showModal(); $('daus').scrollTop = 0; };

  /* Editor */
  const oeffne = i => { e = { i, l: { ...look(i) }, foto: fotos[i] || null, neu: undefined, bild: null, funde: [], nr: 0, lage: null, text: '' }; reiter = 'kopf'; $('lname').value = e.l.name; male(); $('dlook').showModal(); $('dlook').scrollTop = 0; };
  const male = () => {
    $('lbild').innerHTML = avatar(e.l, e.foto);
    $('lreiter').innerHTML = REITER.map(([k, n]) => `<button data-r="${k}" class="${k === reiter ? 'an' : ''}" aria-pressed="${k === reiter}">${n}</button>`).join('');
    if (reiter === 'foto') return maleFoto();
    const felder = REITER.find(r => r[0] === reiter)[2].filter(k => !(e.foto && UNNOETIG.has(k)));
    $('lteile').innerHTML = (e.foto && ['kopf', 'gesicht'].includes(reiter) ? '<p class="klein">Den Rest zeigt dein Foto.</p>' : '') + felder.map(k => `<h3>${TEILE[k].t}</h3><div class="${TEILE[k].farben ? 'farbwahl' : 'teilwahl'}">${(TEILE[k].farben || TEILE[k].n).map((x, j) => TEILE[k].farben
      ? `<button data-k="${k}" data-j="${j}" class="${e.l[k] === j ? 'an' : ''}" style="background:${x}" aria-label="${TEILE[k].t} ${j + 1}" aria-pressed="${e.l[k] === j}"></button>`
      : `<button data-k="${k}" data-j="${j}" class="${e.l[k] === j ? 'an' : ''}" title="${x}" aria-label="${x}" aria-pressed="${e.l[k] === j}">${avatar({ ...e.l, [k]: j }, e.foto)}</button>`).join('')}</div>`).join('');
  };
  $('lreiter').onclick = ev => { const b = ev.target.closest('button'); if (b) { reiter = b.dataset.r; male(); } };
  $('lteile').addEventListener('click', ev => { const b = ev.target.closest('[data-k]'); if (!b) return; const { k, j } = b.dataset; e.l[k] = +j; klang(520, .04); male(); $('lteile').querySelector(`[data-k="${k}"][data-j="${j}"]`)?.focus({ preventScroll: true }); });
  $('lname').oninput = () => e.l.name = $('lname').value;
  $('lzufall').onclick = () => { for (const k of FELDNAMEN) { const n = (TEILE[k].farben || TEILE[k].n).length; e.l[k] = Math.floor(Math.random() * (k === 'haut' ? 7 : n)); } klang(700, .1); male(); };
  $('loriginal').onclick = () => { e.l = { ...LOOKS[e.i] }; $('lname').value = e.l.name; e.foto = null; e.neu = null; e.bild = e.lage = null; e.text = ''; male(); };
  $('labbruch').onclick = () => $('dlook').close();
  $('lspeichern').onclick = async () => {
    const { i, l, neu } = e, basis = LOOKS[i], s = stand(); l.name = l.name.trim().slice(0, 18) || basis.name;
    const anders = Object.fromEntries(Object.entries(l).filter(([k, v]) => v !== basis[k])); if (Object.keys(anders).length) s.aus[i] = anders; else delete s.aus[i];
    let ok = true; if (neu !== undefined) try { await fotoSetzen(i, neu); } catch { ok = false; }
    $('dlook').close(); liste(); geaendert(); klang(520, .2, 'triangle', 1040); melde(ok ? `${l.name} ist gespeichert` : 'Das Foto konnte auf diesem Gerät nicht gespeichert werden');
  };

  /* Foto */
  const setzeFoto = c => { if (!e.foto) { e.l.bart = e.l.brille = 0; e.l.extra = 0; } let d = c.toDataURL('image/webp', .92); e.neu = e.foto = d; };
  const maleFoto = () => {
    const z = $('lteile'), knopf = (id, t, k = 'neben') => `<button id="${id}" class="${k}">${t}</button>`;
    if (e.lage) {
      z.innerHTML = `<p>Schieb das Gesicht mit dem Finger in die Form.</p><canvas id="hand" width="${FOTO_B}" height="${FOTO_H}"></canvas>
        <label>Größe<input id="hgr" type="range" min="-1" max="1" step=".005"></label><label>Drehen<input id="hdr" type="range" min="-0.8" max="0.8" step=".01"></label><label>Breite<input id="hbr" type="range" min=".7" max="1" step=".01"></label>${knopf('hok', 'Übernehmen', 'gross')}${knopf('hzu', 'Zurück')}`;
      return handAn();
    }
    z.innerHTML = `<p id="ftext" role="status">${e.text || (e.foto ? 'Das Foto ist drin. Hut, Haare und Kleidung kannst du weiter ändern.' : 'Setz das Gesicht von dir oder einem Freund auf diesen Manager. Das Spiel schneidet das Gesicht selbst aus. Am besten klappt es von vorne und mit gutem Licht.')}</p>
      ${knopf('fwahl', e.foto ? 'Anderes Foto auswählen' : 'Foto auswählen', 'gross')}${e.funde.length > 1 ? knopf('fnaechst', `Anderes Gesicht nehmen (${e.nr + 1} von ${e.funde.length})`) : ''}${e.bild ? knopf('fhand', 'Von Hand ausschneiden') : ''}${e.foto ? knopf('fweg', 'Foto entfernen') : ''}
      <p class="klein">Das Foto bleibt auf deinem Gerät und wird nicht hochgeladen. Frag deinen Freund vorher, ob es okay ist.</p>`;
    $('fwahl').onclick = () => $('fdatei').click();
    if ($('fnaechst')) $('fnaechst').onclick = () => { e.nr = (e.nr + 1) % e.funde.length; setzeFoto(ausschneiden(e.bild, e.funde[e.nr])); male(); };
    if ($('fhand')) $('fhand').onclick = () => { e.lage = startLage(e.bild, e.funde[e.nr]); male(); };
    if ($('fweg')) $('fweg').onclick = () => { e.foto = e.neu = null; e.bild = null; e.funde = []; e.text = ''; male(); };
  };
  $('fdatei').onchange = async () => {
    const d = $('fdatei').files[0], ich = e; $('fdatei').value = ''; if (!d) return;
    $('ftext').textContent = 'Ich suche das Gesicht … Beim ersten Mal lädt das Spiel dafür etwa 8 MB, das kann kurz dauern.'; $('fwahl').disabled = $('lspeichern').disabled = true;
    try {
      let bild; try { bild = await fotoLesen(d); } catch { ich.text = 'Dieses Bild kann ich nicht öffnen. Nimm bitte ein anderes Foto.'; return; }
      let funde = [], fehler = false; try { funde = await gesichterFinden(bild); } catch { fehler = true; }
      Object.assign(ich, { bild, funde, nr: 0, text: '' });
      if (funde.length) { setzeFotoVon(ich, ausschneiden(bild, funde[0])); ich.text = 'Geschafft! Gefällt dir der Ausschnitt? Sonst schneide von Hand.'; }
      else { ich.lage = startLage(bild); if (e === ich) melde(fehler ? 'Automatisch geht es gerade nicht. Schneide von Hand aus.' : 'Kein Gesicht gefunden. Schneide von Hand aus.'); }
    } finally { $('lspeichern').disabled = false; if (e === ich && $('dlook').open) { reiter = 'foto'; male(); } }
  };
  const setzeFotoVon = (ziel, c) => { const alt = e; e = ziel; setzeFoto(c); e = alt; };
  const handAn = () => {
    const c = $('hand'), k = c.getContext('2d'), L = e.lage, s0 = L.s, finger = new Map(); let alt = null;
    const zeichne2 = () => { k.setTransform(1, 0, 0, 1, 0, 0); k.fillStyle = '#2a1710'; k.fillRect(0, 0, FOTO_B, FOTO_H); fotoMalen(k, e.bild, L); k.fillStyle = '#2a1710b8'; kopfform(k, L.b); k.rect(0, 0, FOTO_B, FOTO_H); k.fill('evenodd'); kopfform(k, L.b); k.lineWidth = 3; k.strokeStyle = '#ffc629'; k.stroke(); };
    const zoom = f => { const n = Math.min(s0 * 8, Math.max(s0 / 8, L.s * f)), q = n / L.s; L.x *= q; L.y *= q; L.s = n; };
    $('hgr').value = 0; $('hdr').value = L.r; $('hbr').value = L.b;
    $('hgr').oninput = () => { zoom(s0 * 4 ** $('hgr').value / L.s); zeichne2(); }; $('hdr').oninput = () => { const d = $('hdr').value - L.r, x = L.x, y = L.y; L.r += d; L.x = x * Math.cos(d) - y * Math.sin(d); L.y = x * Math.sin(d) + y * Math.cos(d); zeichne2(); }; $('hbr').oninput = () => { L.b = +$('hbr').value; zeichne2(); };
    const mitte = () => { const p = [...finger.values()], x = p.reduce((s, q) => s + q.x, 0) / p.length, y = p.reduce((s, q) => s + q.y, 0) / p.length; return { x, y, w: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 }; };
    const pos = ev => { const r = c.getBoundingClientRect(); return { x: (ev.clientX - r.left) * FOTO_B / r.width, y: (ev.clientY - r.top) * FOTO_H / r.height }; };
    c.onpointerdown = ev => { c.setPointerCapture(ev.pointerId); finger.set(ev.pointerId, pos(ev)); alt = mitte(); };
    c.onpointermove = ev => { if (!finger.has(ev.pointerId)) return; finger.set(ev.pointerId, pos(ev)); const m = mitte(); if (m.w && alt.w) zoom(m.w / alt.w); L.x += m.x - alt.x; L.y += m.y - alt.y; alt = m; zeichne2(); };
    c.onpointerup = c.onpointercancel = ev => { finger.delete(ev.pointerId); if (finger.size) alt = mitte(); };
    c.onwheel = ev => { ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.06 : 1 / 1.06); zeichne2(); };
    $('hok').onclick = () => { setzeFoto(handSchnitt(e.bild, L)); e.lage = null; e.text = 'Von Hand ausgeschnitten. Speichern nicht vergessen.'; male(); }; $('hzu').onclick = () => { e.lage = null; male(); };
    zeichne2();
  };
};
