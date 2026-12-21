import { build } from 'vite'
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
const result = await build({
  configFile: false,
  build: {
    write: false,
    rollupOptions: { input: 'src/main.js', output: { format: 'iife', inlineDynamicImports: true } },
  },
})
const script = result.output.find((f) => f.type === 'chunk').code
const data = (filename, type) => 'data:' + type + ';base64,' + readFileSync(filename).toString('base64')
const files = {}
let css = readFileSync('src/style.css', 'utf8').replace(/@import ['"]\.\/([\w-]+\.css)['"];/g, (_, file) =>
  readFileSync('src/' + file, 'utf8'),
)
for (let name of readdirSync('public/art')) {
  if (name.endsWith('.woff2')) css = css.replaceAll('/art/' + name, data('public/art/' + name, 'font/woff2'))
  if (name !== 'sand.webp' && /mp3|webp/.test(name))
    files[name] = data('public/art/' + name, name.endsWith('mp3') ? 'audio/mpeg' : 'image/webp')
}
const credits = [
  ...readdirSync('public/art')
    .filter((f) => f.endsWith('.txt'))
    .map((f) => 'public/art/' + f),
  'node_modules/three/LICENSE',
  'node_modules/cannon-es/LICENSE',
]
  .map((f) => readFileSync(f, 'utf8'))
  .join('\n')
const html = readFileSync('index.html', 'utf8')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    '<link rel="stylesheet" href="/src/calico.css" />',
    () =>
      '<style>' +
      readFileSync('src/calico.css', 'utf8').replaceAll(/\/art\/([\w-]+\.woff2)/g, (_, file) =>
        data('public/art/' + file, 'font/woff2'),
      ) +
      '</style>',
  )
  .replace(
    '<link rel="stylesheet" href="/src/windrose.css" />',
    () => '<style>' + readFileSync('src/windrose.css', 'utf8') + '</style>',
  )
  .replace(
    '<link rel="stylesheet" href="/src/helm.css" />',
    () =>
      '<style>' +
      readFileSync('src/helm.css', 'utf8').replaceAll(/\/art\/([\w-]+\.woff2)/g, (_, file) =>
        data('public/art/' + file, 'font/woff2'),
      ) +
      '</style>',
  )
  .replace(
    '<link rel="stylesheet" href="/src/orders.css" />',
    () => '<style>' + readFileSync('src/orders.css', 'utf8') + '</style>',
  )
  .replace(
    '<link rel="stylesheet" href="/src/company.css" />',
    () => '<style>' + readFileSync('src/company.css', 'utf8') + '</style>',
  )
  .replace('/sun.svg', data('public/sun.svg', 'image/svg+xml'))
  .replace(
    /<script type="module" src="\/src\/main.js"><\/script>/,
    () =>
      '<script>globalThis.monsoonFiles=' +
      JSON.stringify(files) +
      ';\n' +
      script.replaceAll('</script', '<\\/script') +
      '</script>\n<!-- ' +
      credits +
      ' -->',
  )
if (html.includes('/src/') || html.includes('/art/libre-caslon')) throw new Error('Portable resource missing')
mkdirSync('release', { recursive: true })
writeFileSync('release/Monsoon.html', html)
