import type { App } from 'vue'
import type { FlyinPluginOptions, FlyinSlotConfig } from './types'
import { useFlyin } from './composables/useFlyin'
import Flyout from './components/Flyout.vue'
import {
  DEFAULT_TOGGLE_SHORTCUT,
  formatShortcutForDisplay,
} from './desk/keyboard-shortcuts'
import { translateFlyinText } from './translate'

export const FLYIN_NAVBAR_ROOT_ATTR = 'data-flyin-root'
export const DEFAULT_FLYIN_NAVBAR_ICON = 'flyin'
/** English label for the default chord. Navbar tooltips use `formatShortcutForDisplay` instead. */
export const FLYIN_SHORTCUT_LABEL = 'Ctrl+I'

export interface FlyinNavbarDeskOptions {
  navbarIcon?: string
  navbarTitle?: string
  toggleShortcut?: string
}

const navbarDeskOptions: FlyinNavbarDeskOptions = {}

function applyNavbarDeskOptions(deskOptions: FlyinNavbarDeskOptions = {}): FlyinNavbarDeskOptions {
  if (deskOptions.navbarIcon !== undefined) navbarDeskOptions.navbarIcon = deskOptions.navbarIcon
  if (deskOptions.navbarTitle !== undefined) navbarDeskOptions.navbarTitle = deskOptions.navbarTitle
  if (deskOptions.toggleShortcut !== undefined) {
    navbarDeskOptions.toggleShortcut = deskOptions.toggleShortcut
  }
  return navbarDeskOptions
}

function navbarTriggerTooltip(title: string, deskOptions: FlyinNavbarDeskOptions): string {
  const shortcut = deskOptions.toggleShortcut?.trim() || DEFAULT_TOGGLE_SHORTCUT
  return `${translateFlyinText(title)} (${formatShortcutForDisplay(shortcut)})`
}

const icons: Record<string, string> = {
  flyin:
    '<svg class="icon icon-sm" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M15 3v18"/></svg>',
  autoreader:
    '<svg class="icon icon-sm" width="18" height="18" aria-hidden="true"><use href="#icon-autoreader"></use></svg>',
  approvals:
    '<svg class="icon icon-sm" width="18" height="18" aria-hidden="true"><use href="#icon-approvals"></use></svg>',
  communications:
    '<svg class="icon icon-sm" width="18" height="18" aria-hidden="true"><use href="#icon-communications"></use></svg>',
  flow: '<svg class="icon icon-sm" width="18" height="18" aria-hidden="true"><use href="#icon-flow"></use></svg>',
  'alert-triangle':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  'mail-warning':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>',
  'check-circle':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  'file-text':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
  clipboard:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg>',
  'message-circle':
    '<svg class="icon icon-sm" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
  messages:
    '<svg class="icon icon-sm" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>',
  'shopping-cart':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
  search:
    '<svg class="icon icon-sm" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  shipping:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="1" y="3" width="15" height="13" rx="1"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
  wizard:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 19.5c0-1 4.2-1.8 9.5-1.8s9.5.8 9.5 1.8"/><path d="M12 4.5c-4 .8-6.5 7-7 15"/><path d="M12 4.5c3.5 1 6 6.5 7 15"/><path d="M16.5 8.5c1.5-.8 3-.5 4 1"/></svg>',
  manufacturing:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 19.5c0-1 4.2-1.8 9.5-1.8s9.5.8 9.5 1.8"/><path d="M12 4.5c-4 .8-6.5 7-7 15"/><path d="M12 4.5c3.5 1 6 6.5 7 15"/><path d="M16.5 8.5c1.5-.8 3-.5 4 1"/></svg>',
  'wizard-hat':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 16.3C8 11 9.2 6.6 11.8 3.9"/><path d="M11.8 3.9c1.9-1.9 4.7-1 4.8 1.3 0 1-.7 1.8-1.8 1.9"/><path d="M14.6 7c.5 3.2 1 6.3 1.9 9.3"/><path d="M3 18.2c0 1.2 4 2.1 9 2.1s9-.9 9-2.1-4-2.1-9-2.1-9 .9-9 2.1z"/></svg>',
  'wizard-cauldron':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11c0 5.2 3.1 8.5 7 8.5s7-3.3 7-8.5"/><path d="M4 10.5c0-1.5 3.6-2.5 8-2.5s8 1 8 2.5S16.4 13 12 13 4 12 4 10.5z"/><path d="M10.8 8v-1.3h2.4V8"/><path d="M8.4 19.2 7 21.4"/><path d="M15.6 19.2 17 21.4"/><circle cx="8.6" cy="4.6" r="1"/><circle cx="12" cy="3.2" r="1.3"/><circle cx="15.4" cy="4.6" r="1"/></svg>',
  'wizard-staff':
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21C7 15 9.4 11.7 11.4 9.4"/><path d="M11.4 9.4c-1.3-1.8-.2-4.5 2.4-4.9 2.5-.4 4.3 1.8 3.6 4.1-.6 1.8-2.9 2.4-4.2 1.1-1-1-.6-2.6.8-2.9 1-.2 1.7.7 1.5 1.6"/><path d="M14.2 1.6v1.7"/><path d="M19.6 3.4l-1.2 1.2"/><path d="M21.4 8.6l-1.7.4"/><path d="M9.5 2.6l1 1.3"/><path d="M6.6 6.9l1.6.6"/></svg>',
}

