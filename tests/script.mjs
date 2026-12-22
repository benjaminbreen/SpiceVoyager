// Print every screen's words. `node tests/script.mjs` for all of it,
// `node tests/script.mjs madras` for one port, `--screen merchant` for one screen.
import { script } from './script.js'
const args = process.argv.slice(2)
const at = args.indexOf('--screen')
const screen = at >= 0 ? args[at + 1] : null
const port = args.find((a, i) => !a.startsWith('--') && i !== at + 1)
for (const p of script()) {
  if (port && !p.place.toLowerCase().startsWith(port.toLowerCase())) continue
  if (screen && p.screen !== screen) continue
  console.log('\n════ ' + p.place + ' · ' + p.screen + ' · ' + p.state + ' ════\n' + p.text)
}
