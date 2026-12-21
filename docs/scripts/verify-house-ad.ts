// Runs the checks of house-ad-output.ts on the real build. Run after `npm run build`.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { houseAdProblems } from './house-ad-output.ts'
import { houseAdOn } from '../.vitepress/tools/house-ad.ts'
import { HOUSE_AD_CONFIG } from '../.vitepress/tools/house-ad-config.ts'

const DIST = join(dirname(fileURLToPath(import.meta.url)), '../.vitepress/dist')
const paths = readdirSync(DIST, { recursive: true, encoding: 'utf8' })
  .filter((path) => statSync(join(DIST, path)).isFile())
  .map((path) => path.split(sep).join('/'))
const on = houseAdOn(HOUSE_AD_CONFIG, 'developer')
const problems = houseAdProblems({ on, paths, read: (path) => readFileSync(join(DIST, path), 'utf8') })
for (const problem of problems) console.error(problem)
console.log(`house ad output (${on ? 'on' : 'off'}): ${problems.length} problem(s)`)
process.exit(problems.length === 0 ? 0 : 1)
