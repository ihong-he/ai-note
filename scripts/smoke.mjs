import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'

const site=new URL(process.env.PAGE_URL)
const index=JSON.parse(readFileSync('content/index.json','utf8'))
async function check(path, type, pattern, verify) {
  const url=new URL(path,site)
  assert.equal(url.origin,site.origin)
  const revision=[process.env.GITHUB_SHA,process.env.GITHUB_RUN_ID,process.env.GITHUB_RUN_ATTEMPT].join('-')
  const attempts=verify?15:6
  for(let attempt=1;attempt<=attempts;attempt++){
    url.searchParams.set('revision',revision+'-'+attempt)
    try {
      const r=await fetch(url,{signal:AbortSignal.timeout(15000)})
      assert.equal(r.status,200)
      assert(r.headers.get('content-type')?.includes(type))
      if(type==='text/html'){
        const html=await r.text()
        assert.match(html,pattern)
        verify?.(html)
        console.log(r.status,url.pathname)
        return html
      }
      const data=await r.arrayBuffer()
      assert(data.byteLength>100)
      console.log(r.status,url.pathname,data.byteLength)
      return
    } catch(e) {
      if(attempt===attempts)throw e
      await delay(5000)
    }
  }
}
// Read the public configuration from the deployed HTML, without executing its scripts.
function searchConfig(html){
  const serialized=html.match(/window\.__VP_SITE_DATA__=.*?JSON\.parse\(("(?:[^"\\]|\\.)*")\)/)?.[1]
  assert(serialized,'Missing VitePress site data')
  return JSON.parse(JSON.parse(serialized)).themeConfig.search
}
const home=await check('./','text/html',/id="catalog"/,html=>{
  assert(html.includes('href="/ai-note/history.html#saved"'),'Missing favorites link')
  if(process.env.EXPECTED_SEARCH)assert.equal(searchConfig(html).provider,process.env.EXPECTED_SEARCH,'Stale search provider')
})
await check('activity.html','text/html',/class="activity-head"/)
await check('history.html','text/html',/class="record-tabs"/)
const {provider,options}=searchConfig(home)
console.log('Published search provider:',provider)
if(provider==='algolia'){
  const {appId,indexName,apiKey}=options
  assert(/^[a-zA-Z0-9]+$/.test(appId) && apiKey && indexName)
  const response=await fetch('https://'+appId+'-dsn.algolia.net/1/indexes/*/queries',{
    method:'POST',signal:AbortSignal.timeout(20000),
    headers:{'Content-Type':'application/json','X-Algolia-Application-Id':appId,
             'X-Algolia-API-Key':apiKey,Referer:site.href},
    body:JSON.stringify({requests:['工作流','RAG','微服务'].map(query=>({indexName,
      params:new URLSearchParams({query,facetFilters:'["lang:zh-CN"]',hitsPerPage:'10',
        distinct:'1',analytics:'false'}).toString()}))})
  })
  assert.equal(response.status,200)
  const {results}=await response.json()
  assert.equal(results.length,3)
  for(const result of results){
    const hit=result.hits.find(h=>h.url.startsWith(site.href+'lectures/') && h.url.includes('#'))
    assert(hit,'Missing lecture result')
    const link=new URL(hit.url)
    const page=await check(link.pathname,'text/html',/class="origin"/)
    assert(page.includes('id="'+decodeURIComponent(link.hash.slice(1))+'"'),'Missing heading')
  }
  console.log('Verified Algolia queries and live section links')
}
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
