// Split Chinese text for local search, preserving English tool names.
const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh-CN', { granularity: 'word' })
  : null
export function tokenize(input) {
  const parts = input.match(/[\p{Script=Han}]+|[\p{L}\p{N}]+/gu) || []
  return parts.flatMap(part => {
    if (!/\p{Script=Han}/u.test(part)) return [part]
    if (!segmenter) return Array.from(part)
    return Array.from(segmenter.segment(part), item => item.segment)
  })
}
