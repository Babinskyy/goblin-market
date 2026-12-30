import {contracts} from './contracts.js'
import {art,renderBoard} from './market.js'
import {boostPower,amounts,label,resources,rules,talentBonus,tasks,units} from './rules.js'

const stages={plans:'Plany',block:'Warta',sabotage:'Sabotaż',site:'Wyprawy',theft:'Kradzież',result:'Wynik'}
const sites=r=>r.events.filter(e=>e.kind==='site').map(e=>e.site)
const signed=n=>n>0?'+'+n:String(n)
const name=(p,me)=>p.name+(p.id===me?' (Ty)':'')
const portrait=u=>`<span class="portrait" title="${label(u)}">${art(u.type)}<span class="sr">${label(u)}</span></span>`

export function frame(r,index) {
  const players=r.players.map(p=>({...p,scores:{...p.scores},stock:[p.stock[0],p.stock[1]-p.food,p.stock[2]-p.metal]}))
  const steps=[{kind:'plans'},...r.events,{kind:'result'}]
  for (const e of steps.slice(1,index+1)) {
    if (e.kind==='sabotage') players[e.target].scores[e.site]-=e.loss
    if (e.kind==='site') for (const p of players) p.stock[2]+=e.salvage[p.id]
    if (e.kind==='site' && e.winner!==null) {
      const p=players[e.winner]
      p.prestige+=e.site.points+(e.bounty||0)
      p.stock=p.stock.map((n,i)=>n+e.site.loot[i])
    }
    if (e.kind==='theft') {
      players[e.target].stock[0]-=e.amount
      players[e.actor].stock[0]+=e.amount+(e.bonus||0)+(e.night||0)
    }
    if (e.kind==='result') for (const p of players) Object.assign(p,p.end)
  }
  return {players,steps,event:steps[index]}
}

function strength(p,key,score) {
  const assigned=p.army.filter(u=>u.key===key)
  const base=assigned.reduce((sum,u)=>sum+units[u.type].power,0)
  const boost=p.boosts.includes(key)?(p.boostPower??boostPower(p)):0
  const bonus=p.scores[key]-base-boost, loss=p.scores[key]-score
  return `${base} siły bazowej${bonus?' + '+bonus+' za talent':''}${boost?' + '+boost+' za metal':''}${loss?' − '+loss+' za sabotaż':''} = ${score} siły`
}

function plans(r,me) {
  const locations=sites(r)
  return `<div class="plan-grid">${r.players.map(p=>{
    const options=tasks({players:r.players,sites:locations},p)
    return `<article><h3>${name(p,me)}</h3>
      ${options.map(task=>{
        const team=p.army.filter(u=>u.key===task.key)
        if (!team.length) return ''
        const site=locations.find(s=>s.key===task.key)
        return `<div class="assignment"><b>${task.name}</b>${site?' · min. '+site.min+' siły':''}
          ${team.map(u=>{
            const d=units[u.type], bonus=site?talentBonus(u,team):0
            return `<div class="unit-cost">${portrait(u)}
              <div>${label(u)}${site?`<small>${d.power} siły${bonus?` <em>+${bonus} za talent</em>`:''}</small>`:''}</div>
              <span>${u.food??d.food} żywności</span></div>`
          }).join('')}
          ${site?.metal?`<small>Udział w wyprawie · ${site.metal} metalu raz za gang</small>`:''}
          ${p.boosts.includes(task.key)?'<small>Wzmocnienie · 1 metalu</small>':''}
          ${site?`<strong>⚔ ${strength(p,site.key,p.scores[site.key])}</strong>`:''}</div>`
      }).join('')||'<p>Pas · gang zostaje w obozie</p>'}
      <footer>Koszt całego planu <b>${amounts([0,p.food,p.metal])||'0'}</b></footer></article>`
  }).join('')}</div>`
}

function attack(r,e,me) {
  const from=r.players[e.actor], to=r.players[e.target]
  const u=from.army.find(v=>v.id===e.unit), guard=to.army.find(v=>v.id===e.guard)
  const theft=u.key.startsWith('steal')
  let result
  if (e.cancelled) result='Stary Wiedźmiarz anuluje sabotaż'
  else if (guard) result=label(guard)+' blokuje '+(theft?'kradzież':'sabotaż')
  else if (theft) result=e.amount?`${to.name} −${e.amount} → ${from.name} +${e.amount} złota`:e.capped?'Gang stracił już maksymalną kwotę w tej rundzie':'Brak złota do kradzieży'
  else result=(e.blocked?`Troll blokuje ${e.blocked} siły sabotażu. `:'')+(e.loss?`${sites(r).find(s=>s.key===e.site).name} · ${to.name} traci ${e.loss} siły
    <div class="meter" style="--before:100%;--after:${100*(e.before-e.loss)/e.before}%"></div>
    ${e.before} → ${e.before-e.loss}`:e.blocked?sites(r).find(s=>s.key===e.site).name:'Sabotaż bez celu · rywal nie ma już siły na wyprawach')
  return `<h2>${theft?'Kradzież':'Sabotaż'}</h2><div class="duel">
    <div>${portrait(u)}<b>${name(from,me)}</b><small>${label(u)}</small></div>
    <div>${art(guard?'armor':theft?'coin':'poison')}${guard?'Blokada':theft?'←':'→'}</div>
    <div>${guard?portrait(guard):art(theft?'gold':'sword')}<b>${name(to,me)}</b></div></div>
    <div class="verdict">${result}${e.night?' · Noc złodziei +1 złota z banku':''}${e.bonus?' · Szczurzy Król +1 złota z banku':''}</div>`
}

