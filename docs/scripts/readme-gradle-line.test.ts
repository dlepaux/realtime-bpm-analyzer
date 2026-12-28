// Run with `npm test`.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')

// The readme's Platforms table names the Maven coordinate with its version, as the Java guide does.
test("the readme's Gradle line is the Java guide's", () => {
  const gradle = /implementation\("io\.github\.dlepaux:realtime-bpm-analyzer:[^"]+"\)/
  const readme = read('../../readme.md').match(gradle)?.[0]
  assert.ok(readme !== undefined, 'the readme has no Gradle line')
  assert.equal(readme, read('../guide/java.md').match(gradle)?.[0])
})
