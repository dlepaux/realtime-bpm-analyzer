// Run with `npm test`. The build's fetch of the house ad's boxes (tools/house-ad-files.ts), against a
// server on this machine with made-up files: it takes exactly the pinned bytes, and every other answer
// fails it with a message that names the file.
import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fetchHouseAd, houseAdAddress, houseAdFiles, writeHouseAd } from '../.vitepress/tools/house-ad-files.ts'

const sum = (text: string) => createHash('sha256').update(text).digest('hex')
const FILES: Record<string, string> = {
  'boxes.json': JSON.stringify({ small: '<a href="https://example.invalid/">small</a>', large: '<a href="https://example.invalid/">large</a>', unused: '<a>unused</a>' }),
  'house-ad.css': '@font-face{font-family:Fake;src:url("./archivo-ad.woff2")}.fake{color:red}',
  'archivo-ad.woff2': 'a made-up font',
  'OFL.txt': 'a made-up licence',
}
const LIST = Object.entries(FILES).map(([name, text]) => `${sum(text)}  ${name}\n`).join('')

/** What the server answers: a text, null for a request it never answers, or an answer written by hand. Anything else is a 404. */
let answers = new Map<string, string | null | ((response: ServerResponse) => void)>()
let address = ''
const server = createServer((request, response) => {
  const answer = answers.get((request.url ?? '').replace('/v1/', ''))
  if (answer === null) return
  if (typeof answer === 'function') return answer(response)
  response.writeHead(answer === undefined ? 404 : 200).end(answer)
})
const folder = mkdtempSync(join(tmpdir(), 'house-ad-'))

