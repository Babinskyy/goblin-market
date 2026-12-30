import {contracts,recordCamp} from './contracts.js'
import {randomInt} from 'node:crypto'
import {leaders,recruitPrice,income,jobs, units, trips, rules, label, tasks, planStats, amounts} from './rules.js'
import {drawEvent} from './round-events.js'
import {resolve} from './resolution.js'

export function check(ok, message='Niedozwolony ruch') {
  if (!ok) throw new Error(message)
}
function shuffle(values) {
  const a = [...values]
  for (let i=a.length-1;i>0;i--) {
    const j = randomInt(i+1)
    ;[a[i],a[j]] = [a[j],a[i]]
  }
  return a
}
const log = (g,text) => g.history.push({round:g.round,time:g.now,text})
const next = g => g.order[(g.order.indexOf(g.actor)+1)%g.order.length]
const add = (a,b) => a.map((n,i)=>n+b[i])
const subtract = (a,b) => a.map((n,i)=>n-b[i])
function place(p,u) {
  p.army.push({id:u.id,type:u.type})
}
function remove(p,u) {
  p.army.splice(p.army.indexOf(u),1)
}
function deck() {
  return shuffle(Object.keys(units).flatMap(t=>Array(units[t].count).fill(t)))
}
function openingDeck(size) {
  const rest=deck(), first=['warrior','scavenger','rat','hob'].slice(0,size)
  for (const type of first) rest.splice(rest.indexOf(type),1)
  return rest.concat(shuffle(first))
}
function refreshMarket(g) {
  // Reserve every surviving type before filling any gaps, regardless of slot order.
  const market=g.market.map(u=>{
    if (!u || u.age+1>=rules.lifetime) return null
    return {...u,age:u.age+1,price:u.price-rules.discount}
  })
  const occupied=new Set(market.filter(Boolean).map(u=>u.type))
  const available=type=>!occupied.has(type)
  g.market=market.map(u=>{
    if (u) return u
    // Keep skipped copies for later rounds, ahead of the next shuffled deck.
    if (!g.deck.some(available)) g.deck.unshift(...deck())
    const [type]=g.deck.splice(g.deck.findLastIndex(available),1)
    occupied.add(type)
    return {id:++g.serial,type,age:0,price:units[type].price}
  })
}
function turn(g,id,seconds=rules.turn) {
  g.actor=id
  g.turn++
  g.until=g.now+seconds*1000
}
function phase(g,name) {
  g.phase=name
  turn(g,g.order[0])
}
function round(g) {
  g.round++
  g.sites=trips.map(pool=>({...pool[randomInt(pool.length)]}))
  drawEvent(g)
  for (const p of g.players) Object.assign(p,{usedRound:false,job:null,passed:false,ready:false})
  refreshMarket(g)
  phase(g,'Taktyka')
}
export function game(names,now=Date.now(),secretGoals=false) {
  check(names.length>=2 && names.length<=4)
  const g={secretGoals,round:0,now,turn:0,serial:0,history:[],reports:[],market:names.map(()=>null),deck:openingDeck(names.length),
    order:shuffle(names.keys()),players:[]}
  g.players=names.map((name,id)=>({name,id,prestige:0,stock:[rules.startGold,0,0],army:[{id:++g.serial,type:'servant'}]}))
  const pool=shuffle(Object.keys(leaders))
  g.pairs=names.map(()=>pool.splice(0,2))
  phase(g,'Przywódcy')
  return g
}

function recruitment(g,p,a) {
  if (a.kind==='pass') {
    log(g,p.name+' kończy zakupy')
  } else {
    const i=g.market.findIndex(u=>u && u.id===a.id)
    const u=g.market[i]
    check(a.kind==='buy' && u && recruitPrice(g,p,u)===a.price,'Oferta targu uległa zmianie')
    check(p.army.length<rules.camp,'Pełny obóz')
    check(p.stock[0]>=a.price,'Brakuje złota')
    p.stock[0]-=a.price
    place(p,u)
    recordCamp(p)
    g.market[i]=null
    log(g,p.name+' kupuje '+label(u)+' za '+a.price+' złota')
  }
  p.passed=true
  if (next(g)===g.order[0]) {
    phase(g,'Handel')
    g.seen=[]
  } else turn(g,next(g))
}

