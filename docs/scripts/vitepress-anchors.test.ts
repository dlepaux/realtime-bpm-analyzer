// Run with `npm test`. The API reference's links name the heading ids VitePress gives.
import { test } from 'node:test'
import assert from 'node:assert/strict'

const plugin = new URL('../../packages/realtime-bpm-analyzer/typedoc-vitepress-anchors.mjs', import.meta.url)
const { vitepressAnchors } = await import(plugin.href) as { vitepressAnchors: (markdown: string) => string }

test('vitepressAnchors: a link to a heading takes the hyphens VitePress gives its id', () => {
  assert.equal(vitepressAnchors('within [A_B](../index.md#a_b), see [C](#c_d_e)'), 'within [A_B](../index.md#a-b), see [C](#c-d-e)')
})

test('vitepressAnchors: an anchor that really holds an underscore keeps it', () => {
  for (const link of ['[a](https://example.com/x#a_b)', '[a](X.md#property-a_b)', '[a](/guide/performance#_1-reuse)', '[a_b](a_b.md)']) {
    assert.equal(vitepressAnchors(link), link)
  }
})
