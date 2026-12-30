import {recordRound,scoreContracts} from './contracts.js'
import {foodCost,boostPower,guard,sabotage,steal,planStats,tasks,amounts,label,rules} from './rules.js'

export function resolve(g) {
  const lines=[],plans=[], attacks=[], guards=[], results=[], thefts=[]
  const events=[], players=[], shields=[]
  for (const p of g.players) {
    const {food,metal,scores}=planStats(g,p,p.plan,p.boosts)
    players.push({id:p.id,leader:p.leader,name:p.name,stock:[...p.stock],prestige:p.prestige,food,metal,
      boostPowers:Object.fromEntries((p.boosts||[]).map((key,i)=>[key,boostPower(p,g,i===0)])),
      boosts:p.boosts||[],scores:{...scores},
      army:p.army.map(u=>({id:u.id,type:u.type,food:p.plan[u.id]?foodCost(g,u,p.plan):0,key:p.plan[u.id]}))})
    p.stock[1]-=food
    p.stock[2]-=metal
    results[p.id]=scores
    guards[p.id]=[]
    shields[p.id]={}
    const orders=[], options=tasks(g,p)
    for (const u of p.army) {
      const key=p.plan[u.id]
      if (!key) continue
      orders.push(label(u)+' → '+options.find(t=>t.key===key).name)
      if (key==='guard') guards[p.id].push(...Array(guard(u.type,g)).fill(u.id))
      else if (Object.hasOwn(scores,key) && u.type==='troll') shields[p.id][key]=2
      else if (!Object.hasOwn(scores,key)) attacks.push({p,u,key})
    }
    for (const s of g.sites) if (p.boosts?.includes(s.key)) orders.push('Wzmocnienie → '+s.name)
    plans.push(p.name+' · '+(orders.join(', ')||'Pas')+' · koszt całego planu '+(amounts([0,food,metal])||'0'))
    delete p.boosts
    delete p.plan
  }
  // Rotating initiative, then roster order. Stolen gold cannot be stolen again tonight.
  for (const id of g.order) for (const {p,u,key} of attacks) {
    if (p.id!==id) continue
    const target=g.players[Number(key.at(-1))]
    const prefix=p.name+' → '+target.name+' · '
    const attack={actor:id,target:target.id,unit:u.id}
    if (guards[target.id].length) {
      events.push({...attack,kind:'block',guard:guards[target.id].shift()})
      lines.push(prefix+'warta blokuje '+(key.startsWith('steal')?'kradzież':'sabotaż')+' · '+label(u))
    } else if (key.startsWith('steal')) {
      thefts.push({p,target,attack,prefix,limit:steal(u.type)})
    } else {
      const scores=results[target.id]
      const site=g.sites.reduce((a,b)=>scores[a.key]>=scores[b.key]?a:b)
      const damage=sabotage(u.type,g)
      const blocked=Math.min(shields[target.id][site.key]||0,damage)
      if (target.protect && damage>blocked && scores[site.key]>0) {
        target.protect=false
        target.wardUsed=true
        events.push({...attack,kind:'sabotage',cancelled:true,site:site.key,loss:0})
        lines.push(prefix+'Stary Wiedźmiarz anuluje sabotaż')
        continue
      }
      if (blocked) shields[target.id][site.key]-=blocked
      const loss=Math.min(scores[site.key],damage-blocked)
      events.push({...attack,kind:'sabotage',site:site.key,before:scores[site.key],blocked,loss})
      scores[site.key]-=loss
      lines.push(prefix+(blocked?'troll blokuje '+blocked+' · ':'')+(loss?'sabotaż · '+site.name+' −'+loss:blocked?site.name:'sabotaż bez celu'))
    }
  }
  for (const s of g.sites) {
    const best=Math.max(...results.map(r=>r[s.key]))
    const top=g.players.filter(p=>results[p.id][s.key]===best)
    const winner=best>=s.min && top.length===1?top[0].id:null
    const salvage=players.map(p=>p.id===winner?0:p.army.filter(u=>u.type==='scavenger' && u.key===s.key).length)
    const participants=players.filter(p=>p.scores[s.key]>0)
    const bounty=g.eventKey==='bounty' && winner!==null && winner!==g.bountyTarget &&
      participants.some(p=>p.id===g.bountyTarget)?1:0
    events.push({kind:'site',site:s,scores:results.map(r=>r[s.key]),winner,salvage,bounty})
    if (!participants.length) {
      lines.push(s.name+' · Nikt nie wysłał tu goblinów')
      continue
    }
    let outcome=best<s.min?'Za mało siły':'Remis · łup przepada'
    if (winner!==null) {
      const p=g.players[winner]
      p.prestige+=s.points+bounty
      p.stock=p.stock.map((n,i)=>n+s.loot[i])
      outcome=p.name+' +'+(s.points+bounty)+' prestiżu'+(bounty?' (w tym +1 za lidera)':'')+' · '+amounts(s.loot)
    }
    lines.push(s.name+' ('+participants.map(p=>p.name+' '+results[p.id][s.key]).join(', ')+') · '+outcome)
    for (const p of g.players) if (salvage[p.id]) {
      p.stock[2]+=salvage[p.id]
      lines.push(p.name+' · Padlinożerca · +'+salvage[p.id]+' metalu')
    }
  }
  const gains=g.players.map(()=>0), stolen=g.players.map(()=>0)
  for (const {p,target,attack,prefix,limit} of thefts) {
    const remaining=rules.theftCap-stolen[target.id]
    const amount=Math.min(limit,target.stock[0],remaining)
    stolen[target.id]+=amount
    const bonus=p.leader==='king' && amount>0 && !gains[p.id]?1:0
    const night=g.eventKey==='thieves' && amount>0?1:0
    events.push({...attack,kind:'theft',bonus,night,amount,capped:!remaining})
    target.stock[0]-=amount
    gains[p.id]+=amount+bonus+night
    lines.push(prefix+(remaining?'kradzież · '+amount+' złota':'wyczerpano limit kradzieży'))
    if (night) lines.push(p.name+' · Noc złodziei · +1 złota z banku')
    if (bonus) lines.push(p.name+' · Szczurzy Król · +1 złota z banku')
  }
  if (g.secretGoals) {
    for (const p of g.players) recordRound(p,players[p.id].army,events)
    if (g.round===rules.rounds) {
      scoreContracts(g.players)
      for (const p of g.players) players[p.id].contract={id:p.contract.id,bonus:p.contract.bonus}
    }
  }
  for (const p of g.players) {
    delete p.protect
    p.stock[0]+=gains[p.id]
    const foodCap=g.eventKey==='famine'?0:rules.foodCap+(p.leader==='cook'?1:0)
    players[p.id].foodCap=foodCap
    players[p.id].discard=Math.max(0,p.stock[1]-foodCap)
    p.stock[1]=Math.min(p.stock[1],foodCap)
    players[p.id].end={stock:[...p.stock],prestige:p.prestige}
    p.ready=false
  }
  g.reports.push({round:g.round,event:g.event,plans,lines,players,events})
}
