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

  // Every name declared directly inside a function body, whatever the block.
  function declared(root, scope) {
    const visit = (n) => {
      if (!n || typeof n.type !== 'string') return
      if (n.type === 'VariableDeclaration')
        for (const d of n.declarations) names(d.id, []).forEach((x) => scope.add(x))
      if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') {
        if (n.id) scope.add(n.id.name)
        if (n.type === 'FunctionDeclaration') return
      }
      if (n.type === 'ImportDeclaration')
        for (const s of n.specifiers) {
          scope.add(s.local.name)
          imports.set(s.local.name, n.source.value)
        }
      if (n.type === 'CatchClause') names(n.param, []).forEach((x) => scope.add(x))
      if (n !== root && isFunction(n)) return
      for (const key in n) {
        const v = n[key]
        if (Array.isArray(v)) v.forEach(visit)
        else if (v && typeof v.type === 'string') visit(v)
      }
    }
    visit(root)
  }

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
      declared(n.body, scope)
      const inner = [scope, ...scopes]
      n.params.forEach((p) => pattern(p, inner))
      return walk(n.body, inner)
    }
    if (n.type === 'ImportDeclaration' || n.type === 'MetaProperty') return
    if (n.type === 'VariableDeclarator') {
      pattern(n.id, scopes)
      return walk(n.init, scopes)
    }
    if (n.type === 'CatchClause') return walk(n.body, scopes)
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
    if (n.type === 'AssignmentExpression' || n.type === 'ForInStatement' || n.type === 'ForOfStatement') {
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

  const top = new Set()
  declared(ast, top)
  walk(ast, [top])
  return {
    missing: [...missing].sort(),
    unused: [...imports.keys()].filter((k) => !used.has(k)).sort(),
  }
}