// Only one offer can be open. No other spending is possible until it closes.
function bundle(data,p) {
  const {stock,ids}=data
  check(Array.isArray(stock) && stock.length===3 && stock.every(n=>Number.isSafeInteger(n)&&n>=0),
    'Podaj całkowite ilości zasobów')
  check(Array.isArray(ids) && ids.length<=rules.camp && (stock.some(Boolean)||ids.length),
    'Obie strony muszą coś przekazać')
  if (!p) {
    check(ids.every(t=>typeof t==='string' && Object.hasOwn(units,t)))
    return {stock,ids}
  }
  check(stock.every((n,i)=>n<=p.stock[i]),'Brakuje zasobów')
  check(new Set(ids).size===ids.length && ids.every(id=>p.army.some(u=>u.id===id)),
    'Sprawdź wybrane jednostki')
  return {stock,ids}
}
function payment(g,p,data,initial) {
  const o=g.offer, seller=g.players[o.seller]
  const b=bundle(data,p)
  if (initial) {
    const types=b.ids.map(id=>p.army.find(u=>u.id===id).type)
    check(b.stock.every((n,i)=>n===o.want.stock[i]) &&
      types.sort().join() === [...o.want.ids].sort().join(),'Zapłata nie odpowiada ofercie')
  }
  const diff=b.ids.length-o.give.ids.length
  check(p.army.length-diff<=rules.camp && seller.army.length+diff<=rules.camp,
    'Po wymianie zabraknie miejsca w obozie')
  return b
}
function idle(g) {
  g.idleUntil=!g.offer && g.order.some(id=>g.players[id].ready) ? g.now+rules.idle*1000 : null
  g.seen=[]
}
function advanceTrade(g,skip) {
  const waiting=g.order.filter(id=>!g.players[id].ready)
  if (!waiting.length || (g.idleUntil && g.now>=g.idleUntil && waiting.every(id=>g.seen.includes(id)))) {
    g.idleUntil=null
    for (const p of g.players) p.ready=false
    phase(g,'Planowanie')
    return
  }
  if (skip || !waiting.includes(g.actor)) {
    do turn(g,next(g))
    while (!waiting.includes(g.actor))
  }
}
function close(g,buyer) {
  const o=g.offer, s=g.players[o.seller]
  if (buyer!==undefined) {
    const b=g.players[buyer], pay=o.bids[buyer]
    const sold=s.army.filter(u=>o.give.ids.includes(u.id))
    const bought=b.army.filter(u=>pay.ids.includes(u.id))
    const describe=(pack,army)=>[amounts(pack.stock),...army.map(label)].filter(Boolean).join(', ')
    log(g,s.name+' oddaje '+describe(o.give,sold)+' ↔ '+b.name+' oddaje '+describe(pay,bought))
    s.stock=add(subtract(s.stock,o.give.stock),pay.stock)
    b.stock=add(subtract(b.stock,pay.stock),o.give.stock)
    if (g.eventKey==='blackMarket' && !g.tradeBonusPaid) {
      g.tradeBonusPaid=true
      s.stock[0]++
      b.stock[0]++
      log(g,'Czarny rynek · '+s.name+' i '+b.name+' otrzymują po 1 złota z banku')
    }
    for (const player of [s,b]) if (player.leader==='trickster' && !player.usedRound) {
      player.usedRound=true
      player.stock[0]++
      log(g,player.name+' · Krętacz · +1 złota z banku')
    }
    sold.forEach(u=>remove(s,u))
    bought.forEach(u=>remove(b,u))
    sold.forEach(u=>place(b,u))
    bought.forEach(u=>place(s,u))
    recordCamp(s,b)
    recordCamp(b,s)
  } else log(g,'Oferta gracza '+s.name+' wygasła')
  g.offer=null
  idle(g)
  advanceTrade(g,true)
}
function stage(g) {
  const o=g.offer, buyers=Object.keys(o.bids).map(Number)
  if (o.stage==='Wybór') return close(g)
  if (buyers.length<=1) return close(g,buyers[0])
  o.stage=o.stage==='Zgłoszenia'?'Licytacja':'Wybór'
  o.pending=o.stage==='Wybór'?[o.seller]:buyers
  turn(g,o.seller,rules.offer)
}
function trade(g,p,a) {
  const o=g.offer, id=p.id
  if (a.kind==='ready') {
    p.ready=!p.ready
    if (!o) {
      if (!g.idleUntil || !g.order.some(i=>g.players[i].ready)) idle(g)
      advanceTrade(g,false)
    }
    return
  }
  if (!o) {
    check(id===g.actor)
    if (a.kind==='skip') {
      if (!g.seen.includes(id)) g.seen.push(id)
      advanceTrade(g,true)
      return
    }
    check(a.kind==='sell')
    g.offer={seller:id,give:bundle(a.give,p),want:bundle(a.want),bids:{},
      stage:'Zgłoszenia', pending:g.order.filter(i=>i!==id)}
    log(g,p.name+' wystawia ofertę')
    idle(g)
    turn(g,id,rules.offer)
    return
  }
  check(o.pending.includes(id),'Odpowiedź jest już zamknięta')
  if (o.stage==='Wybór') {
    check(a.kind==='choose' && Number.isInteger(a.id) && Object.hasOwn(o.bids,a.id))
    return close(g,a.id)
  }
  if (o.stage==='Zgłoszenia') {
    check(['accept','reject'].includes(a.kind))
    if (a.kind==='accept') o.bids[id]=payment(g,p,a.pay,true)
  } else {
    if (a.kind==='bid') {
      o.bids[id]=payment(g,p,a.pay,false)
      return
    }
    check(a.kind==='confirm')
  }
  o.pending=o.pending.filter(i=>i!==id)
  if (!o.pending.length) stage(g)
}

