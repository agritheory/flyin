import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_TOGGLE_SHORTCUT, shortcutHintParts } from '../../src/desk/keyboard-shortcuts'
import {
  DEFAULT_FLYIN_NAVBAR_ICON,
  FLYIN_SHORTCUT_LABEL,
  flyinNavbarNeedsRender,
  getAggregateBadgeCount,
  renderNavbarBadges,
  resolveNavbarTriggerDisplay,
} from '../../src/plugin'
import type { FlyinSlotConfig } from '../../src/types'

function makeSlots(entries: Array<[string, Partial<FlyinSlotConfig>]>) {
  const slots = new Map<string, FlyinSlotConfig>()
  for (const [id, config] of entries) {
    slots.set(id, {
      title: config.title || id,
      icon: config.icon,
      component: config.launch ? config.component : config.component || {},
      launch: config.launch,
      sidebar: config.sidebar,
      badgeCount: config.badgeCount,
    } as FlyinSlotConfig)
  }
  return slots
}

describe('resolveNavbarTriggerDisplay', () => {
  it('uses the flyin icon when multiple slots are registered', () => {
    const slots = makeSlots([
      ['a', { title: 'A', icon: 'wizard-hat' }],
      ['b', { title: 'B', icon: 'approvals' }],
    ])

    expect(resolveNavbarTriggerDisplay(slots)).toEqual({
      icon: DEFAULT_FLYIN_NAVBAR_ICON,
      title: 'Flyin',
    })
  })

  it('uses the slot icon for a single registered slot', () => {
    const slots = makeSlots([['wizard', { title: 'Wizard', icon: 'wizard-hat' }]])

    expect(resolveNavbarTriggerDisplay(slots)).toEqual({
      icon: 'wizard-hat',
      title: 'Wizard',
    })
  })

  it('falls back to the flyin icon when a single slot has no icon', () => {
    const slots = makeSlots([['panel', { title: 'Panel' }]])

    expect(resolveNavbarTriggerDisplay(slots)).toEqual({
      icon: DEFAULT_FLYIN_NAVBAR_ICON,
      title: 'Panel',
    })
  })

  it('respects build-host navbar overrides', () => {
    const slots = makeSlots([
      ['a', { title: 'A', icon: 'wizard-hat' }],
      ['b', { title: 'B', icon: 'approvals' }],
    ])

    expect(
      resolveNavbarTriggerDisplay(slots, {
        navbarIcon: 'messages',
        navbarTitle: 'Tools',
      }),
    ).toEqual({
      icon: 'messages',
      title: 'Tools',
    })
  })
})

const SIDEBAR_HTML = `
  <div class="body-sidebar">
    <div class="standard-items-band">
      <div class="sidebar-notification"></div>
    </div>
  </div>
`

const DOCK_HTML = `
  <div class="dock">
    <div class="dock-utilities">
      <button class="dock-item sidebar-notification" type="button"></button>
    </div>
  </div>
`

function installNonMacDesk() {
  window.frappe = {}
  Reflect.set(window.frappe, 'utils', { is_mac: () => false })
}

