import { ref, computed, inject, provide, watch, onMounted, onBeforeUnmount } from 'vue'
import { useData, withBase } from 'vitepress'
import pages from '../../../content/index.json'
import course from '../../../course/catalog.json'
import { lecturePath, label } from '../../../course/navigation.mjs'

export const stages = course.stages
export const bySlug = new Map(pages.map(p=>[p.slug,p]))
export const href = (p,id='')=>withBase(lecturePath(p)+'.html')+(id?'#'+encodeURIComponent(id):'')
export const contextLabel = p=>p.parent ? label(bySlug.get(p.parent))+' / '+label(p) : label(p)
const key = Symbol('reading')
export const useReading = ()=>inject(key)

export function setupReading(){
  const {page}=useData()
  const item=computed(()=>bySlug.get(page.value.relativePath.match(/^lectures\/(.+)\.md$/)?.[1]))
  const saved=ref([]), recent=ref([]), focus=ref(false), size=ref(17), dialog=ref(), tab=ref('history')
  const latest=computed(()=>recent.value[0])
  const message=ref('')
  function read(name,fallback){
    try{return JSON.parse(localStorage.getItem('ai-note.'+name))??fallback}catch{return fallback}
  }
  function store(name,value){
    try{localStorage.setItem('ai-note.'+name,JSON.stringify(value))}catch{message.value='当前浏览器无法保存记录'}
  }
  let noticeTimer
  function toggle(slug){
    const exists=saved.value.includes(slug)
    saved.value=exists?saved.value.filter(s=>s!==slug):[slug,...saved.value]
    message.value=exists?'已取消收藏':'已加入我的收藏'
    store('bookmarks',saved.value)
    clearTimeout(noticeTimer)
    noticeTimer=setTimeout(()=>message.value='',1600)
  }
  function show(which='history'){
    tab.value=which
    dialog.value?.showModal()
  }
  const progress=ref(0)
  let active, headings=[], frame, timer, mounted=false
  function saveProgress(){
    if(!active)return
    const record=recent.value[0]
    if(record?.slug!==active.slug)return
    record.percent=progress.value
    record.id=scrollY>12 ? headings.find(h=>h.getBoundingClientRect().top<=(focus.value?46:138))?.id||'' : ''
    store('history',recent.value)
  }
  function track(){
    if(frame||!active)return
    frame=requestAnimationFrame(()=>{
      frame=0
      const end=document.querySelector('.vp-doc')?.getBoundingClientRect().bottom + scrollY - innerHeight
      progress.value=end>0?Math.min(100,Math.max(0,Math.round(100*scrollY/end))):0
      clearTimeout(timer)
      timer=setTimeout(saveProgress,220)
    })
  }
  function enter(){
    if(!mounted)return
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    frame=0
    dialog.value?.close()
    active=item.value
    if(!active){focus.value=false;return}
    const slug=active.slug
    recent.value=[{slug,percent:0,id:''},...recent.value.filter(r=>r.slug!==slug)].slice(0,20)
    store('history',recent.value)
    try{localStorage.setItem('ai-note.last',slug)}catch{}
    headings=Array.from(document.querySelectorAll('.vp-doc :is(h2,h3,h4,h5,h6)[id]')).reverse()
    progress.value=0
    track()
  }
  function escape(e){
    if(e.key==='Escape'&&!document.querySelector('dialog[open],.DocSearch-Modal,.VPLocalSearchBox'))focus.value=false
  }
  onMounted(()=>{
    mounted=true
    const marks=read('bookmarks',[]), history=read('history',[])
    if(Array.isArray(marks))saved.value=marks.filter(s=>bySlug.has(s))
    if(Array.isArray(history))recent.value=history.filter(r=>bySlug.has(r?.slug)&&typeof r.id==='string')
    if(!recent.value.length)try{
      const slug=localStorage.getItem('ai-note.last')
      if(bySlug.has(slug))recent.value=[{slug,id:'',percent:0}]
    }catch{}
    size.value=Math.max(15,Math.min(21,Number(read('font',17))||17))
    enter()
    window.addEventListener('scroll',track,{passive:true})
    window.addEventListener('resize',track)
    window.addEventListener('pagehide',saveProgress)
    window.addEventListener('keydown',escape)
  })
  watch(()=>page.value.relativePath,enter,{flush:'post'})
  watch(size,v=>{store('font',v);track()})
  watch(focus,v=>{document.documentElement.classList.toggle('is-reading',v);track()})
  onBeforeUnmount(()=>{
    window.removeEventListener('scroll',track)
    window.removeEventListener('resize',track)
    window.removeEventListener('pagehide',saveProgress)
    window.removeEventListener('keydown',escape)
    cancelAnimationFrame(frame)
    clearTimeout(timer)
    clearTimeout(noticeTimer)
    document.documentElement.classList.remove('is-reading')
  })
  provide(key,{item,size,saved,recent,latest,focus,progress,dialog,tab,message,toggle,show})
}
