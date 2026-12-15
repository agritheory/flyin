import { useFlyin } from '../composables/useFlyin'
import { renderNavbarBadges } from '../plugin'
import type { FlyinFlowMode } from '../types'
import { flyinDeskOptions } from 'virtual:flyin-desk-options'

export const FLOW_SLOT_ID = 'flow'
export const FLOW_ISLAND = 'frappe.flow.chat'
export const FLOW_STORAGE_KEY = 'flow_launcher'

export type FlowRegistration = 'embed' | 'launcher' | 'skip' | 'wait'

interface FrappeFlowDesk {
  flow?: { can_offer?: () => boolean }
  ready?: (callback: () => void) => void
  router?: { on?: (event: string, callback: () => void) => void }
  boot?: { ui_islands?: unknown }
  ui?: { mount_island?: unknown }
}

function frappeDesk(): FrappeFlowDesk | undefined {
  return window.frappe as FrappeFlowDesk | undefined
}

export function configuredFlowMode(): FlyinFlowMode {
  return flyinDeskOptions.flow ?? 'launcher'
}

export function flowCanOffer(): boolean {
  return frappeDesk()?.flow?.can_offer?.() === true
}

export function flowBootReady(): boolean {
  return typeof frappeDesk()?.boot === 'object' && frappeDesk()?.boot !== null
}

export function flowEmbedAvailable(): boolean {
  const desk = frappeDesk()
  const islands = desk?.boot?.ui_islands
  return (
    typeof desk?.ui?.mount_island === 'function' &&
    Array.isArray(islands) &&
    islands.includes(FLOW_ISLAND)
  )
}

export function selectFlowRegistration(options: {
  configured: FlyinFlowMode
  embedAvailable: boolean
  bootReady: boolean
}): FlowRegistration {
  if (options.configured === false) return 'skip'
  if (options.configured === 'embed') {
    if (options.embedAvailable) return 'embed'
    if (options.bootReady) return 'launcher'
    return 'wait'
  }
  return 'launcher'
}

export function readFlowPath(): string {
  try {
    const raw = localStorage.getItem(FLOW_STORAGE_KEY)
    if (!raw) return '/'
    const parsed = JSON.parse(raw) as { path?: unknown }
    return typeof parsed.path === 'string' && parsed.path ? parsed.path : '/'
  } catch {
    return '/'
  }
}

export function writeFlowPath(path: string) {
  try {
    const raw = localStorage.getItem(FLOW_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    parsed.path = path
    localStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify(parsed))
  } catch {
    // Private mode can reject storage. The open chat still works for this page.
  }
}

let originalFlowToggle: (() => void) | undefined
let originalFlowOpen: ((options?: { session?: string }) => void) | undefined

export function rememberFlowToggle() {
  const toggle = window.flow?.toggle
  if (!toggle || originalFlowToggle) return
  originalFlowToggle = toggle.bind(window.flow)
  if (window.flow?.open) originalFlowOpen = window.flow.open.bind(window.flow)
}

export function revertFlowDock() {
  const toggle = originalFlowToggle ?? window.flow?.toggle
  toggle?.()
}

export function currentFlowDocked(): boolean {
  return document.documentElement.hasAttribute('data-flow-docked')
}

/** Flow's panel is open, docked or covering the page. */
export function flowPanelIsOpen(): boolean {
  if (currentFlowDocked()) return true
  try {
    const raw = localStorage.getItem(FLOW_STORAGE_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { open?: unknown }
    return parsed.open === true
  } catch {
    return false
  }
}

let flowDocked = false
let trackingDock = false
let suspendDockTracking = false

export function noteFlowDocked(value = currentFlowDocked()) {
  flowDocked = value
}

export function flowDockFlipped(): boolean {
  return currentFlowDocked() !== flowDocked
}

export function startFlowDockTracking() {
  if (trackingDock || typeof MutationObserver === 'undefined') return
  trackingDock = true
  noteFlowDocked()
  const observer = new MutationObserver(() => {
    if (!suspendDockTracking) noteFlowDocked()
  })
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-flow-docked'],
  })
}

export function withFlowDockSuspended<T>(fn: () => T): T {
  suspendDockTracking = true
  try {
    return fn()
  } finally {
    suspendDockTracking = false
    noteFlowDocked()
  }
}

/** Close Flow's panel if this keypress opened or closed it, then let flyin handle the chord. */
export function revertFlowDockIfShortcutFlipped() {
  if (!flowDockFlipped()) return
  revertFlowDock()
}

let flowRetryAttached = false

function attachFlowRetry(attempt: () => void) {
  if (flowRetryAttached) return
  flowRetryAttached = true
  const desk = frappeDesk()
  desk?.ready?.(attempt)
  desk?.router?.on?.('change', () => attempt())
}

let embedStarter: () => boolean = () => false

export function configureFlowEmbedStarter(starter: () => boolean) {
  embedStarter = starter
}

export function registerFlowLauncherSlot(): boolean {
  if (configuredFlowMode() === false) return false
  if (!flowCanOffer() || !window.flow) return false

  const flyin = useFlyin()
  const existing = flyin.getSlot(FLOW_SLOT_ID)
  if (existing?.launch) return true
  if (existing) flyin.unregister(FLOW_SLOT_ID)

  flyin.register(FLOW_SLOT_ID, {
    title: 'Flow',
    icon: 'flow',
    sidebar: false,
    launch: () => {
      const flow = window.flow
      if (!flow) return
      if (flow.open) flow.open()
      else flow.toggle?.()
    },
  })
  renderNavbarBadges(flyin)
  return true
}

export function attemptFlowRegistration(): FlowRegistration {
  if (configuredFlowMode() === false) return 'skip'
  if (!flowCanOffer()) return flowBootReady() ? 'skip' : 'wait'

  const decision = selectFlowRegistration({
    configured: configuredFlowMode(),
    embedAvailable: flowEmbedAvailable(),
    bootReady: flowBootReady(),
  })

  if (decision === 'embed') {
    embedStarter()
    return decision
  }
  if (decision === 'launcher') {
    registerFlowLauncherSlot()
  }
  return decision
}

export function resetFlowIntegrationState() {
  originalFlowToggle = undefined
  originalFlowOpen = undefined
  flowRetryAttached = false
  suspendDockTracking = false
  noteFlowDocked(false)
}

export function setupFlowIntegration() {
  const attempt = () => {
    attemptFlowRegistration()
  }
  attempt()
  attachFlowRetry(attempt)
}

export function restoreFlowApi() {
  const flow = window.flow
  if (!flow) return
  if (originalFlowToggle) flow.toggle = originalFlowToggle
  if (originalFlowOpen) flow.open = originalFlowOpen
}
