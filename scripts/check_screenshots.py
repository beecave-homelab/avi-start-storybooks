"""Check embedded GitHub screenshots per book, including text-only drafts."""
import json
import os
import re
import subprocess
from pathlib import Path
from urllib.request import urlopen


def book(path):
    match = re.fullmatch(r'books/([^/]+)/(?!README\.md$|tools/|\.gitignore$).+', path)
    if not match:
        match = re.fullmatch(r'(?:docs|dist)/(?!index\.html$)([^/]+)\.(?:html|svg)', path)
    return match[1] if match else None


def requirements(paths, existing, body):
    body = re.sub(r'<!--.*?-->|^`{3}.*?^`{3}[^\n]*', '', body, flags=re.S | re.M)
    images = re.findall(r'!\[([^\]]+)\]\((https://[^\s)]+)\)', body)
    for slug in sorted(set(filter(None, map(book, paths)))):
        roles = ['voor', 'na'] if slug in existing else ['leesversie']
        for role in roles:
            label = f'{slug} – {role}'
            urls = [url for alt, url in images if alt == label]
            if not urls:
                raise ValueError(f'Voeg een screenshot toe met alt-tekst [{label}]')
            yield from urls


def fetch(url):
    if not re.fullmatch(r'https://(?:github\.com/user-attachments/assets/[\da-f-]+|'
                        r'raw\.githubusercontent\.com/[\w.-]+/[\w.-]+/[a-f0-9]{40}/[^?#]+)', url):
        raise ValueError('Gebruik een GitHub-upload of een vaste raw-URL met commit.')
    with urlopen(url, timeout=15) as response:
        data = response.read(10_000_001)
    if len(data) > 10_000_000 or not data.startswith((b'\x89PNG\r\n\x1a\n', b'\xff\xd8\xff')):
        raise ValueError('Gebruik PNG of JPEG tot 10 MB.')
    return data


def git(*args):
    return subprocess.check_output(['git', *args], text=True).splitlines()


if __name__ == '__main__':
    pr = json.loads(Path(os.environ['GITHUB_EVENT_PATH']).read_text())['pull_request']
    base = git('merge-base', pr['base']['sha'], pr['head']['sha'])[0]
    changed = git('diff', '--name-only', '--no-renames', base, pr['head']['sha'])
    existing = {book(path) for path in git('ls-tree', '-r', '--name-only', base)}
    seen = set()
    for url in requirements(changed, existing, pr['body'] or ''):
        image = fetch(url)
        if image in seen:
            raise ValueError('Gebruik verschillende screenshots voor elk beeld.')
        seen.add(image)
    print(f'{len(seen)} screenshots gecontroleerd.')
