import { useFlyin } from '../composables/useFlyin'
import { FLOW_ISLAND, readFlowPath, writeFlowPath } from './flow'

export interface FlowIslandHandle {
  update?: (props: Record<string, unknown>) => void
  unmount?: () => void
  ready?: Promise<unknown>
}

export interface FlowChatMountProps {
  path?: string
  asked?: string
}

let island: FlowIslandHandle | null = null
let islandHost: HTMLElement | null = null
let onFailed: (() => void) | undefined
const park = typeof document !== 'undefined' ? document.createElement('div') : null

export function setFlowIslandFailedHandler(handler: () => void) {
  onFailed = handler
}

export function flowChatProps(extra: FlowChatMountProps = {}): Record<string, unknown> {
  return {
    panel: 'desk',
    path: extra.path || readFlowPath(),
    asked: extra.asked,
    onClose: () => useFlyin().close(),
    onNavigate: (next: string) => writeFlowPath(next),
  }
}

function mountIsland(el: HTMLElement, props: Record<string, unknown>): FlowIslandHandle | null {
  const mount = (
    window.frappe as { ui?: { mount_island?: (...args: unknown[]) => FlowIslandHandle } } | undefined
  )?.ui?.mount_island
  if (typeof mount !== 'function') return null
  return mount(FLOW_ISLAND, el, props)
}

export function attachFlowIsland(container: HTMLElement, extra: FlowChatMountProps = {}) {
  const props = flowChatProps(extra)
  if (!island || !islandHost) {
    islandHost = document.createElement('div')
    islandHost.className = 'flyin-flow-chat'
    island = mountIsland(islandHost, props)
    island?.ready?.catch(error => {
      console.warn('[flyin] Flow chat did not start in the drawer', error)
      onFailed?.()
    })
  } else {
    island.update?.(props)
  }
  if (islandHost) container.appendChild(islandHost)
}

export function parkFlowIsland() {
  if (!island || !islandHost || !park) return
  park.appendChild(islandHost)
}

export function unmountFlowIsland() {
  island?.unmount?.()
  island = null
  islandHost?.remove()
  islandHost = null
}

export function flowIslandMounted(): boolean {
  return island !== null
}
