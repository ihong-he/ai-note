// Shared by the Markdown generator, VitePress sidebar, and home page.
export function label(item) {
  return item.title.replace(/^chap(\d+)[_-]/i, '$1  ')
}
export function tree(items, stage, parent = '') {
  return items.filter(i => (i.stage ?? 1) === stage && i.parent === parent)
    .map(i => ({...i, children: tree(items, stage, i.slug)}))
}
export function stagePath(stage) {
  return '/stages/' + stage.id
}
export function lecturePath(item) {
  return '/lectures/' + item.slug
}
