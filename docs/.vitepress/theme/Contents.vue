<script setup>
import { withBase } from 'vitepress'
import { label, lecturePath } from '../../../course/navigation.mjs'
defineProps({nodes:Array, nested:Boolean})
</script>
<template>
  <ul>
    <li v-for="item in nodes" :key="item.slug">
      <a :href="withBase(lecturePath(item)+'.html')" :class="nested?'sub':'chapter'">{{nested?'↳ ':''}}{{label(item)}}</a>
      <Contents v-if="item.children.length" :nodes="item.children" nested />
    </li>
  </ul>
</template>
