// Top-level functions, classes and constants in src/ that nothing uses.
// A name counts as used if another module or a test imports it, or if it
// appears again in its own file outside its own declaration.
import { readFileSync, readdirSync } from 'node:fs'
import { parseAst } from 'rollup/parseAst'

const root = new URL('../', import.meta.url)
const list = (dir, test) =>
  readdirSync(new URL(dir, root))
    .filter((f) => test.test(f))
    .map((f) => dir + f)
const word = (name) => new RegExp('(?<![\\w$.])' + name.replace(/\$/g, '\\$') + '(?![\\w$])', 'g')

export function unused() {
  const files = list('src/', /\.js$/)
  const users = [...files, ...list('tests/', /\.m?js$/)]
  const text = {},
    imported = new Set()
  for (const f of users) {
    const t = (text[f] = readFileSync(new URL(f, root), 'utf8'))
    for (const n of parseAst(t).body) {
      const from = n.source?.value
      if (!from?.startsWith('.')) continue
      const target = from.split('/').pop().replace(/\.js$/, '')
      if (n.type === 'ImportDeclaration')
        for (const sp of n.specifiers)
          imported.add(
            target + ':' + (sp.type === 'ImportNamespaceSpecifier' ? '*' : (sp.imported?.name ?? 'default')),
          )
      if (n.type === 'ExportNamedDeclaration')
        for (const sp of n.specifiers) imported.add(target + ':' + sp.local.name)
      if (n.type === 'ExportAllDeclaration') imported.add(target + ':*')
    }
  }
  const out = []
  for (const f of files) {
    const raw = text[f],
      // A spread is not a member access.
      t = raw.replace(/\.\.\./g, '   '),
      mod = f.split('/').pop().replace(/\.js$/, '')
    for (const n of parseAst(raw).body) {
      const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n
      if (!d) continue
      const names =
        d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration'
          ? [d.id.name]
          : d.type === 'VariableDeclaration'
            ? d.declarations.filter((v) => v.id.type === 'Identifier').map((v) => v.id.name)
            : []
      for (const name of names) {
        if (
          n.type === 'ExportNamedDeclaration' &&
          (imported.has(mod + ':' + name) || imported.has(mod + ':*'))
        )
          continue
        const all = (t.match(word(name)) || []).length
        const own = (t.slice(d.start, d.end).match(word(name)) || []).length
        if (all === own) out.push(f + ' ' + name)
      }
    }
  }
  return out
}
if (process.argv[1]?.endsWith('unused.js')) console.log(unused().join('\n') || 'nothing unused')
