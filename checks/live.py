"""Audit actual published HTML and media. No browser credentials or external links."""
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from pathlib import Path
from urllib.parse import urljoin, unquote
from hashlib import sha256
from io import BytesIO
from threading import local
import json, time, runpy, os
import requests
from bs4 import BeautifulSoup
from PIL import Image,ImageSequence

base='https://ihong-he.github.io/ai-note/'
localstate=local()
def get(url):
    if not url.startswith(base): raise ValueError('Outside Pages')
    if not hasattr(localstate,'session'): localstate.session=requests.Session()
    r=localstate.session.get(url,timeout=(15,120 if url.endswith('.mp4') else 40),allow_redirects=False)
    if r.status_code!=200: raise ValueError('HTTP '+str(r.status_code))
    return r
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

verify=runpy.run_path('scripts/verify-text.py')['verify']
out=Path('docs/.vitepress/dist/lectures')
out.mkdir(exist_ok=True,parents=True)
revision='?audit='+os.getenv('GITHUB_SHA','manual')
home=get(base+revision).content.decode('utf-8')
catalog=json.loads(Path("course/catalog.json").read_text("utf-8"))
for stage in catalog['stages']:
    path='stages/'+str(stage['id'])+'.html'
    assert '/ai-note/'+path in home
    directory=get(base+path+revision).content.decode('utf-8')
    assert stage['token'] in directory
    for entry in load('index'):
        if entry['stage']==stage['id']:
            assert '/ai-note/lectures/'+entry['slug']+'.html' in directory
print('Verified stage directories',len(catalog['stages']))
files=set()
expected=set(load('attachments').values())
refs=0
links=0
for entry in load('index'):
    slug=entry['slug']
    url=base+'lectures/'+slug+'.html'
    assert url[len('https://ihong-he.github.io'):] in home
    body=get(url+revision).content
    (out/(slug+'.html')).write_bytes(body)
    verify(slug)
    parsed=BeautifulSoup(body,'html.parser',from_encoding='utf-8')
    doc=parsed.select_one('.vp-doc')
    ids=Counter(e['id'] for e in parsed.select('[id]'))
    for a in parsed.select('a[href^="#"]'):
        target=unquote(a['href'][1:])
        if target: assert ids[target]==1, (slug,target)
    blocks=load(slug)['blocks']
    images=doc.select('img.lecture-image')
    refs+=len(images)
    links+=len(doc.select('p a[href^="http"]'))
    for b in blocks.values():
        if b.get('src') or b.get('file'):
            expected.add(b.get('src') or b['file'])
    for el in doc.select('img.lecture-image, video[src], a[href*="/ai-note/media/"]'):
        files.add(urljoin(url,el.get('src') or el['href']))
    for video in doc.select('video'):
        assert video.get('preload')=='none'
        assert doc.find('a',href=video['src'],download=True)
    counts=Counter(b['type'] for b in blocks.values())
    assert len(doc.select('pre code'))==counts['code']
    assert all(img.get('role')=='button' and img.get('tabindex')=='0' for img in images)
print('Inline links',links,'image references',refs,'unique media',len(files))
assert files=={base+'media/'+name for name in expected}
with ThreadPoolExecutor(6) as pool:
    results=Counter(pool.map(check,sorted(files)))
print('Verified media',results)
assert not results['failed']
