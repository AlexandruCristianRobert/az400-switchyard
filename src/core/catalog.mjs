import {incidents} from '../incidents/index.mjs'
import {challenges} from '../pipeline/index.mjs'
import {topicBy} from './questions.mjs'

export const catalog={
  stories:Object.fromEntries(incidents.map(s=>[s.id,s])),
  labs:Object.fromEntries(challenges.map(c=>[c.id,c]))
}
export const topicName=id=>topicBy[id]?.name||'Mixed practice'
export {incidents,challenges}
