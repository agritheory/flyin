import { afterEach, describe, expect, it } from 'vitest'
import {
  flyinDrawerShortcutDescription,
  syncAttachmentPreviewReserve,
} from '../../src/desk/integrations'

describe('desk chrome strings', () => {
  afterEach(() => {
    Reflect.deleteProperty(window, '__')
    document.body.innerHTML = ''
  })

  it('translates the Frappe shortcut description', () => {
    Reflect.set(window, '__', (message: string) =>
      message === 'Toggle flyin drawer' ? 'Basculer le tiroir' : message,
    )

    expect(flyinDrawerShortcutDescription()).toBe('Basculer le tiroir')
  })

  it('reserves drawer space beside an open Frappe attachment preview', () => {
    document.body.innerHTML = '<div class="attachment-preview" style="width: 320px"></div>'

    syncAttachmentPreviewReserve()

    expect(document.documentElement.style.getPropertyValue('--flyin-attachment-reserve')).toBe('320px')
  })

  it('clears the reserve when the Frappe attachment preview is hidden', () => {
    document.body.innerHTML = '<div class="attachment-preview hidden" style="width: 320px"></div>'

    syncAttachmentPreviewReserve()

    expect(document.documentElement.style.getPropertyValue('--flyin-attachment-reserve')).toBe('0px')
  })
})
