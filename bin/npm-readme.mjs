#!/usr/bin/env node
// The library's npm page is its root readme, copied in by prepack. The readme's developer-channel line tags its link
// utm_source=github and utm_content=readme; the copy that goes to npm says npm in both, so a sign-up from either page
// is counted where it came from. Only those two tags change: every other byte of the readme is published as it is. A
// readme without the line passes through unchanged.
//
// Usage: node bin/npm-readme.mjs <readme> <out>   (prepack, from packages/realtime-bpm-analyzer)

import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const GITHUB_TAGS = 'utm_source=github&utm_medium=dev_channel&utm_campaign=tessarel_waitlist&utm_content=readme';
const NPM_TAGS = 'utm_source=npm&utm_medium=dev_channel&utm_campaign=tessarel_waitlist&utm_content=npm';

/** The readme as npm shows it: the developer-channel link says it came from npm. */
export function npmReadme(text) {
  return text.replaceAll(GITHUB_TAGS, NPM_TAGS);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [from, to] = process.argv.slice(2);
  if (!from || !to) {
    console.error('usage: node bin/npm-readme.mjs <readme> <out>');
    process.exit(2);
  }
  writeFileSync(to, npmReadme(readFileSync(from, 'utf8')));
}
