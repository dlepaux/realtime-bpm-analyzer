// Runs the checks of www-addresses.ts on the real build. Run after `npm run build`.
import { readFileSync } from 'node:fs'
import { builtSite } from './built-site.ts'
import { addressProblems, type WwwAddresses } from './www-addresses.ts'

const addresses = JSON.parse(readFileSync(new URL('../www-addresses.json', import.meta.url), 'utf8')) as WwwAddresses
const problems = addressProblems(addresses, builtSite())
for (const problem of problems) console.error(problem)
console.log(`www addresses: ${Object.keys(addresses.redirects).length} redirects, ${problems.length} problem(s)`)
process.exit(problems.length === 0 ? 0 : 1)
