import { tokenize } from '../tokenize.js'
import { useData } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import Viewer from './Viewer.vue'
import './style.css'
export default {
  extends: DefaultTheme,
  setup() {
    const { theme } = useData()
    const search = theme.value.search
    if (search?.provider === 'local') search.options.miniSearch.options.tokenize = tokenize
  },
  Layout: () => h(DefaultTheme.Layout, null, { 'layout-bottom': () => h(Viewer) })
}
