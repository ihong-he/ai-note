import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'

const site=new URL(process.env.PAGE_URL)
const index=JSON.parse(readFileSync('content/index.json','utf8'))
async function check(path, type, pattern) {
  const url=new URL(path,site)
  assert.equal(url.origin,site.origin)
  url.searchParams.set('revision',process.env.GITHUB_SHA)
  for(let attempt=1;attempt<=6;attempt++){
    try {
      const r=await fetch(url,{signal:AbortSignal.timeout(15000)})
      assert.equal(r.status,200)
      assert(r.headers.get('content-type')?.includes(type))
      if(type==='text/html'){
        const html=await r.text()
        assert.match(html,pattern)
        console.log(r.status,url.pathname)
        return html
      }
      const data=await r.arrayBuffer()
      assert(data.byteLength>100)
      console.log(r.status,url.pathname,data.byteLength)
      return
    } catch(e) {
      if(attempt===6)throw e
      await delay(5000)
    }
  }
}
const home=await check('./','text/html',/id="catalog"/)
const course=JSON.parse(readFileSync('course/catalog.json','utf8'))
for(const stage of course.stages){
  const path='stages/'+stage.id+'.html'
  assert(home.includes(site.pathname+path))
  const html=await check(path,'text/html',/class="origin"/)
  for(const item of index.filter(i=>i.stage===stage.id))assert(html.includes(site.pathname+'lectures/'+item.slug+'.html'))
}
async function lecture({slug,images}){
  const path='lectures/'+slug+'.html'
  assert(home.includes(site.pathname+path))
  const html=await check(path,'text/html',/class="origin"/)
  const urls=Array.from(html.matchAll(/<img class="lecture-image"[^>]*?src="([^"]+)"/g),m=>m[1])
  assert.equal(urls.length,images)
  if(images)await check(urls[0],'image/')
}
let next=0
await Promise.all(Array.from({length:4},async()=>{
  while(next<index.length) await lecture(index[next++])
}))
