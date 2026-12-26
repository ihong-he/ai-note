"""Build DocSearch records from the exact headings and anchors published by VitePress."""
import hashlib
import json
import os
import re
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

SITE = 'https://ihong-he.github.io/ai-note/'
DIST = Path('docs/.vitepress/dist')
SOURCE = 'ihong-he/ai-note'
INDEX = os.getenv('ALGOLIA_INDEX_NAME', '').strip() or 'ai-note'
APP = os.getenv('ALGOLIA_APP_ID', '').strip()
SEARCH = os.getenv('ALGOLIA_SEARCH_API_KEY', '').strip()
WRITE = os.getenv('ALGOLIA_WRITE_API_KEY', '').strip()


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode()


class Article(HTMLParser):
    def __init__(self, stage, path):
        super().__init__()
        self.path = path
        self.depth = 0
        self.heading = 0
        self.levels = [stage] + [None] * 6
        self.parts = []
        self.records = []
        self.url = None
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = a.get('class', '').split()
        if tag == 'div':
            if self.depth or 'vp-doc' in classes:
                self.depth += 1
            if self.skip or 'origin' in classes or 'line-numbers-wrapper' in classes:
                self.skip += 1
        if not self.depth or self.skip:
            return
        if re.fullmatch('h[1-6]', tag):
            self.flush()
            self.heading = int(tag[1])
            self.url = SITE + self.path + '#' + a['id']
        elif tag in ('p', 'li', 'td', 'th', 'br', 'pre', 'tr', 'figcaption') or 'line' in classes:
            self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag == 'div':
            if self.skip:
                self.skip -= 1
            if self.depth:
                self.depth -= 1
        if self.heading and tag == 'h' + str(self.heading):
            self.levels[self.heading] = self.text()
            self.levels[self.heading+1:] = [None] * (6-self.heading)
            self.heading = 0
            self.parts.clear()

    def handle_data(self, data):
        if self.depth and not self.skip and self.url:
            self.parts.append(data)

    def text(self):
        return ' '.join(''.join(self.parts).replace('\u200b', '').split())

    def flush(self):
        if not self.url:
            return
        body = self.text()
        self.parts.clear()
        # Keep a record for headings with no paragraphs. Bound record bytes for CJK text.
        offset = 0
        while True:
            cut = len(body)
            if cut > 900:
                cut = max(650, body.rfind(' ', 650, 900), body.rfind('。', 650, 900))
            content = body[:cut]
            key = hashlib.sha256(f'{self.url}:{offset}'.encode()).hexdigest()[:32]
            level = max(i for i, title in enumerate(self.levels) if title)
            record = dict(objectID='ai-note-'+key, source=SOURCE, lang='zh-CN',
                          url=self.url, url_without_anchor=self.url.split('#')[0],
                          type='content' if content else f'lvl{level}', content=content or None,
                          hierarchy={f'lvl{i}': title for i, title in enumerate(self.levels)})
            record['revision'] = hashlib.sha256(encode(record)).hexdigest()[:24]
            if len(encode(record)) >= 9900:
                raise ValueError('Search record too large in '+self.path)
            self.records.append(record)
            if cut == len(body):
                break
            body = body[cut-40:]
            offset += 1


def records():
    stages = json.loads(Path('course/catalog.json').read_text())['stages']
    items = json.loads(Path('content/index.json').read_text())
    rows = {}
    for stage in stages:
        paths = ['stages/'+str(stage['id'])+'.html']
        paths.extend('lectures/'+entry['slug']+'.html' for entry in items if entry['stage']==stage['id'])
        for path in paths:
            doc = Article(stage['title'], path)
            doc.feed((DIST/path).read_text())
            doc.close()
            doc.flush()
            if not doc.records or not doc.records[0]['hierarchy']['lvl1']:
                raise ValueError('No indexed heading in '+path)
            for row in doc.records:
                if row['objectID'] in rows:
                    raise ValueError('Duplicate anchor in '+path)
                rows[row['objectID']] = row
    print(f'DocSearch: {len(rows)} records across {len(items)+len(stages)} pages')
    return rows


