import { mkdirSync, writeFileSync } from 'node:fs'
import { label } from '../course/navigation.mjs'

const base = 'https://ihong-he.github.io/ai-note/'
const folder = 'docs/public/exports/'
mkdirSync(folder,{recursive:true})
const raw = obj => Object.values(obj || {}).join('')
const decode = s => s.replace(/&#(\d+);/g, (_,n)=>String.fromCharCode(+n))
const escape = s => s.replace(/[\\*_[\]~\x60<>]/g,'\\$&').replace(/^(\s*)([-+#]|\d+\.)(?=\s)/,'$1\\$2')
const url = s => decode(s).replace(/^\/ai-note\//,base).replace(/[<>\s]/g,encodeURIComponent)
const link = (name,href) => '['+escape(name)+'](<'+url(href)+'>)'

// Convert only tags produced by render.mjs. User text is still HTML-escaped.
function rich(html){
  const tokens=[]
  const keep = s => '\0'+(tokens.push(s)-1)+'\0'
  html=html.replace(/<code>(.*?)<\/code>/g, (_,v)=>{
    const code=decode(v)
    const fence=String.fromCharCode(96).repeat(Math.max(1,...Array.from(code.matchAll(/\x60+/g),m=>m[0].length+1)))
    return keep(fence+' '+code+' '+fence)
  }).replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g,(_,href,name)=>keep('['+rich(name)+'](<'+url(href)+'>)'))
  html=html.replace(/<\/?(?:strong|em|mark|br|p)>/g,tag=>keep(
    tag.includes('strong')?'**':tag.includes('em')?'*':tag.includes('p')?'':tag))
  return escape(decode(html)).replace(/\0(\d+)\0/g,(_,i)=>tokens[i])
}

function table(html){
  if(/(?:row|col)span="[2-9]|(?:row|col)span="\d{2}|<(?:ul|ol)>/.test(html))
    return html.replace(/\n{2,}/g,'\n')
  const rows=Array.from(html.matchAll(/<tr>([\s\S]*?)<\/tr>/g),r=>
    Array.from(r[1].matchAll(/<t[dh] [^>]*>([\s\S]*?)<\/t[dh]>/g),c=>
      rich(c[1].trim().replace(/<\/p>\s*<p>/g,'<br>')).replace(/\n+/g,'<br>').replace(/\|/g,'\\|')))
  if(!rows.length || rows.some(r=>r.length!==rows[0].length)) return html.replace(/\n{2,}/g,'\n')
  rows.splice(1,0,rows[0].map(()=>'---'))
  return rows.map(r=>'| '+r.join(' | ')+' |').join('\n')
}

export function exportMarkdown({item,stage,blocks,page,children,offset,fragments,inline}){
  const title=label(item)
  let heading=title, images=0
  const toc=(nodes,prefix='')=>nodes.map(n=>prefix+'- '+link(label(n),base+'lectures/'+n.slug+'.html')+
    (n.children.length?'\n'+toc(n.children,prefix+'  '):'')).join('\n')
  function group(ids=[]){
    let number=0,previous=''
    return ids.map(id=>{
      const b=blocks[id], t=b.type
      const gap=t===previous && ['bullet','ordered'].includes(t)?'\n':'\n\n'
      previous=t
      if(t==='ordered')number=+b.seq>0?+b.seq:number+1
      else number=0
      const block=render(id,b,t,number)
      return block?gap+block:''
    }).join('').trim()
  }
  function render(id,b,t,n){
    const content=()=>group(b.children)
    if(['page','view','folder_manager','grid','grid_column','table_cell'].includes(t))return content()
    const value=()=>rich(inline(b)).trim()
    const caption=escape(raw(b.caption).trim())
    if(/^heading\d$/.test(t)){
      heading=raw(b.text).trim()
      return [heading && '#'.repeat(Math.min(6,+t.slice(-1)+offset))+' '+escape(heading),content()].filter(Boolean).join('\n\n')
    }
    if(t==='table') return table(fragments.get(id))
    if(t==='code')return fragments.get(id).split('\n').slice(0,raw(b.text).split('\n').length+2).join('\n')+(caption?'\n\n'+caption:'')
    if(t==='image'){
      images++
      return '!['+(caption||escape(heading||title)+' · 图 '+images)+']('+base+'media/'+b.src+')'+(caption?'\n\n'+caption:'')
    }
    if(fragments.has(id)){
      return Array.from(fragments.get(id).matchAll(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/g),
        m=>link(decode(m[2]),m[1])).join(' · ')
    }
    if(['bullet','ordered','todo'].includes(t)){
      const prefix=t==='ordered'?n+'. ':t==='todo'?(b.done?'- [x] ':'- [ ] '):'- '
      const nested=content()
      return prefix+value()+(nested?'\n\n'+nested.replace(/^/gm,' '.repeat(t==='ordered'?prefix.length:2)):'')
    }
    if(t==='quote_container'||t==='callout')return content().replace(/^/gm,'> ')
    return [value(),content()].filter(Boolean).join('\n\n')
  }
  const md=['# '+escape(title),escape(stage.title)+' · '+link('在线阅读',base+'lectures/'+item.slug+'.html')+
    ' · '+link('飞书原文',item.url),toc(children),group([page])].filter(Boolean).join('\n\n')+'\n'
  if(images!==item.images || md.includes('\0') || md.includes(':src="&quot;')) throw Error('Invalid export '+item.slug)
  writeFileSync(folder+item.slug+'.md',md)
}
