"""Read the public tree into a temporary directory. Never publish changes here."""
from pathlib import Path
from tempfile import TemporaryDirectory
from collections import Counter
import os, json, runpy

repo=Path.cwd()
def data(path):
    return json.loads(path.read_text('utf-8'))

with TemporaryDirectory() as folder:
    os.chdir(folder)
    state=runpy.run_path(str(repo/'scripts/import.py'))
    differences=[]
    for f in sorted(Path('content').glob('*.json')):
        ref=repo/f
        if not ref.exists():
            differences.append(f.name)
            continue
        a,b=data(ref),data(f)
        if a!=b:
            differences.append(f.name)
            if 'blocks' in a:
                print(f.name,'changed fields',Counter(k for id,v in b['blocks'].items() for k in v if v[k]!=a['blocks'].get(id,{}).get(k)))
        else: print('Unchanged',f.name)
    images=0
    for f in Path('docs/public/media').iterdir():
        ref=repo/f
        if not ref.exists() or f.read_bytes()!=ref.read_bytes(): differences.append(f.name)
        images+=1
    print('Compared files:',images,'changed:',differences)
    for (slug,parent,stage,node),(blocks,page) in zip(state['lectures'],state['docs']):
        attrs=Counter()
        for v in blocks.values():
            pool=((v.get('text') or {}).get('apool') or {}).get('numToAttrib') or {}
            for k,val in pool.values():
                if k=='author': continue
                attrs[k]+=1
                if k=='link-id': attrs['url in link-id']+=int('http' in val)
        print(slug,attrs)
    assert not differences
