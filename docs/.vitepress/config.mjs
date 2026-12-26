import { tokenize } from './tokenize.js'
import { defineConfig } from 'vitepress'
import { readFileSync } from 'node:fs'
const catalog = JSON.parse(readFileSync(new URL('../../content/index.json', import.meta.url)))
const link = item => '/lectures/' + item.slug
const group = (prefix = '') => catalog.filter(i => i.parent === prefix).map(i => {
  const items = group(i.slug)
  const text = i.title.replace(/^chap(\d+)_/, '$1  ')
  return { text, link: link(i), ...(items.length ? { items, collapsed:false } : {}) }
})

export default defineConfig({
  title: 'AI 应用与智能体开发',
  lang: 'zh-CN',
  base: '/ai-note/',
  description: '阶段一 · VibeCoding 讲义｜从 AI 应用开发到 Agent 与工作流项目实战',
  head: [['link',{rel:'icon',href:'/ai-note/mark.svg'}]],
  markdown: { image:{lazyLoading:true}, lineNumbers:true },
  themeConfig:{
    siteTitle:'AI Note', logo:'/mark.svg',
    nav:[{text:'首页',link:'/'},{text:'课程目录',link:'/#catalog'},{text:'阅读讲义',link:link(catalog[0]),activeMatch:'/lectures/'}],
    sidebar:[{text:'阶段一 · VibeCoding',items:group()}],
    socialLinks:[{icon:'github',link:'https://github.com/ihong-he/ai-note'}],
    outline:{level:[2,4],label:'本页目录'},
    docFooter:{prev:'上一篇',next:'下一篇'},
    sidebarMenuLabel:'章节',returnToTopLabel:'回到顶部',
    darkModeSwitchLabel:'切换外观',lightModeSwitchTitle:'切换至浅色',darkModeSwitchTitle:'切换至深色',
    search:{provider:'local',options:{
      miniSearch:{options:{tokenize},searchOptions:{combineWith:'AND',prefix:true}},
      translations:{button:{buttonText:'搜索讲义',buttonAriaLabel:'搜索讲义'},modal:{noResultsText:'未找到结果',resetButtonTitle:'清空',footer:{selectText:'打开',navigateText:'选择',closeText:'关闭'}}}
    }}
  }
})
