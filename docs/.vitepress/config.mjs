import { tokenize } from './tokenize.js'
import { defineConfig } from 'vitepress'
import { readFileSync } from 'node:fs'
const catalog = JSON.parse(readFileSync(new URL('../../content/index.json', import.meta.url)))
import { tree, label, stagePath, lecturePath } from '../../course/navigation.mjs'
const course = JSON.parse(readFileSync(new URL('../../course/catalog.json', import.meta.url)))
const escapeTitle = title => title.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
const group = nodes => nodes.map(item => ({
  text:escapeTitle(label(item)), link:lecturePath(item),
  ...(item.children.length ? {items:group(item.children), collapsed:true} : {})
}))
const menu = course.stages.map(stage=>({text:stage.title,link:stagePath(stage)}))
const sidebar = course.stages.map((stage,i)=>({
  ...menu[i], collapsed:true, items:group(tree(catalog, stage.id))
}))

export default defineConfig({
  title: course.title,
  lang: 'zh-CN',
  base: '/ai-note/',
  description: '博学谷 AI 应用与智能体开发 · VibeCoding、Python 全栈、RAG、Java 工程化与微服务讲义',
  buildConcurrency: 3,
  vite: { build:{ reportCompressedSize:false } },
  head: [['link',{rel:'icon',href:'/ai-note/mark.svg'}]],
  markdown: { image:{lazyLoading:true}, lineNumbers:true },
  themeConfig:{
    siteTitle:'AI Note', logo:'/mark.svg',
    nav:[
      {text:'首页',link:'/'},
      {text:'阶段导航',items:menu,activeMatch:'^/(stages|lectures)/'},
      {text:'飞书总目录',link:course.url}
    ],
    sidebar,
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
