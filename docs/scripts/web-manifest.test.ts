// Run with `npm test`. The web manifest. `npm run build:favicon` rewrites the file, so these pins catch a
// regenerate that drops the hand-added fields or points the icons outside /favicon/ again.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const MANIFEST_PATH = '../public/favicon/site.webmanifest'
const manifest = JSON.parse(readFileSync(new URL(MANIFEST_PATH, import.meta.url), 'utf8')) as {
  id?: string
  start_url?: string
  icons?: { src: string }[]
}

// A site path as the public folder serves it.
const isPublicFile = (src: string) => existsSync(new URL(`../public${src}`, import.meta.url))

test('the installed app opens on the front page, under a stable id', () => {
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.id, '/')
})

test('every icon the manifest names is a file the site serves', () => {
  const icons = manifest.icons ?? []
  assert.ok(icons.length > 0)
  for (const icon of icons) assert.ok(isPublicFile(icon.src), `${icon.src} is not in public/`)
})