export function resolveNavbarTriggerDisplay(
  slots: Map<string, FlyinSlotConfig>,
  deskOptions: FlyinNavbarDeskOptions = {},
): { icon?: string; title: string } {
  const slotList = Array.from(slots.values())
  const fallbackIcon = deskOptions.navbarIcon || DEFAULT_FLYIN_NAVBAR_ICON
  const fallbackTitle = deskOptions.navbarTitle || 'Flyin'

  if (slotList.length === 0) {
    return { icon: fallbackIcon, title: fallbackTitle }
  }

  if (slotList.length === 1) {
    const slot = slotList[0]
    return {
      icon: slot.icon || fallbackIcon,
      title: deskOptions.navbarTitle || slot.title,
    }
  }

  return {
    icon: fallbackIcon,
    title: fallbackTitle,
  }
}

export function getAggregateBadgeCount(flyin: ReturnType<typeof useFlyin>): number {
  let total = 0
  for (const config of flyin.getSlots().values()) {
    total += config.badgeCount ?? 0
  }
  return total
}

export function getDeskIconSvg(iconName: string): string {
  return icons[iconName] || ''
}

function getIconSvg(iconName: string): string {
  return getDeskIconSvg(iconName)
}

export type FlyinHostKind = 'sidebar' | 'dock'

export interface FlyinHost {
  parent: HTMLElement
  notification: Element | null
  kind: FlyinHostKind
  flowAnchor: Element | null
}

function cssEscape(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value)
  return value.replace(/"/g, '\\"')
}

export function sidebarSlotEntries(
  flyin: ReturnType<typeof useFlyin>,
): Array<[string, FlyinSlotConfig]> {
  return Array.from(flyin.getSlots().entries()).filter(
    ([, config]) => !config.launch && config.sidebar !== false,
  )
}

function hostFrom(selector: string, kind: FlyinHostKind): FlyinHost | null {
  const parent = document.querySelector(selector)
  if (!(parent instanceof HTMLElement)) return null
  const host: FlyinHost = {
    parent,
    notification: parent.querySelector(':scope > .sidebar-notification'),
    kind,
    flowAnchor: null,
  }
  host.flowAnchor = findFlowAnchor(host)
  return host
}

function searchAnchor(host: FlyinHost): Element | null {
  return host.parent.querySelector(':scope > .navbar-modal-search-mobile')
}

/** Search, Notification, or Flow. An empty band is not ready: appending then races Frappe's own rows. */
function standardBandReady(host: FlyinHost): boolean {
  return Boolean(host.flowAnchor || host.notification || searchAnchor(host))
}

function childImmediatelyAfter(anchor: Element, slotId: string): Element | undefined {
  const next = anchor.nextElementSibling
  return next?.getAttribute('data-flyin-slot') === slotId ? next : undefined
}

function slotsFollowAnchor(anchor: Element, slotIds: string[]): boolean {
  let cursor: Element = anchor
  for (const slotId of slotIds) {
    const next = childImmediatelyAfter(cursor, slotId)
    if (!next) return false
    cursor = next
  }
  return true
}

function aggregateSitsBefore(anchor: Element): boolean {
  const previous = anchor.previousElementSibling
  return Boolean(
    previous?.hasAttribute(FLYIN_NAVBAR_ROOT_ATTR) && !previous.hasAttribute('data-flyin-slot'),
  )
}

