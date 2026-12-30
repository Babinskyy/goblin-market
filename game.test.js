import test from 'node:test'
import assert from 'node:assert/strict'
import {frame} from './replay.js'
import {baseGame} from './fixtures.js'
import {game,act,tick,view} from './game.js'
import {units,rules,leaders,planStats,recruitPrice} from './rules.js'

function setup(n=2) {
  return baseGame(['A','B','C','D'].slice(0,n),0)
}
const move=(g,kind,data={})=>act(g,g.actor,{kind,...data})
function runPhase(g,phase,kind,data={}) {
  for (let i=0;i<5 && g.phase===phase;i++) move(g,kind,data)
  assert.notEqual(g.phase,phase)
}
function trade(n) {
  const g=setup(n)
  runPhase(g,'Taktyka','job',{id:0})
  runPhase(g,'Rekrutacja','pass')
  for (const p of g.players) p.stock=[8,3,1]
  return g
}
const pack=(gold,food=0,ids=[])=>({stock:[gold,food,0],ids})
const sale={give:pack(0,1),want:pack(5)}

test('income, turn rejection, one purchase per round, stale cage ID',()=>{
  const g=setup(4)
  assert.throws(()=>act(g,g.order[1],{kind:'job',id:0}))
  move(g,'job',{id:1})
  assert.ok(g.players.every(p=>p.stock[0]===rules.startGold))
  runPhase(g,'Taktyka','job',{id:0})
  assert.deepEqual(g.players[g.actor].stock,[10,5,0])
  move(g,'pass')
  const cage=g.market.find(u=>u.price<=g.players[g.actor].stock[0])
  move(g,'buy',cage)
  assert.throws(()=>act(g,g.order[1],{kind:'buy',...g.market[0]}))
  assert.throws(()=>move(g,'buy',cage))
  move(g,'pass')
  assert.equal(g.phase,'Rekrutacja')
  move(g,'pass')
  assert.equal(g.phase,'Handel')
})
test('deck, discount, expiry and rotating initiative',()=>{
  const g=setup(3), first=g.market.map(u=>u.id), initial=[...g.order]
  assert.equal(g.deck.length,15)
  assert.deepEqual(new Set([...g.deck,...g.market.map(u=>u.type)]),
    new Set(['warrior','hob','troll','rat','shaman','scavenger','orc','ogre']))
  for(let i=0;i<4;i++){
    runPhase(g,'Taktyka','job',{id:1})
    runPhase(g,'Rekrutacja','pass')
    runPhase(g,'Handel','ready')
    assert.equal(g.actor,initial[i%3])
    runPhase(g,'Planowanie','lock',{orders:[]})
    runPhase(g,'Rozliczenie','next')
    for (const u of g.market) {
      assert.equal(u.price,units[u.type].price-rules.discount*u.age)
      assert.equal(first.includes(u.id),i<2)
    }
  }
})
test('auction, invalid updates, declined bidder and actual payment',()=>{
  const g=trade(4), [a,b,c,d]=g.order
  move(g,'sell',sale)
  for (const id of [b,c]) act(g,id,{kind:'accept',pay:pack(5)})
  act(g,d,{kind:'reject'})
  assert.throws(()=>act(g,d,{kind:'bid',pay:pack(7)}))
  act(g,b,{kind:'bid',pay:pack(6)})
  assert.throws(()=>act(g,b,{kind:'bid',pay:pack(9)}))
  assert.deepEqual(g.offer.bids[b],pack(6))
  act(g,c,{kind:'bid',pay:pack(5,2)})
  for (const id of [b,c]) act(g,id,{kind:'confirm'})
  move(g,'choose',{id:c})
  assert.deepEqual(g.players[a].stock,[13,4,1])
  assert.deepEqual(g.players[b].stock,[8,3,1])
  assert.deepEqual(g.players[c].stock,[3,2,1])
})
test('exchange between full camps preserves IDs',()=>{
  const g=trade(), [s,b]=g.order.map(i=>g.players[i])
  for (const p of [s,b]) for(let slot=p.army.length;slot<rules.camp;slot++){
    const id=++g.serial
    p.army.push({slot,type:'orc',id,active:false})
  }
  const id=s.army[0].id
  move(g,'sell',{give:pack(0,0,[id]),want:pack(0,0,['orc'])})
  act(g,b.id,{kind:'accept',pay:pack(0,0,[b.army[2].id])})
  assert.ok(b.army.some(u=>u.id===id))
  assert.equal(b.army.length,rules.camp)
})
test('offer pauses idle clock, expiry restarts it',()=>{
  const g=trade()
  act(g,g.order[1],{kind:'ready'})
  tick(g,89000,g.order)
  move(g,'sell',sale)
  tick(g,91000,g.order)
  assert.ok(g.offer)
  tick(g,109000,g.order)
  assert.equal(g.idleUntil,199000)
  tick(g,199000,g.order)
  assert.equal(g.phase,'Planowanie')
})