describe('navbar trigger tooltip', () => {
  afterEach(() => {
    document.body.innerHTML = SIDEBAR_HTML
    renderNavbarBadges({ getSlots: () => new Map() } as never, {
      toggleShortcut: '',
      navbarTitle: '',
      navbarIcon: '',
    })
    document.body.innerHTML = ''
    document.body.classList.remove('dock-pinned', 'dock-active')
    Reflect.deleteProperty(window, '__')
    delete window.frappe
  })

  it('uses the default toggle chord instead of the old period shortcut', () => {
    Reflect.deleteProperty(window, '__')
    expect(FLYIN_SHORTCUT_LABEL).toBe('Ctrl+I')
    expect(FLYIN_SHORTCUT_LABEL).toBe(
      shortcutHintParts(DEFAULT_TOGGLE_SHORTCUT, { mac: false }).join('+'),
    )
  })

  it('builds the tooltip from the slot title and the configured shortcut', () => {
    installNonMacDesk()
    Reflect.set(window, '__', (message: string) => (message === 'AutoReader' ? 'Lecteur' : message))
    document.body.innerHTML = SIDEBAR_HTML
    const slots = makeSlots([['autoreader', { title: 'AutoReader', icon: 'autoreader' }]])

    renderNavbarBadges(
      { getSlots: () => slots, toggleDrawer: () => {} } as never,
      { toggleShortcut: 'ctrl+alt+k' },
    )

    expect(document.querySelector('.flyin-trigger')?.getAttribute('title')).toBe('Lecteur (Ctrl+Alt+K)')
  })

  it('keeps a configured shortcut when navbar badges render again without one', () => {
    installNonMacDesk()
    document.body.innerHTML = SIDEBAR_HTML
    const slots = makeSlots([['wizard', { title: 'Wizard', icon: 'wizard-hat' }]])
    const flyin = { getSlots: () => slots, toggleDrawer: () => {} } as never

    renderNavbarBadges(flyin, { toggleShortcut: 'ctrl+shift+x', navbarTitle: 'Shipping' })
    renderNavbarBadges(flyin)

    expect(document.querySelector('.flyin-trigger')?.getAttribute('title')).toBe(
      'Shipping (Ctrl+Shift+X)',
    )
  })

  it('inserts the trigger before the sidebar notification control', () => {
    document.body.innerHTML = SIDEBAR_HTML
    const slots = makeSlots([['inbox', { title: 'Inbox', icon: 'mail-warning' }]])

    renderNavbarBadges({ getSlots: () => slots, toggleDrawer: () => {} } as never)

    const band = document.querySelector('.standard-items-band')
    const children = Array.from(band?.children ?? [])
    expect(children.map(child => child.getAttribute('data-flyin-root') ?? child.className)).toEqual([
      'true',
      'sidebar-notification',
    ])
  })

  it('mounts on the dock when a pinned dock owns the utility controls', () => {
    document.body.classList.add('dock-pinned', 'dock-active')
    document.body.innerHTML = `${SIDEBAR_HTML}${DOCK_HTML}`
    const slots = makeSlots([['inbox', { title: 'Inbox', icon: 'mail-warning' }]])

    renderNavbarBadges({ getSlots: () => slots, toggleDrawer: () => {} } as never)

    expect(document.querySelector('.standard-items-band [data-flyin-root]')).toBeNull()
    const utilities = document.querySelector('.dock-utilities')
    const children = Array.from(utilities?.children ?? [])
    expect(children[0]?.classList.contains('flyin-trigger')).toBe(true)
    expect(children[1]?.classList.contains('sidebar-notification')).toBe(true)
  })

  it('places one icon per slot after Flow in the sidebar', () => {
    document.body.innerHTML = `
      <div class="standard-items-band">
        <div class="sidebar-flow"></div>
        <div class="sidebar-notification"></div>
      </div>
    `
    const slots = makeSlots([
      ['approvals', { title: 'Approvals', icon: 'approvals', badgeCount: 2 }],
      ['inbox', { title: 'Inbox', icon: 'mail-warning', badgeCount: 0 }],
      ['flow', { title: 'Flow', icon: 'flow', launch: () => {}, sidebar: false }],
    ])
    const toggled: string[] = []

    renderNavbarBadges({
      getSlots: () => slots,
      getSlot: (id: string) => slots.get(id),
      toggle: (id: string) => toggled.push(id),
      toggleDrawer: () => {},
      isOpen: { value: true },
      activeSlot: { value: 'approvals' },
    } as never)

    const band = document.querySelector('.standard-items-band')
    const ids = Array.from(band?.children ?? []).map(
      child => child.getAttribute('data-flyin-slot') ?? child.className,
    )
    expect(ids).toEqual(['sidebar-flow', 'approvals', 'inbox', 'sidebar-notification'])
    expect(document.querySelectorAll('[data-flyin-root]')).toHaveLength(2)

    const approvals = document.querySelector('[data-flyin-slot="approvals"] .flyin-trigger')
    expect(approvals?.getAttribute('aria-pressed')).toBe('true')
    expect(approvals?.querySelector('.badge')?.textContent).toBe('2')
    expect(document.querySelector('[data-flyin-slot="inbox"] .badge')?.getAttribute('style')).toContain(
      'display: none',
    )

    approvals?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(toggled).toEqual(['approvals'])
  })

  it('waits for the standard rows instead of claiming the top of an empty band', () => {
    document.body.innerHTML = `<div class="standard-items-band"></div>`
    const slots = makeSlots([['approvals', { title: 'Pending Approvals', icon: 'approvals' }]])
    const flyin = { getSlots: () => slots, toggleDrawer: () => {} } as never

    expect(renderNavbarBadges(flyin)).toBe(false)
    expect(document.querySelector('[data-flyin-root]')).toBeNull()
    expect(flyinNavbarNeedsRender(flyin)).toBe(false)
  })

  it('moves an early trigger to sit after Flow once the standard rows exist', () => {
    document.body.innerHTML = `
      <div class="standard-items-band">
        <div class="sidebar-item-container" data-flyin-root="true" data-flyin-slot="approvals"></div>
        <div class="navbar-modal-search-mobile"></div>
        <div class="sidebar-notification"></div>
        <div class="sidebar-flow"></div>
      </div>
    `
    const slots = makeSlots([['approvals', { title: 'Pending Approvals', icon: 'approvals', badgeCount: 3 }]])
    const flyin = {
      getSlots: () => slots,
      getSlot: (id: string) => slots.get(id),
      toggleDrawer: () => {},
      isOpen: { value: false },
      activeSlot: { value: null },
    } as never

    expect(flyinNavbarNeedsRender(flyin)).toBe(true)
    renderNavbarBadges(flyin)

    const ids = Array.from(document.querySelector('.standard-items-band')?.children ?? []).map(
      child => child.getAttribute('data-flyin-slot') ?? child.className,
    )
    expect(ids).toEqual([
      'navbar-modal-search-mobile',
      'sidebar-notification',
      'sidebar-flow',
      'approvals',
    ])
  })

  it('places slot icons after the Flow dock tile', () => {
    document.body.classList.add('dock-pinned', 'dock-active')
    document.body.innerHTML = `
      <div class="standard-items-band"><div class="sidebar-flow"></div></div>
      <div class="dock-utilities">
        <button class="dock-item" type="button" aria-label="Flow"></button>
        <button class="dock-item sidebar-notification" type="button"></button>
      </div>
    `
    const slots = makeSlots([['approvals', { title: 'Approvals', icon: 'approvals' }]])

    renderNavbarBadges({
      getSlots: () => slots,
      getSlot: (id: string) => slots.get(id),
      toggle: () => {},
      toggleDrawer: () => {},
    } as never)

    const utilities = document.querySelector('.dock-utilities')
    const labels = Array.from(utilities?.children ?? []).map(
      child => child.getAttribute('data-flyin-slot') ?? child.getAttribute('aria-label'),
    )
    expect(labels).toEqual(['Flow', 'approvals', null])
    expect(document.querySelector('.standard-items-band [data-flyin-root]')).toBeNull()
  })

  it('drops icons for slots that are no longer registered', () => {
    document.body.innerHTML = `
      <div class="standard-items-band">
        <div class="sidebar-flow"></div>
      </div>
    `
    const both = makeSlots([
      ['approvals', { title: 'Approvals', icon: 'approvals' }],
      ['inbox', { title: 'Inbox', icon: 'mail-warning' }],
    ])
    const flyin = {
      getSlots: () => both,
      getSlot: (id: string) => both.get(id),
      toggle: () => {},
      toggleDrawer: () => {},
    }
    renderNavbarBadges(flyin as never)

    const inboxOnly = makeSlots([['inbox', { title: 'Inbox', icon: 'mail-warning' }]])
    renderNavbarBadges({
      ...flyin,
      getSlots: () => inboxOnly,
      getSlot: (id: string) => inboxOnly.get(id),
    } as never)

    expect(document.querySelector('[data-flyin-slot="approvals"]')).toBeNull()
    expect(document.querySelector('[data-flyin-slot="inbox"]')).not.toBeNull()
  })
})

describe('getAggregateBadgeCount', () => {
  it('sums badge counts across slots', () => {
    const slots = makeSlots([
      ['a', { badgeCount: 2 }],
      ['b', { badgeCount: 5 }],
      ['c', { badgeCount: 0 }],
    ])

    expect(
      getAggregateBadgeCount({
        getSlots: () => slots,
      } as never),
    ).toBe(7)
  })
})
