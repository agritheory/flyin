import { afterEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_TOGGLE_SHORTCUT,
  formatShortcutForDisplay,
  isMacPlatform,
  matchesShortcut,
  parseShortcut,
  shortcutHintParts,
  shortcutTargetKeepsRichText,
} from '../../src/desk/keyboard-shortcuts'

function keyEvent(partial: Partial<KeyboardEvent> & { key: string; code?: string }): KeyboardEvent {
  return {
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    code: '',
    ...partial,
  } as KeyboardEvent
}

describe('keyboard-shortcuts', () => {
  it('parses the default toggle shortcut', () => {
    expect(parseShortcut(DEFAULT_TOGGLE_SHORTCUT)).toEqual({
      alt: false,
      shift: false,
      ctrl: true,
      meta: false,
      key: 'i',
    })
  })

  it('matches the default chord on Ctrl and Cmd, not with Shift', () => {
    expect(matchesShortcut(keyEvent({ ctrlKey: true, key: 'i' }), DEFAULT_TOGGLE_SHORTCUT)).toBe(true)
    expect(matchesShortcut(keyEvent({ metaKey: true, key: 'i' }), DEFAULT_TOGGLE_SHORTCUT)).toBe(true)
    expect(matchesShortcut(keyEvent({ ctrlKey: true, key: 'I', code: 'KeyI' }), DEFAULT_TOGGLE_SHORTCUT)).toBe(
      true,
    )
    expect(
      matchesShortcut(keyEvent({ ctrlKey: true, shiftKey: true, key: 'i' }), DEFAULT_TOGGLE_SHORTCUT),
    ).toBe(false)
  })

  it('does not match Ctrl+J', () => {
    expect(matchesShortcut(keyEvent({ ctrlKey: true, key: 'j' }), DEFAULT_TOGGLE_SHORTCUT)).toBe(false)
  })

  it('matches ctrl+shift+x', () => {
    expect(
      matchesShortcut(
        keyEvent({ ctrlKey: true, shiftKey: true, key: 'x' }),
        'ctrl+shift+x',
      ),
    ).toBe(true)
    expect(
      matchesShortcut(
        keyEvent({ metaKey: true, shiftKey: true, key: 'x' }),
        'ctrl+shift+x',
      ),
    ).toBe(true)
    expect(
      matchesShortcut(
        keyEvent({ ctrlKey: true, key: 'x' }),
        'ctrl+shift+x',
      ),
    ).toBe(false)
  })

  it('builds hint labels for UI copy', () => {
    expect(shortcutHintParts('ctrl+shift+x', { mac: false })).toEqual(['Ctrl', 'Shift', 'X'])
  })

  it('uses Mac symbols when asked', () => {
    expect(shortcutHintParts('ctrl+shift+alt+x', { mac: true })).toEqual(['⌘', '⌥', '⇧', 'X'])
    expect(formatShortcutForDisplay('ctrl+shift+x', { mac: true })).toBe('⌘+⇧+X')
  })

  it('keeps the command symbol for an explicit meta chord', () => {
    expect(shortcutHintParts('meta+k', { mac: false })).toEqual(['⌘', 'K'])
  })

  it('translates modifier words when the desk is not on macOS', () => {
    Reflect.set(window, '__', (message: string) => {
      if (message === 'Ctrl') return 'Strg'
      if (message === 'Shift') return 'Umschalt'
      return message
    })

    expect(shortcutHintParts('ctrl+shift+x', { mac: false })).toEqual(['Strg', 'Umschalt', 'X'])
    Reflect.deleteProperty(window, '__')
  })

  it('lets page rich text keep the chord and the drawer claim its own', () => {
    const page = document.createElement('div')
    page.setAttribute('contenteditable', 'true')
    document.body.appendChild(page)
    const drawer = document.createElement('div')
    drawer.className = 'flyout-drawer'
    const field = document.createElement('div')
    field.setAttribute('contenteditable', 'true')
    drawer.appendChild(field)
    document.body.appendChild(drawer)

    const pageEvent = {
      key: 'i',
      target: page,
      composedPath: () => [page, document.body],
    } as unknown as KeyboardEvent
    const drawerEvent = {
      key: 'i',
      target: field,
      composedPath: () => [field, drawer, document.body],
    } as unknown as KeyboardEvent

    expect(shortcutTargetKeepsRichText(pageEvent)).toBe(true)
    expect(shortcutTargetKeepsRichText(drawerEvent)).toBe(false)
    page.remove()
    drawer.remove()
  })

  it('follows frappe.utils.is_mac when the platform is not passed', () => {
    window.frappe = {}
    Reflect.set(window.frappe, 'utils', { is_mac: () => true })

    expect(isMacPlatform()).toBe(true)
    expect(formatShortcutForDisplay('ctrl+shift+x')).toBe('⌘+⇧+X')

    delete window.frappe
  })
})

afterEach(() => {
  Reflect.deleteProperty(window, '__')
  delete window.frappe
})
