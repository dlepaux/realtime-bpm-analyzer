// Run with `npm test`. The runtime gate behind track().
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gateEvent } from '../.vitepress/tools/analytics-gate.ts'

const CLEAN = { variant: 'block', placement: 'getting_started_end' }

test('a clean event passes as it is, with no problem', () => {
  assert.deepEqual(gateEvent('github_star_clicked', CLEAN), { params: CLEAN, problems: [] })
})

test('an undeclared key is dropped and reported', () => {
  assert.deepEqual(gateEvent('github_star_clicked', { ...CLEAN, url: 'x', page_group: 'guide' }), {
    params: CLEAN,
    problems: [
      'github_star_clicked.url: not declared for this event, dropped',
      'github_star_clicked.page_group: not declared for this event, dropped',
    ],
  })
})

test('a value outside its list is sent as "invalid", whatever its type', () => {
  for (const value of ['https://example.invalid/', 3, null, ['block']]) {
    const { params, problems } = gateEvent('github_star_clicked', { ...CLEAN, variant: value })
    assert.deepEqual(params, { ...CLEAN, variant: 'invalid' })
    assert.equal(problems.length, 1)
  }
})

test('a missing param is reported and not sent', () => {
  assert.deepEqual(gateEvent('github_star_clicked', { variant: 'block', placement: undefined }), {
    params: { variant: 'block' }, problems: ['github_star_clicked.placement: required, missing'],
  })
})

test('an unknown event sends nothing, one named like an object\'s own method included', () => {
  for (const name of ['something_new', 'toString']) {
    assert.deepEqual(gateEvent(name, CLEAN), { params: {}, problems: [`${name}: not in the catalogue`] })
  }
})
