import {game,tick} from './game.js'

// Isolate the base rules from the random leader abilities.
export function baseGame(names,now=0) {
  const g=game(names,now)
  tick(g,g.until,g.order)
  for (const p of g.players) delete p.leader
  return g
}
