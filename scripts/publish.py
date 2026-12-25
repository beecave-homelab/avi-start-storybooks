"""Generate an allowlisted GitHub Pages tree from publication manifests."""
import html
import json
import re
import xml.etree.ElementTree as ET
import shutil
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
output = root / 'docs'
dist = root / 'dist'
dist.mkdir(exist_ok=True)
cards = []
books = []
for manifest in sorted((root / 'books').glob('*/publish.json')):
    folder = manifest.parent
    slug = folder.name
    if not re.fullmatch('[a-z0-9-]+', slug):
        raise ValueError(slug)
    meta = json.loads(manifest.read_text())
    title = html.escape(meta['title'])
    description = html.escape(meta['description'])
    pages = int(meta['pages'])
    subprocess.run([sys.executable, root / 'scripts/avi_check.py', folder / 'story.txt'], check=True)
    subprocess.run(['node', 'build.js'], cwd=folder, check=True)
    ET.parse(folder / "cover.svg")
    filename = slug + '.html'
    shutil.copyfile(folder / 'index.html', dist / filename)
    books.append((folder, filename))
    cards.append(f"""<article>
    <a class="art" href="{filename}" aria-label="lees {title}"><img src="{slug}.svg" alt=""></a>
    <section><small>avi start · {pages} bladzijden</small>
    <h2>{title}</h2><p>{description}</p>
    <nav><a class="read" href="{filename}">lees het boek →</a>
    <a href="{filename}" download>download html ↓</a></nav></section></article>""")
if not cards:
    raise ValueError('No published books')
output.mkdir(exist_ok=True)
for old in output.iterdir():
    if old.suffix in {'.svg', '.html'} and old.name != 'index.html' and old.stem not in {f.name for f, _ in books}:
        raise ValueError(f'Review obsolete site file before deploying: {old}')
for folder, filename in books:
    shutil.copyfile(dist / filename, output / filename)
    shutil.copyfile(folder / 'cover.svg', output / (folder.name + '.svg'))
for asset in ('manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'):
    shutil.copyfile(root / 'scripts/pwa' / asset, output / asset)
template = (root / 'scripts/shelf.html').read_text()
(output / 'index.html').write_text(template.replace('<!--books-->', '\n'.join(cards)))
(output / '.nojekyll').touch()
