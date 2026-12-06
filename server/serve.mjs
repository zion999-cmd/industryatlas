// @ts-check
/**
 * 生产环境的极简静态服务：托管 dist/，并把 /api/copilot 交给代理处理。
 * 地图本身完全离线可用；没有模型服务时此服务只做静态托管。
 */
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleCopilotRequest } from './copilot.mjs'
import { readPiProfileCached } from './pi-config.mjs'
import { assertSafeBind, normalizeBindHost } from './security.mjs'

const root = resolve(fileURLToPath(new URL('../dist', import.meta.url)))
const port = Number(process.env.PORT ?? 4173)
// 默认只绑定本机，避免把带凭证的代理暴露到局域网
const host = normalizeBindHost(process.env.HOST ?? '127.0.0.1')

// 未建立认证边界时，绝不允许把服务端凭证暴露到非本机网络
assertSafeBind(host, process.env, await readPiProfileCached())

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
}

/** @param {string} pathname */
async function serveStatic(pathname) {
  const safePath = normalize(pathname).replace(/^(\.\.[/\\])+/, '')
  let filePath = join(root, safePath)
  if (!filePath.startsWith(root)) filePath = join(root, 'index.html')
  try {
    const info = await stat(filePath)
    if (info.isDirectory()) filePath = join(filePath, 'index.html')
  } catch {
    filePath = join(root, 'index.html')
  }
  const body = await readFile(filePath)
  return { body, type: MIME[/** @type {keyof typeof MIME} */ (extname(filePath))] ?? 'application/octet-stream' }
}

const server = createServer(async (req, res) => {
  if (await handleCopilotRequest(req, res, { port, host })) return

  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`)
  try {
    const { body, type } = await serveStatic(decodeURIComponent(url.pathname))
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' })
    res.end(body)
  } catch {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' })
    res.end('读取静态资源失败')
  }
})

server.listen(port, host, () => {
  console.log(`Industry Atlas 已启动： http://${host}:${port}`)
  console.log(`模型代理： POST /api/copilot （凭证可用环境变量 ATLAS_API_KEY 提供）`)
})
