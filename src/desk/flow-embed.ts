import { effectScope, markRaw, watch } from 'vue'
import { useFlyin } from '../composables/useFlyin'
import FlowChatSlot from '../components/FlowChatSlot.vue'
import { renderNavbarBadges } from '../plugin'
import {
  setFlowIslandFailedHandler,
  unmountFlowIsland,
  type FlowChatMountProps,
} from './flow-island'
import {
  FLOW_SLOT_ID,
  configureFlowEmbedStarter,
  flowPanelIsOpen,
  registerFlowLauncherSlot,
  rememberFlowToggle,
  restoreFlowApi,
  revertFlowDock,
  writeFlowPath,
} from './flow'

let takeoverBound = false
let embedActive = false
let embedScopeStop: (() => void) | undefined

function openEmbeddedFlow(extra: FlowChatMountProps = {}) {
  const flyin = useFlyin()
  if (extra.asked || extra.path) {
    flyin.setSlotContext(FLOW_SLOT_ID, {
      path: extra.path || (extra.asked ? `/s/${extra.asked}` : undefined),
      asked: extra.asked,
    })
  }
  flyin.open(FLOW_SLOT_ID)
}

function closeFlowPanel() {
  if (flowPanelIsOpen()) revertFlowDock()
}

function onDataFlowToggle(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  if (!target.closest('[data-flow-toggle]')) return
  event.preventDefault()
  event.stopPropagation()
  event.stopImmediatePropagation()
  closeFlowPanel()
  openEmbeddedFlow()
}

export function bindFlowTakeover() {
  rememberFlowToggle()
  const flow = window.flow
  if (!flow || takeoverBound) return
  closeFlowPanel()
  takeoverBound = true
  flow.toggle = () => {
    closeFlowPanel()
    openEmbeddedFlow()
  }
  flow.open = options => {
    closeFlowPanel()
    if (options?.session) {
      const path = `/s/${options.session}`
      writeFlowPath(path)
      openEmbeddedFlow({ path, asked: options.session })
      return
    }
    openEmbeddedFlow()
  }
  document.addEventListener('click', onDataFlowToggle, true)
}

/** Closes Flow's own panel while the chat is a drawer tab. */
export function closeFlowPanelForEmbed() {
  if (!takeoverBound) return
  closeFlowPanel()
}

export function releaseFlowTakeover() {
  document.removeEventListener('click', onDataFlowToggle, true)
  takeoverBound = false
  restoreFlowApi()
}

export function resetFlowEmbedState() {
  releaseFlowTakeover()
  unmountFlowIsland()
  embedScopeStop?.()
  embedScopeStop = undefined
  embedActive = false
}

export function failEmbedToLauncher() {
  unmountFlowIsland()
  releaseFlowTakeover()
  embedScopeStop?.()
  embedScopeStop = undefined
  embedActive = false
  const flyin = useFlyin()
  if (flyin.getSlot(FLOW_SLOT_ID)) flyin.unregister(FLOW_SLOT_ID)
  registerFlowLauncherSlot()
}

export function setupFlowEmbed(): boolean {
  bindFlowTakeover()
  if (embedActive) return true

  const flyin = useFlyin()
  const existing = flyin.getSlot(FLOW_SLOT_ID)
  if (existing?.launch) flyin.unregister(FLOW_SLOT_ID)

  flyin.register(FLOW_SLOT_ID, {
    title: 'Flow',
    icon: 'flow',
    sidebar: false,
    component: markRaw(FlowChatSlot),
  })
  embedActive = true
  renderNavbarBadges(flyin)

  const scope = effectScope()
  embedScopeStop = () => scope.stop()
  scope.run(() => {
    watch(
      () => flyin.isOpen.value,
      open => {
        if (!open) unmountFlowIsland()
      },
    )
  })
  return true
}

setFlowIslandFailedHandler(failEmbedToLauncher)
configureFlowEmbedStarter(setupFlowEmbed)
