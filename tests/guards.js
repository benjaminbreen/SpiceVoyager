// Numbers that describe how tangled the game's code is. The guard test pins
// each one: it may go down, and going up needs a deliberate change to the pin.
import { readFileSync, readdirSync } from 'node:fs'
const dir = new URL('../src/', import.meta.url)
const files = readdirSync(dir).filter((f) => f.endsWith('.js'))
const text = Object.fromEntries(files.map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]))
const count = (re, only) =>
  Object.entries(text).reduce((n, [f, t]) => n + (only && f !== only ? 0 : (t.match(re) || []).length), 0)
const filesWith = (re) =>
  Object.entries(text)
    .filter(([, t]) => re.test(t))
    .map(([f]) => f)
    .sort()

export function measure() {
  return {
    // The names main.js tests with `k ===`: the kinds of panel open() draws and the keys it answers.
    panels: new Set(text['main.js'].match(/\bk === '[a-zA-Z]+'/g)).size,
    // Button handlers in click() in main.js.
    actions: count(/\ba === '[a-zA-Z:-]+'|\ba\.startsWith\('/g, 'main.js'),
    mainLines: text['main.js'].split('\n').length,
    gameLines: text['game.js'].split('\n').length,
    modules: files.length,
    // Flags left over from the modes that were removed.
    modeFlags: count(/\b(openVoyage|botica|excursion|beachPractice|\.merchant\b(?!Of|Page))/g),
    // Every place that hands the player silver.
    paySites: count(/\.coins \+= /g),
    payFiles: filesWith(/\.coins \+= /),
  }
}
if (process.argv[1]?.endsWith('guards.js')) console.log(measure())
