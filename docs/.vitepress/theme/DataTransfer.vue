<script setup>
import { computed, nextTick, ref, shallowRef } from 'vue'
import { bySlug, useReading } from './reading'
import { dayKey, dayTotal, useActivity } from './activity'
import { makeBackup, parseBackup, mergeBackup, saveBackup } from './backup.mjs'
import Icon from './Icon.vue'

const emit = defineEmits(['imported'])
const { saved, recent } = useReading()
const { data, stored } = useActivity()
const picker = ref()
const dialog = ref()
const pending = shallowRef()
const mode = ref('merge')
const busy = ref(false)
const error = ref('')
const success = ref('')
const failed = ref('')
const local = computed(() => ({
  history:recent.value,
  bookmarks:saved.value,
  activity:data.value
}))
const result = computed(() => {
  if (!pending.value) return null
  return mode.value === 'merge' ? mergeBackup(local.value, pending.value) : pending.value
})

function describe(snapshot) {
  const days = Object.values(snapshot.activity.days)
  const ms = days.reduce((total,day) => total + dayTotal(day), 0)
  const minutes = Math.floor(ms/60000)
  return [
    snapshot.history.length + ' 篇',
    snapshot.bookmarks.length + ' 篇',
    days.filter(day => day.goal).length + ' 天',
    minutes + ' 分 ' + Math.floor(ms/1000%60) + ' 秒',
    snapshot.activity.goal + ' 分钟'
  ]
}
const labels = ['阅读历史','我的收藏','打卡天数','阅读时长','每日目标']
const preview = computed(() => [local.value, pending.value, result.value].map(describe))

function download() {
  failed.value = ''
  success.value = ''
  try {
    const json = makeBackup(local.value)
    parseBackup(json, bySlug)
    const blob = new Blob([json], {type:'application/json;charset=utf-8'})
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const now = new Date()
    link.href = url
    link.download = 'ai-note-' + dayKey(now) + '-' + now.toTimeString().slice(0,8).replaceAll(':','') + '.json'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  } catch {
    failed.value = '导出失败，请检查当前浏览器的下载权限和阅读数据。'
  }
}

async function readFile(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || busy.value) return
  busy.value = true
  success.value = failed.value = error.value = ''
  try {
    if (file.size > 24 * 1024 * 1024) throw new Error('文件超过 24 MB，请选择 AI Note 的 JSON 备份。')
    const backup = parseBackup(await file.text(), bySlug)
    if (!dialog.value) return
    pending.value = backup
    mode.value = 'merge'
    await nextTick()
    dialog.value?.showModal()
  } catch (e) {
    failed.value = e instanceof DOMException ? '读取文件失败，请重新选择文件。' : e.message
  } finally {
    busy.value = false
  }
}

function apply() {
  if (!result.value) return
  const snapshot = result.value
  try {
    saveBackup(localStorage, snapshot)
  } catch {
    error.value = '保存失败，请检查浏览器的存储权限及剩余空间后重试。'
    return
  }
  data.value = snapshot.activity
  stored.value = true
  recent.value = snapshot.history
  saved.value = snapshot.bookmarks
  emit('imported')
  dialog.value.close()
  success.value = '导入成功，阅读记录、收藏和打卡统计已更新。'
}
</script>

