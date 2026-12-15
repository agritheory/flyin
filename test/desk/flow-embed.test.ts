import { afterEach, describe, expect, it } from 'vitest'
import { flyinDeskOptions } from '../test-utils/flyin-desk-options'
import { resetFlyinState } from '../test-utils'
import { useFlyin } from '../../src/composables/useFlyin'
import {
  FLOW_SLOT_ID,
  attemptFlowRegistration,
  resetFlowIntegrationState,
} from '../../src/desk/flow'
import {
  bindFlowTakeover,
  releaseFlowTakeover,
  resetFlowEmbedState,
  setupFlowEmbed,
} from '../../src/desk/flow-embed'
import { flowIslandMounted, unmountFlowIsland } from '../../src/desk/flow-island'

afterEach(() => {
  resetFlowEmbedState()
  resetFlowIntegrationState()
  unmountFlowIsland()
  resetFlyinState()
  flyinDeskOptions.flow = 'launcher'
  document.documentElement.removeAttribute('data-flow-docked')
  document.body.innerHTML = ''
  localStorage.removeItem('flow_launcher')
  delete window.flow
  delete window.frappe
})

describe('Flow embed takeover', () => {
  it('routes window.flow and data-flow-toggle into the drawer', () => {
    const realToggle = vi.fn(() => {
      document.documentElement.removeAttribute('data-flow-docked')
      localStorage.setItem('flow_launcher', JSON.stringify({ open: false }))
    })
    window.flow = { toggle: realToggle, open: vi.fn() }
    document.documentElement.setAttribute('data-flow-docked', '')

    expect(setupFlowEmbed()).toBe(true)

    const slot = useFlyin().getSlot(FLOW_SLOT_ID)
    expect(slot?.component).toBeTruthy()
    expect(slot?.launch).toBeUndefined()
    expect(slot?.sidebar).toBe(false)
    expect(realToggle).toHaveBeenCalledOnce()
    expect(useFlyin().isOpen.value).toBe(false)

    window.flow?.toggle?.()
    expect(useFlyin().isOpen.value).toBe(true)
    expect(useFlyin().activeSlot.value).toBe(FLOW_SLOT_ID)

    useFlyin().close()
    window.flow?.open?.({ session: 'abc' })
    expect(useFlyin().activeSlot.value).toBe(FLOW_SLOT_ID)
    expect(useFlyin().getSlotContext(FLOW_SLOT_ID)).toMatchObject({
      path: '/s/abc',
      asked: 'abc',
    })
    expect(localStorage.getItem('flow_launcher')).toContain('/s/abc')

    useFlyin().close()
    const button = document.createElement('button')
    button.setAttribute('data-flow-toggle', '')
    document.body.appendChild(button)
    const follow = vi.fn()
    const later = vi.fn()
    document.addEventListener('click', follow)
    document.addEventListener('click', later, true)
    button.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(useFlyin().activeSlot.value).toBe(FLOW_SLOT_ID)
    expect(follow).not.toHaveBeenCalled()
    expect(later).not.toHaveBeenCalled()
    document.removeEventListener('click', follow)
    document.removeEventListener('click', later, true)
  })

  it('closes an overlay Flow panel when the embed takes over', () => {
    const realToggle = vi.fn(() => {
      localStorage.setItem('flow_launcher', JSON.stringify({ open: false }))
    })
    window.flow = { toggle: realToggle, open: vi.fn() }
    localStorage.setItem('flow_launcher', JSON.stringify({ open: true, path: '/' }))

    expect(setupFlowEmbed()).toBe(true)
    expect(realToggle).toHaveBeenCalledOnce()
    expect(useFlyin().isOpen.value).toBe(false)
  })

  it('falls back to the launcher when embed was requested but the island is missing', () => {
    flyinDeskOptions.flow = 'embed'
    window.flow = { open: vi.fn(), toggle: vi.fn() }
    window.frappe = {
      flow: { can_offer: () => true },
      boot: { ui_islands: [] },
      ui: {},
    }

    expect(attemptFlowRegistration()).toBe('launcher')
    expect(useFlyin().getSlot(FLOW_SLOT_ID)?.launch).toEqual(expect.any(Function))
  })

  it('starts the embed slot when the island can be mounted', () => {
    flyinDeskOptions.flow = 'embed'
    window.flow = { open: vi.fn(), toggle: vi.fn() }
    window.frappe = {
      flow: { can_offer: () => true },
      boot: { ui_islands: ['frappe.flow.chat'] },
      ui: { mount_island: vi.fn(() => ({ update: vi.fn(), unmount: vi.fn(), ready: Promise.resolve() })) },
    }

    expect(attemptFlowRegistration()).toBe('embed')
    expect(useFlyin().getSlot(FLOW_SLOT_ID)?.component).toBeTruthy()
    expect(flowIslandMounted()).toBe(false)
  })

  it('restores Flow when the takeover is released', () => {
    const realToggle = vi.fn()
    window.flow = { toggle: realToggle, open: vi.fn() }
    bindFlowTakeover()
    releaseFlowTakeover()

    window.flow?.toggle?.()
    expect(realToggle).toHaveBeenCalledOnce()
  })
})
