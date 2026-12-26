<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vitepress'
const route=useRoute()
const modal=ref(), src=ref(''), index=ref(0), scale=ref(1), count=ref(0), label=ref('')
let photos=[], last
const selector='.vp-doc img.lecture-image'
function update(){
  modal.value?.close()
  const slug=route.path.match(/\/lectures\/((?:chap|s\d+-)[\d-]+)(?:\.html)?$/)?.[1]
  if(slug) try { localStorage.setItem('ai-note.last',slug) } catch {}
}
function show(i) {
  index.value=(i+photos.length)%photos.length
  const el=photos[index.value]
  src.value=el.currentSrc || el.src
  label.value=el.alt
  scale.value=1
  modal.value.showModal()
  nextTick(()=>modal.value.querySelector('.stage').scrollTo(0,0))
}
function open(e){
  if(!e.target.matches?.(selector))return
  if(e.type==='keydown' && !['Enter',' '].includes(e.key))return
  e.preventDefault()
  last=e.target
  photos=Array.from(document.querySelectorAll(selector))
  count.value=photos.length
  show(photos.indexOf(last))
}
function key(e){
  if(e.key==='ArrowLeft')show(index.value-1)
  if(e.key==='ArrowRight')show(index.value+1)
}
onMounted(()=>{
  update()
  document.addEventListener('click',open)
  document.addEventListener('keydown',open)
})
watch(()=>route.path,update,{flush:'post'})
onBeforeUnmount(()=>{
  document.removeEventListener('click',open)
  document.removeEventListener('keydown',open)
})
</script>
<template>
  <dialog ref="modal" class="viewer" aria-label="图片预览" @keydown="key" @close="last?.focus({preventScroll:true})">
    <div class="stage" @click.self="modal.close()">
      <img v-if="src" :src="src" :alt="label" :class="{enlarged:scale>1}" :style="scale>1?{width:scale*100+'%'}:{}" @click="scale=scale>1?1:2">
    </div>
    <div class="controls">
      <button aria-label="上一张" @click="show(index-1)">←</button>
      <span>{{index+1}} / {{count}}</span>
      <button aria-label="下一张" @click="show(index+1)">→</button>
      <button @click="scale=scale>1?1:2">{{scale>1?'适应':'放大'}}</button>
      <a :href="src" target="_blank" rel="noopener">原图</a>
      <button aria-label="关闭预览" @click="modal.close()">✕</button>
    </div>
  </dialog>
</template>
