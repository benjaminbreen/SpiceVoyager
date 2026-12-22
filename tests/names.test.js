import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { check, brokenImports } from './names.js'

const dir = new URL('../src/', import.meta.url)
const files = readdirSync(dir).filter((f) => f.endsWith('.js'))

test('no source file uses a name it never declares or imports', () => {
  const found = files
    .map((f) => [f, check(readFileSync(new URL(f, dir), 'utf8')).missing])
    .filter(([, list]) => list.length)
  assert.deepEqual(found, [])
})

test('no source file imports a name it never uses', () => {
  const found = files
    .map((f) => [f, check(readFileSync(new URL(f, dir), 'utf8')).unused])
    .filter(([, list]) => list.length)
  assert.deepEqual(found, [])
})

// Code left behind by a cut feature has no caller. Delete it, do not list it here.
test('src has no function, class or constant that nothing uses', async () => {
  const { unused } = await import('./unused.js')
  assert.deepEqual(unused(), [])
})

test('every import in src and tests names a file and an export that exist', () => {
  const root = new URL('../', import.meta.url)
  const code = {}
  for (const d of ['src/', 'tests/', 'server/', 'api/'])
    for (const f of readdirSync(new URL(d, root)))
      if (/\.m?js$/.test(f)) code[d + f] = readFileSync(new URL(d + f, root), 'utf8')
  const resolve = (from, spec) => {
    const path = new URL(spec, 'file:///' + from).pathname.slice(1)
    return /\.m?js$/.test(path) ? path : path + '.js'
  }
  assert.deepEqual(brokenImports(code, resolve), [])
})

// A cut that removes a branch's body can leave the test behind, and the branch after it never runs.
test('no source file has an if with an empty body', () => {
  const found = files.flatMap((f) => {
    const code = readFileSync(new URL(f, dir), 'utf8')
    return [...code.matchAll(/if \([^\n]*\) \{\n\s*\}/g)].map(
      (m) => f + ':' + code.slice(0, m.index).split('\n').length,
    )
  })
  assert.deepEqual(found, [])
})
