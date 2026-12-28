// Runs the checks of house-ad-output.ts on the real build. Run after `npm run build`.
import { builtSite } from './built-site.ts'
import { houseAdProblems } from './house-ad-output.ts'
import { houseAdOn } from '../.vitepress/tools/house-ad.ts'
import { HOUSE_AD_CONFIG } from '../.vitepress/tools/house-ad-config.ts'

const on = houseAdOn(HOUSE_AD_CONFIG)
const problems = houseAdProblems({ on, ...builtSite() })
for (const problem of problems) console.error(problem)
console.log(`house ad output (${on ? 'on' : 'off'}): ${problems.length} problem(s)`)
process.exit(problems.length === 0 ? 0 : 1)
