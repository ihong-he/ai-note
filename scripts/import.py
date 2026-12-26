"""Read public Feishu lectures. No user login, private cookies or app keys."""
import re, json, http.cookiejar, urllib.request as req, urllib.parse as parse, time
root = 'Xr79wuytmiTfPGkUSVNcTxwMnid'
sid = '7682627759461371087'
base = 'https://ncnras7pzxy3.feishu.cn'
session=req.build_opener(req.HTTPCookieProcessor(http.cookiejar.CookieJar()))
session.addheaders=[('User-Agent','Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'),('Accept-Language','zh-CN,zh;q=0.9'),('Referer',base+'/wiki/'+root)]
def get(path, **params):
    for n in range(5):
        try: return fetch(path, **params)
        except Exception:
            if n == 4: raise
            time.sleep(2**n)
def fetch(path, **params):
    url=base+path+('?'+parse.urlencode(params) if params else '')
    with session.open(url,timeout=50) as r: return r.read()
def children(w):
    data=json.loads(get('/space/api/wiki/v2/tree/get_node_child/',wiki_token=w,space_id=sid))['data'][w]
    return data
get('/wiki/'+root)
nodes=children(root)
from collections import Counter
def read_doc(x):
    w=x['wiki_token']
    doc=x['obj_token']
    m={}
    cursor=''
    for i in range(100):
        params=dict(id=doc,mode=7,limit=239,wiki_space_id=sid,container_type='wiki2.0',container_id=w)
        if cursor: params['cursor']=cursor
        j=json.loads(get('/space/api/docx/pages/client_vars',**params))
        if j['code']: raise ValueError(j['code'])
        d=j['data']
        before=len(m)
        m.update({k:v['data'] for k,v in d['block_map'].items()})
        if not d.get('has_more'): break
        if len(m)==before or not d.get('cursor'): raise ValueError('cursor stalled')
        cursor=d['cursor']
    else: raise ValueError('pagination')
    page=next(k for k,b in m.items() if b['type']=='page')
    seen=set()
    def visit(k):
        if k in seen: return
        seen.add(k)
        for child in m[k].get('children',[]): visit(child)
    visit(page)
    blocks={k:v for k,v in m.items() if k in seen}
    print(x['title'],i+1,len(m),len(blocks),Counter(b['type'] for b in blocks.values()),sum(b.get('image',{}).get('size',0) or 0 for b in blocks.values()),flush=True)
    return m,page
def outline(nodes,p='chap'):
    for i,x in enumerate(nodes,1):
        slug=p+str(i).zfill(2)
        yield slug,x
        if x.get('has_child'): yield from outline(children(x['wiki_token']),slug+'-')

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from io import BytesIO
from hashlib import sha256
from PIL import Image

media=Path('docs/public/media')
media.mkdir(parents=True,exist_ok=True)
content=Path('content')
content.mkdir(exist_ok=True)
def picture(item):
    tok,doc=item
    if not re.fullmatch(r'[a-zA-Z0-9]+',tok): raise ValueError('Invalid image id')
    buf=get('/space/api/box/stream/download/all/'+tok+'/',mount_point='docx_image',mount_node_token=doc)
    for retry in range(3):
        if buf.startswith((b'\x89PNG',b'\xff\xd8',b'RIFF',b'GIF')): break
        time.sleep(3+retry*4)
        buf=get('/space/api/box/stream/download/all/'+tok+'/',mount_point='docx_image',mount_node_token=doc)
    with Image.open(BytesIO(buf)) as src:
        src.load()
        ext=src.format.lower()
        if ext not in ('png','jpeg','webp','gif'): raise ValueError(ext)
    name=sha256(buf).hexdigest()[:24]+'.'+ext
    (media/name).write_bytes(buf)
    return name

lectures=list(outline(nodes))
if len(nodes)!=7 or len(lectures)<8: raise ValueError('Incomplete catalog')
with ThreadPoolExecutor(3) as ex:
    docs=list(ex.map(read_doc,[x for _,x in lectures]))
images={b['image']['token']:x['obj_token'] for (_,x),(blocks,_) in zip(lectures,docs)
        for b in blocks.values() if b['type']=='image'}
