from pathlib import Path
from zipfile import ZipFile
from collections import Counter
import json,hashlib,re,unicodedata
base=Path(__file__).resolve().parents[1]
assets=base/'public/assets'
paths=base/'public/story/packs/paths'
manifest=json.loads((base/'public/story/manifest.json').read_text(encoding='utf-8-sig'))['packs']
assert sorted(manifest)==sorted('/'+p.relative_to(base/'public').as_posix() for p in paths.parent.rglob('*.json'))
out={'assets':dict(sorted(Counter(p.relative_to(assets).parts[0] for p in assets.rglob('*') if p.is_file()).items())),'paths':{}}
for f in sorted((base/'storydlc').glob('*.zip')):
 key='_'.join(unicodedata.normalize('NFD',f.stem.replace('đ','d')).encode('ascii','ignore').decode().split()).replace('dan_phap','dan_phu')
 packs=[json.loads(p.read_text(encoding='utf-8-sig')) for p in sorted((paths/key).glob('*.json'))]
 assert packs,key
 with ZipFile(f) as z:
  assert z.testzip() is None
  docs=[n for n in z.namelist() if n.endswith(('.html','.xhtml','.htm'))]
  words=Counter()
  terms=re.compile('luyện khí|trúc cơ|kết đan|nguyên anh|hóa thần|luyện hư|hợp thể|đại thừa|độ kiếp|thú triều|bí cảnh|đại bỉ|linh căn')
  for n in docs:words.update(terms.findall(z.read(n).decode('utf8',errors='replace').lower()))
 out['paths'][key]=dict(source=f.name,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),documents=len(docs),mentions=dict(words),packs=len(packs),events=sum(len(p['events']) for p in packs),ranges=[p.get('source_chapters') for p in packs])
assert len(out['paths'])==8
print(json.dumps(out,ensure_ascii=False,indent=2))
