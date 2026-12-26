"""Import the public lecture tree. Keep only lecture content, never session data."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
from hashlib import sha256
from io import BytesIO
import json, os, re, time, threading, random
import requests
from PIL import Image, ImageOps

course=json.loads(Path(__file__).with_name('catalog.json').read_text())
base='https://ncnras7pzxy3.feishu.cn'
content=Path('content')
media=Path('docs/public/media')
content.mkdir(exist_ok=True)
media.mkdir(parents=True,exist_ok=True)
cache=Path(os.environ.get('RUNNER_TEMP','/tmp'))/'ai-note-image-cache-v2'
cache.mkdir(exist_ok=True)
session=requests.Session()
session.headers.update({'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36','Accept-Language':'zh-CN,zh;q=0.9','Referer':base+'/wiki/'+course['stages'][0]['token']})
lock=threading.Lock()
next_request={}
def get(path,**params):
    kind='tree' if '/tree/' in path else 'page' if 'client_vars' in path else 'asset'
    for attempt in range(10):
        with lock:
            when=max(time.monotonic(),next_request.get(kind,0))
            next_request[kind]=when+{'tree':2.4,'page':0.45,'asset':0.105}[kind]
        time.sleep(max(0,when-time.monotonic()))
        try:
            r=session.get(base+path,params=params,timeout=(15,75))
            if r.status_code==429:
                pause=max(int(r.headers.get('Retry-After','0') or 0),min(90,12*2**attempt))
                with lock: next_request[kind]=max(next_request[kind],time.monotonic()+pause)
                print('Waiting after rate limit',kind,pause,flush=True)
                continue
            if r.status_code in (401,403,404):raise ValueError(f'{kind} HTTP {r.status_code}')
            r.raise_for_status()
            if kind in ('page','tree'):
                data=r.json()
                if data.get('code')!=0:
                    if attempt>3:raise ValueError(f"{kind} response {data.get('code')}")
                    time.sleep(5+attempt*5)
                    continue
                return data['data']
            return r.content
        except requests.RequestException:
            time.sleep(min(50,2**attempt)+random.random())
    raise ValueError('No response from '+kind)

def outline(stage,root,prefix,parent=''):
    children=get('/space/api/wiki/v2/tree/get_node_child/',wiki_token=root,space_id=stage['space'])[root]
    if not children and not parent: raise ValueError('Missing stage '+prefix)
    for i,x in enumerate(children,1):
        slug=prefix+str(i).zfill(2)
        yield slug,parent,stage,x
        if x.get('has_child'):
            yield from outline(stage,x['wiki_token'],slug+'-',slug)

def read_doc(record):
    slug,parent,stage,x=record
    w=x['wiki_token']
    doc=x['obj_token']
    if x['obj_type']!=22:
        print('Special node',slug,x['title'],x['obj_type'],flush=True)
        return {'root':{'type':'page','children':['source']},'source':{'type':'reference'}},'root'
    blocks={}
    cursor=''
    for i in range(120):
        params=dict(id=doc,mode=7,limit=239,wiki_space_id=stage['space'],container_type='wiki2.0',container_id=w)
        if cursor:params['cursor']=cursor
        d=get('/space/api/docx/pages/client_vars',**params)
        before=len(blocks)
        blocks.update({k:v['data'] for k,v in d['block_map'].items()})
        if not d.get('has_more'):break
        if len(blocks)==before or not d.get('cursor'):raise ValueError('Cursor stalled '+slug)
        cursor=d['cursor']
    else:raise ValueError('Pagination '+slug)
    page=next(k for k,v in blocks.items() if v['type']=='page')
    print('DOC',slug,x['title'],len(blocks),sum(v['type']=='image' for v in blocks.values()),flush=True)
    return blocks,page

def download(token,doc,kind):
    if not re.fullmatch(r'[a-zA-Z0-9]+',token): raise ValueError('Invalid asset identifier')
    return get('/space/api/box/stream/download/all/'+token+'/',mount_point=kind,mount_node_token=doc)

def picture(token,doc,stage):
    cachefile=cache/sha256((str(stage)+token).encode()).hexdigest()
    if cachefile.exists():
        name=cachefile.read_text().strip()
        if re.fullmatch(r'[0-9a-f]{24}\.(png|jpeg|webp|gif)',name) and (media/name).is_file():return name
    for n in range(4):
        buf=download(token,doc,'docx_image')
        if buf.startswith((b'\x89PNG',b'\xff\xd8',b'RIFF',b'GIF')):break
        time.sleep(4*(n+1))
    with Image.open(BytesIO(buf)) as src:
        src.load()
        ext=src.format.lower()
        if ext not in ('png','jpeg','webp','gif'):raise ValueError(ext)
        # Preserve original pixel dimensions. Keep animation and the original stage-one files.
        if stage>1 and not getattr(src,'is_animated',False) and ext in ('png','jpeg') and len(buf)>24000:
            im=ImageOps.exif_transpose(src)
            if max(im.size)<=16383:
                target=BytesIO()
                im.save(target,'WEBP',quality=92,method=3)
                if target.tell()<len(buf)*0.92:
                    buf=target.getvalue()
                    ext='webp'
    name=sha256(buf).hexdigest()[:24]+'.'+ext
    (media/name).write_bytes(buf)
    cachefile.write_text(name)
    return name

def rich(t):
    att=(t or {}).get('initialAttributedTexts') or {}
    pool=((t or {}).get('apool') or {}).get('numToAttrib') or {}
    return dict(text=att.get('text') or {},runs=att.get('attribs') or {},
                styles={k:v for k,v in pool.items() if v[0] in ('bold','inlineCode','italic','link','textHighlightBackground','textHighlight')})


def convert(b,doc,files):
    out={k:b[k] for k in ('type','children','language','seq','seq_level','columns_id','rows_id','cell_set','header_row','emoji_value','align','done') if k in b}
    if isinstance(b.get('text'),dict):out.update(rich(b['text']))
    if b.get('bookmark'):
        out['bookmark']={k:v for k,v in b['bookmark'].items() if k in ('title','url','description','link')}
    if b['type']=='image':
        im=b['image']
        out.update(src=files[im['token']],width=im.get('width'),height=im.get('height'))
    cap=b.get('caption') or (b.get('image') or {}).get('caption')
    if isinstance(cap,dict) and isinstance(cap.get('text'),dict):out['caption']=rich(cap['text'])['text']
    if b['type']=='sheet':out['sheet']=b['token']
    if b['type']=='file':
        f=b['file']
        out['name']=f['name']
        ext=Path(f['name']).suffix.lower()
        if ext in ('.pdf','.mp4') and int(f.get('size') or 0)<93*1024**2:
            try:
                data=download(f['token'],doc,'docx_file')
                if (ext=='.pdf' and data.startswith(b'%PDF')) or (ext=='.mp4' and data[4:8]==b'ftyp' and len(data)==int(f['size'])):
                    out['file']=sha256(data).hexdigest()[:24]+ext
                    (media/out['file']).write_bytes(data)
            except ValueError: pass
        if 'file' not in out:print('Original attachment:',f['name'],flush=True)
    return out
def redact_credentials(name,value):
    # Only change visible content. Block IDs, style offsets and media paths aren't credentials.
    if 'blocks' not in value:return
    masked=set()
    for b in value['blocks'].values():
        for field in ('text','caption'):
            for v in b.get(field,{}).values():
                masked.update(re.findall(r'LTAI[A-Za-z0-9]{12,28}',v))
                if name=='s4-02-12' or re.search('access.?key.?secret|LTAI',v,re.I):
                    masked.update(re.findall(r'(?<![A-Za-z0-9])[A-Za-z0-9]{30}(?![A-Za-z0-9])',v))
                    masked.update(re.findall(r'''(?i)access[_-]?key[_-]?secret\s*["']?\s*[:=]\s*["']?([A-Za-z0-9/+_.=-]{20,64})''',v))
    if masked:
        print('Removing cloud credentials',name,len(masked))
        for b in value['blocks'].values():
            for field in ('text','caption'):
                for key,v in b.get(field,{}).items():
                    for secret in masked:
                        v=v.replace(secret,'*'*len(secret))
                    b[field][key]=v

def write(name,value):
    redact_credentials(name,value)
    s=json.dumps(value,ensure_ascii=False,indent=1)
    if re.search(r'(?<![\w-])(?:sk-(?:proj-|ant-)?[a-zA-Z0-9_-]{24,}|gh[pousr]_[a-zA-Z0-9]{30,}|AKIA[A-Z0-9]{16}|LTAI[A-Za-z0-9]{12,28})',s):
        print('Redacting potential key in',name)
        s=re.sub(r'(?<![\w-])(?:sk-(?:proj-|ant-)?[a-zA-Z0-9_-]{24,}|gh[pousr]_[a-zA-Z0-9]{30,}|AKIA[A-Z0-9]{16}|LTAI[A-Za-z0-9]{12,28})','[密钥已隐藏]',s)
    (content/(name+'.json')).write_text(s+'\n',encoding='utf-8')


def main():
    get('/wiki/'+course['stages'][0]['token'])
    selected=set(map(int,os.environ.get('STAGES','1,2,3,4,5').split(',')))
    oldindex=content/'index.json'
    index=[dict(i,stage=i.get('stage',1)) for i in json.loads(oldindex.read_text()) if i.get('stage',1) not in selected] if oldindex.exists() else []
    videos={}
    for item in index:
        raw=json.loads((content/(item['slug']+'.json')).read_text())
        old=json.loads((content/'attachments.json').read_text())
        videos.update({k:old[k] for k in raw['blocks'] if k in old})
    lectures=[]
    docs=[]
    images={}
    def job(record):
        m,page=read_doc(record)
        for b in m.values():
            if b['type']=='image':
                token=b['image']['token']
                with lock:
                    if token not in images:
                        images[token]=assets.submit(picture,token,record[3]['obj_token'],record[2]['id'])
        return m,page
    with ThreadPoolExecutor(9) as assets, ThreadPoolExecutor(4) as pool:
        pending=[]
        for stage in course['stages']:
            n=stage['id']
            if n not in selected:continue
            for record in outline(stage,stage['tree'],'chap' if n==1 else f's{n}-'):
                lectures.append(record)
                pending.append(pool.submit(job,record))
        for record,task in zip(lectures,pending):
            try:docs.append(task.result())
            except Exception as e:
                print('FAILED',record[0],record[3]['title'],type(e).__name__,str(e)[:85])
                raise
        print('SUMMARY',len(lectures),len(images),Counter(b['type'] for m,_ in docs for b in m.values()),flush=True)
        files={}
        for tok,f in images.items():
            files[tok]=f.result()
            if len(files)%150==0:print('Saved',len(files),flush=True)
    for (slug,parent,stage,x),(m,page) in zip(lectures,docs):
        blocks={key:convert(b,x['obj_token'],files) for key,b in m.items()}
        for key,b in blocks.items():
            if b.get('file','').endswith('.mp4'):videos[key]=b.pop('file')
        write(slug,dict(page=page,blocks=blocks))
        index.append(dict(slug=slug,title=x['title'],parent=parent,url=base+'/wiki/'+x['wiki_token'],stage=stage['id'],
                          blocks=len(blocks),images=sum(b['type']=='image' for b in m.values())))
    index.sort(key=lambda i:i['stage'])
    write('index',index)
    write('attachments',videos)
    print('TOTAL',Counter(i['stage'] for i in index),sum(i['blocks'] for i in index),sum(i['images'] for i in index),sum(p.stat().st_size for p in media.glob('*'))//1024**2,'MiB')
    return lectures,docs

if __name__ in ('__main__','<run_path>'):
    lectures,docs=main()
