import json,datetime
from pathlib import Path
from urllib.parse import urlsplit
rows=json.loads(Path(__file__).with_name('releases.json').read_text())
seen=set()
for row in rows:
    if set(row)!=set('model vendor category availability source date use'.split()): raise ValueError('Unexpected fields')
    for v in row.values():
        if not isinstance(v,str) or not v.strip() or len(v)>450 or any(c in v for c in '<>\n\r'): raise ValueError('Invalid text')
    url=urlsplit(row['source'])
    if url.scheme!='https' or not url.hostname or url.username or url.password: raise ValueError('Check source')
    datetime.date.fromisoformat(row['date'])
    key=tuple(row[k].strip().casefold() for k in ['vendor','model','date'])
    if key in seen: raise ValueError(key)
    seen.add(key)
print(len(seen),'release records checked')
