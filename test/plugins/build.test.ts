import { existsSync } from 'fs'
import { resolveViteBinary } from '../../src/plugins/build'

describe('resolveViteBinary', () => {
  it('resolves the Vite CLI that ships with flyin', () => {
    const viteBin = resolveViteBinary()

    expect(viteBin).toMatch(/vite[/\\]bin[/\\]vite\.js$/)
    expect(existsSync(viteBin)).toBe(true)
  })
})