/** Flow's own sidebar row, or its dock tile. Frappe leaves the dock tile without a class. */
export function findFlowAnchor(host: FlyinHost): Element | null {
  if (host.kind === 'sidebar') {
    return host.parent.querySelector(':scope > .sidebar-flow')
  }

  const byLabel = host.parent.querySelector(':scope > [aria-label="Flow"]')
  if (byLabel) return byLabel

  const icon = host.parent.querySelector(':scope > .dock-item use[href="#icon-flow"]')
  return icon?.closest('.dock-item') ?? null
}

/** Sidebar standard-items band, or the dock tray when a pinned dock owns those controls. */
export function findFlyinHost(): FlyinHost | null {
  const dockOwnsUtilities =
    document.body.classList.contains('dock-pinned') &&
    document.body.classList.contains('dock-active')

  if (dockOwnsUtilities) {
    const dock = hostFrom('.dock-utilities', 'dock')
    if (dock) return dock
  }

  return hostFrom('.standard-items-band', 'sidebar') ?? hostFrom('.dock-utilities', 'dock')
}

export function getDeskNavbarNav(): HTMLElement | null {
  return findFlyinHost()?.parent ?? null
}

function flyinTriggerElement(item: Element): HTMLElement | null {
  if (item.classList.contains('flyin-trigger') && item instanceof HTMLElement) return item
  return item.querySelector<HTMLElement>('.flyin-trigger')
}

function ensureNavbarBadge(item: Element, count: number) {
  const trigger = flyinTriggerElement(item)
  if (!trigger) return

  let badge = trigger.querySelector('.badge') as HTMLElement | null
  if (!badge) {
    badge = document.createElement('span')
    badge.className = 'badge'
    trigger.appendChild(badge)
  }

  if (count > 0) {
    badge.textContent = String(count)
    badge.style.display = ''
  } else {
    badge.style.display = 'none'
  }
}

function syncNavbarTriggerIcon(
  item: Element,
  config: { title: string; icon?: string },
  deskOptions: FlyinNavbarDeskOptions,
) {
  const trigger = flyinTriggerElement(item)
  if (!trigger) return

  const tooltip = navbarTriggerTooltip(config.title, deskOptions)
  const label = translateFlyinText(config.title)
  trigger.title = tooltip
  trigger.setAttribute('aria-label', label)
  const labelEl = trigger.querySelector('.sidebar-item-label')
  if (labelEl) labelEl.textContent = label

  const iconHtml = config.icon ? getIconSvg(config.icon) : ''
  const iconEl = trigger.querySelector('svg, .icon')
  const iconSlot = trigger.querySelector('.sidebar-item-icon, .dock-item-icon')

  if (iconHtml) {
    if (iconEl) {
      iconEl.outerHTML = iconHtml
    } else if (iconSlot) {
      iconSlot.innerHTML = iconHtml
    } else {
      trigger.insertAdjacentHTML('afterbegin', iconHtml)
    }
  } else if (iconEl) {
    iconEl.remove()
  }
}

function attachNavbarTriggerHandlers(
  trigger: HTMLElement,
  flyin: ReturnType<typeof useFlyin>,
  slotId?: string,
) {
  const activate = () => {
    if (slotId) flyin.toggle(slotId)
    else flyin.toggleDrawer()
  }
  trigger.addEventListener('click', activate)
  trigger.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      activate()
    }
  })
}

function removeStaleSlotItems(parent: Element, keep: Set<string>) {
  for (const item of parent.querySelectorAll(':scope > [data-flyin-slot]')) {
    const id = item.getAttribute('data-flyin-slot')
    if (!id || !keep.has(id)) item.remove()
  }
}

function removeAggregateRoots(parent: Element) {
  for (const item of parent.querySelectorAll(`:scope > [${FLYIN_NAVBAR_ROOT_ATTR}]`)) {
    if (!item.hasAttribute('data-flyin-slot')) item.remove()
  }
}

function setTriggerPressed(item: Element, pressed: boolean) {
  const trigger = flyinTriggerElement(item)
  if (!trigger) return
  trigger.setAttribute('aria-pressed', pressed ? 'true' : 'false')
  trigger.classList.toggle('flyin-trigger--active', pressed)
}

function removeFlyinRootsOutside(parent: Element) {
  for (const stray of document.querySelectorAll(`[${FLYIN_NAVBAR_ROOT_ATTR}]`)) {
    if (!parent.contains(stray)) stray.remove()
  }
}

