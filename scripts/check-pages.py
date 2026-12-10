"""Validate the GitHub Pages static publishing directory (standard library only)."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import json, hashlib, re
ROOT=Path(__file__).resolve().parents[1]
SITE=ROOT/'docs'
class Assets(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=[];self.urls=[]
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:self.ids.append(attrs['id'])
        for key in ['src','href']:
            if attrs.get(key):self.urls.append(attrs[key])
def resolve_local(raw):
    u=urlsplit(raw)
    if u.scheme or u.netloc or not u.path:return None
    assert not u.path.startswith('/'), 'Root-absolute resource breaks project Pages: '+raw
    path=(SITE/unquote(u.path)).resolve()
    assert path.is_relative_to(SITE.resolve()), 'Resource outside publishing folder: '+raw
    assert path.is_file(), 'Missing resource: '+raw
    return path
assert (SITE/'index.html').is_file(), 'docs/index.html is required'
assert (SITE/'.nojekyll').is_file(), 'Static publishing marker missing'
assert not (ROOT/'.openai').exists(), 'Sites-specific configuration must not be in Pages package'
a=Assets();a.feed((SITE/'index.html').read_text(encoding='utf-8'))
assert len(a.ids)==len(set(a.ids)), 'Duplicate document IDs'
for raw in a.urls:resolve_local(raw)
for css in SITE.glob('*.css'):
    for raw in re.findall(r'url\(\s*[\"\']?([^\)\"\']+)',css.read_text(encoding='utf-8')):
        resolve_local(raw.strip())
for name in ['anatomy.json','tracks.json','biology.json','provenance.json','t1.bin','t2.bin']:
    assert (SITE/'data'/name).is_file(), 'Missing runtime data: '+name
p=json.loads((SITE/'data/provenance.json').read_text(encoding='utf-8'))
for item in p['derived']:
    f=SITE/'data'/item['name'];b=f.read_bytes()
    assert len(b)==item['bytes'], 'Reference file size mismatch: '+item['name']
    assert hashlib.sha256(b).hexdigest()==item['sha256'], 'Reference checksum mismatch: '+item['name']
assert (ROOT/'.github/workflows/deploy-pages.yml').is_file(), 'Workflow missing'
print('PASS: docs/index.html, relative resources, .nojekyll, all runtime data, reference checksums and Pages workflow.')
