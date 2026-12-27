<script setup>
import { ref, computed, watch } from 'vue'
import { dayKey, shifted, dayTotal, goals, useActivity } from './activity'
import { bySlug, contextLabel, href, stages, useReading } from './reading'
import Icon from './Icon.vue'
import DataTransfer from './DataTransfer.vue'
import './activity.css'

const { data, today, todayKey, stored, elapsed, target, complete, setGoal } = useActivity()
const { latest, recent } = useReading()
const selected = ref('')
const range = ref(7)
const order = ref('ms')
const pageSize = 8
const limit = ref(pageSize)
const hovered = ref('')
const month = ref(null)
const days = computed(() => data.value.days)
const progress = computed(() => Math.min(100, Math.floor(elapsed.value / (target.value * 600))))
const remaining = computed(() => Math.ceil(target.value - elapsed.value / 60000))
const start = computed(() => bySlug.get(latest.value?.slug) || bySlug.values().next().value)
const allDates = computed(() => Object.keys(days.value).sort())
const checked = computed(() => allDates.value.filter(key => days.value[key].goal))
const streak = computed(() => {
  let best = 0
  let run = 0
  let next = ''
  for (const date of checked.value) {
    run = date === next ? run + 1 : 1
    best = Math.max(best, run)
    next = dayKey(shifted(new Date(date + 'T12:00:00'), 1))
  }
  const active = complete.value || next === todayKey.value
  return { current: active ? run : 0, best }
})
const nextStreak = computed(() => {
  const current = streak.value.current
  return [3, 7, 14, 30, 60, 100].find(days => days > current) || (Math.floor(current / 30) + 1) * 30
})
const total = computed(() => Object.values(days.value).reduce((sum, day) => sum + dayTotal(day), 0))
const weekdays = ['一','二','三','四','五','六','日']

function duration(ms) {
  if (!ms) return '0 分钟'
  if (ms < 60000) return Math.max(1, Math.floor(ms / 1000)) + ' 秒'
  const minutes = Math.floor(ms / 60000)
  if (minutes < 60) return minutes + ' 分钟'
  return Math.floor(minutes / 60) + ' 小时' + (minutes % 60 ? ' ' + minutes % 60 + ' 分' : '')
}
function shortDate(key) {
  const [,m,d] = key.split('-')
  return Number(m) + '月' + Number(d) + '日'
}
function summary(date) {
  const key = dayKey(date)
  const day = days.value[key]
  const ms = dayTotal(day)
  const status = day?.goal ? '已打卡' : ms ? '已阅读' : key > todayKey.value ? '未到' : '未打卡'
  return { key, ms, status, day: date.getDate(), done: Boolean(day?.goal),
    label: shortDate(key) + '，' + status + '，阅读 ' + duration(ms) }
}
watch(todayKey, () => {
  month.value = today.value
  selected.value = ''
}, {immediate: true})
watch([selected, order], () => { limit.value = pageSize })
const calendar = computed(() => {
  const y = month.value.getFullYear()
  const m = month.value.getMonth()
  const first = new Date(y, m, 1)
  const count = new Date(y, m+1, 0).getDate()
  return {
    title: y + '年' + (m+1) + '月',
    offset: (first.getDay()+6) % 7,
    current: dayKey(first).slice(0,7) === todayKey.value.slice(0,7),
    entries: Array.from({length:count}, (_,i) => summary(shifted(first, i)))
  }
})
function changeMonth(step) {
  month.value = new Date(month.value.getFullYear(),month.value.getMonth()+step,1)
  selected.value = ''
}
function choose(key) {
  selected.value = selected.value === key ? '' : key
  month.value = new Date(key+'T12:00:00')
}
const trend = computed(() => Array.from({length:range.value}, (_,i) =>
  summary(shifted(today.value, i+1-range.value))))
const peak = computed(() => Math.max(60000, ...trend.value.map(d => d.ms)))
const periodTotal = computed(() => trend.value.reduce((sum, d) => sum+d.ms, 0))
const periodReads = computed(() => trend.value.reduce((sum, d) => {
  const entries = Object.values(days.value[d.key]?.articles || {})
  return sum + entries.reduce((count, article) => count + article.reads, 0)
}, 0))
const preview = computed(() => trend.value.find(d => d.key === (hovered.value || selected.value)))
const rows = computed(() => {
  const counts = new Map()
  for (const key of selected.value ? [selected.value] : allDates.value) {
    for (const [slug, item] of Object.entries(days.value[key]?.articles || {})) {
      const page = bySlug.get(slug)
      if (!page) continue
      const row = counts.get(slug) || { page, ms:0, reads:0 }
      row.ms += item.ms
      row.reads += item.reads
      counts.set(slug, row)
    }
  }
  return [...counts.values()].sort((a,b) => b[order.value]-a[order.value] || b.ms-a.ms)
})
function resume(page) {
  return href(page, recent.value.find(r => r.slug === page.slug)?.id)
}
</script>