function contest(r,e,me) {
  const {site:s,scores,winner}=e, best=Math.max(...scores), max=Math.max(s.min,best)
  const participants=r.players.filter(p=>p.scores[s.key]>0)
  const outcome=!participants.length?'Nikt nie wysłał tu goblinów':
    winner!==null?`${winner===me?'Wygrywasz':'Wygrywa '+r.players[winner].name}! <span class="prize" data-winner="${winner}">+${s.points+(e.bounty||0)} ★${e.bounty?' (w tym +1 za lidera)':''} · ${amounts(s.loot)}</span>`:
    best<s.min?'Za mało siły · nikt nie osiągnął minimum':'Remis na pierwszym miejscu · łup przepada'
  return `<h2>${s.name}</h2><p>Wyprawa · minimum ${s.min} siły</p>
    ${participants.map(p=>`<div class="race ${p.id===winner?'leader':''}">
      <b>${name(p,me)}</b><div>${p.army.filter(u=>u.key===s.key).map(portrait).join('')}</div>
      <strong>⚔ ${scores[p.id]}</strong>
      <small>${strength(p,s.key,scores[p.id])}${e.salvage[p.id]?' · Padlinożerca +'+e.salvage[p.id]+' metalu':''}</small>
      <div class="meter" style="--after:${scores[p.id]*100/max}%;--min:${s.min*100/max}%"></div></div>`).join('')}
    <div class="verdict">${outcome}</div>`
}

function balance(r,me) {
  const ranking=[...r.players].sort((a,b)=>b.end.prestige-a.end.prestige)
  const delta=n=>`<span class="${n>0?'gain':n<0?'expense':''}">${signed(n)}</span>`
  return `<h2>Bilans rozliczenia</h2><p>Od zatwierdzenia planów do końca rundy</p>
    <table><thead><tr><th>Gang</th>${resources.map((v,i)=>`<th>${art(['coin','ration','bar'][i])}<span class="sr">${v}</span></th>`).join('')}<th>★ Prestiż</th></tr></thead>
    <tbody>${ranking.map(p=>`<tr class="${p.end.prestige===ranking[0].end.prestige?'leader':''}"><th>${name(p,me)}</th>
      ${p.stock.map((n,i)=>`<td>${delta(p.end.stock[i]-n)}</td>`).join('')}
      <td>${p.end.prestige} (${delta(p.end.prestige-p.prestige)})</td></tr>`).join('')}</tbody></table>
    ${ranking[0].contract?`<h3>Tajne cele osobiste</h3>${ranking.map(p=>{
      const {id,bonus}=p.contract
      return `<p><b>${name(p,me)} · ${contracts[id].name} · ${bonus?'+'+bonus+' ★':'cel niewykonany'}</b> · ${contracts[id].info}</p>`
    }).join('')}`:''}
    ${ranking.filter(p=>p.discard).map(p=>`<p>${p.name} · utracono ${p.discard} żywności ponad limit (${r.foodCap??rules.foodCap}).</p>`).join('')}`
}

export function report(r) {
  return `<button data-replay="${r.round}">Przejrzyj rozliczenie</button>
    ${r.event?'<p>'+r.event+'</p>':''}
    <h3>Odkryte plany</h3>${r.plans.map(l=>`<p>${l}</p>`).join('')}
    <h3>Przebieg rundy</h3>${r.lines.map(l=>`<p>${l}</p>`).join('')}`
}

export function replay(r,state,me,action='',current=frame(r,state.index)) {
  const {index}=state, {steps,event:e}=current
  const labels=[...new Set(steps.map(step=>stages[step.kind]))]
  const last=e.kind==='result'
  const stage=stages[e.kind]
  const group=steps.filter(step=>stages[step.kind]===stage)
  const control=(key,text,disabled=false)=>`<button data-play="${key}" ${disabled?'disabled':''}>${text}</button>`
  return `<div class="replay">
    <div class="progress">${labels.map(l=>`<span ${l===stage?'aria-current="step"':''}>${l}${l===stage && group.length>1?' '+(group.indexOf(e)+1)+'/'+group.length:''}</span>`).join('')}</div>
    <section aria-live="polite">${last?balance(r,me):e.kind==='plans'?plans(r,me):e.kind==='site'?contest(r,e,me):attack(r,e,me)}</section>
    <div class="commit"><b>${index+1} / ${steps.length}</b>
      ${control('back','Wstecz',!index)}
      ${last?control('restart','↻ Od początku'):control('forward','Dalej ›')+control('skip','Bilans')}
      ${action}</div>
    </div>`
}

export function summary(g,room,btn,state) {
  const r=g.reports.at(-1), end=g.phase==='Koniec'
  state??={index:r.events.length+1}
  const current=frame(r,state.index), {players,event}=current
  const last=event.kind==='result'
  const best=Math.max(...players.map(p=>p.prestige))
  const winners=players.filter(p=>p.prestige===best)
  const title=end && last?(winners.length>1?'Wspólne zwycięstwo · ':'Wygrywa ')+winners.map(v=>v.name).join(', '):stages[event.kind]
  const ready=g.players[g.me].ready
  const action=end?(last && room.host?btn(room.local?'Rewanż':'Powrót do lobby',{kind:'reset'},false,true):''):
    `<div class="round-ready"><b id="clock"></b>
      ${btn(ready?'Czekamy na pozostałych':room.local?'Następna runda':'Gotowy · następna runda',{kind:'next'},ready,true)}</div>`
  const board={...g,players:g.players.map((p,i)=>({...p,stock:players[i].stock,prestige:players[i].prestige}))}
  return renderBoard(board,room,title,'',replay(r,state,room.local?null:g.me,action,current),false)
}