function createFlyinTrigger(
  kind: FlyinHostKind,
  display: { title: string; icon?: string },
  deskOptions: FlyinNavbarDeskOptions,
  flyin: ReturnType<typeof useFlyin>,
  slotId?: string,
): HTMLElement {
  const tooltip = navbarTriggerTooltip(display.title, deskOptions)
  const label = translateFlyinText(display.title)
  const iconHtml = display.icon ? getIconSvg(display.icon) : ''

  if (kind === 'dock') {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'dock-item flyin-trigger'
    button.setAttribute(FLYIN_NAVBAR_ROOT_ATTR, 'true')
    if (slotId) button.setAttribute('data-flyin-slot', slotId)
    button.title = tooltip
    button.setAttribute('aria-label', label)

    const icon = document.createElement('span')
    icon.className = 'dock-item-icon'
    icon.innerHTML = iconHtml

    const badge = document.createElement('span')
    badge.className = 'badge'
    badge.style.display = 'none'

    button.append(icon, badge)
    attachNavbarTriggerHandlers(button, flyin, slotId)
    return button
  }

  const item = document.createElement('div')
  item.className = 'sidebar-item-container'
  item.setAttribute(FLYIN_NAVBAR_ROOT_ATTR, 'true')
  if (slotId) item.setAttribute('data-flyin-slot', slotId)

  const row = document.createElement('div')
  row.className = 'standard-sidebar-item'

  const trigger = document.createElement('a')
  trigger.className = 'item-anchor flyin-trigger'
  trigger.setAttribute('role', 'button')
  trigger.tabIndex = 0
  trigger.title = tooltip
  trigger.setAttribute('aria-label', label)

  const icon = document.createElement('span')
  icon.className = 'sidebar-item-icon'
  icon.innerHTML = iconHtml

  const labelEl = document.createElement('span')
  labelEl.className = 'sidebar-item-label'
  labelEl.textContent = label

  const suffix = document.createElement('span')
  suffix.className = 'sidebar-item-suffix'
  const badge = document.createElement('span')
  badge.className = 'badge'
  badge.style.display = 'none'
  suffix.appendChild(badge)

  trigger.append(icon, labelEl, suffix)
  attachNavbarTriggerHandlers(trigger, flyin, slotId)
  row.appendChild(trigger)
  item.appendChild(row)
  return item
}

function slotItemPressed(flyin: ReturnType<typeof useFlyin>, slotId: string): boolean {
  return Boolean(flyin.isOpen?.value && flyin.activeSlot?.value === slotId)
}

export function syncNavbarRootBadge(
  flyin: ReturnType<typeof useFlyin>,
  deskOptions: FlyinNavbarDeskOptions = {},
) {
  const options = applyNavbarDeskOptions(deskOptions)
  const navbar = getDeskNavbarNav()
  if (!navbar) return

  const slotItems = navbar.querySelectorAll(':scope > [data-flyin-slot]')
  if (slotItems.length > 0) {
    for (const item of slotItems) {
      const slotId = item.getAttribute('data-flyin-slot')
      if (!slotId) continue
      const config = flyin.getSlot(slotId)
      if (!config) continue
      syncNavbarTriggerIcon(item, { title: config.title, icon: config.icon }, options)
      ensureNavbarBadge(item, config.badgeCount ?? 0)
      setTriggerPressed(item, slotItemPressed(flyin, slotId))
    }
    return
  }

  const item = navbar.querySelector(`:scope > [${FLYIN_NAVBAR_ROOT_ATTR}]`)
  if (!item) return

  syncNavbarTriggerIcon(item, resolveNavbarTriggerDisplay(flyin.getSlots(), options), options)
  ensureNavbarBadge(item, getAggregateBadgeCount(flyin))
  setTriggerPressed(item, Boolean(flyin.isOpen?.value))
}

function renderPerSlotIcons(
  host: FlyinHost,
  flyin: ReturnType<typeof useFlyin>,
  options: FlyinNavbarDeskOptions,
  entries: Array<[string, FlyinSlotConfig]>,
) {
  const anchor = host.flowAnchor
  if (!anchor) return

  removeAggregateRoots(host.parent)
  removeStaleSlotItems(host.parent, new Set(entries.map(([id]) => id)))

  let after: Element = anchor
  for (const [slotId, config] of entries) {
    let item = host.parent.querySelector(`:scope > [data-flyin-slot="${cssEscape(slotId)}"]`)
    const display = { title: config.title, icon: config.icon }
    if (!item) {
      item = createFlyinTrigger(host.kind, display, options, flyin, slotId)
    } else {
      syncNavbarTriggerIcon(item, display, options)
    }
    after.insertAdjacentElement('afterend', item)
    after = item
    ensureNavbarBadge(item, config.badgeCount ?? 0)
    setTriggerPressed(item, slotItemPressed(flyin, slotId))
  }
}