<template>
  <main class="activity">
    <header class="activity-head">
      <h1>打卡与统计</h1>
      <label class="goal-setting">每日目标
        <select :value="data.goal" @change="setGoal(Number($event.target.value))">
          <option v-for="g in goals" :key="g" :value="g" :selected="g === data.goal">{{g < 60 ? g + ' 分钟' : g / 60 + ' 小时'}}</option>
        </select><Icon name="down" :size="14"/>
      </label>
      <DataTransfer @imported="selected=''; month=today; limit=pageSize"/>
    </header>
    <p v-if="!stored" role="alert">当前浏览器无法保存统计数据，请检查网站存储权限。</p>
    <template v-if="today">
      <section class="goal-cover">
        <div class="goal-dial" :style="{'--fill': progress+'%'}" aria-hidden="true">
          <span><Icon v-if="complete" name="check" :size="34"/><strong v-else>{{progress}}%</strong>今日目标</span>
        </div>
        <div class="goal-text">
          <h2>{{complete?'今天已打卡':'今日已读 '+duration(elapsed)}}</h2>
          <p v-if="complete">已读 {{duration(elapsed)}} · {{data.goal!==target?'新目标明天生效':'再坚持 '+(nextStreak-streak.current)+' 天，达成连续 '+nextStreak+' 天'}}</p>
          <p v-else>再读 {{remaining}} 分钟，完成今日打卡</p>
          <a :href="resume(start)" class="activity-start">{{latest?'继续阅读':'开始阅读'}}<Icon name="arrow" :size="16"/></a>
        </div>
      </section>
      <dl class="activity-summary">
        <div><dt>连续打卡</dt><dd>{{streak.current}} <small>天</small></dd></div>
        <div><dt>最长连续</dt><dd>{{streak.best}} <small>天</small></dd></div>
        <div><dt>累计打卡</dt><dd>{{checked.length}} <small>天</small></dd></div>
        <div><dt>总阅读时长</dt><dd>{{duration(total)}}</dd></div>
      </dl>
      <div class="activity-panels">
        <section class="activity-panel">
          <header><h2>打卡日历</h2>
            <div class="month-controls">
              <button aria-label="上个月" @click="changeMonth(-1)"><Icon name="left" :size="16"/></button>
              <button title="回到本月" @click="month=today; selected=''">{{calendar.title}}</button>
              <button aria-label="下个月" :disabled="calendar.current" @click="changeMonth(1)"><Icon name="right" :size="16"/></button>
            </div>
          </header>
          <div class="activity-grid">
            <span v-for="w in weekdays" :key="w">{{w}}</span>
            <button v-for="(d,i) in calendar.entries" :key="d.key" :style="i===0?{gridColumnStart:calendar.offset+1}:{}"
              :title="d.label" :aria-label="d.label" :aria-pressed="selected===d.key" :disabled="d.key>todayKey"
              :class="{done:d.done,partial:d.ms&&!d.done,today:d.key===todayKey}" @click="choose(d.key)">{{d.day}}</button>
          </div>
          <div class="calendar-key"><span>已打卡</span><span>已阅读</span><span>今天</span></div>
        </section>
        <section class="activity-panel activity-trend">
          <header><h2>阅读趋势</h2>
            <div class="trend-switch">
              <button v-for="n in [7,30]" :key="n" :aria-pressed="range===n" @click="range=n">近 {{n}} 天</button>
            </div>
          </header>
          <p>{{preview ? preview.label : '近 '+range+' 天阅读 '+duration(periodTotal)+' · '+periodReads+' 次'}}</p>
          <div class="trend-plot" :class="{dense:range===30}" @mouseleave="hovered=''">
            <button v-for="(d,i) in trend" :key="d.key" :aria-label="d.label" :aria-pressed="selected===d.key"
              @click="choose(d.key)" @mouseenter="hovered=d.key" @focus="hovered=d.key" @blur="hovered=''">
              <i :style="{height:d.ms?Math.max(2,d.ms/peak*91)+'%':'3px'}" :class="{done:d.done,empty:!d.ms}"/>
              <small v-if="range===7 || i%7===0 && i<27 || i===29">{{d.key===todayKey?'今天':d.key.slice(5).replace('-','/')}}</small>
            </button>
          </div>
          <p class="trend-hint">点击日期或柱形，查看当天读过的讲义</p>
        </section>
      </div>
      <section class="activity-panel activity-table">
        <header>
          <h2>{{selected ? shortDate(selected) : '全部'}} · 文章统计</h2>
          <button v-if="selected" class="all-dates" @click="selected=''">查看全部</button>
          <select aria-label="文章排序" v-model="order"><option value="ms">按时长排序</option><option value="reads">按次数排序</option></select>
        </header>
        <table v-if="rows.length">
          <thead><tr><th>讲义</th><th>阅读次数</th><th>阅读时长</th></tr></thead>
          <tbody>
            <tr v-for="row in rows.slice(0,limit)" :key="row.page.slug">
              <td><a :href="resume(row.page)">{{contextLabel(row.page)}}</a><small>{{stages[row.page.stage-1].title}}</small></td>
              <td>{{row.reads}} 次</td><td>{{duration(row.ms)}}</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="stats-empty">{{selected?'当天没有阅读记录':'读过的讲义会在这里显示时长和次数。'}}</p>
        <button v-if="rows.length>limit" class="stats-more" @click="limit+=pageSize">查看更多 <Icon name="down" :size="15"/></button>
      </section>
      <details class="activity-rules">
        <summary>打卡和阅读次数如何计算？</summary>
        <p>按设备当地时间统计，每天达到目标自动打卡。已完成打卡后，调整的目标从次日生效。今天尚未达标时，连续天数计算至昨天。</p>
        <p>只在讲义页处于前台且窗口聚焦时计时。连续 2 分钟没有滚动、点击或按键，计时暂停，操作后恢复。每次打开一篇讲义，累计阅读满 30 秒计 1 次。</p>
        <p>数据从功能上线后开始记录，保存在当前浏览器中。清空阅读历史会保留这些统计。</p>
      </details>
    </template>
  </main>
</template>
