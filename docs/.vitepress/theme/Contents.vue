<script setup>
import { ref } from 'vue'
import { label } from '../../../course/navigation.mjs'
import { href,useReading } from './reading'
import Icon from './Icon.vue'
defineProps({nodes:Array,nested:Boolean,filtering:Boolean})
const {saved,toggle,latest}=useReading()
const closed=ref(new Set())
function collapse(id){
  if(closed.value.has(id))closed.value.delete(id)
  else closed.value.add(id)
}
</script>
<template>
  <ul class="lesson-list" :class="{nested}">
    <li v-for="item in nodes" :key="item.slug">
      <div class="lesson" :class="{last: latest?.slug===item.slug}">
        <button v-if="item.children.length && !filtering" class="fold" :aria-expanded="!closed.has(item.slug)" :aria-label="'展开或收起 '+label(item)" @click="collapse(item.slug)">
          <Icon name="right" :size="16"/>
        </button>
        <Icon v-else name="file" :size="17"/>
        <a :href="href(item)">{{label(item)}}<span v-if="latest?.slug===item.slug" class="continue">上次阅读</span></a>
        <button class="bookmark" :aria-pressed="saved.includes(item.slug)" :aria-label="'收藏 '+label(item)" :title="saved.includes(item.slug)?'取消收藏':'收藏讲义'" @click="toggle(item.slug)"><Icon name="save" :size="17"/></button>
      </div>
      <Contents v-if="item.children.length" v-show="filtering||!closed.has(item.slug)" :nodes="item.children" nested :filtering="filtering"/>
    </li>
  </ul>
</template>
