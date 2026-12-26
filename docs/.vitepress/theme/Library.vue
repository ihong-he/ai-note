<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { withBase } from 'vitepress'
import { href, useReading, bySlug, stages, contextLabel } from './reading'
import Icon from './Icon.vue'
import './library.css'

const { recent, latest, saved, toggle, removeRecord, clearHistory } = useReading()
const favorites = ref(false)
const query = ref('')
const stage = ref(0)
const confirm = ref()
const current = computed(()=>bySlug.get(latest.value?.slug))
const historyURL = withBase('/history.html')
const homeURL = withBase('/#catalog')
const lookup = computed(()=>new Map(recent.value.map(r=>[r.slug,r])))
const entries = computed(()=>favorites.value
  ? saved.value.map(slug=>lookup.value.get(slug) || {slug})
  : recent.value)
const clock = new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
function dateLabel(time){
  if(!time)return '更早'
  const day = new Date(time)
  const today = new Date()
  if(day.toDateString()===today.toDateString())return '今天'
  today.setDate(today.getDate()-1)
  if(day.toDateString()===today.toDateString())return '昨天'
  return day.toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'})
}
const groups = computed(()=>{
  const grouped = new Map()
  const keyword = query.value.trim().toLowerCase()
  for(const record of entries.value){
    const page = bySlug.get(record.slug)
    if(stage.value && stage.value!==page.stage)continue
    const title = contextLabel(page)
    if(!title.toLowerCase().includes(keyword))continue
    const group = favorites.value ? '最近收藏' : dateLabel(record.visitedAt)
    if(!grouped.has(group))grouped.set(group,[])
    grouped.get(group).push({...record,page,title})
  }
  return [...grouped]
})
function reset(){
  stage.value=0
  query.value=''
}
function route(){
  favorites.value=location.hash==='#saved'
  reset()
}
onMounted(()=>{
  route()
  window.addEventListener('hashchange',route)
  window.addEventListener('popstate',route)
})
onBeforeUnmount(()=>{
  window.removeEventListener('hashchange',route)
  window.removeEventListener('popstate',route)
})
</script>

<template>
  <main class="library">
    <header class="library-heading">
      <h1>阅读记录</h1>
      <p>阅读进度和收藏仅保存在当前浏览器中</p>
    </header>
    <section class="resume-card" v-if="current && !favorites">
      <div>
        <small><Icon name="history" :size="16"/>上次阅读 · {{stages[current.stage-1].title.slice(0,3)}}</small>
        <h2>{{contextLabel(current)}}</h2>
        <a class="resume-link" :href="href(current,latest.id)">继续阅读 <Icon name="arrow" :size="16"/></a>
      </div>
    </section>
    <nav class="record-tabs" aria-label="阅读记录分类">
      <a :href="historyURL" :aria-current="!favorites?'page':undefined"><Icon name="history"/>阅读历史 <span>{{recent.length}}</span></a>
      <a :href="historyURL+'#saved'" :aria-current="favorites?'page':undefined"><Icon name="save"/>我的收藏 <span>{{saved.length}}</span></a>
    </nav>
    <div class="record-tools" v-if="entries.length">
      <label class="title-filter">
        <Icon name="search" :size="16"/>
        <input v-model="query" placeholder="搜索讲义标题" aria-label="搜索讲义标题" @keydown.esc="query=''">
        <button v-if="query" @click="query=''" aria-label="清空搜索"><Icon name="close" :size="15"/></button>
      </label>
      <label class="record-select">
        <select v-model="stage" aria-label="按阶段筛选">
          <option :value="0">全部阶段</option>
          <option v-for="s in stages" :key="s.id" :value="s.id">{{s.title.slice(0,3)}}</option>
        </select>
        <Icon name="down" :size="15"/>
      </label>
      <button v-if="!favorites" class="clear-records" @click="confirm.showModal()"><Icon name="trash" :size="15"/>清空历史</button>
    </div>
    <section class="record-group" v-for="[name,rows] in groups" :key="name">
      <h2>{{name}}</h2>
      <ul>
        <li v-for="r in rows" :key="r.slug" class="record-row">
          <a class="record-link" :href="href(r.page,r.id)">
            <span class="badge" :class="'badge-'+r.page.stage"><Icon :name="['code','layers','nodes','box','server'][r.page.stage-1]" :size="21"/></span>
            <div class="record-info">
              <strong>{{r.title}}</strong>
              <small>{{stages[r.page.stage-1].title}}<template v-if="!favorites && r.visitedAt"> · {{clock.format(r.visitedAt)}}</template></small>
            </div>
            <span class="record-progress" v-if="r.percent!=null">
              <progress :value="r.percent" max="100" aria-label="阅读进度"/>
              {{r.percent}}%
            </span>
            <span class="record-progress" v-else>未读</span>
          </a>
          <button class="bookmark" :aria-label="'收藏 '+r.title" :aria-pressed="saved.includes(r.slug)" :title="saved.includes(r.slug)?'取消收藏':'收藏讲义'" @click="toggle(r.slug)"><Icon name="save"/></button>
          <button v-if="!favorites" class="remove-record" :aria-label="'移除记录 '+r.title" title="移除记录" @click="removeRecord(r.slug)"><Icon name="close"/></button>
        </li>
      </ul>
    </section>
    <div class="nothing records-empty" role="status" v-if="!groups.length">
      <span><Icon :name="entries.length?'search':favorites?'save':'book'" :size="30"/></span>
      <template v-if="entries.length">
        <strong>没有匹配的讲义</strong>
        <button @click="reset">清除筛选</button>
      </template>
      <template v-else>
        <strong>{{favorites?'还没有收藏讲义':'还没有阅读记录'}}</strong>
        <p>{{favorites?'点击目录或讲义页的书签图标，就能把讲义收藏到这里。':'打开讲义后，这里会自动保存你的阅读进度。'}}</p>
        <a :href="homeURL">浏览讲义 <Icon name="arrow" :size="16"/></a>
      </template>
    </div>
    <dialog ref="confirm" class="clear-dialog" aria-labelledby="clear-title">
      <h2 id="clear-title">清空全部阅读历史？</h2>
      <p>将移除本浏览器中 {{recent.length}} 篇讲义的阅读记录和进度。收藏和打卡统计会保留，此操作无法撤销。</p>
      <form method="dialog">
        <button autofocus>取消</button>
        <button class="danger" @click="clearHistory">确认清空</button>
      </form>
    </dialog>
  </main>
</template>
