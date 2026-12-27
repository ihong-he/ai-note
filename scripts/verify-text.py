"""Check text in reading order, links, table geometry and image order against the snapshot."""
import json
import re
from html.parser import HTMLParser
from pathlib import Path

revisions = {}
for path in Path('scripts/prose').glob('*.json'):
    revisions.update(json.loads(path.read_text(encoding='utf-8')))

def protected_runs(block, value, runs):
    # The snapshot uses JavaScript string offsets, including for emoji.
    data = value.encode('utf-16-le')
    offset = 0
    for attrs, size in re.findall(r'((?:\*[a-z0-9]+)*)(?:\|[a-z0-9]+)?\+([a-z0-9]+)', runs):
        end = offset + 2 * int(size, 36)
        styles = [block.get('styles', {}).get(str(int(i, 36)), []) for i in attrs.split('*')[1:]]
        if any(style and style[0] in ('inlineCode', 'link') for style in styles):
            yield data[offset:end]
        offset = end
    assert offset == len(data), 'Invalid rich-text length'

def normalize(value):
    return re.sub(r'[\s\u200b\ufeff]', '', value)

class Lecture(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts, self.images, self.links, self.tables = [], [], [], []
        self.depth = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'div' and (self.depth or 'vp-doc' in a.get('class', '').split()):
            self.depth += 1
        if not self.depth:
            return
        if tag == 'img' and 'lecture-image' in a.get('class',''):
            self.images.append(a.get('src'))
        if tag == 'a':
            self.links.append(a.get('href'))
        if tag == 'table':
            self.tables.append([])
        if tag == 'tr':
            self.tables[-1].append([])
        if tag in ('td','th'):
            self.tables[-1][-1].append((int(a.get('rowspan','1')),int(a.get('colspan','1'))))

    def handle_endtag(self, tag):
        if tag == 'div' and self.depth:
            self.depth -= 1

    def handle_data(self, value):
        if self.depth:
            self.parts.append(value)

def verify(slug):
    page = Path('docs/.vitepress/dist/lectures',slug+'.html')
    doc = Lecture()
    doc.feed(page.read_text(encoding='utf-8'))
    source = json.loads(Path('content',slug+'.json').read_text(encoding='utf-8'))
    blocks = source['blocks']
    visible = normalize(''.join(doc.parts))
    images, tables, seen = [], [], set()
    pos = 0

    def visit(key):
        nonlocal pos
        if key in seen:
            return
        seen.add(key)
        b = blocks[key]
        kind = b['type']
        value = ''.join(b.get('text',{}).values())
        edit = revisions.get(slug, {}).get(key)
        if edit and kind in ('text','bullet','ordered') and b.get('text') == {'0': edit[0]}:
            value = edit[1]
            before = list(protected_runs(b, edit[0], b['runs']['0']))
            assert before == list(protected_runs(b, value, edit[2])), key
        if kind != 'page':
            for field in (value, ''.join(b.get('caption',{}).values())):
                phrase = normalize(field)
                if not phrase:
                    continue
                start = visible.find(phrase,pos)
                if start < 0:
                    raise ValueError(f'{slug}: missing or reordered {key} ({kind})')
                pos = start+len(phrase)
        if kind in ('bullet','ordered','text'):
            for url in re.findall(r'https?://[^\s，。；、！？）“”<>"{}]+',value):
                if url not in doc.links and not any(href and (href.startswith(url) or url.startswith(href)) for href in doc.links):
                    raise ValueError(f'{slug}: unlinked URL at {key}')
        if kind == 'image':
            images.append('/ai-note/media/'+b['src'])
        if kind == 'table':
            tables.append((len(b['rows_id']),len(b['columns_id'])))
            for row in b['rows_id']:
                for col in b['columns_id']:
                    cell = b['cell_set'].get(row+col)
                    if cell:
                        visit(cell['block_id'])
        for child in b.get('children',[]):
            visit(child)

    visit(source['page'])
    assert len(seen)==len(blocks), slug+' disconnected blocks'
    assert images==doc.images, slug+' image sequence mismatch'
    assert len(tables)==len(doc.tables),slug+' table count mismatch'
    for (rows,cols),table in zip(tables,doc.tables):
        assert len(table)==rows, slug+' row count mismatch'
        widths = [0]*rows
        for i,row in enumerate(table):
            for height,width in row:
                for y in range(i,i+height):
                    widths[y]+=width
        assert widths==[cols]*rows,slug+' invalid merged cells'
    print(slug,len(seen),'blocks in order,',len(images),'images,',len(tables),'tables')

if __name__=='__main__':
    failures=[]
    for item in json.loads(Path('content/index.json').read_text(encoding='utf-8')):
        try:
            verify(item['slug'])
        except (AssertionError,ValueError) as error:
            failures.append(str(error))
    if failures:
        raise SystemExit('\n'.join(failures))
