// Where each address of www.realtime-bpm-analyzer.com goes now that the docs have a host of their own
// (www-addresses.json): the ones the website keeps, and one 301 for every other, straight to its page
// here. The server in front of the website builds its redirects from that file, so a page renamed or
// removed here needs its new address there too. verify-www-addresses.ts checks it on the real build.
import type { BuiltSite } from './built-site.ts'
import { filesOf } from './built-site.ts'

export type WwwAddresses = {
  /** The docs' address, which every target below is a path of. */
  readonly docs: string
  /** The paths the website answers itself. */
  readonly stays: readonly string[]
  /** Each other page and file the website ever answered, with its place here. Not the build's own chunks: their names change with every build. */
  readonly redirects: Readonly<Record<string, string>>
}

/** What is wrong with the list, by itself or against the build; empty when every address lands in one hop. */
export function addressProblems({ stays, redirects }: WwwAddresses, site: BuiltSite): string[] {
  const problems = stays.filter((path) => path in redirects).map((path) => `${path}: both stays and moves`)
  for (const [from, to] of Object.entries(redirects)) {
    if (!/^\/[\w./-]*$/.test(from)) problems.push(`${from}: must be a plain absolute path`)
    if (!/^\/[\w./-]*$/.test(to)) problems.push(`${from}: target ${to} must be a plain absolute path`)
    else if (!filesOf(to).some((file) => site.paths.includes(file))) problems.push(`${from}: target ${to} is not in the build`)
  }
  return problems
}