print('Downloading',len(images),'images')
files={}
with ThreadPoolExecutor(6) as ex:
    for token,name in zip(images,ex.map(picture,images.items())):
        files[token]=name
        if len(files)%50==0: print('Saved',len(files))
print('Saved',len(files),'images in',sum(p.stat().st_size for p in media.iterdir())//1024**2,'MiB')

def rich(t):
    att=(t or {}).get('initialAttributedTexts') or {}
    pool=((t or {}).get('apool') or {}).get('numToAttrib') or {}
    return dict(text=att.get('text') or {},runs=att.get('attribs') or {},
                styles={k:v for k,v in pool.items() if v[0] in ('bold','inlineCode','italic','link','textHighlightBackground','textHighlight')})

def convert(b,doc):
    out={k:b[k] for k in ('type','children','language','seq','seq_level','columns_id','rows_id','cell_set','header_row','emoji_value','align') if k in b}
    if b.get('text'): out.update(rich(b['text']))
    if b.get('bookmark'):
        out['bookmark']={k:v for k,v in b['bookmark'].items() if k in ('title','url','description','link')}
    if b.get('image'):
        im=b['image']
        out.update(src=files[im['token']],width=im.get('width'),height=im.get('height'))
    cap=b.get('caption') or b.get('image',{}).get('caption')
    if isinstance(cap,dict) and isinstance(cap.get('text'),dict): out['caption']=rich(cap.get('text'))['text']
    if b['type']=='sheet': out['sheet']=b['token']
    if b['type']=='file':
        f=b['file']
        out['name']=f['name']
        ext=Path(f['name']).suffix.lower()
        if ext in ('.pdf','.zip','.txt','.json','.docx','.xlsx','.yml','.yaml','.md','.csv'):
            try:
                data=get('/space/api/box/stream/download/all/'+f['token']+'/',mount_point='docx_file',mount_node_token=doc)
                if (100<len(data)<90_000_000 and not data.startswith((b'<!',b'{"code":')) and (ext!='.pdf' or data.startswith(b'%PDF'))):
                    out['file']=sha256(data).hexdigest()[:24]+ext
                    (media/out['file']).write_bytes(data)
            except Exception: print('Attachment available via original page only')
    return out
def write(name,value):
    s=json.dumps(value,ensure_ascii=False,indent=1)
    if re.search(r'(?<![\w-])(?:sk-(?:proj-|ant-)?[a-zA-Z0-9_-]{24,}|gh[pousr]_[a-zA-Z0-9]{30,}|AKIA[A-Z0-9]{16})',s):
        print('Redacting potential key in',name)
        s=re.sub(r'(?<![\w-])(?:sk-(?:proj-|ant-)?[a-zA-Z0-9_-]{24,}|gh[pousr]_[a-zA-Z0-9]{30,}|AKIA[A-Z0-9]{16})','[密钥已隐藏]',s)
    (content/(name+'.json')).write_text(s+'\n',encoding='utf-8')

index=[]
videos={}
for (slug,x),(m,page) in zip(lectures,docs):
    print('Export',slug,Counter(b['type'] for b in m.values()))
    blocks={k:convert(b,x['obj_token']) for k,b in m.items()}
    for key,b in m.items():
        if b['type']=='file' and b['file']['name'].lower().endswith('.mp4'):
            f=b['file']
            if int(f['size'])>=95*1024**2: raise ValueError('Video exceeds single-file budget')
            data=get('/space/api/box/stream/download/all/'+f['token']+'/',mount_point='docx_file',mount_node_token=x['obj_token'])
            if data[4:8]!=b'ftyp' or len(data)!=int(f['size']): raise ValueError('Invalid MP4')
            name=sha256(data).hexdigest()[:24]+'.mp4'
            (media/name).write_bytes(data)
            videos[key]=name
    write(slug,dict(page=page,blocks=blocks))
    index.append(dict(slug=slug,title=x['title'],parent=slug.rpartition('-')[0],url=base+'/wiki/'+x['wiki_token'],
                      blocks=len(blocks),images=sum(b['type']=='image' for b in m.values())))
write('attachments',videos)
write('index',index)

