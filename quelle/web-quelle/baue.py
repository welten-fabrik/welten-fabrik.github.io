#!/usr/bin/env python3
"""Baut die Web-Fassung nach web/. Aufruf: python3 web-quelle/baue.py https://adresse/"""
import json, pathlib, shutil, sys
Q = pathlib.Path(__file__).resolve().parent; P = Q.parent; Z = P / 'web'; URL = (sys.argv[1] if len(sys.argv) > 1 else 'https://welten-fabrik.github.io/').rstrip('/') + '/'
Z.mkdir(exist_ok=True)
JS = ['welten.js', 'aussehen.js', 'manager.js', 'foto.js', 'gestalten.js', 'werbung.js', 'regeln.js', 'spiel.js']; SCHRIFT = sorted(f.name for f in (Q / 'schrift').glob('*.woff2')); BILD = ['logo-180.png', 'logo-192.png', 'logo-512.png', 'logo-maskable.png', 'vorschau.png']
for f in JS: shutil.copy(P / f, Z)
shutil.copy(Q / 'installieren.js', Z); (Z / 'schrift').mkdir(exist_ok=True)
for f in SCHRIFT + ['LIZENZ.txt']: shutil.copy(Q / 'schrift' / f, Z / 'schrift')
for f in BILD: shutil.copy(Q / 'bilder' / f, Z)
shutil.copytree(P / 'gesicht' if (P / 'gesicht').exists() else P.parent / 'gesicht', Z / 'gesicht', dirs_exist_ok=True)   # Gesichtserkennung, wird erst beim ersten Foto geladen
faces = ''.join(f'@font-face{{font-family:"Baloo 2";font-weight:{w};font-display:swap;src:url(schrift/baloo-2-latin-{w}-normal.woff2) format("woff2")}}\n' for w in (500, 700, 800)) + '@font-face{font-family:"Lilita One";font-display:swap;src:url(schrift/lilita-one-latin-400-normal.woff2) format("woff2")}\n'
(Z / 'stil.css').write_text(faces + (P / 'stil.css').read_text() + '''
/* Installieren */
#instband{background:var(--acc);border-bottom:4px solid var(--decke)}#instband .in{display:flex;align-items:center;gap:8px;padding:6px 10px 8px 14px}#instband span{flex:1;font-weight:700;line-height:1.15}
#instband button{min-height:44px;border-radius:10px;padding:4px 14px;font-weight:800;background:var(--ink);color:#fff}#instband #instnein{background:none;color:var(--ink);padding:4px 8px}
''')
h = (P / 'index.html').read_text()
def r(a, b):
    global h
    assert h.count(a) == 1, a
    h = h.replace(a, b)
r('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Lilita+One&display=swap">\n', f'''<meta name="description" content="Idle-Spiel: Bau deine Fabrik vom Burger bis zur Rakete. 10 Welten, 100 Produkte, Manager vom Glücksrad.">
<meta name="theme-color" content="#54201a"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Welten-Fabrik">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="logo-180.png"><link rel="icon" href="logo-192.png">
<meta property="og:type" content="website"><meta property="og:title" content="Welten-Fabrik"><meta property="og:description" content="Bau deine Fabrik vom Burger bis zur Rakete. Kostenlos im Browser spielen oder als App installieren."><meta property="og:url" content="{URL}"><meta property="og:image" content="{URL}vorschau.png?2"><meta name="twitter:card" content="summary_large_image">
''')
i = h.index('<meta name="claude:search"'); h = h[:i] + h[h.index('\n', i) + 1:]
r('<section id="himmel">', '<div id="instband" hidden><div class="in"><span>Als App spielen, auch ohne Internet</span><button id="instja">Installieren</button><button id="instnein" aria-label="Hinweis schließen">Nein</button></div></div>\n\n<section id="himmel">')
r('  <button id="ton" class="neben">', '  <button id="instmenue" class="neben">Spiel als App installieren</button>\n  <button id="ton" class="neben">')
r('<dialog id="drad">', '<dialog id="dinst"><h2>Als App installieren</h2><div id="insttext"></div><form method="dialog"><button class="gross">Verstanden</button></form></dialog>\n\n<dialog id="drad">')
r('<script src="spiel.js"></script>', '<script src="spiel.js"></script>\n<script src="installieren.js"></script>')
(Z / 'index.html').write_text(h)
(Z / 'manifest.webmanifest').write_text(json.dumps({'name': 'Welten-Fabrik', 'short_name': 'Welten-Fabrik', 'description': 'Bau deine Fabrik vom Burger bis zur Rakete.', 'lang': 'de', 'id': './', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#ffbf3f', 'theme_color': '#54201a', 'categories': ['games'],
  'icons': [{'src': 'logo-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'logo-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'logo-maskable.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, ensure_ascii=False, indent=1))
(Z / 'sw.js').write_text((Q / 'sw.js').read_text().replace('__DATEIEN__', json.dumps(['./', 'stil.css', *JS, 'installieren.js', 'manifest.webmanifest', *BILD[:3], *['schrift/' + f for f in SCHRIFT]])))
(Z / '.nojekyll').write_text(''); (Z / 'README.md').write_text(f'# Welten-Fabrik\n\nEin Idle-Spiel im Browser für Handy und Computer: {URL}\n\nDer Spielstand bleibt auf dem Gerät des Spielers.\n')
print('fertig:', URL, sorted(f.name for f in Z.iterdir()))