function intrigue(n=2) {
  const g=trade(n)
  runPhase(g,'Handel','ready')
  for (const p of g.players) p.army=['warrior','warrior'].map(type=>({type,id:++g.serial}))
  g.sites=[{key:'fort',name:'Twierdza',min:2,points:3,loot:[5,0,0]},
    {key:'guild',name:'Napad',min:4,points:4,metal:2,loot:[2,0,0]}]
  return g
}
function lock(g,p,...keys) {
  act(g,p.id,{kind:'lock',orders:keys.map((key,i)=>({key,id:p.army[i].id}))})
}
test('simultaneous private plans, duplicate locks and theft after loot',()=>{
  const g=intrigue(), [a,b]=g.order.map(id=>g.players[id])
  a.stock[0]=0
  b.army[0].type='rat'
  const turn=g.turn
  lock(g,b,'steal'+a.id)
  assert.equal(g.turn,turn)
  assert.equal(view(g,a.id).players[b.id].plan,undefined)
  assert.equal(b.stock[1],3)
  assert.throws(()=>lock(g,b))
  lock(g,a,'fort')
  assert.equal(g.phase,'Rozliczenie')
  assert.equal(a.prestige,3)
  assert.deepEqual(a.stock,[3,2,1])
  assert.equal(b.stock[0],10)
  assert.match(g.reports[0].plans.join(),/Kradzież/)
})
test('invalid plans do not consume resources or lock players',()=>{
  const g=intrigue(), [a,b]=g.players
  assert.throws(()=>lock(g,a,'steal'+a.id))
  assert.throws(()=>lock(g,a,'guild'))
  assert.throws(()=>lock(g,a,'absent'))
  const task={id:a.army[0].id,key:'fort'}
  for (const orders of [[task,task],[{...task,id:b.army[0].id}]]) {
    assert.throws(()=>act(g,a.id,{kind:'lock',orders}))
  }
  a.stock[1]=1
  assert.throws(()=>lock(g,a,'guard','fort'))
  assert.equal(a.ready,false)
  assert.deepEqual(a.stock,[8,1,1])
})
test('guards intercept attacks, sabotage reduces strength before awards',()=>{
  const g=intrigue(3), [a,b,c]=g.players
  lock(g,a,'fort','guard')
  lock(g,b,'sabotage0','sabotage2')
  lock(g,c,'fort')
  assert.equal(a.prestige,3)
  assert.equal(c.prestige,0)
  assert.match(g.reports[0].lines.join(),/warta/)
})
test('expedition ties pay the metal fee once per gang, no prize',()=>{
  const g=intrigue()
  for (const p of g.players) {
    p.stock[2]=2
    lock(g,p,'guild','guild')
  }
  for (const p of g.players) {
    assert.equal(p.prestige,0)
    assert.deepEqual(p.stock,[8,1,0])
  }
  assert.match(g.reports[0].lines.join(),/Remis/)
})
test('room timeouts finish exactly eight rounds with all gangs',()=>{
  const g=setup(4)
  for(let i=0;i<200 && g.phase!=='Koniec';i++) tick(g,g.until,g.order)
  assert.equal(g.phase,'Koniec')
  assert.equal(g.round,8)
  assert.equal(g.reports.length,8)
  assert.equal(g.order.length,4)
  assert.throws(()=>move(g,'next'))
})
test('a successful expedition spends metal and awards prestige in the final round',()=>{
  const g=intrigue(), [a,b]=g.players
  g.round=8
  a.stock[2]=2
  a.army[0].type='orc'
  lock(g,a,'guild')
  lock(g,b)
  assert.equal(g.phase,'Koniec')
  assert.deepEqual(a.stock,[10,1,0])
  assert.equal(a.prestige,4)
  assert.equal(b.prestige,0)
})

test('one shared resolution deadline survives early confirmation and advances idle players',()=>{
  const g=intrigue(3)
  for (const p of g.players) lock(g,p)
  const deadline=g.until
  assert.equal(deadline-g.now,90000)
  act(g,g.order[2],{kind:'next'})
  assert.equal(g.until,deadline)
  tick(g,deadline-1,g.order)
  assert.equal(g.phase,'Rozliczenie')
  tick(g,deadline,g.order)
  assert.equal(g.phase,'Taktyka')
  assert.equal(g.round,2)
})

