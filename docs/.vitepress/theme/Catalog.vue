<script setup>
import { withBase } from 'vitepress'
import items from '../../../content/index.json'
import { ref, onMounted } from 'vue'
import course from '../../../course/catalog.json'
import Contents from './Contents.vue'
import { tree, stagePath, lecturePath } from '../../../course/navigation.mjs'
const stages=course.stages.map(stage=>({
  ...stage,
  items:tree(items,stage.id),
  count:items.filter(i=>(i.stage??1)===stage.id).length
}))
const topics=[
  '提示词工程、Agent 开发与工作流编排',
  'Python 语法、面向对象与数据库实战',
  '从 Linux、Docker 到知识库检索与 LangGraph',
  'Java、Spring Boot、MyBatis-Plus 与项目实战',
  '服务治理、消息队列、分布式搜索与 Redis'
]
const recent = ref()
const url = i => withBase(lecturePath(i)+'.html')
onMounted(()=>{
  try { recent.value=items.find(i=>i.slug===localStorage.getItem('ai-note.last')) } catch {}
})
</script>
<template>
  <main class="notebook">
    <section class="cover">
      <div class="intro">
        <div class="kicker"><span></span> 博学谷 &nbsp; / &nbsp; 五阶段课程讲义</div>
        <h1>AI 应用与<br>智能体开发</h1>
        <p>从第一个 AI 应用，到能检索知识、调用工具的微服务智能体</p>
        <div class="cta">
          <a :href="url(recent||items[0])">{{ recent?'继续阅读':'从阶段一开始' }} &nbsp; →</a>
          <a href="#catalog">浏览目录 ↓</a>
        </div>
      </div>
      <svg class="graph" viewBox="0 0 440 340" fill="none" aria-hidden="true">
        <defs>
          <pattern id="lattice" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1" fill="#71caba" opacity=".43"/></pattern>
          <linearGradient id="plate" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#bbffb1"/><stop offset="1" stop-color="#36c9ad"/></linearGradient>
          <path id="chip" d="M100 130 220 66 340 130 220 194Z" stroke-linejoin="round" stroke-width="5"/>
        </defs>
        <rect width="440" height="340" fill="url(#lattice)"/>
        <g stroke="#68dfbf" stroke-width="1.6">
          <path d="M35 65h39l147 80L365 66h40M31 262h35l154-83 149 83h38M51 165h340" stroke-dasharray="5 5"/>
          <g v-for="([x,y],i) in [[35,65],[405,66],[31,262],[407,262],[51,165],[391,165]]" :key="i"><rect :x="x-14" :y="y-14" width="28" height="28" rx="7" fill="#104f48"/><circle :cx="x" :cy="y" r="4" fill="#b8fb89"/></g>
          <use href="#chip" transform="translate(0 81)" fill="#103939" stroke="#2c9b87"/>
          <use href="#chip" transform="translate(0 41)" fill="#0e695d" stroke="#4cd8aa"/>
          <use href="#chip" fill="url(#plate)" stroke="#b6ffd2"/>
          <g stroke="#135449" stroke-width="7" stroke-linecap="round"><path d="m193 118-23 12 23 12m54-24 23 12-23 12m-14-37-26 50"/></g>
        </g>
      </svg>
    </section>
    <section id="catalog">
      <header><h2>课程目录</h2><span>{{stages.length}} 个阶段 · {{items.length}} 个页面</span></header>
      <article v-for="(stage,i) in stages" :key="stage.id" class="unit" :id="'stage-'+stage.id">
        <div class="unit-head">
          <a :href="withBase(stagePath(stage)+'.html')" class="unit-link">
            <span class="number">{{String(stage.id).padStart(2,'0')}}</span>
            <span><strong>{{stage.title}}</strong><small>{{topics[i]}}</small></span>
          </a>
          <a class="enter" :href="withBase(stagePath(stage)+'.html')">{{stage.count}} 页 &nbsp; →</a>
        </div>
        <details>
          <summary><span>展开目录<span class="sr-only">{{ stage.title }}</span></span><span>收起目录<span class="sr-only">{{ stage.title }}</span></span></summary>
          <Contents :nodes="stage.items" class="chapters" />
        </details>
      </article>
    </section>
    <footer>博学谷 · {{course.title}} <a :href="course.url" target="_blank" rel="noopener">飞书总目录 ↗</a></footer>
  </main>
</template>
