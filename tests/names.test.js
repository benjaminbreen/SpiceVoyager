import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { check } from './names.js'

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
