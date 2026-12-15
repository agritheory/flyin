import { useFlyin } from '../composables/useFlyin'
import {
  renderNavbarBadges,
  flyinNavbarNeedsRender,
  type FlyinNavbarDeskOptions,
} from '../plugin'
import { flyinDeskOptions } from 'virtual:flyin-desk-options'
import {
  DEFAULT_TOGGLE_SHORTCUT,
  matchesShortcut,
  shortcutTargetKeepsRichText,
} from './keyboard-shortcuts'
import {
  rememberFlowToggle,
  revertFlowDockIfShortcutFlipped,
  setupFlowIntegration,
  startFlowDockTracking,
  withFlowDockSuspended,
} from './flow'
import { closeFlowPanelForEmbed } from './flow-embed'
import { translateFlyinText } from '../translate'

let navbarObserver: MutationObserver | null = null
let keyboardShortcutRegistered = false
let attachmentReserveObserver: MutationObserver | null = null
let attachmentResizeObserver: ResizeObserver | null = null
let observedAttachmentPreview: HTMLElement | null = null

function getNavbarDeskOptions(): FlyinNavbarDeskOptions {
  return {
    navbarIcon: flyinDeskOptions.navbarIcon,
    navbarTitle: flyinDeskOptions.navbarTitle,
    toggleShortcut: getToggleShortcut(),
  }
}

export function flyinDrawerShortcutDescription(): string {
  return translateFlyinText('Toggle flyin drawer')
}

export { getDeskNavbarNav } from '../plugin'

function getToggleShortcut(): string {
  return flyinDeskOptions.toggleShortcut?.trim() || DEFAULT_TOGGLE_SHORTCUT
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false

  const editable = target.closest('input, textarea, select, [contenteditable="true"]')
  return Boolean(editable)
}

function isFlyinToggleShortcut(event: KeyboardEvent): boolean {
  return matchesShortcut(event, getToggleShortcut())
}

function onToggleShortcutKeydown(event: KeyboardEvent) {
  if (!isFlyinToggleShortcut(event)) return
  // Rich text keeps the chord for italics. Other fields swallow it so Flow does not open either.
  if (shortcutTargetKeepsRichText(event)) return
  if (isEditableTarget(event.target)) {
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
    return
  }

  rememberFlowToggle()
  withFlowDockSuspended(() => {
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
    revertFlowDockIfShortcutFlipped()
    closeFlowPanelForEmbed()
    useFlyin().toggleDrawer()
  })
}

function registerFrappeToggleShortcut(toggleShortcut: string) {
  const frappe = window.frappe as {
    ui?: {
      keys?: {
        add_shortcut?: (config: Record<string, unknown>) => void
      }
    }
    ready?: (callback: () => void) => void
  } | undefined

  const register = () => {
    frappe?.ui?.keys?.add_shortcut?.({
      shortcut: toggleShortcut,
      action: () => {
        if (isEditableTarget(document.activeElement)) return
        useFlyin().toggleDrawer()
      },
      description: flyinDrawerShortcutDescription(),
      ignore_inputs: true,
    })
  }

  if (frappe?.ready) {
    frappe.ready(register)
  } else {
    register()
  }
}

export function setupKeyboardShortcut() {
  if (keyboardShortcutRegistered) return
  keyboardShortcutRegistered = true

  const toggleShortcut = getToggleShortcut()

  startFlowDockTracking()
  window.addEventListener('keydown', onToggleShortcutKeydown, { capture: true })

  registerFrappeToggleShortcut(toggleShortcut)
}

