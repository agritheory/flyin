import { afterEach, describe, expect, it } from 'vitest'
import { flyinDeskOptions } from '../test-utils/flyin-desk-options'
import { resetFlyinState } from '../test-utils'
import { useFlyin } from '../../src/composables/useFlyin'
import {
  FLOW_SLOT_ID,
  attemptFlowRegistration,
  flowEmbedAvailable,
  registerFlowLauncherSlot,
  resetFlowIntegrationState,
  selectFlowRegistration,
} from '../../src/desk/flow'
import { resetFlowEmbedState } from '../../src/desk/flow-embed'

afterEach(() => {
  resetFlowEmbedState()
  resetFlowIntegrationState()
  resetFlyinState()
  flyinDeskOptions.flow = 'launcher'
  delete window.flow
  delete window.frappe
})

describe('selectFlowRegistration', () => {
  it('skips Flow when the build host turns it off', () => {
    expect(
      selectFlowRegistration({ configured: false, embedAvailable: true, bootReady: true }),
    ).toBe('skip')
  })

  it('waits to embed until boot can confirm the island', () => {
    expect(
      selectFlowRegistration({ configured: 'embed', embedAvailable: false, bootReady: false }),
    ).toBe('wait')
  })

  it('falls back to the launcher when the island is not on the site', () => {
    expect(
      selectFlowRegistration({ configured: 'embed', embedAvailable: false, bootReady: true }),
    ).toBe('launcher')
  })

  it('embeds when the island and mount_island are both present', () => {
    expect(
      selectFlowRegistration({ configured: 'embed', embedAvailable: true, bootReady: true }),
    ).toBe('embed')
  })
})

describe('flowEmbedAvailable', () => {
  it('requires mount_island and the chat island name', () => {
    window.frappe = {
      ui: { mount_island: () => ({}) },
      boot: { ui_islands: ['frappe.flow.chat'] },
    }
    expect(flowEmbedAvailable()).toBe(true)

    window.frappe = { ui: {}, boot: { ui_islands: ['frappe.flow.chat'] } }
    expect(flowEmbedAvailable()).toBe(false)
  })
})

describe('registerFlowLauncherSlot', () => {
  it('registers a launcher only when Flow is offered', () => {
    const open = vi.fn()
    window.flow = { open, toggle: vi.fn() }
    window.frappe = { flow: { can_offer: () => false } }

    expect(registerFlowLauncherSlot()).toBe(false)
    expect(useFlyin().getSlot(FLOW_SLOT_ID)).toBeUndefined()

    window.frappe = { flow: { can_offer: () => true } }
    expect(registerFlowLauncherSlot()).toBe(true)

    const slot = useFlyin().getSlot(FLOW_SLOT_ID)
    expect(slot?.launch).toEqual(expect.any(Function))
    expect(slot?.sidebar).toBe(false)

    useFlyin().open(FLOW_SLOT_ID)
    expect(open).toHaveBeenCalledOnce()
    expect(useFlyin().isOpen.value).toBe(false)
  })

  it('does nothing when flow is disabled', () => {
    flyinDeskOptions.flow = false
    window.flow = { open: vi.fn(), toggle: vi.fn() }
    window.frappe = { flow: { can_offer: () => true } }

    expect(attemptFlowRegistration()).toBe('skip')
    expect(useFlyin().getSlot(FLOW_SLOT_ID)).toBeUndefined()
  })
})
