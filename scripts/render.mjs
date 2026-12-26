import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'

const load = name => JSON.parse(readFileSync('content/'+name+'.json','utf8'))
const index = load('index')
let videos={}
try { videos=load('attachments') } catch(e){ if(e.code!=='ENOENT')throw e }
const output='docs/lectures/'
mkdirSync(output,{recursive:true})
const esc = (s='') => String(s).replace(/[&<>"{}]/g, c=>'&#'+c.charCodeAt(0)+';')
const raw = m => Object.values(m||{}).join('')
const safe = s => /^https?:\/\//i.test(s||'') ? esc(s) : ''
const text = s => esc(s).replace(/\r?\n/g,'<br>')
function inline(b){
  return Object.entries(b.text||{}).map(([key,part])=>{
    let start=0, html=''
    for(const [,attrs,len] of (b.runs?.[key]||'').matchAll(/((?:\*[a-z0-9]+)*)(?:\|[a-z0-9]+)?\+([a-z0-9]+)/g)){
      const end=start+parseInt(len,36)
      const value=part.slice(start,end)
      let s=text(value), linked=false
      for(const id of attrs.split('*').slice(1)){
        const [name,val]=b.styles?.[parseInt(id,36)]||[]
        if(!val||val==='false') continue
        if(name==='bold')s='<strong>'+s+'</strong>'
        if(name==='italic')s='<em>'+s+'</em>'
        if(name==='inlineCode')s='<code>'+s+'</code>'
        if(name==='textHighlightBackground')s='<mark>'+s+'</mark>'
        if(name==='link'){
          let url=val
          if(!safe(url))try{url=decodeURIComponent(val)}catch{}
          if(safe(url)){
            s='<a href="'+safe(url)+'" target="_blank" rel="noopener noreferrer">'+s+'</a>'
            linked=true
          }
        }
      }
      // Feishu often supplies only a link-id when the visible run is the URL.
      if(!linked && /^https?:\/\/[^\s<>"{}]+$/i.test(value)){
        s='<a href="'+safe(value)+'" target="_blank" rel="noopener noreferrer">'+s+'</a>'
      }
      html+=s
      start=end
    }
    return html+text(part.slice(start))
  }).join('')
}
const languages={'C++':'cpp','Plain Text':'text',Apache:'text',JSON:'json',Java:'java',Bash:'bash',Python:'python',Markdown:'markdown'}
const pair = (tag,content,attrs='') => '<'+tag+attrs+'>\n\n'+content+'\n\n</'+tag+'>'
for(const item of index){
  const {blocks,page}=load(item.slug)
  const seen=new Set()
  let imageNo=0, videoNo=0, heading=''
  function group(keys=[]){
    const result=[]
    for(let i=0;i<keys.length;){
      const b=blocks[keys[i]]
      if(!b)throw Error('Missing child '+keys[i])
      if(['ordered','bullet'].includes(b.type)){
        const list=[]
        const tag=b.type==='ordered'?'ol':'ul'
        do{list.push(render(keys[i++]))}while(i<keys.length && blocks[keys[i]].type===b.type && !(+blocks[keys[i]].seq>0))
        result.push(pair(tag,list.join('\n\n'),tag==='ol' && +b.seq>1?' start="'+Number(b.seq)+'"':''))
      }else result.push(render(keys[i++]))
    }
    return result.filter(Boolean).join('\n\n')
  }
  function render(id){
    const b=blocks[id]
    if(!b) throw Error('Unknown block '+id)
    seen.add(id)
    const t=b.type, body=()=>group(b.children||[])
    const original=label=>'<a class="embed" href="'+item.url+'#'+id+'" target="_blank" rel="noopener">'+esc(label)+' ↗</a>'
    if(/^heading\d$/.test(t)){
      heading=raw(b.text).trim()
      if(!heading) return body()
      const offset=Object.values(blocks).some(n=>n.type==='heading1')?1:0
      const title=heading.replace(/[&<>"{}\x60*_~[\]$!#|\\:]/g,c=>'&#'+c.charCodeAt(0)+';').replace(/\s*\n\s*/g,' ')
      return '#'.repeat(Math.min(6,+t.slice(-1)+offset))+' '+title+'\n\n'+body()
    }
    switch(t){
      case 'page':case 'view':case 'table_cell': return body()
      case 'synced_source': return pair('section','<p>'+inline(b)+'</p>\n\n'+body())
      case 'text': return (raw(b.text)?'<p>'+inline(b)+'</p>\n\n':'')+body()
      case 'ordered':case 'bullet': return pair('li','<p>'+inline(b)+'</p>\n\n'+body())
      case 'quote_container':return pair('blockquote',body())
      case 'grid':return pair('div',body(),' class="columns"')
      case 'grid_column':return pair('div',body())
      case 'callout':return pair('div',body(),' class="callout"')
      case 'divider':return '<hr>'
      case 'code':{
        const code=raw(b.text)
        const fence='~'.repeat(Math.max(3,...Array.from(code.matchAll(/~+/g),m=>m[0].length+1)))
        return fence+(languages[b.language]||'text')+'\n'+code+'\n'+fence+(raw(b.caption).trim()?'\n\n<p>'+text(raw(b.caption))+'</p>':'')
      }
      case 'image':{
        imageNo++
        const cap=raw(b.caption).trim()
        const name=cap||((heading||item.title)+' · 图 '+imageNo)
        const size=+b.width && +b.height?' width="'+Number(b.width)+'" height="'+Number(b.height)+'"':''
        return '<figure><img class="lecture-image" loading="lazy" decoding="async" tabindex="0" role="button" :src="&quot;/ai-note/media/'+b.src+'&quot;" alt="'+esc(name)+'"'+size+'>'+(cap?'<figcaption>'+text(cap)+'</figcaption>':'')+'</figure>'
      }
      case 'file':
        if(videos[id] && /^[0-9a-f]{24}\.mp4$/.test(videos[id])) {
          const src='/ai-note/media/'+videos[id]
          const title='视频示例 '+(++videoNo)
          return '<figure><video controls playsinline preload="none" aria-label="'+title+'" style="width:100%;aspect-ratio:auto 16/9;background:#111" :src="&quot;'+src+'&quot;"></video><figcaption>'+title+' · <a href="'+src+'" download>下载原视频</a> · <a href="'+item.url+'#'+id+'" target="_blank" rel="noopener">在飞书中查看 ↗</a></figcaption></figure>'
        }
        if(b.name?.endsWith('.mp4'))return original('查看视频示例 · '+b.name)
        return b.file?'<a class="embed" href="/ai-note/media/'+b.file+'">'+esc(b.name)+' ↓</a>':original(b.name)
      case 'sheet':return original('在飞书查看嵌入表格')
      case 'whiteboard':return original('在飞书查看画板')
      case 'bookmark':{
        const link=safe(b.bookmark.url||b.bookmark.link)
        return link?'<a class="embed" href="'+link+'" target="_blank" rel="noopener">'+esc(b.bookmark.title||b.bookmark.url)+' ↗</a>':original(b.bookmark.title||'原文链接')
      }
      case 'table':{
        const covered=new Set()
        const rows=b.rows_id.map((r,i)=>{
          const tag=i===0&&b.header_row?'th':'td'
          return pair('tr',b.columns_id.map((c,j)=>{
            const cell=b.cell_set[r+c]
            if(!cell)return ''
            const key=cell.block_id||cell.id||cell
            if(!blocks[key])throw Error('Cell mapping '+JSON.stringify(cell))
            // The grid includes empty placeholders below a rowspan and after a colspan.
            if(covered.has(r+c)){
              if(!seen.has(key) && render(key).trim()) throw Error('Nonempty merged cell '+key)
              return ''
            }
            const {row_span=1,col_span=1}=cell.merge_info||{}
            for(let y=i;y<i+row_span;y++)for(let x=j;x<j+col_span;x++){
              if(y!==i||x!==j)covered.add(b.rows_id[y]+b.columns_id[x])
            }
            return pair(tag,render(key),' rowspan="'+row_span+'" colspan="'+col_span+'"')
          }).join('\n\n'))
        })
        return pair('table',pair('tbody',rows.join('\n\n')))
      }
      default: throw Error('Unexpected block: '+t)
    }
  }
  const result=render(page)
  const missing=Object.keys(blocks).filter(k=>!seen.has(k))
  if(missing.length || imageNo!==item.images)throw Error(item.slug+' missing '+missing.length+' '+missing.slice(0,4).map(k=>blocks[k].type))
  const links=index.filter(i=>i.parent===item.slug).map(i=>'[↳ '+i.title+'](./'+i.slug+'.md)').join('\n\n')
  const header='# '+item.title.replace(/^chap(\d+)_/,'$1 · ')+'\n\n<div class="origin">博学谷 · 阶段一 &nbsp; / &nbsp; <a href="'+item.url+'" target="_blank" rel="noopener">飞书原文 ↗</a></div>'
  writeFileSync(output+item.slug+'.md',header+'\n\n'+links+'\n\n'+result+'\n')
  console.log(item.slug,seen.size,'blocks,',imageNo,'images')
}
