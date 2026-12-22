// Finds names that are used but never declared, and imports that are never
// used. The repo has no linter, and deleting code leaves both behind.
import { parseAst } from 'rollup/parseAst'

const known = new Set(
  `window document navigator location localStorage sessionStorage performance console globalThis self
  requestAnimationFrame cancelAnimationFrame setTimeout clearTimeout setInterval clearInterval queueMicrotask
  Math JSON Object Array Number String Boolean Symbol Map Set WeakMap WeakSet Promise Date RegExp BigInt
  Error TypeError RangeError Infinity NaN undefined isNaN isFinite parseInt parseFloat Reflect Proxy Intl
  structuredClone fetch URL URLSearchParams AbortController Image Audio AudioContext OfflineAudioContext
  Float32Array Float64Array Uint8Array Uint8ClampedArray Uint16Array Uint32Array Int8Array Int16Array Int32Array
  ArrayBuffer DataView CustomEvent Event KeyboardEvent PointerEvent MouseEvent TouchEvent WheelEvent
  ResizeObserver MutationObserver IntersectionObserver HTMLElement HTMLCanvasElement HTMLInputElement Element
  Node CSS matchMedia getComputedStyle innerWidth innerHeight devicePixelRatio screen history alert confirm
  crypto TextEncoder TextDecoder Blob File FileReader OffscreenCanvas ImageData createImageBitmap Path2D
  speechSynthesis SpeechSynthesisUtterance arguments encodeURIComponent decodeURIComponent atob btoa process
  Buffer WebAssembly addEventListener removeEventListener dispatchEvent DOMParser XMLSerializer Worker
  EventSource WebSocket Response Request Headers FormData ReadableStream TextDecoderStream DOMException
  GamepadEvent visualViewport scrollTo focus requestIdleCallback Option DOMRect DOMPoint DOMMatrix`.split(
    /\s+/,
  ),
)

function names(pattern, out = []) {
  if (!pattern) return out
  if (pattern.type === 'Identifier') out.push(pattern.name)
  else if (pattern.type === 'ObjectPattern')
    for (const p of pattern.properties) names(p.value ?? p.argument, out)
  else if (pattern.type === 'ArrayPattern') for (const p of pattern.elements) names(p, out)
  else if (pattern.type === 'AssignmentPattern') names(pattern.left, out)
  else if (pattern.type === 'RestElement') names(pattern.argument, out)
  return out
}
const isFunction = (n) =>
  n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression' || n.type === 'ArrowFunctionExpression'

