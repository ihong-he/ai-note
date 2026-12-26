import {readFileSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const dist='docs/.vitepress/dist/'
const catalog=JSON.parse(readFileSync('content/index.json'))
const home=readFileSync(dist+'index.html','utf8')
const media=new Set()
const videos=JSON.parse(readFileSync('content/attachments.json','utf8'))
let count=0
for(const item of catalog){
  const path='lectures/'+item.slug+'.html'
  const html=readFileSync(dist+path,'utf8')
  const {blocks}=JSON.parse(readFileSync('content/'+item.slug+'.json'))
  assert(home.includes('/ai-note/'+path),path+' missing from homepage')
  const all=Object.values(blocks)
  const expected=t=>all.filter(b=>b.type===t).length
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
