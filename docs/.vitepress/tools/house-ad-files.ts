// The house ad's boxes, their stylesheet and their font are not in this repository: the product they
// advertise releases them on its own site, as files of a numbered version. A build with the ad on
// fetches that version, checks it and serves the files itself, so a visitor's browser never asks the
// other site for anything. This repository holds the version's address and one checksum
// (house-ad-config.ts), so a box changes here only by a reviewed change of both.
//
// The checksum is of the version's list, and the list holds each file's own. Anything else than the
// pinned bytes fails the build, as does a site that doesn't answer: the pages online stay as they are.
// Pure and import-light so node --test runs it.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** A released version of the boxes: its folder's address, and the sha256 of its list. */
export type HouseAdBoxes = { readonly address: string; readonly sha256: string }

const LIST = 'sha256sums.txt'
const MARKUP = 'boxes.json'
const LICENCE = 'OFL.txt'
const STYLES = 'house-ad.css'
const FONT = 'archivo-ad.woff2'
/** The font's name here, and so in its served address, neutral like the box's classes. */
const FONT_HERE = 'maker-font.woff2'
/** For the whole version, not each file. */
const TIMEOUT_MS = 20_000
/**
 * For each file, the list included, so that a wrong answer can't fill the build's memory before its
 * checksum is read. The largest file of the first version is 38 KB, so a box has room to grow.
 */
const MAX_BYTES = 256 * 1024

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex')

/** What stopped a fetch. Node says only "fetch failed" itself, and puts the reason in the cause. */
function reasonOf(error: unknown): string {
  if (!(error instanceof Error)) return String(error)
  return error.cause instanceof Error ? `${error.message} (${error.cause.message})` : error.message
}

/** The answer's bytes, read no further than the cap: the length an answer states can be wrong or missing. */
async function readCapped(response: Response): Promise<Uint8Array> {
  const reader = response.body?.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (let part = await reader?.read(); part && !part.done; part = await reader?.read()) {
    size += part.value.length
    if (size > MAX_BYTES) {
      await reader?.cancel()
      throw new Error(`the answer is larger than ${MAX_BYTES / 1024} KB, the most a file may hold`)
    }
    chunks.push(part.value)
  }
  return Buffer.concat(chunks)
}

async function fetchBytes(url: string, signal: AbortSignal): Promise<Uint8Array> {
  try {
    // The version is at its address or nowhere: a redirect could lead the build to any host.
    const response = await fetch(url, { signal, redirect: 'error' })
    if (!response.ok) throw new Error(`the answer is ${response.status}`)
    return await readCapped(response)
  } catch (error) {
    throw new Error(`House ad: ${url} could not be fetched: ${reasonOf(error)}`, { cause: error })
  }
}

/** The checksum of each file, by name, from lines of `<sha256>  <file>`. */
function parseList(list: string): [name: string, sum: string][] {
  return list.trimEnd().split('\n').map((line) => {
    const [, sum, name] = /^([0-9a-f]{64}) {2}(\w[\w.-]*)$/.exec(line) ?? []
    if (!sum || !name) throw new Error(`House ad: ${LIST} holds a line that is not a checksum and a file: ${line}`)
    return [name, sum]
  })
}

/** The version's files by name, each one checked, or an error that says which one is wrong. */
export async function fetchHouseAd({ address, sha256: pinned }: HouseAdBoxes, timeoutMs = TIMEOUT_MS): Promise<Map<string, Uint8Array>> {
  const signal = AbortSignal.timeout(timeoutMs)
  const list = await fetchBytes(`${address}${LIST}`, signal)
  if (sha256(list) !== pinned) {
    throw new Error(`House ad: ${address}${LIST} has the sha256 ${sha256(list)}, not the pinned ${pinned}`)
  }
  return new Map(await Promise.all(parseList(new TextDecoder().decode(list)).map(async ([name, sum]) => {
    const bytes = await fetchBytes(`${address}${name}`, signal)
    if (sha256(bytes) !== sum) throw new Error(`House ad: ${address}${name} has the sha256 ${sha256(bytes)}, not its list's ${sum}`)
    return [name, bytes] as const
  })))
}

/** Writes a version where the site's code imports it: the served files, and each box shown in a file of its own. */
export function writeHouseAd(files: ReadonlyMap<string, Uint8Array>, folder: string, boxes: readonly string[]): void {
  const file = (name: string): Uint8Array => {
    const bytes = files.get(name)
    if (!bytes) throw new Error(`House ad: the version holds no ${name}`)
    return bytes
  }
  const markup = JSON.parse(new TextDecoder().decode(file(MARKUP))) as Record<string, unknown>
  const pages = boxes.map((box) => {
    const html = markup[box]
    if (typeof html !== 'string') throw new Error(`House ad: ${MARKUP} holds no box named ${box}`)
    return [`${box}.html`, html] as const
  })
  // The stylesheet loads the font from beside itself, so it names it as this folder does.
  const styles = new TextDecoder().decode(file(STYLES))
  if (!styles.includes(`./${FONT}`)) throw new Error(`House ad: ${STYLES} doesn't load ./${FONT}`)
  const served = [
    [STYLES, styles.replaceAll(`./${FONT}`, `./${FONT_HERE}`)],
    [FONT_HERE, file(FONT)],
    [LICENCE, file(LICENCE)],
  ] as const
  // Emptied first, so that no file of another version stays behind.
  rmSync(folder, { recursive: true, force: true })
  mkdirSync(folder, { recursive: true })
  for (const [name, content] of [...pages, ...served]) writeFileSync(join(folder, name), content)
}

/**
 * Where a build takes the version from: its address, or, for a test of the build, a copy served by the
 * same machine. No other host is accepted, and a copy must pass the same checksum.
 */
export function houseAdAddress(address: string, testAddress: string | undefined): string {
  if (!testAddress) return address
  if (!/^http:\/\/127\.0\.0\.1:\d+\//.test(testAddress)) {
    throw new Error(`HOUSE_AD_TEST_ADDRESS is for a copy on this machine, http://127.0.0.1:<port>/, not '${testAddress}'`)
  }
  return testAddress
}

/** The parts of Rollup's plugin context that the plugin below uses. */
type BundleContext = {
  readonly environment: { readonly name: string }
  emitFile(file: { type: 'asset'; fileName: string; source: Uint8Array }): unknown
}

/**
 * The build's step: takes the version before any module loads, once for the browser's and the server's
 * bundle, and puts the font's licence in the folder where the build puts the stylesheet and the font.
 * Switched off there is no step at all, so that build asks the other site nothing.
 */
export function houseAdFiles(on: boolean, folder: string, take: () => Promise<void>) {
  if (!on) return []
  let taken: Promise<void> | undefined
  return [{
    name: 'house-ad-files',
    buildStart: (): Promise<void> => (taken ??= take()),
    generateBundle(this: BundleContext): void {
      if (this.environment.name !== 'client') return
      this.emitFile({ type: 'asset', fileName: `assets/maker-font.${LICENCE}`, source: readFileSync(join(folder, LICENCE)) })
    },
  }]
}
