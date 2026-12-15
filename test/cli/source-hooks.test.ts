import { pathToFileURL } from 'node:url'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { load } from '../../src/cli/source-hooks.mjs'

const nodeTypesUrl = pathToFileURL(
  join(dirname(fileURLToPath(import.meta.url)), '../../src/plugins/node.ts'),
).href

describe('desk CLI type stripping', () => {
  it('loads flyin TypeScript without the typescript package', async () => {
    const loaded = await load(nodeTypesUrl, {}, () => {
      throw new Error('flyin sources should be stripped by the CLI hook')
    })

    expect(loaded.format).toBe('module')
    expect(loaded.shortCircuit).toBe(true)
    expect(loaded.source).toContain('export function isNodeVersionSufficient')
    expect(loaded.source).not.toContain(': string')
  })
})
