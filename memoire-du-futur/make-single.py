#!/usr/bin/env python3
"""Fusionne le build dist-single/ en un unique musee.html.

Le fichier produit s'ouvre par double-clic, sans serveur : utile pour une démo
hors ligne, une clé USB, ou un dépôt direct sur un hébergeur statique.
Lancer via `npm run build:single`, qui compile d'abord dist-single/.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent
DIST = ROOT / 'dist-single'
OUT = ROOT / 'musee.html'

def main() -> int:
    index = DIST / 'index.html'
    if not index.exists():
        print("dist-single/ absent : lancez d'abord `vite build --config vite.single.config.js`",
              file=sys.stderr)
        return 1

    html = index.read_text(encoding='utf-8')
    js = (DIST / 'app.js').read_text(encoding='utf-8').replace('</script', r'<\/script')
    css = (DIST / 'app.css').read_text(encoding='utf-8')

    # Remplace la feuille de style liée par son contenu
    html = re.sub(r'<link[^>]*rel="stylesheet"[^>]*>', lambda _: f'<style>{css}</style>', html)
    # Retire la balise script externe et réinjecte le code avant </body>
    html = re.sub(r'<script[^>]*src="[^"]*app\.js"[^>]*></script>', '', html)
    html = html.replace('</body>', f'<script>{js}</script></body>')

    OUT.write_text(html, encoding='utf-8')
    print(f'musee.html : {len(html.encode("utf-8")) // 1024} Ko')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
