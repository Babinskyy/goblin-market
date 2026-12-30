import {trips} from './rules.js'
import {game,act,tick} from './game.js'

// Isolate the base rules from the random leaders and opening event.
export function baseGame(names,now=0) {
  const g=game(names,now)
  for (const id of g.order) act(g,id,{kind:'leader',id:g.pairs[id][0]})
  tick(g,g.until,g.order)
  for (const p of g.players) delete p.leader
  g.sites=g.sites.map((s,i)=>({...trips[i].find(t=>t.key===s.key)}))
  g.eventKey=null
  g.event=''
  return g
}
