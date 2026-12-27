<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import { label } from '../../../course/navigation.mjs'
import { archive, download, printArticle, request } from './article-export'
import Icon from './Icon.vue'
import './print.css'

const props=defineProps({item:{type:Object,required:true}})
const options=[
  ['md','Markdown','单个 .md 文件，在线查看图片','code'],
  ['zip','Markdown（含图片）','下载 ZIP，解压后离线阅读','box'],
  ['pdf','PDF','在打印窗口选择「另存为 PDF」','book']
]
const root=ref(), trigger=ref(), open=ref(false), busy=ref(false)
const status=ref(''), retry=ref('')
const controller=new AbortController()
let timer
function toggle(){
  clearTimeout(timer)
  status.value=''
  open.value=!open.value
}
function close(){
  open.value=false
  if(!busy.value)status.value=''
}
function outside(e){
  if(!root.value?.contains(e.target))close()
}
function escape(e){
  if(e.key==='Escape' && (open.value || status.value)){
    e.stopPropagation()
    close()
    trigger.value.focus()
  }
}
onMounted(()=>{
  document.addEventListener('pointerdown',outside)
  document.addEventListener('focusin',outside)
  document.addEventListener('keydown',escape,true)
})
onBeforeUnmount(()=>{
  controller.abort()
  clearTimeout(timer)
  document.removeEventListener('pointerdown',outside)
  document.removeEventListener('focusin',outside)
  document.removeEventListener('keydown',escape,true)
})
async function run(kind){
  if(busy.value)return
  clearTimeout(timer)
  const {signal}=controller
  const {item}=props
  const name=label(item).replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').replace(/\s+/g,' ').trim().slice(0,76)
  const progress=text=>{ status.value=text }
  trigger.value.focus({preventScroll:true})
  open.value=false
  busy.value=true
  retry.value=''
  progress('正在准备导出…')
  try{
    if(kind==='pdf'){
      await printArticle(name,signal,progress)
      progress('')
      return
    }
    const source=await request(withBase('/exports/'+item.slug+'.md'),signal)
    const md=await source.text()
    if(!md.startsWith('# '))throw Error('Invalid Markdown')
    signal.throwIfAborted()
    if(kind==='zip'){
      const {blob,missing}=await archive(md,name,withBase('/media/'),signal,progress)
      signal.throwIfAborted()
      download(blob,name+'.zip')
      if(missing){
        progress(missing+' 张图片下载失败，已保留在线链接')
        retry.value=kind
        return
      }
    }else download(new Blob([md],{type:'text/markdown;charset=utf-8'}),name+'.md')
    progress('文件已生成，请查看浏览器下载列表')
    timer=setTimeout(close,2600)
  }catch{
    if(!signal.aborted){
      progress(kind==='pdf'?'打印准备失败，请检查图片是否加载完整':'导出失败，请检查网络后重试')
      retry.value=kind
    }
  }finally{busy.value=false}
}
</script>

<template>
  <div ref="root" class="export-wrap">
    <button ref="trigger" class="export-trigger" aria-label="导出文章" title="导出文章"
      :aria-expanded="open" :disabled="busy" @click="toggle">
      <svg v-if="!busy" width="18" height="18" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>
      </svg>
      <span v-else class="spinner"/>
    </button>
    <div v-if="open" class="export-panel" role="group" aria-label="选择导出格式">
      <button v-for="[key,title,hint,icon] in options" :key="key" :data-export="key" @click="run(key)">
        <Icon :name="icon"/>
        <span>{{title}}<small>{{hint}}</small></span>
      </button>
    </div>
    <div v-else-if="status" class="export-panel notice" role="status">
      {{status}}
      <button v-if="retry" @click="run(retry)">重新导出</button>
    </div>
  </div>
</template>

<style scoped>
.export-wrap{position:relative;display:flex}
.export-trigger[aria-expanded=true]{color:var(--vp-c-brand-1);background:var(--vp-c-brand-soft)}
.export-panel{position:absolute;right:-34px;top:calc(100% + 10px);z-index:15;width:min(258px,calc(100vw - 52px));padding:6px;background:var(--vp-c-bg-elv);border:1px solid var(--vp-c-divider);border-radius:14px;box-shadow:0 8px 30px #102e3a20}
.export-wrap .export-panel button{justify-content:flex-start;gap:12px;width:100%;height:auto;text-align:left;padding:10px 12px;color:var(--vp-c-text-1);font-size:14px;font-weight:550;line-height:1.55}
.export-panel svg,.export-wrap .notice button{color:var(--vp-c-brand-1)}
.export-panel small{display:block;font-size:12px;font-weight:400;color:var(--vp-c-text-2);margin-top:2px}
.notice{padding:12px 16px;font-size:13px}
.notice button{margin-top:5px}
.spinner{width:16px;height:16px;border:2px solid;border-right-color:transparent;border-radius:50%;animation:spin .7s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
</style>
<style>
@media(max-width:620px){
  .reading-tools{flex-wrap:wrap}
  .reading-tools .daily-link{order:1;width:100%;margin:0}
}
@media(max-width:365px){
  .reading-tools .tools button{width:30px}
  .reading-tools .stage-tag{font-size:12px;padding:2px 5px}
}
</style>
