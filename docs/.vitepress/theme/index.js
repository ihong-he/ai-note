import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'
import Viewer from './Viewer.vue'
import './style.css'
export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'layout-bottom': () => h(Viewer) })
}
