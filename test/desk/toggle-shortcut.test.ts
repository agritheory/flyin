import { afterEach, describe, expect, it } from 'vitest'
import { flyinDeskOptions } from '../test-utils/flyin-desk-options'
import { registerTestSlot, resetFlyinState } from '../test-utils'
import { setupKeyboardShortcut } from '../../src/desk/integrations'
import { resetFlowEmbedState } from '../../src/desk/flow-embed'
import { resetFlowIntegrationState } from '../../src/desk/flow'

let simulateFlowWins = false

window.addEventListener(
  'keydown',
  event => {
    if (!simulateFlowWins) return
    if (event.key === 'i' && event.ctrlKey) {
      document.documentElement.setAttribute('data-flow-docked', '')
    }
  },
  true,
)

afterEach(() => {
  simulateFlowWins = false
  resetFlowEmbedState()
  resetFlowIntegrationState()
  resetFlyinState()
  flyinDeskOptions.toggleShortcut = 'ctrl+shift+x'
  flyinDeskOptions.flow = 'launcher'
  document.documentElement.removeAttribute('data-flow-docked')
  document.body.innerHTML = ''
  delete window.flow
  delete window.frappe
})

describe('Ctrl+I drawer shortcut', () => {
  it('toggles the drawer and keeps later listeners from seeing the chord', () => {
    flyinDeskOptions.toggleShortcut = 'ctrl+i'
    const flyin = registerTestSlot('inbox')
    const toggle = vi.fn()
    window.flow = { toggle, open: vi.fn() }
    setupKeyboardShortcut()

    const later = vi.fn()
    window.addEventListener('keydown', later, true)
    const event = new KeyboardEvent('keydown', {
      key: 'i',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })
    window.dispatchEvent(event)

    expect(flyin.isOpen.value).toBe(true)
    expect(event.defaultPrevented).toBe(true)
    expect(later).not.toHaveBeenCalled()
    expect(toggle).not.toHaveBeenCalled()
    window.removeEventListener('keydown', later, true)
  })

  it('closes Flow again when Flow handled the chord first', () => {
    flyinDeskOptions.toggleShortcut = 'ctrl+i'
    const flyin = registerTestSlot('inbox')
    const toggle = vi.fn(() => {
      document.documentElement.removeAttribute('data-flow-docked')
    })
    window.flow = { toggle, open: vi.fn() }
    setupKeyboardShortcut()
    simulateFlowWins = true

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'i', ctrlKey: true, bubbles: true, cancelable: true }),
    )

    expect(toggle).toHaveBeenCalledOnce()
    expect(document.documentElement.hasAttribute('data-flow-docked')).toBe(false)
    expect(flyin.isOpen.value).toBe(true)
  })

  it('leaves the chord to page rich text', () => {
    flyinDeskOptions.toggleShortcut = 'ctrl+i'
    const flyin = registerTestSlot('inbox')
    setupKeyboardShortcut()

    const editor = document.createElement('div')
    editor.setAttribute('contenteditable', 'true')
    document.body.appendChild(editor)
    const event = new KeyboardEvent('keydown', {
      key: 'i',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })
    editor.dispatchEvent(event)

    expect(flyin.isOpen.value).toBe(false)
    expect(event.defaultPrevented).toBe(false)
  })
})
