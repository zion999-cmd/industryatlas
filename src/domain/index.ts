import type { Domain, Entity, Relation } from '../core/types'
import { meta } from './data/meta'
import { infraEntities } from './data/infra'
import { modelEntities } from './data/models'
import { buildEntities } from './data/building'
import { productionEntities } from './data/production'
import { distributionEntities } from './data/distribution'
import { actorEntities } from './data/actors'
import { productEntities } from './data/products'
import { businessEntities } from './data/business'
import { moneyEntities } from './data/money'
import { metricEntities } from './data/metrics'
import { riskEntities, crossEntities, valueEntities } from './data/risk'
import { caseEntities } from './data/cases'
import { depthEntities } from './data/stack-depth'
import { marketEntities } from './data/markets'
import { roleAndModelEntities } from './data/roles-and-models'
import { moneyMetricEntities } from './data/money-metrics-methods'
import { valueConceptEntities } from './data/value-concepts'
import { productionActorEntities } from './data/production-actors'
import { contrasts } from './data/contrasts'
import { assetLoopEntities } from './data/assets-loops'
import { productKnowledgeToolingEntities } from './data/products-knowledge-tooling'
import { productComputeContentEntities } from './data/products-compute-content'
import { productServiceEntities } from './data/products-service-distribution'
import { productEconomicCases, productEconomicRelations, economicModels } from './data/product-economics'
import { economicModelDefs, economicPaths, economicSources } from './data/economic-models'
import { productFamilies, productCatalog, marketSamples, sources } from './data/product-evidence'
import { productRelations, productProductRelations } from './data/product-relations'
import { relations } from './data/relations'
import { knowledgeRelations } from './data/relations-knowledge'
import { views } from './data/views'
import { paths } from './data/paths'
import { calculators } from './data/calculators'

export const entities: Entity[] = [
  ...infraEntities,
  ...modelEntities,
  ...buildEntities,
  ...productionEntities,
  ...distributionEntities,
  ...actorEntities,
  ...productEntities,
  ...businessEntities,
  ...moneyEntities,
  ...metricEntities,
  ...riskEntities,
  ...crossEntities,
  ...valueEntities,
  ...caseEntities,
  ...depthEntities,
  ...marketEntities,
  ...roleAndModelEntities,
  ...moneyMetricEntities,
  ...valueConceptEntities,
  ...productionActorEntities,
  ...assetLoopEntities,
  ...productKnowledgeToolingEntities,
  ...productComputeContentEntities,
  ...productServiceEntities,
  ...productEconomicCases,
]

const seenRelations = new Set<string>()
const allRelations: Relation[] = [
  ...relations,
  ...knowledgeRelations,
  ...productRelations,
  ...productProductRelations,
  ...productEconomicRelations,
].filter((rel) => {
  const key = `${rel.from}|${rel.to}|${rel.kind}`
  if (seenRelations.has(key)) return false
  seenRelations.add(key)
  return true
})
export { allRelations as relations, views, paths, calculators, meta, contrasts }

export const shortDramaDomain: Domain = {
  meta,
  entities,
  relations: allRelations,
  views,
  paths,
  calculators,
  contrasts,
  productFamilies,
  productCatalog,
  marketSamples,
  sources,
  economicModels,
  economicModelDefs,
  economicPaths,
  economicSources,
}

export default shortDramaDomain
