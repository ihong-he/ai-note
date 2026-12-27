<script setup>
import { useReading, stages } from './reading'
import ArticleExport from './ArticleExport.vue'
import Icon from './Icon.vue'
import { withBase } from 'vitepress'
import { useActivity } from './activity'
const { elapsed, target, complete } = useActivity()
function toTop(){ window.scrollTo({top:0}) }
const {item,saved,toggle,focus,size,progress}=useReading()
</script>
<template>
  <div class="reading-tools" v-if="item">
    <div class="read-bar" aria-hidden="true"><span :style="{transform:'scaleX('+progress/100+')'}"/></div>
    <span class="stage-tag"><Icon name="book" :size="16"/>{{stages[item.stage-1].title.slice(0,3)}}</span>
    <a class="daily-link" :href="withBase('/activity.html')" title="打卡与统计">
      <Icon :name="complete?'check':'activity'" :size="15"/>
      {{complete?'今日已打卡':'今日 '+Math.floor(elapsed/60000)+' / '+target+' 分钟'}}
    </a>
    <div class="tools">
      <button aria-label="减小字号" title="减小字号" :disabled="size<=15" @click="size--">A−</button>
      <button aria-label="恢复默认字号" :title="'当前字号 '+size+'px，点击重置'" @click="size=17">{{size}}</button>
      <button aria-label="增大字号" title="增大字号" :disabled="size>=21" @click="size++">A+</button>
      <i/>
      <button class="bookmark" aria-label="收藏本篇" :aria-pressed="saved.includes(item.slug)" :title="saved.includes(item.slug)?'取消收藏':'收藏本篇'" @click="toggle(item.slug)"><Icon name="save"/></button>
      <ArticleExport :key="item.slug" :item="item"/>
      <button class="focus-toggle" aria-label="专注阅读" :aria-pressed="focus" :title="focus?'退出专注阅读':'专注阅读'" @click="focus=!focus"><Icon :name="focus?'leave':'focus'"/></button>
    </div>
    <div class="read-dock">
      <button v-if="focus" aria-label="退出专注阅读" title="退出专注阅读 (Esc)" @click="focus=false"><Icon name="leave"/></button>
      <a v-if="progress>2" href="#VPContent" title="回到顶部" aria-label="回到顶部" @click.prevent="toTop"><Icon name="up" :size="16"/><small>{{progress}}%</small></a>
    </div>
  </div>
</template>
