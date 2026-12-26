import { tokenize } from '../tokenize.js'
import { useData, withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h, defineComponent, onMounted } from 'vue'
import Viewer from './Viewer.vue'
import Reader from './Reader.vue'
import Icon from './Icon.vue'
import { setupReading, useReading } from './reading'
import { setupActivity } from './activity'
import './style.css'
import './home.css'
import './reader.css'

// The router starts accepting clicks before Vue mounts the initial document.
// Defer subsequent navigations so hydration and the first reading entry finish.
let markReady
export default {
  extends: DefaultTheme,
  enhanceApp({router}){
    if(typeof window==='undefined')return
    const ready=new Promise(resolve=>{markReady=resolve})
    let first=true
    router.onBeforeRouteChange=()=>{
      if(first){first=false;return}
      return ready
    }
  },
  setup() {
    const { theme } = useData()
    const search = theme.value.search
    if (search?.provider === 'local') search.options.miniSearch.options.tokenize = tokenize
    const reading = setupReading()
    setupActivity(reading)
    onMounted(()=>markReady?.())
  },
  Layout: defineComponent({
    setup(){
      const {size,message}=useReading()
      return ()=>h('div',{class:'note-root',style:{'--reading-size':size.value+'px'}},[
        h(DefaultTheme.Layout, null, {
          'nav-bar-content-after':()=>[
            h('a',{class:'history-button',href:withBase('/history.html'),'aria-label':'阅读记录'},h(Icon,{name:'history',size:20})),
            h('a',{class:'history-button',href:withBase('/activity.html'),'aria-label':'打卡与统计'},h(Icon,{name:'activity',size:20}))
          ],
          'doc-before':()=>h(Reader),
          'sidebar-nav-before':()=>h('div',{class:'sidebar-label'},[h(Icon,{name:'layers',size:17}),'课程目录']),
          'layout-bottom':()=>[h(Viewer),message.value && h('div',{class:'note-status',role:'status'},message.value)]
        })
      ])
    }
  })
}
