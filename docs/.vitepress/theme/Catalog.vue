<script setup>
import { ref,computed,onMounted,onBeforeUnmount,watch,nextTick } from 'vue'
import { withBase } from 'vitepress'
import course from '../../../course/catalog.json'
import pages from '../../../content/index.json'
import { label,tree,stagePath } from '../../../course/navigation.mjs'
import { useReading, href, bySlug, contextLabel } from './reading'
import Contents from './Contents.vue'
import Icon from './Icon.vue'

const { latest }=useReading()
const icons=['code','layers','nodes','box','server']
const topics=[
  '提示词工程、Agent 开发与工作流编排',
  'Python 语法、面向对象与数据库实战',
  '从 Linux、Docker 到知识库检索与 LangGraph',
  'Java、Spring Boot、MyBatis-Plus 与项目实战',
  '服务治理、消息队列、分布式搜索与 Redis'
]
const stages=course.stages.map((s,i)=>({
  ...s, name:s.title.slice(3).replace(/^[_ ]/,'').replace(/讲义$/,''),
  icon:icons[i],topic:topics[i],nodes:tree(pages,s.id),
  count:pages.filter(p=>p.stage===s.id).length
}))
const active=ref(1), filter=ref('')
const lastPage=computed(()=>bySlug.get(latest.value?.slug))
const query=computed(()=>filter.value.trim().toLowerCase())
function matches(nodes){
  return nodes.flatMap(p=>{
    if(!query.value||label(p).toLowerCase().includes(query.value))return [p]
    const children=matches(p.children)
    return children.length?[{...p,children}]:[]
  })
}
const groups=computed(()=>stages.map(s=>({...s,visible:matches(s.nodes)})))
function select(id){
  active.value=id
  filter.value=''
  history.replaceState(history.state,'','#stage-'+id)
  const el=document.querySelector('#catalog')
  if(el?.getBoundingClientRect().top<64)el.scrollIntoView({block:'start'})
}
function fromHash(){
  const id=Number(location.hash.match(/^#stage-([1-5])$/)?.[1])
  if(id) active.value=id
}
watch(active,async()=>{
  await nextTick()
  const selected=document.querySelector('.stage-choice[aria-pressed="true"]')
  const nav=selected?.parentNode
  if(nav?.scrollWidth>nav?.clientWidth)nav.scrollLeft=selected.offsetLeft-(nav.clientWidth-selected.offsetWidth)/2
})
onMounted(()=>{
  active.value=lastPage.value?.stage||1
  fromHash()
  window.addEventListener('hashchange',fromHash)
})
onBeforeUnmount(()=>window.removeEventListener('hashchange',fromHash))
</script>
<template>
  <main class="notebook">
    <section class="landscape" aria-labelledby="course-name">
      <div class="hero-copy">
        <div class="eyebrow"><Icon name="cap" :size="20"/>博学谷<span/>五阶段课程讲义</div>
        <h1 id="course-name"><b>AI</b> 应用与智能体开发</h1>
        <p>从第一个 AI 应用，到能检索知识、调用工具的微服务智能体</p>
        <div class="hero-actions">
          <a class="start" :href="lastPage?href(lastPage,latest.id):href(pages[0])" :title="lastPage?contextLabel(lastPage):label(pages[0])">{{ lastPage?'继续阅读':'开始学习' }}<Icon name="arrow"/></a>
          <a class="saved-link" :href="withBase('/history.html#saved')"><Icon name="save" :size="17"/>我的收藏</a>
        </div>
      </div>
    </section>
    <div v-if="lastPage" class="recent-line">
      <Icon name="history" :size="16"/><span>上次阅读</span>
      <a :href="href(lastPage,latest.id)">{{contextLabel(lastPage)}}</a>
      <a class="all-records" :href="withBase('/history.html')">全部记录 <Icon name="right" :size="15"/></a>
    </div>
    <section id="catalog">
      <span v-for="s in stages" :key="s.id" :id="'stage-'+s.id" style="position:absolute;scroll-margin-top:96px"></span>
      <div class="stage-side">
        <h2><Icon name="layers" :size="21"/>课程阶段</h2>
        <div class="stage-nav" role="group" aria-label="选择课程阶段">
          <button v-for="s in stages" :key="s.id" class="stage-choice"
             :aria-pressed="s.id===active" :aria-controls="'panel-'+s.id" @click="select(s.id)">
            <span class="badge" :class="'badge-'+s.id"><Icon :name="s.icon" :size="22"/></span>
            <span><small>{{s.title.slice(0,3)}}</small><strong>{{s.name}}</strong></span>
            <Icon name="right" :size="16"/>
          </button>
        </div>
      </div>
      <div class="outline-pane">
        <header class="outline-header">
          <h2><Icon name="book" :size="21"/>讲义目录<small>{{stages[active-1].count}} 页</small></h2>
          <label class="title-filter">
            <Icon name="search" :size="16"/>
            <input v-model="filter" placeholder="筛选本阶段标题" aria-label="筛选本阶段标题" @keydown.esc="filter=''">
            <button v-if="filter" @click="filter=''" aria-label="清空筛选"><Icon name="close" :size="15"/></button>
          </label>
        </header>
        <article v-for="s in groups" :key="s.id" :id="'panel-'+s.id" class="stage-panel" :class="{current:s.id===active}" :aria-label="s.title">
          <div class="panel-intro"><span>{{s.topic}}</span><a :href="withBase(stagePath(s)+'.html')">阶段概览 <Icon name="arrow" :size="15"/></a></div>
          <Contents v-if="s.visible.length" :nodes="s.visible" :filtering="!!query"/>
          <div v-else class="nothing" role="status">本阶段没有匹配的标题<button @click="filter=''">清空筛选</button></div>
        </article>
      </div>
    </section>
    <footer><span>博学谷 · {{course.title}}</span><a :href="course.url" target="_blank" rel="noopener">飞书总目录 <Icon name="link" :size="14"/></a></footer>
  </main>
</template>
