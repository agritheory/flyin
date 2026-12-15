import { createApp, h } from 'vue'
import { FlyinPlugin } from '../plugin'
import Flyout from '../components/Flyout.vue'
import { useFlyin } from '../composables/useFlyin'
import { registerFlyinSlots } from 'virtual:flyin-register'
import { flyinDeskOptions } from 'virtual:flyin-desk-options'
import { setupDeskIntegrations } from './integrations'
import '../styles.css'

function mountDeskBundle() {
  if (typeof window !== 'undefined' && window.flyin?.mounted) {
    return
  }

  const mountEl = document.createElement('div')
  mountEl.id = 'flyin-desk-root'
  document.body.appendChild(mountEl)

  const app = createApp({
    setup() {
      registerFlyinSlots()
      return () => h(Flyout)
    },
  })

  app.use(FlyinPlugin, {
    drawerMode: flyinDeskOptions.drawerMode,
    clickToDismiss: flyinDeskOptions.clickToDismiss,
  })

  app.mount(mountEl)

  window.flyin = Object.assign(useFlyin(), {
    mounted: true,
  })

  setupDeskIntegrations()
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountDeskBundle)
  } else {
    mountDeskBundle()
  }
}
