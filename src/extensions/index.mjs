import {rehearsalExtensions} from './rehearsal.mjs'
import {topicExtensions} from './topics.mjs'

// A reserve of stand-alone decisions. General question sets cannot exhaust
// these before the learner has seen the concept that prompted the follow-up.
const source=[...rehearsalExtensions,...topicExtensions]
export const extensions=source.map(({tip,...item})=>item)
export const tips=new Map(source.map(({id,tip})=>[id,tip]))
export const followUps=new Map()
for(const {original,id} of source) {
  if(!followUps.has(original))followUps.set(original,[])
  followUps.get(original).push(id)
}
