// The built site as the verify-* scripts read it, and how GitHub Pages finds a page in it.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export type BuiltSite = {
  /** Every file, relative to the build's root, with forward slashes. */
  readonly paths: readonly string[]
  readonly read: (path: string) => string
}

const DIST = join(dirname(fileURLToPath(import.meta.url)), '../.vitepress/dist')

/** The build `npm run build` left. */
export function builtSite(): BuiltSite {
  const paths = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
    .filter((path) => statSync(join(DIST, path)).isFile())
    .map((path) => path.split(sep).join('/'))
  return { paths, read: (path) => readFileSync(join(DIST, path), 'utf8') }
}

/** The files GitHub Pages answers a path with, in its lookup order. A folder without its slash is left out: it answers with a redirect. */
export function filesOf(path: string): string[] {
  const file = path.replace(/^\//, '')
  if (file === '' || file.endsWith('/')) return [`${file}index.html`]
  return [file, `${file}.html`]
}
