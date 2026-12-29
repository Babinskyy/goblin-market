import {rules, units, label} from './rules.js'

const front = u => u.slot < 3
const ranged = u => units[u.type].ranged || u.gear === 'bow'
const goblin = u => units[u.type].goblin
const column = u => u.slot % 3

function advance(team) {
  const line = team.filter(front)
  for (const u of team) {
    if (front(u) || line.some(v=>column(v) === column(u))) continue
    if (line.length && (ranged(u) || ['cook','shaman'].includes(u.type))) continue
    u.slot -= 3
  }
}

function target(u, enemies) {
  const rank = v => (front(v) === (u.type === 'rat') ? 10 : 0)
    + Math.abs(column(u)-column(v))*3 + column(v)
  return [...enemies].sort((a,b)=>rank(a)-rank(b))[0]
}

// Input order and initial slots remain immutable throughout the duel.
export function battle(left,right,onFrame) {
  const fighters = [left,right].flatMap((side,i)=>side.map(u=>{
    const max = units[u.type].hp + (u.gear === 'armor' ? 5 : 0)
    return {...u, side:i, initial:u.slot, hp:max, max, curse:0, poison:0}
  })).sort((a,b)=>a.initial-b.initial)
  const out = [[],[]], log = []
  let tick = 0
  const effects = []
  function snapshot() {
    onFrame(tick, fighters.map(({id,side,type,gear,hp,max,slot}) =>
      ({id,side,type,gear,hp,max,slot})), effects.splice(0))
  }
  if (onFrame) snapshot()
  const living = () => fighters.filter(u=>u.hp>0)
  const over = () => new Set(living().map(u=>u.side)).size < 2
  function effect(a,b,n,source) {
    if (n>0 && b.curse>=tick) n = Math.floor(n/2)
    b.delta += n
    if (onFrame) effects.push({from:a.id,to:b.id,n,source})
    log.push(`${tick} · ${label(a)} → ${label(b)}  ${n>=0?'+':''}${n} HP (${source})`)
  }
  function apply(showTurn=false) {
    while (true) {
      const fallen = []
      for (const u of living()) {
        u.hp = Math.min(u.max,u.hp+u.delta)
        u.delta = 0
        if (u.hp<=0) {
          fallen.push(u)
          out[u.side].push(u.id)
          log.push(tick+' · Wyłączenie — '+label(u))
        }
      }
      if (onFrame && (showTurn || effects.length)) snapshot()
      showTurn=false
      if (!fallen.length) break
      for (const u of fallen.filter(u=>u.type==='sapper'))
        for (const v of living().filter(v=>v.side!==u.side && front(v)))
          effect(u,v,-4,'wybuch')
    }
  }
  while (!over() && tick<rules.ticks) {
    tick++
    const losses = out.map(a=>a.length)
    for (const u of living()) {
      u.delta = 0
      if (u.poison>=tick) effect(u.poisoner,u,-1,'trucizna')
    }
    apply()
    if (over()) break
    const teams = [0,1].map(i=>living().filter(u=>u.side===i))
    teams.forEach(advance)
    const pending = []
    for (const u of living()) {
      const team = teams[u.side], enemies = teams[1-u.side]
      if (u.gear==='life' && tick%3===0) effect(u,u,2,'talizman')
      if (u.type==='shaman' && tick%2===0) {
        const wounded = [...team].sort((a,b)=>(b.max-b.hp)-(a.max-a.hp)||a.slot-b.slot)[0]
        effect(u,wounded,3,'szaman')
        continue
      }
      if (u.type==='cook' && tick===4) {
        for (const v of team.filter(goblin)) effect(u,v,2,'kucharz')
        continue
      }
      if (!front(u) && !ranged(u) || u.type==='troll' && tick%2) continue
      const v = target(u,enemies)
      let atk = units[u.type].atk
      if (u.gear==='sword') atk+=2
      if (u.gear==='amulet') atk+=losses[u.side]
      if (u.type==='scavenger') atk+=losses[0]+losses[1]
      if (goblin(u)) atk+=team.filter(w=>w!==u && w.type==='hob').length
      if (u.type==='warrior') atk+=team.filter(w=>w!==u && goblin(w) && front(w)===front(u)).length
      effect(u,v,-Math.max(1,atk-Number(v.type==='orc')),'atak')
      if (u.type==='troll') effect(u,u,2,'troll')
      if (u.type==='ogre') for (const w of enemies)
        if (front(w)===front(v) && Math.abs(w.slot-v.slot)===1) effect(u,w,-2,'rozmach')
      if (u.type==='witch' || u.gear==='poison') pending.push([u,v])
    }
    apply(true)
    for (const [u,v] of pending) if (v.hp>0) {
      if (u.type==='witch') v.curse=tick+3
      if (u.gear==='poison') {
        v.poison=tick+3
        v.poisoner=u
      }
    }
  }
  return {version:rules.version, winner:over() ? living()[0]?.side ?? null : null,
    tick, out, log, sides:[left,right]}
}
