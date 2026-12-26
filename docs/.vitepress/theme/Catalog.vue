<script setup>
import { withBase } from 'vitepress'
import items from '../../../content/index.json'
import { ref, onMounted } from 'vue'
const chapters = items.filter(i=>!i.parent)
const recent = ref()
const url = i => withBase('/lectures/'+i.slug+'.html')
onMounted(()=>{
  try { recent.value=items.find(i=>i.slug===localStorage.getItem('ai-note.last')) } catch {}
})
</script>
<template>
  <main class="notebook">
    <section class="cover">
      <div class="intro">
        <div class="kicker"><span></span> 阶段一 &nbsp; / &nbsp; VibeCoding 讲义</div>
        <h1>AI 应用与<br>智能体开发</h1>
        <p>从提示词工程、Agent 开发到工作流编排与项目实战</p>
        <div class="cta">
          <a :href="url(recent||chapters[0])">{{ recent?'继续阅读':'从第一章开始' }} &nbsp; →</a>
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
      <header><h2>课程目录</h2><span>{{ chapters.length }} 章 · {{ items.length }} 篇讲义</span></header>
      <div class="chapters">
        <article v-for="(item,i) in chapters" :key="item.slug">
          <a :href="url(item)" class="chapter"><span class="number">{{String(i+1).padStart(2,'0')}}</span><strong>{{item.title.replace(/^chap\d+_/,'')}}</strong><span class="arr">↗</span></a>
          <a class="sub" v-for="sub in items.filter(x=>x.parent===item.slug)" :href="url(sub)" :key="sub.slug">↳ &nbsp; {{sub.title}}</a>
        </article>
      </div>
    </section>
    <footer>博学谷 · AI 应用与智能体开发 <a href="https://ncnras7pzxy3.feishu.cn/wiki/Xr79wuytmiTfPGkUSVNcTxwMnid" target="_blank" rel="noopener">飞书原始目录 ↗</a></footer>
  </main>
</template>
