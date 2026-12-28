// Run with `npm test`. A box counts as seen once per page view, when it is at least half on
// screen. The browser half, a real IntersectionObserver, is in analytics-contract.e2e.ts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { watchFirstSeen, type MakeObserver } from '../.vitepress/tools/first-seen.ts'

/** A watch on a stand-in for IntersectionObserver, driven by the test. */
function watch() {
  const state = { callback: null as Parameters<MakeObserver>[0] | null, threshold: -1, observed: [] as unknown[], disconnects: 0, seen: 0 }
  const target = {} as Element
  const stop = watchFirstSeen(target, () => { state.seen += 1 }, (callback, { threshold }) => {
    state.callback = callback
    state.threshold = threshold
    return { observe: (element) => state.observed.push(element), disconnect: () => { state.disconnects += 1 } }
  })
  const report = (ratio: number) => state.callback?.([{ isIntersecting: ratio > 0, intersectionRatio: ratio }])
  return { state, target, report, stop }
}

test('the target is seen at half visibility, once, and the watch ends', () => {
  const { state, target, report } = watch()
  assert.deepEqual(state.observed, [target])
  assert.equal(state.threshold, 0.5)
  report(0.4)
  assert.equal(state.seen, 0)
  report(0.5)
  report(0.2)
  report(0.9)
  assert.equal(state.seen, 1)
  assert.equal(state.disconnects, 1)
})

test('stopping before it is seen reports nothing and releases the observer', () => {
  const { state, report, stop } = watch()
  stop()
  report(1)
  assert.equal(state.seen, 0)
  assert.equal(state.disconnects, 1)
})
