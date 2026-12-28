// Run with `npm test`. The analytics catalogue against GA4's own rules: a name or value
// GA4 rejects, renames or reads as something else is lost without an error, so it fails here.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EVENTS, INVALID, PARAMS } from '../.vitepress/tools/analytics-events.ts'

const events = Object.entries(EVENTS) as [string, readonly string[]][]
const params = Object.entries(PARAMS) as [string, readonly string[]][]

// GA4: a letter first, then letters, digits and underscores, 40 at most.
const GA4_NAME = /^[a-z][a-z0-9_]{0,39}$/
// Read by GA4 as traffic-source fields, or kept for Google's own use.
const RESERVED_PARAMS = new Set(['source', 'medium', 'campaign', 'term', 'content'])
const RESERVED_PREFIXES = ['ga_', 'google_', 'firebase_']
// Names GA4 collects itself; sending one by hand counts it twice or is dropped.
const RESERVED_EVENTS = new Set([
  'ad_activeview', 'ad_click', 'ad_exposure', 'ad_query', 'ad_reward', 'adunit_exposure', 'app_clear_data',
  'app_exception', 'app_install', 'app_remove', 'app_store_refund', 'app_update', 'app_upgrade', 'error',
  'first_open', 'first_visit', 'in_app_purchase', 'notification_dismiss', 'notification_foreground',
  'notification_open', 'notification_receive', 'os_update', 'page_view', 'screen_view', 'session_start',
  'user_engagement', 'click', 'scroll', 'file_download', 'form_start', 'form_submit', 'view_search_results',
  'video_start', 'video_progress', 'video_complete',
])
const MAX_VALUE_LENGTH = 100

const reserved = (name: string) => RESERVED_PARAMS.has(name) || RESERVED_PREFIXES.some((prefix) => name.startsWith(prefix))

test('event names follow GA4 naming and avoid its reserved names', () => {
  assert.ok(events.length > 0)
  for (const [name] of events) {
    assert.match(name, GA4_NAME, name)
    assert.ok(!RESERVED_EVENTS.has(name), `${name} is collected by GA4 itself`)
    assert.ok(!RESERVED_PREFIXES.some((prefix) => name.startsWith(prefix)), `${name} uses a reserved prefix`)
  }
})

test('param names follow GA4 naming and avoid the reserved ones', () => {
  for (const [name] of params) {
    assert.match(name, GA4_NAME, name)
    assert.ok(!reserved(name), `${name} is reserved: GA4 reads it as something else`)
  }
})

test('the checks above catch the names that broke reports before', () => {
  // `source` sent as a param credited sessions to "drop" and "browse".
  assert.ok(reserved('source'))
  assert.ok(reserved('ga_session') && reserved('google_x') && reserved('firebase_y'))
  assert.doesNotMatch('Bpm_event', GA4_NAME)
  assert.doesNotMatch('a'.repeat(41), GA4_NAME)
})

test('every value fits in GA4\'s 100 characters, and no param is empty or repeats one', () => {
  for (const [name, values] of params) {
    assert.ok(values.length > 0, name)
    assert.equal(new Set(values).size, values.length, `${name} repeats a value`)
    for (const value of values) {
      assert.ok(value.length > 0 && value.length <= MAX_VALUE_LENGTH, `${name}: ${JSON.stringify(value)}`)
      assert.notEqual(value, INVALID, `${name}: it is what the gate sends for a value outside the list`)
    }
  }
})

test('every param is used by at least one event', () => {
  const used = new Set(events.flatMap(([, keys]) => keys))
  for (const [name] of params) assert.ok(used.has(name), `${name} is declared but no event carries it`)
})