SETTINGS = {
    'searchableAttributes': ['unordered(hierarchy.lvl1)', 'unordered(hierarchy.lvl2)',
                             'unordered(hierarchy.lvl3)', 'unordered(hierarchy.lvl4)',
                             'unordered(hierarchy.lvl5)', 'unordered(hierarchy.lvl6)',
                             'unordered(content)', 'unordered(hierarchy.lvl0)'],
    'attributesForFaceting': ['filterOnly(lang)'],
    'attributeForDistinct': 'url',
    'indexLanguages': ['zh', 'en'],
    'queryLanguages': ['zh', 'en'],
    'ignorePlurals': ['en']
}


def request(method, path, data=None, *, public=False, allow=()):
    url = f'https://{APP}.algolia.net/1/indexes/{INDEX}/{path}'
    headers = {'X-Algolia-Application-Id': APP, 'X-Algolia-API-Key': SEARCH if public else WRITE,
               'Content-Type': 'application/json', 'Referer': SITE}
    req = Request(url, data=None if data is None else encode(data), headers=headers, method=method)
    for attempt in range(4):
        try:
            with urlopen(req, timeout=45) as response:
                return json.load(response)
        except HTTPError as error:
            if error.code in allow:
                return None
            if error.code not in (429, 500, 502, 503, 504) or attempt == 3:
                raise RuntimeError(f'Algolia {method} {path} HTTP {error.code}') from None
            time.sleep(2 ** attempt)


def wait(task):
    for _ in range(120):
        if request('GET', 'task/'+str(task['taskID']))['status'] == 'published':
            return
        time.sleep(1)
    raise TimeoutError('Algolia task timed out')


def inventory():
    params = {'attributesToRetrieve': ['objectID', 'source', 'revision'], 'hitsPerPage': 1000}
    existing = {}
    while True:
        page = request('POST', 'browse', params, allow=(404,))
        if page is None:
            if existing:
                raise RuntimeError('Index disappeared during sync')
            return {}
        for hit in page['hits']:
            if hit.get('source') != SOURCE or not hit['objectID'].startswith('ai-note-'):
                raise RuntimeError('Use a dedicated empty Algolia index. Foreign records found.')
            existing[hit['objectID']] = hit.get('revision')
        if not page.get('cursor'):
            return existing
        params = {'cursor': page['cursor']}


def batch(action, rows):
    for start in range(0, len(rows), 500):
        ops = [{'action': action, 'body': row} for row in rows[start:start+500]]
        wait(request('POST', 'batch', {'requests': ops}))


def sync(rows):
    if not re.fullmatch(r'[a-zA-Z0-9]+', APP) or not re.fullmatch(r'[\w-]+', INDEX, re.ASCII):
        raise ValueError('Invalid app ID or index name')
    if not SEARCH or not WRITE or SEARCH == WRITE:
        raise ValueError('Provide distinct search-only and indexing credentials')
    old = inventory()
    current = request('GET', 'settings', allow=(404,)) or {}
    if any(current.get(k) != v for k, v in SETTINGS.items()):
        wait(request('PUT', 'settings', SETTINGS))
    # Reject accidental use of the broad administrative key on the frontend.
    if request('POST', 'browse', {'hitsPerPage': 1}, public=True, allow=(403,)) is not None:
        raise ValueError('Frontend key must be restricted to search')
    changed = [row for key, row in rows.items() if old.get(key) != row['revision']]
    stale = [{'objectID': key} for key in old.keys() - rows.keys()]
    batch('updateObject', changed)
    for word in ('工作流', 'Python', 'RAG', '轻客管家', '微服务'):
        result = request('POST', 'query', {'query': word, 'facetFilters': ['lang:zh-CN'],
                                           'hitsPerPage': 10, 'analytics': False}, public=True)
        if not any(h['objectID'] in rows and h['url'] == rows[h['objectID']]['url'] for h in result['hits']):
            raise RuntimeError('No current search results for '+word)
    batch('deleteObject', stale)
    if inventory() != {key: row['revision'] for key, row in rows.items()}:
        raise RuntimeError('Algolia index mismatch')
    print(f'Algolia verified: {len(changed)} upserts, {len(stale)} stale records removed')


if __name__ == '__main__':
    data = records()
    if APP or SEARCH or WRITE:
        sync(data)
    else:
        print('No Algolia credentials. Local search retained.')
