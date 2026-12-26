"""Check rendered text against the imported blocks, ignoring only whitespace."""
import html
import json
import re
from pathlib import Path

def normalize(value):
    return re.sub(r'[\s\u200b\ufeff]', '', value)

for page in Path('docs/.vitepress/dist/lectures').glob('*.html'):
    body = re.sub(r'<[^>]*>', '', page.read_text(encoding='utf-8'))
    visible = normalize(html.unescape(body))
    blocks = json.loads(Path('content', page.stem + '.json').read_text(encoding='utf-8'))['blocks']
    for key, block in blocks.items():
        if block['type']=='page':
            continue
        source = normalize(''.join(block.get('text', {}).values()))
        if source and source not in visible:
            raise ValueError(f'{page.stem}: missing text in {key} ({block["type"]})')
    print(page.stem, 'text verified')