export function scheduleNavbarBadges() {
  const flyin = useFlyin()

  const render = async () => {
    const deskOptions = getNavbarDeskOptions()
    const rendered = renderNavbarBadges(flyin, deskOptions)
    if (rendered) {
      await flyin.refreshAllBadges()
    }
  }

  const frappe = window.frappe as {
    ready?: (callback: () => void) => void
    router?: { on?: (event: string, callback: () => void) => void }
  } | undefined

  if (frappe?.ready) {
    frappe.ready(render)
  } else if (document.readyState === 'complete') {
    render()
  } else {
    window.addEventListener('load', () => render(), { once: true })
  }

  // Desk scripts can load after the sidebar is first painted.
  for (const delay of [250, 1000]) {
    window.setTimeout(render, delay)
  }

  frappe?.router?.on?.('change', () => {
    window.setTimeout(render, 0)
  })

  if (!navbarObserver) {
    navbarObserver = new MutationObserver(() => {
      if (flyinNavbarNeedsRender(flyin)) {
        render()
      }
    })

    navbarObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    })
  }
}

function visibleAttachmentPreview(): HTMLElement | null {
  const preview = document.querySelector('.attachment-preview:not(.hidden)')
  return preview instanceof HTMLElement ? preview : null
}

function attachmentReserveWidth(preview: HTMLElement): number {
  const rectWidth = preview.getBoundingClientRect().width
  if (rectWidth > 0) return rectWidth

  const declared = preview.style.width
  if (declared.endsWith('px')) {
    const parsed = Number.parseFloat(declared)
    if (!Number.isNaN(parsed)) return parsed
  }

  return 0
}

function applyAttachmentReserve(width: number) {
  document.documentElement.style.setProperty('--flyin-attachment-reserve', `${Math.round(width)}px`)
}

function watchAttachmentPreview(preview: HTMLElement | null) {
  if (preview === observedAttachmentPreview) return
  observedAttachmentPreview = preview
  if (typeof ResizeObserver === 'undefined') return

  if (!attachmentResizeObserver) {
    attachmentResizeObserver = new ResizeObserver(() => {
      const current = visibleAttachmentPreview()
      applyAttachmentReserve(current ? attachmentReserveWidth(current) : 0)
    })
  }

  attachmentResizeObserver.disconnect()
  if (preview) attachmentResizeObserver.observe(preview)
}

/** Keep the overlay drawer to the left of Frappe's form attachment preview. */
export function syncAttachmentPreviewReserve() {
  const preview = visibleAttachmentPreview()
  applyAttachmentReserve(preview ? attachmentReserveWidth(preview) : 0)
  watchAttachmentPreview(preview)
}

export function setupAttachmentPreviewReserve() {
  syncAttachmentPreviewReserve()

  if (!attachmentReserveObserver) {
    attachmentReserveObserver = new MutationObserver(() => {
      syncAttachmentPreviewReserve()
    })
    attachmentReserveObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    })
    window.addEventListener('resize', syncAttachmentPreviewReserve)
  }
}

export function setupFlyinDeepLinks() {
  const flyin = useFlyin()

  const consumeFlyinDeepLink = () => {
    const routeOptions = (window.frappe?.route_options || {}) as Record<string, string>
    const slotId = routeOptions.flyin
    if (!slotId || !flyin.getSlot(slotId)) return

    const openProps: Record<string, unknown> = {}
    if (routeOptions.approval_todo) {
      openProps.approvalTodo = routeOptions.approval_todo
    }

    window.setTimeout(() => {
      flyin.open(slotId, openProps)
    }, 0)

    delete routeOptions.flyin
    delete routeOptions.approval_todo

    const url = new URL(window.location.href)
    let changed = false
    for (const key of ['flyin', 'approval_todo']) {
      if (!url.searchParams.has(key)) continue
      url.searchParams.delete(key)
      changed = true
    }
    if (changed) {
      window.history.replaceState({}, '', url.toString())
    }
  }

  const frappe = window.frappe as {
    ready?: (callback: () => void) => void
    router?: { on?: (event: string, callback: () => void) => void }
  } | undefined

  if (frappe?.ready) {
    frappe.ready(() => {
      window.setTimeout(consumeFlyinDeepLink, 0)
    })
  }

  frappe?.router?.on?.('change', () => {
    window.setTimeout(consumeFlyinDeepLink, 150)
  })
}

export function setupDeskIntegrations() {
  setupKeyboardShortcut()
  setupFlowIntegration()
  scheduleNavbarBadges()
  setupAttachmentPreviewReserve()
  setupFlyinDeepLinks()
}
