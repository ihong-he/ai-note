import { exportMarkdown } from './export-markdown.mjs'
import {readdirSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'

import {tree,label} from '../course/navigation.mjs'

const load = name => JSON.parse(readFileSync('content/'+name+'.json','utf8'))
const index = load('index')
// Keep the imported snapshot intact. Each revision stores the original text,
// edited text and its rich-text runs (lengths use base 36 and UTF-16 units).
const revisions = Object.assign({}, ...readdirSync('scripts/prose')
  .filter(name=>name.endsWith('.json'))
  .map(name=>JSON.parse(readFileSync('scripts/prose/'+name,'utf8'))))
const course=JSON.parse(readFileSync('course/catalog.json','utf8'))
let videos={}
try { videos=load('attachments') } catch(e){ if(e.code!=='ENOENT')throw e }
const output='docs/lectures/'
mkdirSync(output,{recursive:true})
const esc = (s='') => String(s).replace(/[&<>"{}]/g, c=>'&#'+c.charCodeAt(0)+';')
const raw = m => Object.values(m||{}).join('')
const safe = s => /^https?:\/\//i.test(s||'') ? esc(s) : ''
const text = s => esc(s).replace(/\r?\n/g,'<br>')
const titleText=s=>s.replace(/[&<>"{}\x60*_~[\]$!#|\\:]/g,c=>'&#'+c.charCodeAt(0)+';').replace(/\s*\n\s*/g,' ')
const autolink=value=>value.split(/(https?:\/\/[^\s，。；、！？）“”<>"{}]+)/gi)
  .map((v,i)=>i%2?'<a href="'+safe(v)+'" target="_blank" rel="noopener noreferrer">'+text(v)+'</a>':text(v)).join('')
function inline(b){
  return Object.entries(b.text||{}).map(([key,part])=>{
    let start=0, html=''
    for(const [,attrs,len] of (b.runs?.[key]||'').matchAll(/((?:\*[a-z0-9]+)*)(?:\|[a-z0-9]+)?\+([a-z0-9]+)/g)){
      const end=start+parseInt(len,36)
      const value=part.slice(start,end)
      const styles=attrs.split('*').slice(1).map(id=>b.styles?.[parseInt(id,36)]||[])
      let s=styles.some(([name,val])=>name==='link' && val && val!=='false') ? text(value) : autolink(value)
      for(const [name,val] of styles){
        if(!val||val==='false') continue
        if(name==='bold')s='<strong>'+s+'</strong>'
        if(name==='italic')s='<em>'+s+'</em>'
        if(name==='inlineCode')s='<code>'+s+'</code>'
        if(name==='textHighlightBackground')s='<mark>'+s+'</mark>'
        if(name==='link'){
          let url=val
          if(!safe(url))try{url=decodeURIComponent(val)}catch{}
          if(safe(url)){
            // The virtual machine manual displays a different URL from its link target.
            const distinct=/^https?:\/\/[^\s<>"{}]+$/.test(value) && url!==value
            s='<a href="'+safe(distinct?value:url)+'" target="_blank" rel="noopener noreferrer">'+s+'</a>'
            if(distinct)s+=' <a href="'+safe(url)+'" target="_blank" rel="noopener noreferrer">（原文另附链接 ↗）</a>'
          }
        }
      }
      html+=s
      start=end
    }
    return html+autolink(part.slice(start))
  }).join('')
}
const languages={'C++':'cpp','Plain Text':'text',Apache:'text',JSON:'json',Java:'java',Bash:'bash',Python:'python',Markdown:'markdown',SQL:'sql',XML:'xml',HTML:'html',CSS:'css',JavaScript:'js',TypeScript:'ts',YAML:'yaml',Shell:'bash',Dockerfile:'docker',PowerShell:'powershell',Properties:'properties',LaTeX:'latex',TOML:'toml',HTTP:'http',Verilog:'verilog',Nginx:'nginx'}
const pair = (tag,content,attrs='') => '<'+tag+attrs+'>\n\n'+content+'\n\n</'+tag+'>'
mkdirSync('docs/stages',{recursive:true})
const stageLink=s=>'<a href="/ai-note/stages/'+s.id+'.html">'+esc(s.title)+'</a>'
const lectureLink=i=>'<a href="/ai-note/lectures/'+i.slug+'.html">'+esc(label(i))+'</a>'
const parentLink='<a href="/ai-note/#catalog">'+esc(course.title)+'</a>'
function contents(nodes) {
  return '<ul>'+nodes.map(i=>'<li>'+lectureLink(i)+(i.children.length?contents(i.children):'')+'</li>').join('')+'</ul>'
}
for(const stage of course.stages){
  const nodes=tree(index,stage.id)
  const page=['# '+titleText(stage.title),'<div class="origin">'+parentLink+' / <a href="https://ncnras7pzxy3.feishu.cn/wiki/'+stage.token+'" target="_blank" rel="noopener">飞书原文 ↗</a></div>',contents(nodes)]
  writeFileSync('docs/stages/'+stage.id+'.md',page.join('\n\n')+'\n')
}
for(const item of index){
  const {blocks,page}=load(item.slug)
  for (const [id,[original,edited,runs]] of Object.entries(revisions[item.slug] || {})) {
    const block=blocks[id]
    if (!block || !['text','bullet','ordered'].includes(block.type) ||
        block.text?.[0]!==original || Object.keys(block.text).length!==1) {
      console.warn('Skipping outdated revision',item.slug,id)
      continue
    }
    block.text[0]=edited
    block.runs[0]=runs
  }
  const offset=Object.values(blocks).some(n=>n.type==='heading1')?1:0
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
  const fragments=new Map()
  function render(id){
    const output=renderBlock(id)
    if(['table','file','sheet','iframe','whiteboard','bookmark','reference','code'].includes(blocks[id].type)) fragments.set(id,output)
    return output
  }
  function renderBlock(id){
    const b=blocks[id]
    if(!b) throw Error('Unknown block '+id)
    seen.add(id)
    const t=b.type, body=()=>group(b.children||[])
    const original=label=>'<a class="embed" href="'+item.url+'#'+id+'" target="_blank" rel="noopener">'+esc(label)+' ↗</a>'
    if(/^heading\d$/.test(t)){
      heading=raw(b.text).trim()
      if(!heading) return body()
      const title=titleText(heading)
      return '#'.repeat(Math.min(6,+t.slice(-1)+offset))+' '+title+'\n\n'+body()
    }
    switch(t){
      case 'reference': return '<a class="embed" href="'+safe(item.url)+'" target="_blank" rel="noopener">打开飞书原件 · '+esc(item.title)+' ↗</a>'
      case 'todo': return '<p>'+(b.done?'☑ ':'☐ ')+inline(b)+'</p>\n\n'+body()
      case 'folder_manager':return body()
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
        return fence+(languages[b.language]||languages[b.language?.toUpperCase()]||({python:'python',markdown:'markdown',bash:'bash'})[b.language]||'text')+'\n'+code+'\n'+fence+(raw(b.caption).trim()?'\n\n<p>'+text(raw(b.caption))+'</p>':'')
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
      case 'iframe':return original('在飞书查看嵌入网页')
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
      default: throw Error(item.slug+' unexpected block '+t)
    }
  }
  const result=render(page)
  const missing=Object.keys(blocks).filter(k=>!seen.has(k))
  if(missing.length || imageNo!==item.images)throw Error(item.slug+' missing '+missing.length+' '+missing.slice(0,4).map(k=>blocks[k].type))
  const children=tree(index,item.stage??1,item.slug)
  const links=children.length?contents(children):''
  const stage=course.stages.find(s=>s.id===(item.stage??1))
  const parents=[]
  for(let child=item;child.parent;){
    child=index.find(i=>i.slug===child.parent)
    parents.unshift(lectureLink(child))
  }
  const crumbs=[parentLink,stageLink(stage),...parents,'<a href="'+safe(item.url)+'" target="_blank" rel="noopener">飞书原文 ↗</a>']
  const header='# '+titleText(label(item))+'\n\n<div class="origin">'+crumbs.join(' / ')+'</div>'
  writeFileSync(output+item.slug+'.md',header+'\n\n'+links+'\n\n'+result+'\n')
  exportMarkdown({item,stage,blocks,page,children,offset,fragments,inline})
  console.log(item.slug,seen.size,'blocks,',imageNo,'images')
}
