import { it } from 'vitest'
import domain from '../../src/domain'
import { buildAtlasIndex } from '../../src/core/atlas'
import { retrieveEntities } from '../../src/core/retrieval'
import { localizeDomain } from '../../src/i18n/domain'
const atlas = buildAtlasIndex(localizeDomain(domain, 'en'))
const qs = [
  'How does a video generation model turn a prompt into a clip?',
  'Why do free viewers have commercial value?',
  'How does a 9.9 yuan toolkit make money on the back end?',
  'What is the difference between tokens and credits?',
  'Where does the money go when a viewer tops up 100 yuan?',
  'Who pays for GPU compute and why is it expensive?',
]
it('r', () => {
  for (const q of qs) {
    const hits = retrieveEntities(atlas, q, [], 8, 'en')
    console.log('\nQ:', q)
    console.log(hits.map((h) => `${Math.round(h.score)} ${h.entity.id} [${h.hits.slice(0,3).join(',')}]`).join('\n'))
  }
})
