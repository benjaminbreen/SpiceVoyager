import { defineConfig, loadEnv } from 'vite'
import { makeCounter } from './server/counter.js'

function parley(server) {
  const env = loadEnv(server.config.mode, server.config.envDir, ['OPENAI_API_KEY', 'MONSOON_'])
  const counter = makeCounter({ env })
  server.middlewares.use('/api/parley', (req, res, next) => {
    if (!req.url.startsWith('/?') && req.url !== '/') return next()
    counter(req, res).catch(next)
  })
}
export default defineConfig({
  plugins: [{ name: 'monsoon-parley', configureServer: parley, configurePreviewServer: parley }],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
})
