// Run with node scripts/simulate.mjs [games per player count].
// Compare shopping habits with the same simple planning policy, without player trades.
import {game,act} from '../game.js'
import {recruitPrice,planStats,rules,units} from '../rules.js'

function chooseJob(p) {
  const [,food,metal]=p.stock
  const upkeep=p.army.reduce((sum,u)=>sum+units[u.type].food,0)
  if (upkeep>food+2) return 1
  if (p.name==='Drogie' && p.stock[0]<9 && metal>=1) return 0
  if (metal<2 && upkeep<=food+1 && Math.random()<0.65) return 2
  return 0
}

function shop(g,p) {
  const options=g.market.filter(u=>u && recruitPrice(g,p,u)<=p.stock[0]).sort((a,b)=>a.price-b.price)
  if (!options.length || p.army.length===rules.camp) return
  if (p.army.every(u=>u.type==='servant')) return options.find(u=>u.type==='warrior'||u.type==='scavenger')||options[0]
  if (p.name==='Tanie') return options[0]
  const best=options.at(-1)
  if (p.name==='Drogie' && g.round<rules.rounds-1) return options.findLast(u=>units[u.type].price>=12)
  return best
}

function plan(g,p) {
  const rival=g.players.filter(v=>v!==p).sort((a,b)=>b.prestige-a.prestige)[0]
  let best=0, cmd={kind:'lock',orders:[]}
  for (let i=0;i<36;i++) {
    const orders=[], boosts=[]
    const focus=g.sites[Math.floor(Math.random()*g.sites.length)].key
    for (const u of p.army) {
      const r=Math.random()
      if (r<0.08) continue
      const key=r<0.16?'guard':r<0.24?'steal'+rival.id:r<0.32?'sabotage'+rival.id:
        r<0.7?focus:g.sites[Math.floor(Math.random()*g.sites.length)].key
      orders.push({id:u.id,key})
    }
    for (const s of g.sites) if (orders.some(o=>o.key===s.key) && Math.random()<0.5) boosts.push(s.key)
    const assignments=Object.fromEntries(orders.map(o=>[o.id,o.key]))
    assignments.order=orders.map(o=>o.id)
    const {food,metal,scores}=planStats(g,p,assignments,boosts)
    if (food>p.stock[1] || metal>p.stock[2]) continue
    let value=Math.random()+orders.length*0.25-metal*0.15
    for (const s of g.sites) if (scores[s.key]>=s.min)
      value+=s.points+0.3*Math.min(3,scores[s.key]-s.min)
    if (value>best) {
      best=value
      cmd={kind:'lock',orders,boosts}
    }
  }
  return cmd
}

const games=Number(process.argv[2]||100)
for (const n of [2,3,4]) {
  const totals={}
  for (let i=0;i<games;i++) {
    const names=['Tanie','Drogie','Dostępne'].map((_,j,a)=>a[(i+j)%3]).slice(0,n)
    if (n===4) names.push(names[0])
    const g=game(names)
    const second=[]
    while (g.phase!=='Koniec') {
      const p=g.players[g.actor]
      if (g.phase==='Przywódcy') act(g,p.id,{kind:'leader',id:g.pairs[p.id][0]})
      else if (g.phase==='Kontrakty') act(g,p.id,{kind:'contract',id:g.pairs[p.id][0]})
      else if (g.phase==='Taktyka') act(g,p.id,{kind:'job',id:chooseJob(p)})
      else if (g.phase==='Rekrutacja') {
        const u=shop(g,p)
        if (u && p.army.length===2) second[p.id]=g.round
        act(g,p.id,u?{kind:'buy',id:u.id,price:recruitPrice(g,p,u)}:{kind:'pass'})
      } else if (g.phase==='Planowanie') {
        if (p.leader==='red' && p.stock[0]>=2 && !p.stock[2]) act(g,p.id,{kind:'convert'})
        act(g,p.id,{...plan(g,p),protect:p.leader==='witch'})
      }
      else act(g,p.id,{kind:g.phase==='Handel'?'ready':'next'})
    }
    for (const p of g.players) {
      const t=totals[p.name]??={gangs:0,size:0,second:0,prestige:0,metalSpent:0,boosts:0,goldLeft:0}
      t.gangs++
      t.size+=p.army.length
      t.second+=second[p.id]||rules.rounds+1
      t.prestige+=p.prestige
      t.goldLeft+=p.stock[0]
      for (const r of g.reports) {
        t.metalSpent+=r.players[p.id].metal
        t.boosts+=r.players[p.id].boosts.length
      }
    }
  }
  console.log(n,'players')
  for (const t of Object.values(totals)) for (const k in t) if (k!=='gangs') t[k]=+(t[k]/t.gangs).toFixed(2)
  console.table(totals)
}