for (const n of [2,3,4]) test(`opening market for ${n} players, full prices and delayed refill`,()=>{
  const g=setup(n)
  const ids=new Set(g.market.map(u=>u.id))
  for (const p of g.players) {
    assert.deepEqual(p.stock,[9,0,0])
    assert.deepEqual(p.army.map(u=>u.type),['servant'])
    const [u]=p.army, key=g.sites[0].key
    ids.add(u.id)
    const plan=planStats(g,p,{[u.id]:key})
    assert.equal(plan.food,1)
    assert.equal(plan.scores[key],1)
  }
  assert.equal(ids.size,2*n)
  const types=['warrior','scavenger','rat','hob'].slice(0,n)
  assert.deepEqual(g.market.map(u=>u.type).sort(),[...types].sort())
  runPhase(g,'Taktyka','job',{id:2})
  for (const [i,id] of g.order.entries()) {
    const p=g.players[id], u=g.market.find(v=>v?.type===types[i])
    assert.equal(u.price,units[u.type].price)
    assert.equal(p.stock[0],10)
    act(g,id,{kind:'buy',id:u.id,price:u.price})
    assert.equal(p.stock[0],10-u.price)
    assert.equal(g.market.filter(Boolean).length,n-i-1)
  }
  assert.equal(g.phase,'Handel')
  runPhase(g,'Handel','ready')
  for (const p of g.players) lock(g,p)
  assert.deepEqual(g.market,Array(n).fill(null))
  runPhase(g,'Rozliczenie','next')
  assert.equal(g.market.length,n)
  assert.equal(new Set(g.market.map(u=>u.type)).size,n)
  assert.ok(g.market.every(u=>u.age===0 && u.price===units[u.type].price))
  runPhase(g,'Taktyka','job',{id:0})
  assert.throws(()=>move(g,'buy',g.market[0]),/Brakuje złota/)
})

test('refill skips duplicates of surviving offers even when only blocked cards remain',()=>{
  const g=setup(3)
  runPhase(g,'Taktyka','job',{id:0})
  const [sold,kept,expired]=g.market
  expired.age=rules.lifetime-1
  g.deck=[kept.type]
  move(g,'buy',sold)
  runPhase(g,'Rekrutacja','pass')
  runPhase(g,'Handel','ready')
  runPhase(g,'Planowanie','lock',{orders:[]})
  runPhase(g,'Rozliczenie','next')
  assert.equal(g.market[1].id,kept.id)
  assert.equal(g.market[1].price,kept.price-1)
  assert.notEqual(g.market[2].id,expired.id)
  assert.equal(new Set(g.market.map(u=>u.type)).size,3)
  assert.equal(g.deck.at(-1),kept.type)
})

test('boosts are private, require participants, and cost metal on top of entry even in a tie',()=>{
  const g=intrigue(), [a,b]=g.players
  const send=(p,boosts)=>act(g,p.id,{kind:'lock',orders:[{id:p.army[0].id,key:'guild'}],boosts})
  a.stock[2]=2
  assert.throws(()=>send(a,['guild']),/Za mało/)
  a.stock[2]=b.stock[2]=3
  for (const boosts of [['guild','guild'],['fort'],['absent'],'guild',null])
    assert.throws(()=>send(a,boosts),/wzmocnienie/)
  assert.equal(a.ready,false)
  send(a,['guild'])
  assert.ok(!('boosts' in view(g,b.id).players[a.id]))
  send(b,['guild'])
  assert.deepEqual(g.reports[0].events.at(-1).scores,[4,4])
  assert.ok(g.players.every(p=>!p.stock[2] && !p.prestige))
})

test('a troll absorbs two sabotage damage once, an orc on guard stops two attacks',()=>{
  const g=intrigue(), [a,b]=g.players
  a.army=[{id:1,type:'orc'},{id:2,type:'troll'}]
  b.army=['rat','hob','hob','warrior'].map((type,i)=>({id:i+3,type}))
  a.stock[1]=5
  b.stock[1]=4
  lock(g,a,'guard','fort')
  lock(g,b,'steal0','sabotage0','sabotage0','sabotage0')
  const [first,second,third,fourth,site]=g.reports[0].events
  assert.deepEqual([first.guard,second.guard],[1,1])
  assert.deepEqual([third.blocked,third.loss,fourth.blocked,fourth.loss],[2,1,0,2])
  assert.equal(site.scores[0],2)
})

test('the theft cap protects savings against multiple gangs in initiative order',()=>{
  const g=intrigue(3), [a,b,c]=g.order.map(id=>g.players[id])
  a.army[0].type='rat'
  lock(g,c)
  lock(g,b,'steal'+c.id)
  lock(g,a,'steal'+c.id)
  assert.deepEqual([a,b,c].map(p=>p.stock[0]),[10,8,6])
  assert.equal(g.reports[0].events.at(-1).capped,true)
})