<template>
  <div class="transfer-actions">
    <input type="file" ref="picker" hidden accept=".json,application/json" @change="readFile">
    <button class="import-data" :disabled="busy" @click="picker.click()">
      <Icon name="upload" :size="16"/>{{busy?'正在读取':'导入数据'}}
    </button>
    <button class="export-data" @click="download"><Icon name="download" :size="16"/>导出数据</button>
  </div>
  <p class="transfer-notice" v-if="success" role="status">{{success}}</p>
  <p class="transfer-notice warning" v-if="failed" role="alert">{{failed}}</p>
  <dialog class="transfer-dialog" ref="dialog" aria-labelledby="backup-heading" @close="pending=null">
    <template v-if="pending">
      <h2 id="backup-heading">导入阅读与打卡数据</h2>
      <p>备份时间 {{new Date(pending.exportedAt).toLocaleString('zh-CN')}}</p>
      <div class="transfer-choice">
        <label><input type="radio" v-model="mode" value="merge">合并数据</label>
        <label><input type="radio" v-model="mode" value="replace">覆盖本机</label>
      </div>
      <table>
        <thead><tr><th>数据</th><th>本机</th><th>备份</th><th>导入后</th></tr></thead>
        <tbody>
          <tr v-for="(label,i) in labels" :key="label">
            <th>{{label}}</th>
            <td v-for="(column,j) in preview" :key="j">{{column[i]}}</td>
          </tr>
        </tbody>
      </table>
      <p v-if="mode==='merge'">收藏和打卡合并保留，阅读位置取最近一次。同日同篇的时长和次数分别取较大值，每日目标采用备份设置。</p>
      <p v-else class="warning">本机的阅读进度、收藏、每日目标和统计将由备份全部替换。仅存于本机的记录将被移除。</p>
      <p v-if="error" class="warning" role="alert">{{error}}</p>
      <footer>
        <button @click="dialog.close()" autofocus>取消</button>
        <button class="confirm-import" :class="{destructive:mode==='replace'}" @click="apply">
          {{mode==='merge'?'确认合并':'确认覆盖'}}
        </button>
      </footer>
    </template>
  </dialog>
</template>

<style>
.activity .activity-head { flex-wrap: wrap; gap: 12px }
.activity-head h1 { margin-right: auto }
.transfer-actions,.transfer-actions button,.transfer-choice,.transfer-choice label,.transfer-dialog footer {
  display: flex;
  align-items: center;
  gap: 8px;
}
.transfer-actions button,.transfer-dialog button {
  min-height: 38px;
  padding: 6px 13px;
  border-radius: 9px;
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-1);
  font-weight: 550;
  font-size: 14px;
}
.transfer-actions button:hover,.transfer-dialog button:hover { border-color: var(--accent); color: var(--accent) }
.transfer-actions .export-data { color: var(--accent); background: var(--vp-c-brand-soft); border-color: transparent }
.transfer-notice { flex-basis: 100%; font-size: 14px; color: var(--accent) }
html:has(.transfer-dialog[open]) { overflow: hidden }
.transfer-dialog {
  width: min(510px, 100% - 24px);
  max-height: 90dvh;
  margin: auto;
  padding: 24px;
  color: var(--vp-c-text-1);
  background: var(--vp-c-bg);
  border: none;
  border-radius: 18px;
  font-size: 14px;
  line-height: 1.65;
}
.transfer-dialog::backdrop { background: #0b1c2466; backdrop-filter: blur(4px) }
.transfer-dialog p { margin-top: 10px; color: var(--muted) }
.transfer-choice { gap: 26px; margin: 18px 0 12px }
.transfer-choice label { cursor: pointer; padding-block: 4px }
.transfer-choice input { appearance: auto; accent-color: var(--accent); width: 16px; height: 16px }
.transfer-dialog table { width: 100%; border-collapse: collapse; font-size: 13px }
.transfer-dialog th,.transfer-dialog td { padding: 8px 4px; text-align: right; border-bottom: 1px solid var(--line) }
.transfer-dialog th:first-child { text-align: left; white-space: nowrap }
.transfer-dialog tr>:last-child { font-weight: 620; color: var(--accent) }
.transfer-dialog footer { justify-content: flex-end; margin-top: 20px }
.transfer-dialog .confirm-import { background: #087565; color: white; border-color: transparent; padding-inline: 18px }
.transfer-dialog .confirm-import:hover { color: white; filter: brightness(.9) }
.transfer-dialog .destructive { background: #b53228 }
.activity .warning { color: #b53228 }
.dark .activity .warning { color: #ff9c8d }
@media(max-width: 680px) {
  .transfer-actions { flex-basis: 100% }
  .transfer-actions button { flex: 1; justify-content: center }
}
@media(max-width: 480px) {
  .transfer-dialog { padding: 18px 13px }
  .transfer-dialog table { font-size: 12px; table-layout: fixed }
  .transfer-dialog th,.transfer-dialog td { padding: 7px 2px; overflow-wrap: anywhere }
}
</style>
