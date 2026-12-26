"""Audit actual published HTML and media. No browser credentials or external links."""
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from pathlib import Path
from urllib.parse import urljoin
from hashlib import sha256
from io import BytesIO
from threading import local
import re, json, time
import requests
from bs4 import BeautifulSoup
from PIL import Image,ImageSequence

base='https://ihong-he.github.io/ai-note/'
localstate=local()
def get(url):
    if not url.startswith(base): raise ValueError('Outside Pages')
    if not hasattr(localstate,'session'): localstate.session=requests.Session()
    r=localstate.session.get(url,timeout=40,allow_redirects=False)
    if r.status_code!=200: raise ValueError('HTTP '+str(r.status_code))
    return r
def norm(s):
    return re.sub(r'[\s\u200b\ufeff]','',s)
def load(name):
    return json.loads(Path('content',name+'.json').read_text('utf-8'))
def check(url):
    for attempt in range(3):
        try:
            r=get(url)
            data=r.content
            mime=r.headers['Content-Type'].split(';')[0]
            name=url.split('/')[-1]
            if not sha256(data).hexdigest().startswith(name.split('.')[0]): raise ValueError('digest mismatch')
            if name.endswith('.mp4'):
                assert data[4:8]==b'ftyp' and mime=='video/mp4'
            elif name.endswith('.pdf'):
                assert data.startswith(b'%PDF') and mime=='application/pdf'
            else:
                assert mime.startswith('image/')
                with Image.open(BytesIO(data)) as img:
                    img.verify()
                with Image.open(BytesIO(data)) as img:
                    for frame in ImageSequence.Iterator(img): frame.load()
            return mime
        except Exception as exc:
            print(url,attempt+1,type(exc).__name__,str(exc)[:90])
            if attempt==2:return 'failed'
            time.sleep(2**attempt)

home=get(base).text
files=set()
problems=[]
refs=0
for entry in load('index'):
    slug=entry['slug']
    url=base+'lectures/'+slug+'.html'
    if url[len('https://ihong-he.github.io'):] not in home: problems.append((slug,'home'))
    doc=BeautifulSoup(get(url).content,'html.parser',from_encoding='utf-8').select_one('.vp-doc')
    text=norm(doc.get_text())
    blocks=load(slug)['blocks']
    images=[urljoin(url,img.get('src','')) for img in doc.select('img')]
    refs+=len(images)
    expected=[base+'media/'+b['src'] for b in blocks.values() if b['type']=='image']
    if Counter(images)!=Counter(expected):problems.append((slug,'images'))
    files.update(images)
    for el in doc.select('video[src],a[href*="/ai-note/media/"]'):
        files.add(urljoin(url,el.get('src') or el['href']))
    for key,b in blocks.items():
        if b['type']=='page': continue
        for field in ('text','caption'):
            s=norm(''.join(b.get(field,{}).values()))
            if s and s not in text: problems.append((slug,field,key))
    counts=Counter(b['type'] for b in blocks.values())
    if len(doc.select('table'))!=counts['table'] or len(doc.select('pre code'))!=counts['code']:problems.append((slug,'table or code'))
    print(slug,len(blocks),'blocks,',len(images),'images,',counts['code'],'code blocks,',counts['table'],'tables')
print('Content differences',problems[:20],len(problems))
print('Image references',refs,'unique media',len(files))
with ThreadPoolExecutor(6) as pool:
    results=Counter(pool.map(check,sorted(files)))
print('Verified media',results)
assert not problems and not results['failed']
assert len(files)==len(set(b['src'] for e in load('index') for b in load(e['slug'])['blocks'].values() if b.get('src')))+len(load('attachments'))+1
