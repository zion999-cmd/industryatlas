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
import { relations } from './data/relations'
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
]

export { relations, views, paths, calculators, meta }

export const shortDramaDomain: Domain = {
  meta,
  entities,
  relations: relations as Relation[],
  views,
  paths,
  calculators,
}

export default shortDramaDomain
