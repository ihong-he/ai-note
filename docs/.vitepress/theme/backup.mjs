import { goals, normalizeGoal, storageKey } from './activity.js'

const format = 'ai-note'
const version = 1
const legacyGoals = [5, 10]
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const count = n => Number.isSafeInteger(n) && n >= 0

function requireValid(condition, message = '备份内容有误，请重新导出。') {
  if (!condition) throw new Error(message)
}

function parseHistory(history, pages) {
  const seen = new Set()
  requireValid(Array.isArray(history))
  return history.map(record => {
    requireValid(object(record))
    const {slug, id, percent, visitedAt} = record
    requireValid(pages.has(slug) && !seen.has(slug), '阅读记录包含未知或重复的讲义。')
    seen.add(slug)
    requireValid(typeof id === 'string' && count(percent) && percent <= 100)
    requireValid(!/[\uD800-\uDFFF]/u.test(id), '阅读位置格式有误。')
    requireValid(visitedAt === undefined || (count(visitedAt) && visitedAt <= 8640000000000000))
    return {slug, id, percent, visitedAt}
  })
}

function parseActivity(activity, pages) {
  requireValid(object(activity) && object(activity.days))
  const allowed = goal => goals.includes(goal) || legacyGoals.includes(goal)
  requireValid(allowed(activity.goal), '每日目标格式有误。')
  const days = {}
  for (const [date, entry] of Object.entries(activity.days)) {
    const time = Date.parse(date + 'T00:00:00Z')
    requireValid(/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(time) &&
      new Date(time).toISOString().slice(0,10) === date, '统计日期有误。')
    requireValid(object(entry) && object(entry.articles))
    const articles = {}
    for (const [slug, article] of Object.entries(entry.articles)) {
      requireValid(pages.has(slug), '备份包含当前站点无法识别的讲义。')
      requireValid(object(article) && count(article.ms) && count(article.reads) &&
        article.ms <= 48 * 3600000 && article.reads <= 100000, '阅读时长或次数有误。')
      articles[slug] = {ms:article.ms, reads:article.reads}
    }
    // A past check-in keeps the threshold the reader met on that day.
    requireValid(entry.goal === undefined || allowed(entry.goal), '打卡目标有误。')
    days[date] = {articles, goal:entry.goal}
  }
  return {goal:normalizeGoal(activity.goal), days}
}

export function makeBackup(snapshot) {
  return JSON.stringify({format, version, exportedAt:new Date().toISOString(), ...snapshot})
}

export function parseBackup(text, pages) {
  let file
  try {
    file = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('文件格式有误，请选择 AI Note 导出的 JSON 备份。')
  }
  requireValid(object(file) && file.format === format, '请选择 AI Note 导出的备份文件。')
  requireValid(file.version === version, '当前版本无法读取这份备份。')
  requireValid(typeof file.exportedAt === 'string' && Number.isFinite(Date.parse(file.exportedAt)))
  requireValid(Array.isArray(file.bookmarks) && file.bookmarks.every(slug => pages.has(slug)),
    '收藏列表包含未知讲义或格式有误。')
  return {
    exportedAt:file.exportedAt,
    history:parseHistory(file.history, pages),
    bookmarks:[...new Set(file.bookmarks)],
    activity:parseActivity(file.activity, pages)
  }
}

export function mergeBackup(local, incoming) {
  const history = new Map(local.history.map(record => [record.slug, record]))
  for (const record of incoming.history) {
    const previous = history.get(record.slug)
    if (!previous || (record.visitedAt ?? 0) > (previous.visitedAt ?? 0)) {
      history.set(record.slug, record)
    }
  }
  const days = {...local.activity.days}
  for (const [date, day] of Object.entries(incoming.activity.days)) {
    const existing = days[date]
    const articles = {...existing?.articles}
    for (const [slug, record] of Object.entries(day.articles)) {
      const other = articles[slug]
      articles[slug] = {
        ms:Math.max(record.ms, other?.ms ?? 0),
        reads:Math.max(record.reads, other?.reads ?? 0)
      }
    }
    days[date] = {articles, goal:existing?.goal || day.goal}
  }
  return {
    history:[...history.values()].sort((a,b) => (b.visitedAt ?? 0) - (a.visitedAt ?? 0)),
    bookmarks:[...new Set([...local.bookmarks, ...incoming.bookmarks])],
    activity:{goal:incoming.activity.goal, days}
  }
}

export function saveBackup(storage, snapshot) {
  const entries = [
    ['ai-note.history', JSON.stringify(snapshot.history)],
    ['ai-note.bookmarks', JSON.stringify(snapshot.bookmarks)],
    ['ai-note.last', snapshot.history[0]?.slug ?? null],
    [storageKey, JSON.stringify(snapshot.activity)]
  ]
  const write = (key, value) => value === null ? storage.removeItem(key) : storage.setItem(key, value)
  const previous = entries.map(([key]) => [key, storage.getItem(key)])
  let written = 0
  try {
    for (const [key, value] of entries) {
      write(key, value)
      written++
    }
  } catch (error) {
    for (const [key, value] of previous.slice(0,written).reverse()) write(key, value)
    throw error
  }
}
