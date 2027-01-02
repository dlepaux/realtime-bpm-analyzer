// Run with `npm test`. The guards on VitePress's outline marker (tools/outline-marker-patch.ts), on the
// installed VitePress's own code: the marker's pending move runs after the outline has left the page.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { guardOutlineMarker, outlineMarkerPatch } from '../.vitepress/tools/outline-marker-patch.ts'

const MODULE = join(dirname(createRequire(import.meta.url).resolve('vitepress/package.json')), 'dist/client/theme-default/composables/outline.js')
const ORIGINAL = readFileSync(MODULE, 'utf8')

/**
 * Mounts the outline from `code` on a page scrolled past its one heading, and returns the move it left for
 * the next frame, the marker's style, and what Vue does to its template refs when it unmounts.
 */
function mountOutline(code: string) {
  const body = { offsetHeight: 5000 }
  const heading = { offsetTop: 100, offsetParent: body, classList: { contains: () => false } }
  const link = { offsetTop: 0, classList: { add() {}, remove() {} } }
  const style: Record<string, string> = {}
  const container: { value: unknown } = { value: { querySelector: () => link } }
  const marker: { value: unknown } = { value: { style } }
  let move = (): void => assert.fail('the outline asked for no frame')
  const scope = {
    getScrollOffset: () => 0,
    onMounted: (run: () => void) => run(),
    onUnmounted() {},
    onUpdated() {},
    throttleAndDebounce: (run: () => void) => run,
    useAside: () => ({ isAsideEnabled: { value: true } }),
    requestAnimationFrame: (run: () => void) => { move = run },
    window: { scrollY: 500, innerHeight: 800, addEventListener() {} },
    document: { body },
  }
  const script = code.replace(/^import .*$/gm, '').replace(/^export /gm, '')
  const outline = new Function(...Object.keys(scope), `${script}\nreturn { useActiveAnchor, resolveHeaders }`)(...Object.values(scope))
  outline.useActiveAnchor(container, marker)
  return {
    move: () => move(),
    style,
    listHeadings: (count: 0 | 1) => outline.resolveHeaders([{ element: heading, link: '#a', level: 2 }].slice(0, count), 2),
    unmount: () => { container.value = marker.value = null },
  }
}

// The home lists no heading. A next page with an outline of its own has listed its headings by then.
for (const [next, count, property] of [['the home', 0, 'style'], ['a page with headings', 1, 'querySelector']] as const) {
  test(`leaving for ${next} before the marker moves doesn't throw`, () => {
    const leave = (code: string) => {
      const outline = mountOutline(code)
      outline.unmount()
      outline.listHeadings(count)
      outline.move()
    }
    // VitePress's own code still throws: once it doesn't, the patch has no reason to stay.
    assert.throws(() => leave(ORIGINAL), new RegExp(`of null \\(reading '${property}'\\)`))
    leave(guardOutlineMarker(ORIGINAL))
  })
}

test('on the page, the marker still shows by the current heading and hides without one', () => {
  const outline = mountOutline(guardOutlineMarker(ORIGINAL))
  outline.listHeadings(1)
  outline.move()
  assert.equal(outline.style.opacity, '1')
  outline.listHeadings(0)
  outline.move()
  assert.equal(outline.style.opacity, '0')
})

test('the site is built with the patch, and fails once VitePress changes the lines or moves the module', () => {
  assert.match(readFileSync(new URL('../.vitepress/config.ts', import.meta.url), 'utf8'), /plugins: \[outlineMarkerPatch\(\)[,\]]/)

  const context = { environment: { name: 'client' } }
  const plugin = outlineMarkerPatch()
  assert.throws(() => plugin.transform.call(context, guardOutlineMarker(ORIGINAL), MODULE), /no longer holds this line/)

  const moved = outlineMarkerPatch()
  assert.equal(moved.transform.call(context, ORIGINAL, MODULE.replace('outline.js', 'toc.js')), undefined)
  assert.throws(() => moved.generateBundle.call(context), /never met/)
  assert.equal(moved.transform.call(context, ORIGINAL, MODULE)?.code, guardOutlineMarker(ORIGINAL))
  moved.generateBundle.call(context)
  assert.throws(() => moved.generateBundle.call({ environment: { name: 'ssr' } }), /ssr build never met/)
})
