<script setup>
import { computed } from 'vue'
import { href,useReading,bySlug,stages,contextLabel } from './reading'
import Icon from './Icon.vue'
const {recent,saved,dialog,tab,message,toggle}=useReading()
const listing=computed(()=>tab.value==='saved'?saved.value.map(slug=>({slug,id:''})):recent.value)
</script>
<template>
  <dialog ref="dialog" class="library" aria-label="我的学习" @click.self="dialog.close()">
    <section>
      <div class="library-top">
        <button :aria-pressed="tab==='history'" @click="tab='history'"><Icon name="history"/>最近阅读</button>
        <button :aria-pressed="tab==='saved'" @click="tab='saved'"><Icon name="save"/>我的收藏</button>
        <button @click="dialog.close()" aria-label="关闭"><Icon name="close"/></button>
      </div>
      <ul v-if="listing.length">
        <li v-for="record in listing" :key="record.slug">
          <a :href="href(bySlug.get(record.slug),record.id)" @click="dialog.close()">
            <small>{{stages[bySlug.get(record.slug).stage-1].title}}<template v-if="record.percent"> · 已读 {{record.percent}}%</template></small>
            {{contextLabel(bySlug.get(record.slug))}}
          </a>
          <button class="bookmark" :aria-label="'收藏 '+contextLabel(bySlug.get(record.slug))" :aria-pressed="saved.includes(record.slug)" @click="toggle(record.slug)"><Icon name="save"/></button>
        </li>
      </ul>
      <div v-else class="nothing">
        <Icon :name="tab==='history'?'history':'save'" :size="32"/>
        <strong>{{tab==='history'?'还没有阅读记录':'还没有收藏讲义'}}</strong>
        <p>{{tab==='history'?'读过的讲义会出现在这里。':'点击目录或讲义页的书签图标，即可收藏。'}}</p>
      </div>
      <footer>记录仅保存在当前浏览器中</footer>
    </section>
  </dialog>
  <div role="status" class="note-status" v-if="message&&!dialog?.open">{{message}}</div>
</template>