function lock(g,p,a) {
  check(a.kind==='lock' && !p.ready && Array.isArray(a.orders) && a.orders.length<=p.army.length)
  const plan={}, options=tasks(g,p)
  for (const {id,key} of a.orders) {
    check(p.army.some(u=>u.id===id) && !plan[id] && options.some(t=>t.key===key),'Nieprawidłowe zadanie')
    plan[id]=key
  }
  plan.order=a.orders.map(o=>o.id)
  const boosts=a.boosts===undefined?[]:a.boosts
  check(Array.isArray(boosts) && boosts.length<=g.sites.length && new Set(boosts).size===boosts.length &&
    boosts.every(key=>g.sites.some(s=>s.key===key) && Object.values(plan).includes(key)),'Nieprawidłowe wzmocnienie')
  const {food,metal}=planStats(g,p,plan,boosts)
  check(food<=p.stock[1] && metal<=p.stock[2],'Za mało żywności lub metalu')
  p.protect=p.leader==='witch' && !p.wardUsed && a.protect===true
  p.boosts=boosts
  p.plan=plan
  p.ready=true
  advancePlans(g)
}
function advancePlans(g) {
  const waiting=g.order.find(id=>!g.players[id].ready)
  if (waiting!==undefined) {
    g.actor=waiting
    return
  }
  if (g.phase==='Planowanie') {
    resolve(g)
    phase(g,g.round===rules.rounds?'Koniec':'Rozliczenie')
  } else {
    g.order.push(g.order.shift())
    round(g)
  }
}
export function act(g,id,a) {
  const p=g.players[id]
  check(p)
  if (g.pairs) {
    const leader=g.phase==='Przywódcy'
    check(a.kind===(leader?'leader':'contract') && !p.ready && g.pairs[id].includes(a.id),
      leader?'Wybierz jednego ze swoich przywódców':'Wybierz jeden ze swoich kontraktów')
    if (leader) p.leader=a.id
    else {
      p.contract={id:a.id,progress:0}
      if (a.id==='merchant') p.contract.partners=[]
      recordCamp(p)
    }
    p.ready=true
    g.actor=g.order.find(i=>!g.players[i].ready)
    if (g.actor!==undefined) return
    if (leader && g.secretGoals) {
      const pool=shuffle(Object.keys(contracts).filter(key=>key!=='merchant' || g.players.length>2))
      g.pairs=g.players.map(player=>{
        player.ready=false
        return pool.splice(0,2)
      })
      return phase(g,'Kontrakty')
    }
    delete g.pairs
    return round(g)
  }
  if (g.phase==='Taktyka') {
    check(a.kind==='job' && !p.ready && Number.isInteger(a.id) && jobs[a.id])
    p.job=a.id
    p.ready=true
    g.actor=g.order.find(i=>!g.players[i].ready)
    if (g.actor!==undefined) return
    for (const i of g.order) {
      const player=g.players[i]
      log(g,player.name+' — '+jobs[player.job][0])
      player.stock=add(player.stock,income(player,player.job))
      player.ready=false
    }
    return phase(g,'Rekrutacja')
  }
  if (g.phase==='Planowanie') {
    if (a.kind!=='convert') return lock(g,p,a)
    check(p.leader==='red' && !p.ready && !p.usedRound && p.stock[0]>=2)
    p.stock[0]-=2
    p.stock[2]++
    p.usedRound=true
    log(g,p.name+' · Ruda Złomiara · 2 złota za 1 metal')
    return
  }
  if (g.phase==='Rozliczenie') {
    check(a.kind==='next' && !p.ready)
    p.ready=true
    return advancePlans(g)
  }
  check(g.phase!=='Koniec' && (g.actor===id || g.phase==='Handel'),'To nie Twój ruch')
  switch (g.phase) {
    case 'Rekrutacja': return recruitment(g,p,a)
    case 'Handel': return trade(g,p,a)
  }
}
export function tick(g,now,online) {
  g.now=now
  if (g.phase==='Koniec') return
  if (g.offer) {
    if (now>=g.until) stage(g)
    return
  }
  if (g.phase==='Handel') {
    advanceTrade(g,false)
    for (let i=0;i<g.order.length && g.phase==='Handel' && !online.includes(g.actor);i++)
      act(g,g.actor,{kind:'skip'})
  }
  if (now>=g.until) {
    if (g.pairs) {
      const pairs=g.pairs, kind=g.phase==='Przywódcy'?'leader':'contract'
      while (g.pairs===pairs) act(g,g.actor,{kind,id:pairs[g.actor][0]})
      return
    }
    if (g.phase==='Taktyka') {
      while (g.phase==='Taktyka') act(g,g.actor,{kind:'job',id:0})
      return
    }
    if (['Planowanie','Rozliczenie'].includes(g.phase)) {
      const phase=g.phase
      while (g.phase===phase) act(g,g.actor,phase==='Planowanie'?{kind:'lock',orders:[]}:{kind:'next'})
      return
    }
    const kind={Rekrutacja:'pass',Handel:'ready'}[g.phase]
    act(g,g.actor,{kind,id:0})
  }
}
export function view(g,me,local=false) {
  const {deck,serial,seen,pairs,players,...publicState}=g
  if (pairs && !players[me].ready) publicState.choices=pairs[me]
  return {...publicState,me,players:players.map(({plan,boosts,protect,...p})=>{
    if (g.phase==='Taktyka' && p.id!==me) delete p.job
    if (g.phase==='Przywódcy' && p.id!==me) delete p.leader
    if (g.phase!=='Koniec' && (p.id!==me || (local && g.phase==='Rozliczenie'))) delete p.contract
    return p
  })}
}