/** True when desk rebuilt the sidebar or dock and the flyin icons are missing. */
export function flyinNavbarNeedsRender(flyin: ReturnType<typeof useFlyin>): boolean {
  const host = findFlyinHost()
  if (!host) return false

  const entries = sidebarSlotEntries(flyin)
  const stray = host.parent.querySelector(`[${FLYIN_NAVBAR_ROOT_ATTR}]`)
  if (entries.length === 0) return Boolean(stray)
  if (!standardBandReady(host)) return Boolean(stray)

  if (host.flowAnchor) {
    return !slotsFollowAnchor(
      host.flowAnchor,
      entries.map(([slotId]) => slotId),
    )
  }

  if (host.notification) return !aggregateSitsBefore(host.notification)

  const search = searchAnchor(host)
  return !search || search.nextElementSibling?.hasAttribute(FLYIN_NAVBAR_ROOT_ATTR) !== true
}

export function renderNavbarBadges(
  flyin: ReturnType<typeof useFlyin>,
  deskOptions: FlyinNavbarDeskOptions = {},
) {
  const options = applyNavbarDeskOptions(deskOptions)
  const host = findFlyinHost()

  if (!host) {
    console.warn('[flyin] Desk sidebar or dock not found for badge rendering')
    return false
  }

  const entries = sidebarSlotEntries(flyin)
  removeFlyinRootsOutside(host.parent)

  if (!standardBandReady(host)) {
    removeStaleSlotItems(host.parent, new Set())
    removeAggregateRoots(host.parent)
    return false
  }

  if (entries.length === 0) {
    removeStaleSlotItems(host.parent, new Set())
    removeAggregateRoots(host.parent)
    return true
  }

  if (host.flowAnchor) {
    renderPerSlotIcons(host, flyin, options, entries)
    return true
  }

  removeStaleSlotItems(host.parent, new Set())

  const display = resolveNavbarTriggerDisplay(flyin.getSlots(), options)
  let item = host.parent.querySelector(`:scope > [${FLYIN_NAVBAR_ROOT_ATTR}]`)

  if (!item) {
    item = createFlyinTrigger(host.kind, display, options, flyin)
  } else {
    syncNavbarTriggerIcon(item, display, options)
  }

  if (host.notification) {
    host.parent.insertBefore(item, host.notification)
  } else {
    searchAnchor(host)?.insertAdjacentElement('afterend', item)
  }

  ensureNavbarBadge(item, getAggregateBadgeCount(flyin))
  setTriggerPressed(item, Boolean(flyin.isOpen?.value))

  return true
}

export function updateBadgeCount(
  slotId: string,
  count: number,
  flyin?: ReturnType<typeof useFlyin>,
  deskOptions: FlyinNavbarDeskOptions = {},
) {
  const slot = flyin?.getSlot(slotId)
  if (slot) {
    slot.badgeCount = count
  }

  if (flyin) {
    syncNavbarRootBadge(flyin, deskOptions)
    return
  }

  syncNavbarRootBadge(useFlyin(), deskOptions)
}

export const FlyinPlugin = {
  install(app: App, options: FlyinPluginOptions = {}) {
    const {
      teleportTo = 'body',
      drawerWidth = '380px',
      drawerMode = 'overlay',
      clickToDismiss = false,
      zIndex = { drawer: 1050 },
      renderNavbar = false,
    } = options

    if (zIndex.drawer) {
      document.documentElement.style.setProperty('--flyout-z-index', String(zIndex.drawer))
    }
    if (drawerWidth) {
      document.documentElement.style.setProperty('--flyout-width', drawerWidth)
    }

    app.component('Flyout', Flyout)

    const flyin = useFlyin()
    flyin.setClickToDismiss(clickToDismiss)

    app.provide('flyin', flyin)
    app.provide('flyinOptions', {
      teleportTo,
      drawerWidth,
      drawerMode,
      zIndex,
    })

    app.config.globalProperties.$flyin = flyin
    app.config.globalProperties.$updateFlyinBadge = (slotId: string, count: number) => {
      updateBadgeCount(slotId, count, flyin)
    }

    if (renderNavbar && typeof document !== 'undefined') {
      const render = () => renderNavbarBadges(flyin)
      if (document.readyState === 'complete') {
        render()
      } else {
        document.addEventListener('DOMContentLoaded', render)
      }
    }
  },
}

export const FlyoutPlugin = FlyinPlugin
