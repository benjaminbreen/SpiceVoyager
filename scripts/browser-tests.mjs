// Runs the browser suites in tests/ one at a time and reports which passed.
//   node scripts/browser-tests.mjs            every suite, desktop and phone
//   node scripts/browser-tests.mjs bar helm   only these
// Each suite starts its own server, except audio, budget and inspect, which
// use the dev server on port 5178: start `npm run dev` first for those.
// Left out: live-trade (paid dialogue service), production and portable (they need a build).
import { spawnSync } from 'node:child_process'

const suites = [
  ['campaign'],
  ['campaign', '--phone'],
  ['bar'],
  ['bar', '--phone'],
  ['bargain'],
  ['bargain', '--phone'],
  ['company'],
  ['dynamics'],
  ['dynamics', '--phone'],
  ['freeport'],
  ['freeport', '--phone'],
  ['harbours'],
  ['harbours', '--phone'],
  ['residents'],
  ['residents', '--phone'],
  ['quayDay'],
  ['spill'],
  ['benches'],
  ['benches', '--phone'],
  ['farms'],
  ['farms', '--phone'],
  ['workshops'],
  ['workshops', '--phone'],
  ['strand'],
  ['strand', '--phone'],
  ['squalls'],
  ['helm'],
  ['astrolabe'],
  ['local-map'],
  ['action'],
  ['water', '--quick'],
  ['balance'],
  ['spar'],
  ['audio'],
  ['budget'],
  ['inspect'],
]
const only = process.argv.slice(2)
let failed = 0
for (const [name, ...args] of suites) {
  if (only.length && !only.includes(name)) continue
  const began = Date.now()
  const run = spawnSync('node', ['tests/' + name + '.mjs', ...args], { encoding: 'utf8', timeout: 240000 })
  const label = [name, ...args].join(' ').padEnd(20)
  const seconds = Math.round((Date.now() - began) / 1000) + 's'
  if (run.status === 0) console.log('pass  ' + label + seconds)
  else {
    failed++
    const out = (run.stdout + run.stderr).split('\n')
    const why = out.find((l) => /Error|assert|Timeout|waiting for/.test(l)) || out.at(-2) || ''
    console.log('FAIL  ' + label + seconds + '  ' + why.trim().slice(0, 160))
  }
}
process.exit(failed ? 1 : 0)
