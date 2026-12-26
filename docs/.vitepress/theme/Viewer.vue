<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import Icon from './Icon.vue'
import { useRoute } from 'vitepress'
const route=useRoute()
const modal=ref(), src=ref(''), index=ref(0), scale=ref(1), count=ref(0), label=ref('')
let photos=[], last
const selector='.vp-doc img.lecture-image'
function update(){
  modal.value?.close()
}
function show(i) {
  index.value=(i+photos.length)%photos.length
  const el=photos[index.value]
  src.value=el.currentSrc || el.src
  label.value=el.alt
  scale.value=1
  if(!modal.value.open)modal.value.showModal()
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
let start
function swipe(e){
  if(!start||scale.value!==1)return
  const end=e.changedTouches[0]
  const x=end.clientX-start.clientX
  if(Math.abs(x)>56 && Math.abs(x)>1.6*Math.abs(end.clientY-start.clientY))show(index.value+(x>0?-1:1))
  start=null
}
function key(e){
  if(e.key==='+'||e.key==='=')scale.value=Math.min(4,scale.value+1)
  if(e.key==='-')scale.value=Math.max(1,scale.value-1)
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
    <div class="stage" @touchstart.passive="start=$event.touches.length===1?$event.touches[0]:null" @touchend.passive="swipe" @click.self="modal.close()">
      <img v-if="src" :src="src" :alt="label" :class="{enlarged:scale>1}" :style="scale>1?{width:scale*100+'%'}:{}" @click="scale=scale>1?1:2">
    </div>
    <div class="controls">
      <button aria-label="上一张" @click="show(index-1)"><Icon name="right" style="transform:rotate(180deg)"/></button>
      <span aria-live="polite">{{index+1}} / {{count}}</span>
      <button aria-label="下一张" @click="show(index+1)"><Icon name="right"/></button>
      <button @click="scale=scale>1?1:2">{{scale>1?'适应':'放大'}}</button>
      <a :href="src" target="_blank" rel="noopener" aria-label="打开原图" title="打开原图"><Icon name="link"/></a>
      <button aria-label="关闭预览" @click="modal.close()"><Icon name="close"/></button>
    </div>
  </dialog>
</template>