export function check(code) {
  const ast = parseAst(code)
  const missing = new Set()
  const imports = new Map()
  const used = new Set()

  // `var` belongs to the whole function, whatever block it sits in.
  function vars(root, scope) {
    const visit = (n) => {
      if (!n || typeof n.type !== 'string') return
      if (n.type === 'VariableDeclaration' && n.kind === 'var')
        for (const d of n.declarations) names(d.id, []).forEach((x) => scope.add(x))
      if (n !== root && isFunction(n)) return
      for (const key in n) {
        const v = n[key]
        if (Array.isArray(v)) v.forEach(visit)
        else if (v && typeof v.type === 'string') visit(v)
      }
    }
    visit(root)
  }
  // `let`, `const`, functions and classes belong to the block they are written in.
  function block(statements, scope = new Set()) {
    for (const st of statements) {
      const n =
        st?.type === 'ExportNamedDeclaration' || st?.type === 'ExportDefaultDeclaration' ? st.declaration : st
      if (!n) continue
      if (n.type === 'VariableDeclaration' && n.kind !== 'var')
        for (const d of n.declarations) names(d.id, []).forEach((x) => scope.add(x))
      if ((n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') && n.id) scope.add(n.id.name)
      if (n.type === 'ImportDeclaration')
        for (const s of n.specifiers) {
          scope.add(s.local.name)
          imports.set(s.local.name, n.source.value)
        }
    }
    return scope
  }
  const loopScope = (head) =>
    head?.type === 'VariableDeclaration' && head.kind !== 'var' ? block([head]) : new Set()

  function refer(name, scopes) {
    used.add(name)
    if (!scopes.some((s) => s.has(name)) && !known.has(name)) missing.add(name)
  }
  function pattern(p, scopes) {
    if (!p) return
    if (p.type === 'ObjectPattern')
      for (const q of p.properties) {
        if (q.computed) walk(q.key, scopes)
        pattern(q.value ?? q.argument, scopes)
      }
    else if (p.type === 'ArrayPattern') p.elements.forEach((q) => pattern(q, scopes))
    else if (p.type === 'AssignmentPattern') {
      pattern(p.left, scopes)
      walk(p.right, scopes)
    } else if (p.type === 'RestElement') pattern(p.argument, scopes)
    else if (p.type !== 'Identifier') walk(p, scopes)
  }
  function walk(n, scopes) {
    if (!n || typeof n.type !== 'string') return
    if (n.type === 'Identifier') return refer(n.name, scopes)
    if (isFunction(n)) {
      const scope = new Set()
      if (n.type === 'FunctionExpression' && n.id) scope.add(n.id.name)
      n.params.forEach((p) => names(p, []).forEach((x) => scope.add(x)))
      vars(n.body, scope)
      const inner = [scope, ...scopes]
      n.params.forEach((p) => pattern(p, inner))
      return walk(n.body, inner)
    }
    if (n.type === 'ImportDeclaration' || n.type === 'MetaProperty') return
    if (n.type === 'VariableDeclarator') {
      pattern(n.id, scopes)
      return walk(n.init, scopes)
    }
    if (n.type === 'CatchClause') return walk(n.body, [new Set(names(n.param, [])), ...scopes])
    if (n.type === 'BlockStatement' || n.type === 'StaticBlock')
      return n.body.forEach((c) => walk(c, [block(n.body), ...scopes]))
    if (n.type === 'SwitchStatement') {
      walk(n.discriminant, scopes)
      const inner = [block(n.cases.flatMap((c) => c.consequent)), ...scopes]
      return n.cases.forEach((c) => walk(c, inner))
    }
    if (n.type === 'ForStatement') {
      const inner = [loopScope(n.init), ...scopes]
      return [n.init, n.test, n.update, n.body].forEach((c) => walk(c, inner))
    }
    if (n.type === 'MemberExpression') {
      walk(n.object, scopes)
      if (n.computed) walk(n.property, scopes)
      return
    }
    if (n.type === 'Property' || n.type === 'MethodDefinition' || n.type === 'PropertyDefinition') {
      if (n.computed) walk(n.key, scopes)
      return walk(n.value, scopes)
    }
    if (n.type === 'LabeledStatement') return walk(n.body, scopes)
    if (n.type === 'BreakStatement' || n.type === 'ContinueStatement') return
    if (n.type === 'ExportSpecifier') return refer(n.local.name, scopes)
    if (n.type === 'ExportNamedDeclaration' && n.source) return
    if (n.type === 'ClassDeclaration' || n.type === 'ClassExpression') {
      walk(n.superClass, scopes)
      return walk(n.body, scopes)
    }
    if (n.type === 'ForInStatement' || n.type === 'ForOfStatement') {
      const inner = [loopScope(n.left), ...scopes]
      if (n.left.type === 'ObjectPattern' || n.left.type === 'ArrayPattern') pattern(n.left, inner)
      else walk(n.left, inner)
      walk(n.right, inner)
      return walk(n.body, inner)
    }
    if (n.type === 'AssignmentExpression') {
      const left = n.left
      if (left.type === 'ObjectPattern' || left.type === 'ArrayPattern') pattern(left, scopes)
      else walk(left, scopes)
      walk(n.right, scopes)
      return walk(n.body, scopes)
    }
    for (const key in n) {
      const v = n[key]
      if (Array.isArray(v)) v.forEach((c) => walk(c, scopes))
      else if (v && typeof v.type === 'string') walk(v, scopes)
    }
  }

  const top = block(ast.body)
  vars(ast, top)
  ast.body.forEach((n) => walk(n, [top]))
  return {
    missing: [...missing].sort(),
    unused: [...imports.keys()].filter((k) => !used.has(k)).sort(),
  }
}

// Imports of a name its module does not export, across a set of files.
// `files` maps a path to its code; `resolve(from, spec)` gives the imported path.
export function brokenImports(files, resolve) {
  const exportsOf = {}
  for (const [path, code] of Object.entries(files)) {
    const out = (exportsOf[path] = new Set())
    for (const n of parseAst(code).body) {
      if (n.type === 'ExportDefaultDeclaration') out.add('default')
      if (n.type === 'ExportAllDeclaration') out.add('*')
      if (n.type !== 'ExportNamedDeclaration') continue
      for (const s of n.specifiers) out.add(s.exported.name)
      const d = n.declaration
      if (d?.id) out.add(d.id.name)
      if (d?.type === 'VariableDeclaration')
        for (const v of d.declarations) names(v.id, []).forEach((x) => out.add(x))
    }
  }
  const found = []
  for (const [path, code] of Object.entries(files))
    for (const n of parseAst(code).body) {
      if (n.type !== 'ImportDeclaration' && !(n.type === 'ExportNamedDeclaration' && n.source)) continue
      const spec = n.source.value
      if (!spec.startsWith('.') || /\.(css|json|svg|png|webp|glsl)(\?|$)/.test(spec)) continue
      const target = resolve(path, spec)
      const have = exportsOf[target]
      if (!have) {
        found.push(path + ': no file ' + spec)
        continue
      }
      if (have.has('*')) continue
      for (const s of n.specifiers) {
        const want =
          s.type === 'ImportDefaultSpecifier'
            ? 'default'
            : s.type === 'ImportNamespaceSpecifier'
              ? null
              : (s.imported ?? s.local).name
        if (want && !have.has(want)) found.push(path + ': ' + want + ' is not exported by ' + spec)
      }
    }
  return found
}