before(async () => {
  await new Promise<void>((listening) => server.listen(0, '127.0.0.1', listening))
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1/`
})
beforeEach(() => { answers = new Map([...Object.entries(FILES), ['sha256sums.txt', LIST]]) })
after(() => {
  server.closeAllConnections()
  server.close()
  rmSync(folder, { recursive: true })
})

const version = (sha256 = sum(LIST)) => ({ address, sha256 })

test('it takes the files the pinned list names, byte for byte', async () => {
  const files = await fetchHouseAd(version())
  assert.deepEqual(Object.fromEntries([...files].map(([name, bytes]) => [name, new TextDecoder().decode(bytes)])), FILES)
})

test('it refuses a list that is not the pinned one, even when every file matches it', async () => {
  answers.set('house-ad.css', '.changed{}')
  answers.set('sha256sums.txt', LIST.replace(sum(FILES['house-ad.css']!), sum('.changed{}')))
  await assert.rejects(fetchHouseAd(version()), /sha256sums\.txt has the sha256 [0-9a-f]{64}, not the pinned/)
})

test('it refuses a file that differs from the list', async () => {
  answers.set('house-ad.css', '.changed{}')
  await assert.rejects(fetchHouseAd(version()), /house-ad\.css has the sha256 [0-9a-f]{64}, not its list's/)
})

test('it refuses an answer that is not the file: a file or a list not there, or no server', async () => {
  answers.delete('archivo-ad.woff2')
  await assert.rejects(fetchHouseAd(version()), /archivo-ad\.woff2 could not be fetched: the answer is 404/)
  answers.delete('sha256sums.txt')
  await assert.rejects(fetchHouseAd(version()), /sha256sums\.txt could not be fetched: the answer is 404/)
  // Port 9 is refused by fetch itself, so nothing on the machine can answer.
  await assert.rejects(fetchHouseAd({ ...version(), address: 'http://127.0.0.1:9/' }), /sha256sums\.txt could not be fetched: fetch failed \(.+\)/)
})

test('it refuses a redirect, even to the very bytes the list names', async () => {
  answers.set('moved.css', FILES['house-ad.css']!)
  answers.set('house-ad.css', (response) => { response.writeHead(302, { location: `${address}moved.css` }).end() })
  await assert.rejects(fetchHouseAd(version()), /house-ad\.css could not be fetched: fetch failed \(unexpected redirect\)/)
})

test('it stops reading a file at the cap, without waiting for its end', { timeout: 5000 }, async () => {
  // The answer never ends, so a check of the size made after the read would only see the timeout.
  answers.set('boxes.json', (response) => { response.writeHead(200).write('x'.repeat(256 * 1024 + 1)) })
  await assert.rejects(fetchHouseAd(version(), 1000), /boxes\.json could not be fetched: the answer is larger than 256 KB/)
})

test('it gives up on a server that never answers', { timeout: 5000 }, async () => {
  answers.set('boxes.json', null)
  await assert.rejects(fetchHouseAd(version(), 100), /boxes\.json could not be fetched: .*timeout/)
})

test('it writes the served files, the font under a name of its own, and each box shown on its own, and nothing of an earlier version', async () => {
  const target = join(folder, 'written')
  const files = await fetchHouseAd(version())
  writeHouseAd(files, target, ['small'])
  writeFileSync(join(target, 'old.html'), 'old')
  writeHouseAd(files, target, ['small', 'large'])
  assert.deepEqual(readdirSync(target).sort(), ['OFL.txt', 'house-ad.css', 'large.html', 'maker-font.woff2', 'small.html'])
  assert.equal(readFileSync(join(target, 'large.html'), 'utf8'), '<a href="https://example.invalid/">large</a>')
  assert.equal(readFileSync(join(target, 'house-ad.css'), 'utf8'), '@font-face{font-family:Fake;src:url("./maker-font.woff2")}.fake{color:red}')
  assert.equal(readFileSync(join(target, 'maker-font.woff2'), 'utf8'), FILES['archivo-ad.woff2'])
})

test('it refuses a version without a file or a box the site shows', () => {
  const files = new Map(Object.entries(FILES).map(([name, text]) => [name, new TextEncoder().encode(text)]))
  const target = join(folder, 'refused')
  assert.throws(() => writeHouseAd(files, target, ['small', 'huge']), /boxes\.json holds no box named huge/)
  for (const name of Object.keys(FILES)) {
    const without = new Map([...files].filter(([other]) => other !== name))
    assert.throws(() => writeHouseAd(without, target, ['small']), new RegExp(`the version holds no ${name.replace('.', '\\.')}`))
  }
  // A stylesheet that loads its font from elsewhere would leave the served one unused.
  const restyled = new Map([...files, ['house-ad.css', new TextEncoder().encode('.fake{color:red}')] as const])
  assert.throws(() => writeHouseAd(restyled, target, ['small']), /house-ad\.css doesn't load \.\/archivo-ad\.woff2/)
  assert.equal(existsSync(target), false)
})

test('only a copy on this machine can stand in for the version\'s address', () => {
  assert.equal(houseAdAddress('https://example.invalid/v1/', undefined), 'https://example.invalid/v1/')
  assert.equal(houseAdAddress('https://example.invalid/v1/', address), address)
  for (const other of ['https://other.invalid/v1/', 'http://127.0.0.1.other.invalid:80/', 'http://127.0.0.1:80@other.invalid/']) {
    assert.throws(() => houseAdAddress('https://example.invalid/v1/', other), /HOUSE_AD_TEST_ADDRESS is for a copy on this machine/, other)
  }
})

test('switched off the build has no step, on it takes the version once for its two bundles', async () => {
  let taken = 0
  const take = async () => { taken += 1 }
  assert.deepEqual(houseAdFiles(false, folder, take), [])
  const [step] = houseAdFiles(true, folder, take)
  assert.ok(step)
  await Promise.all([step.buildStart(), step.buildStart()])
  assert.equal(taken, 1)
})

test('the font\'s licence goes beside the stylesheet and the font, once', () => {
  writeFileSync(join(folder, 'OFL.txt'), FILES['OFL.txt']!)
  const [step] = houseAdFiles(true, folder, async () => {})
  const emitted: [string, string][] = []
  for (const name of ['client', 'ssr']) {
    step!.generateBundle.call({ environment: { name }, emitFile: (file) => emitted.push([file.fileName, new TextDecoder().decode(file.source)]) })
  }
  assert.deepEqual(emitted, [['assets/maker-font.OFL.txt', FILES['OFL.txt']]])
})
