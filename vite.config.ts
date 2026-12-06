import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { handleCopilotRequest } from './server/copilot.mjs'

/**
 * 开发服务器内置最小 Copilot 代理，避免为本地开发再起一个进程。
 * 生产环境用 `npm run serve`（server/serve.mjs）提供同样的 /api/copilot。
 */
const copilotProxy = {
  name: 'industry-atlas-copilot-proxy',
  configureServer(server: { middlewares: { use: (fn: unknown) => void } }) {
    server.middlewares.use(async (req: any, res: any, next: () => void) => {
      try {
        const handled = await handleCopilotRequest(req, res)
        if (!handled) next()
      } catch {
        res.writeHead(500, { 'content-type': 'application/json' })
        res.end(JSON.stringify({ error: 'proxy_failure' }))
      }
    })
  },
}

export default defineConfig({
  plugins: [react(), copilotProxy],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
})
