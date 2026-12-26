import { tokenize } from '../tokenize.js'
import { useData, withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h, defineComponent } from 'vue'
import Viewer from './Viewer.vue'
import Reader from './Reader.vue'
import Icon from './Icon.vue'
import { setupReading, useReading } from './reading'
import './style.css'
import './home.css'
import './reader.css'

export default {
  extends: DefaultTheme,
  setup() {
    const { theme } = useData()
    const search = theme.value.search
    if (search?.provider === 'local') search.options.miniSearch.options.tokenize = tokenize
    setupReading()
  },
  Layout: defineComponent({
    setup(){
      const {size,message}=useReading()
      return ()=>h('div',{class:'note-root',style:{'--reading-size':size.value+'px'}},[
        h(DefaultTheme.Layout, null, {
          'nav-bar-content-after':()=>h('a',{
            class:'history-button',href:withBase('/history.html'),'aria-label':'阅读记录'
          },h(Icon,{name:'history',size:20})),
          'doc-before':()=>h(Reader),
          'sidebar-nav-before':()=>h('div',{class:'sidebar-label'},[h(Icon,{name:'layers',size:17}),'课程目录']),
          'layout-bottom':()=>[h(Viewer),message.value && h('div',{class:'note-status',role:'status'},message.value)]
        })
      ])
    }
  })
}
