import { computed, inject, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'

const key = Symbol('reading activity')
export const storageKey = 'ai-note.activity.v1'
const goals = [15, 20, 30, 45, 60, 75, 90, 105, 120]
export const normalizeGoal = goal => goals.includes(goal) ? goal : 30
const minute = 60_000
const readThreshold = 30_000
const idleLimit = 2 * minute
const interval = 5_000
const empty = () => ({ goal:30, days:{} })

export const useActivity = () => inject(key)
export { goals }

export function dayKey(date){
  const pad = n => String(n).padStart(2,'0')
  return [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-')
}
export function shifted(date, days){
  return new Date(date.getFullYear(),date.getMonth(),date.getDate()+days)
}
export function dayTotal(day){
  return Object.values(day?.articles || {}).reduce((sum,article)=>sum+article.ms,0)
}

export function setupActivity({item,notify}){
  const data=ref(empty())
  const today=ref(null)
  const stored=ref(true)
  const todayKey=computed(()=>today.value?dayKey(today.value):'')
  const currentDay = computed(()=>data.value.days[todayKey.value])
  const elapsed = computed(()=>dayTotal(currentDay.value))
  const target = computed(()=>currentDay.value?.goal || data.value.goal)
  const complete = computed(()=>Boolean(currentDay.value?.goal))
  let slug, started=0, lastInput=0, enabled=false, counted=false, total=0, timer
  const inputs=['scroll','pointerdown','keydown']
  function load(){
    try{
      const previous=JSON.parse(localStorage.getItem(storageKey))
      const goal=normalizeGoal(previous?.goal)
      return {goal,days:previous?.days || {}}
    }catch{
      return data.value
    }
  }
  function update(change){
    // Re-read before writing so the next focused tab picks up the previous tab's totals.
    const updated=stored.value?load():data.value
    change(updated)
    data.value={...updated}
    try{
      localStorage.setItem(storageKey,JSON.stringify(updated))
      stored.value=true
    }catch{
      stored.value=false
    }
  }
  function checkIn(day, goal){
    if(!day || day.goal || dayTotal(day)<goal*minute)return
    day.goal=goal
    notify('今日阅读满 '+goal+' 分钟，已自动打卡')
  }
  function setGoal(goal){
    if(!goals.includes(goal))return
    update(log=>{
      log.goal=goal
      checkIn(log.days[todayKey.value],goal)
    })
  }
  function record(log, date, ms){
    const day=log.days[date] ||= {articles:{}}
    const article=day.articles[slug] ||= {ms:0,reads:0}
    article.ms+=ms
    total+=ms
    if(!counted && total>=readThreshold){
      article.reads++
      counted=true
    }
    checkIn(day,log.goal)
  }
  function sample(now){
    if(!slug || !started)return
    // Exclude time lost to sleep or long timer interruptions.
    const from=Math.max(started,now-3*interval)
    const until=Math.min(now,lastInput+idleLimit)
    started=now
    if(until<=from)return
    update(log=>{
      const midnight=+shifted(new Date(from),1)
      const firstEnd=Math.min(until,midnight)
      record(log,dayKey(new Date(from)),firstEnd-from)
      if(until>midnight)record(log,dayKey(new Date(midnight)),until-midnight)
    })
  }
  function resume(){
    if(!enabled || !slug || started || document.hidden || !document.hasFocus())return
    started=lastInput=Date.now()
  }
  function pause(){
    sample(Date.now())
    started=0
  }
  function input(){
    if(!started)resume()
    if(!started)return
    const now=Date.now()
    if(now-lastInput>idleLimit)sample(now)
    lastInput=now
  }
  function visibility(){
    if(document.hidden)pause()
    else{
      refresh()
      resume()
    }
  }
  function enter(){
    if(!enabled)return
    const now=new Date()
    if(dayKey(now)!==todayKey.value)today.value=now
    pause()
    slug=item.value?.slug
    total=0
    counted=false
    resume()
  }
  function refresh(){
    const now=new Date()
    if(dayKey(now)!==todayKey.value)today.value=now
    if(document.hidden || !document.hasFocus())pause()
    else sample(+now)
  }
  function sync(event){
    if(event.key===storageKey || event.key===null)data.value=load()
  }

  watch(item,enter,{flush:'sync'})
  onMounted(()=>{
    enabled=true
    data.value=load()
    today.value=new Date()
    enter()
    timer=setInterval(refresh,interval)
    for(const event of inputs)window.addEventListener(event,input,{passive:true,capture:true})
    window.addEventListener('focus',resume)
    window.addEventListener('blur',pause)
    window.addEventListener('pagehide',pause)
    window.addEventListener('pageshow',resume)
    window.addEventListener('storage',sync)
    document.addEventListener('visibilitychange',visibility)
  })
  onBeforeUnmount(()=>{
    pause()
    clearInterval(timer)
    for(const event of inputs)window.removeEventListener(event,input,true)
    window.removeEventListener('focus',resume)
    window.removeEventListener('blur',pause)
    window.removeEventListener('pagehide',pause)
    window.removeEventListener('pageshow',resume)
    window.removeEventListener('storage',sync)
    document.removeEventListener('visibilitychange',visibility)
  })
  provide(key,{data,today,todayKey,setGoal,stored,elapsed,target,complete})
}
