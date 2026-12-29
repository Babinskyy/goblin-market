import {randomInt} from 'node:crypto'
import {jobs, units, items, rules, label, cost, amounts} from './rules.js'
import {battle} from './battle.js'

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
  let slot=0
  while (p.army.some(v=>v.slot===slot)) slot++
  p.army.push({id:u.id,type:u.type,slot,active:slot<rules.active,item:null})
  p.priority.push(u.id)
}
function remove(p,u) {
  p.army.splice(p.army.indexOf(u),1)
  p.priority=p.priority.filter(id=>id!==u.id)
}
function draw(g) {
  if (!g.deck.length) g.deck=shuffle(Object.keys(units).flatMap(t=>Array(units[t].count).fill(t)))
  const type=g.deck.pop()
  return {id:++g.serial,type,age:0,price:units[type].price}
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
  g.pairs=[]
  g.bye=null
  for (const id of g.order) Object.assign(g.players[id],{job:null,passed:false,ready:false,rations:0})
  g.market=Array.from({length:rules.cages},(_,i)=>{
    const u=g.market[i]
    if (!u || ++u.age>=rules.lifetime) return draw(g)
    const d=units[u.type]
    return {...u,price:Math.max(d.min,d.price-u.age*rules.discount)}
  })
  phase(g,'Taktyka')
}
export function game(names,now=Date.now()) {
  check(names.length>=2 && names.length<=4)
  const g={round:0,now,turn:0,serial:0,history:[],reports:[],market:[],deck:[],byes:[],
    order:shuffle(names.keys()),players:[]}
  g.players=names.map((name,id)=>{
    const p={name,id,hp:rules.hp,stock:[0,0,0],army:[],priority:[],items:[]}
    for (let i=0;i<2;i++) place(p,{type:'warrior',id:++g.serial})
    return p
  })
  round(g)
  return g
}

