#!/usr/bin/env node
/**
 * 知识完整性校验入口（`npm run validate`）：
 * 通过 Vite 的 SSR 加载 TS 领域数据，运行与运行时相同的 validateDomain，
 * 输出实体/关系/视角统计；存在 error 级问题时以非零码退出。
 */
import { createServer } from 'vite'

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
})

try {
  const { default: domain } = await server.ssrLoadModule('/src/domain/index.ts')
  const { buildAtlasIndex } = await server.ssrLoadModule('/src/core/atlas.ts')
  const { validateDomain } = await server.ssrLoadModule('/src/core/validate.ts')
  const atlas = buildAtlasIndex(domain)
  const issues = validateDomain(domain, atlas)
  const errors = issues.filter((issue) => issue.level === 'error')
  const warnings = issues.filter((issue) => issue.level === 'warn')

  console.log('知识数据校验')
  console.log(`  实体：${domain.entities.length}`)
  console.log(`  关系：${domain.relations.length}`)
  console.log(`  视角：${domain.views.length}`)
  console.log(`  路径：${domain.paths.length}`)
  console.log(`  概念辨析：${domain.contrasts.length}`)
  console.log(`  商品目录：${domain.productCatalog.length}`)
  console.log(`  来源：${domain.sources.length}`)
  console.log(`  经济模型：${domain.economicModels.length} 个演示案例 / ${domain.economicModelDefs.length} 个 EM 档案`)
  console.log(`  经济来源：${domain.economicSources.length}`)
  console.log(`  经济路径：${domain.economicPaths.length}`)
  console.log(`  error：${errors.length}  warning：${warnings.length}`)

  for (const issue of [...errors, ...warnings].slice(0, 50)) {
    console.log(`  [${issue.level}] ${issue.scope ?? ''} ${issue.id ?? ''} ${issue.message}`)
  }
  if (errors.length > 0) process.exitCode = 1
} finally {
  await server.close()
}