test('private pairs without replacement, simultaneous picks and timeout',()=>{
  const g=game(['A','B','C','D'],0)
  const choices=g.players.map(p=>view(g,p.id).choices)
  assert.ok(choices.every(pair=>pair.length===2))
  assert.deepEqual(new Set(choices.flat()),new Set(Object.keys(leaders)))
  assert.equal(view(g,0).pairs,undefined)
  assert.throws(()=>act(g,0,{kind:'job',id:0}))
  assert.throws(()=>act(g,0,{kind:'leader',id:choices[1][0]}))
  const turn=g.turn
  act(g,0,{kind:'leader',id:choices[0][1]})
  assert.equal(g.turn,turn)
  assert.equal(view(g,1).players[0].leader,undefined)
  assert.equal(view(g,0).choices,undefined)
  assert.throws(()=>act(g,0,{kind:'leader',id:choices[0][0]}))
  tick(g,g.until,g.order)
  assert.equal(g.phase,'Taktyka')
  assert.deepEqual(g.players.map(p=>p.leader),choices.map((pair,i)=>pair[i===0?1:0]))
  assert.ok(g.players.every(p=>!p.ready))
})

test('cook only improves hunting and miser pays the displayed odd-round price',()=>{
  const g=setup(), [a,b]=g.order.map(i=>g.players[i])
  a.leader='miser'
  b.leader='cook'
  runPhase(g,'Taktyka','job',{id:1})
  assert.deepEqual(a.stock,[10,5,0])
  assert.deepEqual(b.stock,[10,6,0])
  const u=g.market[0]
  assert.throws(()=>move(g,'buy',u))
  move(g,'buy',{id:u.id,price:u.price-1})
  assert.equal(a.stock[0],11-u.price)
  assert.equal(recruitPrice({round:2},a,u),u.price)
})

test('red trades once before locking and can immediately boost',()=>{
  const g=intrigue(), [a,b]=g.players
  a.leader='red'
  assert.throws(()=>act(g,b.id,{kind:'convert'}))
  act(g,a.id,{kind:'convert'})
  assert.deepEqual(a.stock,[6,3,2])
  assert.throws(()=>act(g,a.id,{kind:'convert'}))
  act(g,a.id,{kind:'lock',orders:[{id:a.army[0].id,key:'fort'}],boosts:['fort']})
  lock(g,b)
  assert.equal(a.stock[2],1)
  runPhase(g,'Rozliczenie','next')
  assert.equal(a.usedRound,false)
})

test('trickster profits only once across both sides of a trade',()=>{
  const g=trade(), [a,b]=g.order
  g.players[b].leader='trickster'
  for (const id of [b,a]) {
    move(g,'sell',sale)
    act(g,id,{kind:'accept',pay:pack(5)})
  }
  assert.equal(g.players[b].stock[0],9)
})

test('rat king receives only one bank bonus and does not increase victim loss',()=>{
  const g=intrigue(), [a,b]=g.players
  a.leader='king'
  lock(g,a,'steal1','steal1')
  lock(g,b)
  assert.equal(a.stock[0],11)
  assert.equal(b.stock[0],6)
  const replay=frame(g.reports[0],g.reports[0].events.length)
  assert.deepEqual(replay.players.map(p=>p.stock[0]),[11,6])
  assert.deepEqual(g.reports[0].events.filter(e=>e.kind==='theft').map(e=>e.bonus),[1,0])
})

test('witch protection stays private and only cancels one damaging sabotage',()=>{
  const g=intrigue(), [a,b]=g.players
  a.leader='witch'
  act(g,0,{kind:'lock',orders:[{id:a.army[0].id,key:'fort'}],protect:true})
  assert.equal(view(g,1).players[0].protect,undefined)
  lock(g,b,'sabotage0','sabotage0')
  assert.equal(a.wardUsed,true)
  const [first,second]=g.reports[0].events
  assert.ok(first.cancelled)
  assert.equal(second.loss,2)
})

test('boss boosts only the first large group, scrapper improves both boosts',()=>{
  const g=intrigue(), p=g.players[0]
  p.army=Array.from({length:6},(_,id)=>({id,type:'rat'}))
  const plan=Object.fromEntries(p.army.map(u=>[u.id,u.id<3?'fort':'guild']))
  p.leader='boss'
  assert.deepEqual(planStats(g,p,plan).scores,{fort:4,guild:3})
  p.leader='scrapper'
  assert.deepEqual(planStats(g,p,plan,['fort','guild']),{scores:{fort:6,guild:6},food:6,metal:4})
})
