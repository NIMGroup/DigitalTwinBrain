"""Reproduce the reference input files; all URLs are public, no credentials."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import sys,json,urllib.request
root=Path(sys.argv[1]).resolve();root.mkdir(parents=True,exist_ok=True)
urls=json.load(open(Path(__file__).with_name('reference-sources.json')))
def fetch(item):
 name,url=item;p=root/name
 if not p.exists():urllib.request.urlretrieve(url,p)
 return name,p.stat().st_size
for name,size in ThreadPoolExecutor(4).map(fetch,urls.items()):print(name,size)
