import {createMarkdownRenderer} from 'vitepress'
import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const dist='docs/.vitepress/dist/'
const catalog=JSON.parse(readFileSync('content/index.json'))
const home=readFileSync(dist+'index.html','utf8')
const course=JSON.parse(readFileSync('course/catalog.json'))
const directories=new Map()
const records=readFileSync(dist+'history.html','utf8')
assert(home.includes('<a href="'+course.url+'"'), 'Missing source directory in homepage footer')
assert(home.includes('href="/ai-note/history.html#saved"'))
assert(records.includes('class="record-tabs"'))
function checkNavigation(html){
  const nav=html.match(/<nav [^>]*class="[^"]*VPNavBarMenu[^"]*"[^>]*>[\s\S]*?<\/nav>/)?.[0]
  assert(nav?.includes('href="/ai-note/history.html"') && !nav.includes(course.url), 'Invalid reading history navigation')
}
checkNavigation(home)
checkNavigation(records)
assert.equal(new Set(catalog.map(i=>i.slug)).size,catalog.length)
for(const stage of course.stages){
  const path='stages/'+stage.id+'.html'
  assert(home.includes('/ai-note/'+path),path+' missing from homepage')
  assert(catalog.some(i=>i.stage===stage.id && !i.parent),stage.title+' empty')
  const html=readFileSync(dist+path,'utf8')
  checkNavigation(html)
  assert(html.includes('href="/ai-note/#catalog"') && html.includes('/wiki/'+stage.token))
  directories.set(stage.id,html)
}
const media=new Set()
const videos=JSON.parse(readFileSync('content/attachments.json','utf8'))
const parser=await createMarkdownRenderer(process.cwd())
let count=0
for(const item of catalog){
  const path='lectures/'+item.slug+'.html'
  const html=readFileSync(dist+path,'utf8')
  checkNavigation(html)
  const {blocks}=JSON.parse(readFileSync('content/'+item.slug+'.json'))
  assert(home.includes('/ai-note/'+path),path+' missing from homepage')
  assert(directories.get(item.stage).includes('/ai-note/'+path),path+' missing from stage')
  assert(html.includes('/ai-note/stages/'+item.stage+'.html'),path+' missing breadcrumb')
  assert(html.includes(item.url),path+' missing source')
  if(item.parent)assert(catalog.some(i=>i.stage===item.stage && i.slug===item.parent))
  const all=Object.values(blocks)
  const expected=t=>all.filter(b=>b.type===t).length
  const md=readFileSync(dist+'exports/'+item.slug+'.md','utf8')
  assert(md.startsWith('# ') && md.includes(item.url),path+' missing export title or source')
  const tokens=parser.parse(md,{})
  const images=tokens.flatMap(t=>t.children||[]).filter(t=>t.type==='image').map(t=>t.attrGet('src'))
  const code=tokens.filter(t=>t.type==='fence').map(t=>t.content)
  assert.deepEqual(images.sort(),all.filter(b=>b.type==='image').map(b=>'https://ihong-he.github.io/ai-note/media/'+b.src).sort(),path+' exported images')
  assert.deepEqual(code.sort(),all.filter(b=>b.type==='code').map(b=>Object.values(b.text).join('').replace(/\r\n?/g,'\n')+'\n').sort(),path+' exported code')
  assert.equal(all.length,item.blocks)
  assert.equal((html.match(/<table>/g)||[]).length,expected('table'))
  assert.equal((html.match(/<div class="language-/g)||[]).length,expected('code'))
  assert.equal((html.match(/class="lecture-image"/g)||[]).length,item.images)
  for(const [key,block] of Object.entries(blocks)){
    const file=block.src||block.file||videos[key]
    if(!file)continue
    assert(/^[\da-f]{24}\.\w+$/.test(file))
    assert(html.includes('/ai-note/media/'+file),path+' missing '+file)
    assert(statSync(dist+'media/'+file).size>0)
    media.add(file)
  }
  count+=item.images
  assert(!html.includes('/ai-note/ai-note/'))
}
console.log('Verified',catalog.length,'lectures,',count,'image references and',media.size,'local media files.')
