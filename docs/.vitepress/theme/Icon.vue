<script setup>
defineProps({name:String, size:{type:Number, default:18}})
const paths={
  book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14',
  code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  layers:'m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5',
  nodes:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0ZM12 8v4m-7 3v-3h14v3',
  box:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  server:'M5 3h14q2 0 2 2v3q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm0 11h14q2 0 2 2v3q0 2-2 2H5q-2 0-2-2v-3q0-2 2-2ZM7 6.5h.1M7 17.5h.1',
  save:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4z',
  history:'M3 4v5h5M3.5 9A9 9 0 1 1 4 16m8-9v5l3 2',
  arrow:'M4 12h16m-6-6 6 6-6 6', up:'M12 20V4m-6 6 6-6 6 6',
  right:'m9 6 6 6-6 6', down:'m6 9 6 6 6-6', close:'M6 6l12 12M6 18 18 6',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2',
  filter:'M3 6h18M6 12h12m-9 6h6',
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
  focus:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  leave:'M8 4v5H3m18 0h-5V4m0 16v-5h5M3 15h5v5',
  plus:'M5 12h14M12 5v14', minus:'M5 12h14',
  link:'M7 6H4v14h14v-3m-6-13h8v8m0-8L10 14',
  folder:'M3 7V5h7l2 2h9v12H3z', file:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6m-6 4h5',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  upload:'M4 15v5h16v-5M12 15V3M7 8l5-5 5 5',
  download:'M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5',
  activity:'M4 20h16M6 16v-4m6 4V4m6 12V8', left:'m15 18-6-6 6-6', check:'m5 12 4 4L19 6',
  cap:'m2 9 10-5 10 5-10 5zM6 11v6q6 4 12 0v-6M22 9v7'
}
</script>
<template>
  <svg :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="note-icon">
    <path :d="paths[name]"/>
  </svg>
</template>
