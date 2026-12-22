import DefaultTheme from 'vitepress/theme'
import { inBrowser, type EnhanceAppContext, type Theme } from 'vitepress'
import { trackRouteChange } from '../composables/useAnalytics'
import { needsFullLoad } from '../tools/musician-pages'
import ExampleEmbed from '../components/ExampleEmbed.vue'
import HouseAdSlot from '../components/HouseAdSlot.vue'
import ToolboxEntry from '../components/ToolboxEntry.vue'
import Layout from './Layout.vue'
import './tokens.css'
import './custom.css'
import './home.css'
import './tools.css'
import './extension.css'
import './extension-scenes.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app, router }: EnhanceAppContext) {
    app.component('ExampleEmbed', ExampleEmbed)
    // The tool pages put it under their tool.
    app.component('ToolboxEntry', ToolboxEntry)
    // The tool pages hold both places of the house ad's test.
    app.component('HouseAdSlot', HouseAdSlot)
    if (!inBrowser) return
    // In-site page views come from the router, not from GA4's history tracking.
    router.onAfterRouteChange = trackRouteChange
    // The musician pages load as a full document, never as one of this build's routes:
    // see tools/musician-pages.ts. Hash links on the same page never reach the router.
    router.onBeforeRouteChange = (to) => {
      if (!needsFullLoad(to, location.href)) return
      location.assign(to)
      return false
    }
  },
} satisfies Theme
