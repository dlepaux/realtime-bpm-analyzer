// Runs the checks of seo-output.ts on the real build. Run after `npm run build`.
import { builtSite } from './built-site.ts'
import { seoProblems } from './seo-output.ts'

const problems = seoProblems(builtSite())
for (const problem of problems) console.error(problem)
console.log(`seo output: ${problems.length} problem(s)`)
process.exit(problems.length === 0 ? 0 : 1)
