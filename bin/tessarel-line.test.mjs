// The developer-channel line about Tessarel: one line, the same on every surface, each link tagged with the site it is
// read on (utm_source) and its place there (utm_content), and nothing of it in the library's code. Tessarel's waitlist
// counts sign-ups per utm_source and utm_content, so a wrong or missing tag loses the read the line exists for.
//
// Usage: node --test bin/tessarel-line.test.mjs   (from the repository root, after `npm run build`: the real
// typedoc run needs the generated src/generated-processor.ts)

import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {strict as assert} from 'node:assert';
import {test} from 'node:test';

import {npmReadme} from './npm-readme.mjs';
import {TESSAREL_LINE, load} from '../packages/realtime-bpm-analyzer/typedoc-tessarel-line.mjs';

// The approved copy, as a reader sees it: a new wording changes here and on every surface at once.
const COPY = 'Need musical key too? Tessarel is a key detection SDK from the same maker, licensed for closed-source commercial products.';
const DESTINATION = 'https://tessarel.io/';
// The same on every surface: the developer channel as the medium, and the campaign the site's own links carry.
const TAGS = {utm_medium: 'dev_channel', utm_campaign: 'tessarel_waitlist'};

// The CLI's and the MCP server's readmes are their npm pages as they are, so their source is npm.
const SURFACES = [
  {file: 'readme.md', source: 'github', content: 'readme'},
  {file: 'packages/cli/readme.md', source: 'npm', content: 'cli'},
  {file: 'packages/mcp/readme.md', source: 'npm', content: 'mcp'},
  {file: 'docs/guide/getting-started.md', source: 'realtime-bpm-analyzer.com', content: 'getting-started'},
  {file: 'packages/realtime-bpm-analyzer/typedoc-tessarel-line.mjs', source: 'realtime-bpm-analyzer.com', content: 'api-index'},
];

const LINK = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;
/** Every markdown link whose address carries the developer-channel medium, with the whole line it sits on as read. */
const channelLinks = (text) => text.split('\n')
  .flatMap((line) => [...line.matchAll(LINK)].map(([, , href]) => ({copy: line.replaceAll(LINK, '$1'), url: new URL(href)})))
  .filter(({url}) => url.searchParams.get('utm_medium') === TAGS.utm_medium);

const read = (file) => readFileSync(file, 'utf8');

test('each surface carries the line once, tagged with its place', () => {
  for (const {file, source, content} of SURFACES) {
    const links = channelLinks(read(file));
    assert.equal(links.length, 1, `${file} has ${links.length} developer-channel links`);
    const params = Object.fromEntries(links[0].url.searchParams);
    assert.deepEqual(params, {...TAGS, utm_source: source, utm_content: content}, file);
    // Tessarel's waitlist keeps a tag only when it matches this, and drops it otherwise.
    for (const value of Object.values(params)) assert.match(value, /^[a-z0-9._-]{1,64}$/, file);
  }
});

test('every surface shows the approved copy, alone on its line, and links to the same page', () => {
  // The typedoc hook's file holds the line inside a string, so its value is read instead.
  const texts = SURFACES.map(({file}) => [file, file.endsWith('.md') ? read(file) : TESSAREL_LINE]);
  for (const [file, text] of texts) {
    const [{copy, url}] = channelLinks(text);
    assert.equal(copy, COPY, file);
    assert.equal(url.origin + url.pathname, DESTINATION, file);
  }
});

test('the API reference gets the line at the end of its index page', () => {
  const hooks = {};
  load({renderer: {markdownHooks: {on: (name, fn) => { hooks[name] = fn; }}}});
  assert.deepEqual(Object.keys(hooks), ['index.page.end']);
  assert.equal(hooks['index.page.end']().trim(), TESSAREL_LINE);
});

test("typedoc runs the hook: the generated index ends with the line", () => {
  const config = JSON.parse(read('packages/realtime-bpm-analyzer/typedoc.json'));
  assert.ok(config.plugin.includes('./typedoc-tessarel-line.mjs'), 'typedoc.json no longer loads the hook');
  // A real run, so a renamed hook in a new typedoc-plugin-markdown fails here and not silently on the site.
  const out = mkdtempSync(join(tmpdir(), 'tessarel-line-api-'));
  try {
    execFileSync('npx', ['typedoc', '--out', out, '--logLevel', 'Error'], {cwd: 'packages/realtime-bpm-analyzer', stdio: 'pipe'});
    assert.equal(read(join(out, 'index.md')).trimEnd().split('\n').at(-1), TESSAREL_LINE);
  } finally {
    rmSync(out, {recursive: true, force: true});
  }
});

test('prepack publishes the npm copy of the readme', () => {
  const {scripts} = JSON.parse(read('packages/realtime-bpm-analyzer/package.json'));
  assert.match(scripts.prepack, /^node \.\.\/\.\.\/bin\/npm-readme\.mjs \.\.\/\.\.\/readme\.md readme\.md && /);
});

test('the npm copy of the readme says npm, and changes nothing else', () => {
  const readme = read('readme.md');
  const published = npmReadme(readme);
  const [link] = channelLinks(published);
  assert.deepEqual(Object.fromEntries(link.url.searchParams), {...TAGS, utm_source: 'npm', utm_content: 'npm'});
  assert.equal(published.replace('utm_source=npm', 'utm_source=github').replace('utm_content=npm', 'utm_content=readme'), readme);
  assert.equal(npmReadme('no line here\n'), 'no line here\n');
});

test('no other tracked file carries a developer-channel link', () => {
  const listed = new Set(SURFACES.map(({file}) => file));
  const files = execFileSync('git', ['grep', '-l', 'utm_medium=dev_channel', '--', '.', ':(exclude)bin'], {encoding: 'utf8'})
    .split('\n').filter(Boolean);
  assert.deepEqual(files.filter(file => !listed.has(file)), []);
});

test('nothing of the line runs in the library, the CLI or the MCP server', () => {
  // No console or install message: the line lives in the docs and the readmes only.
  const status = (() => {
    try {
      execFileSync('git', ['grep', '-il', '-e', 'tessarel', '-e', 'dev_channel', '--',
        'packages/realtime-bpm-analyzer/src', 'packages/cli/src', 'packages/mcp/src'], {stdio: 'pipe'});
      return 0;
    } catch (error) {
      return error.status;
    }
  })();
  assert.equal(status, 1, 'git grep found the line in shipped code (or failed)');
});
