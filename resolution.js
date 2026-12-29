import {units,planStats,tasks,amounts,label,rules} from './rules.js'

export function resolve(g) {
  const lines=[],plans=[], attacks=[], guards=[], results=[], thefts=[]
  for (const p of g.players) {
    const {food,metal,scores}=planStats(g,p,p.plan)
    p.stock[1]-=food
    p.stock[2]-=metal
    results[p.id]=scores
    guards[p.id]=0
    const orders=[], options=tasks(g,p)
    for (const u of p.army) {
      const key=p.plan[u.id]
      if (!key) continue
      orders.push(label(u)+' → '+options.find(t=>t.key===key).name)
      if (key==='guard') guards[p.id]+=units[u.type].talent==='guard'?2:1
      else if (!Object.hasOwn(scores,key)) attacks.push({p,u,key})
    }
    plans.push(p.name+' · '+(orders.join(', ')||'Pas')+' · koszt '+(amounts([0,food,metal])||'0'))
    delete p.plan
  }
  // Rotating initiative, then roster order. Stolen gold cannot be stolen again tonight.
  for (const id of g.order) for (const {p,u,key} of attacks) {
    if (p.id!==id) continue
    const target=g.players[Number(key.at(-1))]
    const prefix=p.name+' → '+target.name+' · '
    if (guards[target.id]>0) {
      guards[target.id]--
      lines.push(prefix+'warta zatrzymała '+label(u))
    } else if (key.startsWith('steal')) {
      thefts.push({p,target,prefix,limit:units[u.type].talent==='steal'?3:1})
    } else {
      const scores=results[target.id]
      const site=g.sites.reduce((a,b)=>scores[a.key]>=scores[b.key]?a:b)
      const loss=Math.min(scores[site.key],units[u.type].talent==='sabotage'?4:2)
      scores[site.key]-=loss
      lines.push(prefix+(loss?'sabotaż · '+site.name+' −'+loss:'sabotaż bez celu'))
    }
  }
  for (const s of g.sites) {
    const best=Math.max(...results.map(r=>r[s.key]))
    const top=g.players.filter(p=>results[p.id][s.key]===best)
    let outcome=best<s.min?'Za mało siły':'Remis · łup przepada'
    if (best>=s.min && top.length===1) {
      const p=top[0]
      p.prestige+=s.points
      p.stock=p.stock.map((n,i)=>n+s.loot[i])
      outcome=p.name+' +'+s.points+' prestiżu · '+amounts(s.loot)
    }
    lines.push(s.name+' ('+g.players.map(p=>p.name+' '+results[p.id][s.key]).join(', ')+') · '+outcome)
  }
  const gains=g.players.map(()=>0)
  for (const {p,target,prefix,limit} of thefts) {
    const amount=Math.min(limit,target.stock[0])
    target.stock[0]-=amount
    gains[p.id]+=amount
    lines.push(prefix+'kradzież · '+amount+' złota')
  }
  for (const p of g.players) {
    p.stock[0]+=gains[p.id]
    p.stock[1]=Math.min(p.stock[1],rules.foodCap)
    p.ready=false
  }
  g.reports.push({round:g.round,plans,lines})
}