function recruitment(g,p,a) {
  if (a.kind==='pass') {
    p.passed=true
    log(g,p.name+' kończy zakupy')
  } else {
    const i=g.market.findIndex(u=>u.id===a.id)
    const u=g.market[i]
    check(a.kind==='buy' && u && u.price===a.price,'Oferta targu uległa zmianie')
    check(p.army.length<rules.camp,'Pełny obóz')
    check(p.stock[0]>=u.price,'Brakuje złota')
    p.stock[0]-=u.price
    place(p,u)
    g.market[i]=draw(g)
    for (const id of g.order) g.players[id].passed=false
    log(g,p.name+' kupuje '+label(u)+' za '+u.price+' złota')
  }
  if (g.order.every(id=>g.players[id].passed)) {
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
    prepare(g)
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
    sold.forEach(u=>remove(s,u))
    bought.forEach(u=>remove(b,u))
    sold.forEach(u=>place(b,u))
    bought.forEach(u=>place(s,u))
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

function prepare(g) {
  phase(g,'Przygotowanie')
  if (g.order.length===3) {
    if (!g.byes.length) {
      do g.byes=shuffle(g.order)
      while (g.byes[0]===g.lastBye)
    }
    g.bye=g.lastBye=g.byes.shift()
  }
  const fighters=shuffle(g.order.filter(id=>id!==g.bye))
  while (fighters.length) g.pairs.push(fighters.splice(0,2))
}
function lock(g,p,auto) {
  if (g.bye!==p.id) {
    const priority=p.priority.map(id=>p.army.find(u=>u.id===id))
    const available=priority.find(u=>units[u.type].food<=p.stock[1])
    if (auto) {
      for (const u of [...priority].reverse()) {
        if (cost(p)<=p.stock[1]) break
        u.active=false
      }
      if (!cost(p) && available) {
        if (available.slot>=6) move(p,available,0)
        available.active=true
      }
    }
    check(cost(p)<=p.stock[1],'Brakuje żywności')
    check(cost(p)>0 || !available,'Wystaw co najmniej jedną jednostkę')
    p.spent=cost(p)
    p.stock[1]-=p.spent
  }
  if (next(g)===g.order[0]) settle(g)
  else turn(g,next(g))
}
function move(p,u,slot) {
  check(Number.isInteger(slot) && slot>=0 && slot<rules.camp)
  const other=p.army.find(v=>v.slot===slot)
  if (other) {
    other.slot=u.slot
    if (other.slot>=6) other.active=false
  }
  if (u.slot>=6 || slot>=6) u.active=slot<6
  u.slot=slot
}
function camp(g,p,a,auto) {
  if (a.kind==='lock') return lock(g,p,auto)
  const u=p.army.find(v=>v.id===a.id)
  switch (a.kind) {
    case 'ration':
      check(p.id!==g.bye && p.rations<rules.rationLimit && p.stock[0]>=rules.rationPrice)
      p.rations++
      p.stock[0]-=rules.rationPrice
      p.stock[1]++
      break
    case 'craft':
      check(typeof a.type==='string' && Object.hasOwn(items,a.type))
      check(p.items.length<rules.storage && p.stock[2]>=items[a.type][1])
      p.stock[2]-=items[a.type][1]
      p.items.push({id:++g.serial,type:a.type})
      break
    case 'discard':
      check(p.items.some(i=>i.id===a.id) && !p.army.some(v=>v.item===a.id),'Najpierw zdejmij przedmiot')
      p.items=p.items.filter(i=>i.id!==a.id)
      break
    case 'equip':
      check(u && (a.item===null || p.items.some(i=>i.id===a.item)))
      for (const v of p.army) if (v.item===a.item) v.item=null
      u.item=a.item
      break
    case 'move':
      check(u)
      move(p,u,a.slot)
      break
    case 'active':
      check(u && u.slot<6)
      u.active=!u.active
      break
    case 'first':
      check(u)
      p.priority=[u.id,...p.priority.filter(id=>id!==u.id)]
      break
    default: check(false)
  }
  g.until=g.now+rules.turn*1000
}
function settle(g) {
  const formation=p=>p.army.filter(u=>u.active).map(({id,type,slot,item})=>
    ({id,type,slot,gear:p.items.find(i=>i.id===item)?.type}))
  if (g.bye!==null) log(g,'Pauza — '+g.players[g.bye].name)
  for (const pair of g.pairs) {
    const players=pair.map(id=>g.players[id])
    const r=battle(...players.map(formation))
    r.round=g.round
    r.pair=pair
    r.before=players.map(p=>p.hp)
    if (r.winner===null) {
      players.forEach(p=>p.hp=Math.max(0,p.hp-rules.draw))
    } else {
      const w=players[r.winner], l=players[1-r.winner]
      l.hp=Math.max(0,l.hp-rules.loss)
      const dead=l.army.find(u=>u.id===r.out[1-r.winner][0])
      if (dead) {
        r.dead=label(dead)
        remove(l,dead)
      }
      r.loot=l.stock.map(n=>Math.floor(n*rules.loot))
      w.stock=add(w.stock,r.loot)
      l.stock=subtract(l.stock,r.loot)
    }
    r.after=players.map(p=>p.hp)
    g.reports.push(r)
  }
  for (const id of g.order) {
    const p=g.players[id]
    p.stock[1]=Math.min(rules.foodCap,p.stock[1])
    p.spent=0
    if (!p.hp) {
      log(g,p.name+' odpada')
      Object.assign(p,{army:[],items:[],stock:[0,0,0],priority:[]})
      g.byes=[]
    }
  }
  g.order.push(g.order.shift())
  g.order=g.order.filter(id=>g.players[id].hp)
  if (g.order.length<2) phase(g,'Koniec')
  else round(g)
}
export function act(g,id,a,auto=false) {
  const p=g.players[id]
  check(p?.hp && g.phase!=='Koniec' && (g.actor===id || g.phase==='Handel'),'To nie Twój ruch')
  switch (g.phase) {
    case 'Taktyka':
      check(a.kind==='job' && Number.isInteger(a.id) && jobs[a.id])
      p.job=a.id
      log(g,p.name+' — '+jobs[p.job][0])
      if (next(g)!==g.order[0]) return turn(g,next(g))
      for (const i of g.order) {
        const player=g.players[i]
        player.stock=add(player.stock,jobs[player.job][1])
      }
      return phase(g,'Rekrutacja')
    case 'Rekrutacja': return recruitment(g,p,a)
    case 'Handel': return trade(g,p,a)
    case 'Przygotowanie': return camp(g,p,a,auto)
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
    const kind={Taktyka:'job',Rekrutacja:'pass',Handel:'skip',Przygotowanie:'lock'}[g.phase]
    act(g,g.actor,{kind,id:0},true)
  }
}
export function view(g,me) {
  const {deck,byes,serial,seen,players,...publicState}=g
  return {...publicState,me,players:players.map(p=>{
    if (p.id===me) return p
    const {priority,spent,army,...data}=p
    return {...data,stock:add(p.stock,[0,spent||0,0]),army:army.map(({id,type})=>({id,type}))}
  })}
}
