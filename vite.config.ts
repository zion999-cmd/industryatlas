import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { handleCopilotRequest } from './server/copilot.mjs'
import { readPiProfileCached } from './server/pi-config.mjs'
import { assertSafeBind } from './server/security.mjs'

/**
 * 开发服务器内置最小 Copilot 代理，避免为本地开发再起一个进程。
 * 生产环境用 `npm run serve`（server/serve.mjs）提供同样的 /api/copilot。
 */
export default defineConfig(async () => {
  // 与生产服务共用同一套绑定安全检查
  const piProfile = await readPiProfileCached()
  const copilotProxy = {
    name: 'industry-atlas-copilot-proxy',
    configureServer(server: {
      config: { server: { host?: string | boolean; port?: number } }
      middlewares: { use: (fn: unknown) => void }
    }) {
      const bindHost = typeof server.config.server.host === 'string' ? server.config.server.host : '127.0.0.1'
      const bindPort = server.config.server.port ?? 5173
      assertSafeBind(bindHost, process.env, piProfile)
      server.middlewares.use(async (req: any, res: any, next: () => void) => {
        try {
          const handled = await handleCopilotRequest(req, res, { port: bindPort, host: bindHost })
          if (!handled) next()
        } catch {
          res.writeHead(500, { 'content-type': 'application/json' })
          res.end(JSON.stringify({ error: 'proxy_failure' }))
        }
      })
    },
  }

  return {
    plugins: [react(), copilotProxy],
    server: { host: '127.0.0.1', port: 5173, strictPort: true },
    preview: { host: '127.0.0.1', port: 4173, strictPort: true },
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: 1200,
    },
  }
})
