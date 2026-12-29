import test from 'node:test'
import assert from 'node:assert/strict'
import {game,act,tick,view} from './game.js'
import {units} from './rules.js'

function setup(n=2) {
  return game(['A','B','C','D'].slice(0,n),0)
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
  return g
}
const pack=(gold,food=0,ids=[])=>({stock:[gold,food,0],ids})
const sale={give:pack(0,1),want:pack(5)}

test('income, turn rejection, purchase resets passes, stale cage ID',()=>{
  const g=setup(4)
  assert.throws(()=>act(g,g.order[1],{kind:'job',id:0}))
  move(g,'job',{id:1})
  assert.ok(g.players.every(p=>!p.stock[0]))
  runPhase(g,'Taktyka','job',{id:0})
  assert.deepEqual(g.players[g.actor].stock,[5,6,1])
  move(g,'pass')
  const cage=g.market.find(u=>u.price<=8)
  move(g,'buy',cage)
  assert.ok(g.players.every(p=>!p.passed))
  assert.throws(()=>move(g,'buy',cage))
  for (let i=0;i<3;i++) move(g,'pass')
  assert.equal(g.phase,'Rekrutacja')
  move(g,'pass')
  assert.equal(g.phase,'Handel')
})
test('deck, discount, expiry and rotating initiative',()=>{
  const g=setup(3), first=g.market.map(u=>u.id), initial=[...g.order]
  assert.equal(g.deck.length,20)
  for(let i=0;i<4;i++){
    runPhase(g,'Taktyka','job',{id:1})
    runPhase(g,'Rekrutacja','pass')
    runPhase(g,'Handel','ready')
    assert.equal(g.actor,initial[i%3])
    runPhase(g,'Intrygi','lock',{orders:[]})
    runPhase(g,'Rozliczenie','next')
    for (const u of g.market) {
      assert.equal(u.price,Math.max(units[u.type].min,units[u.type].price-2*u.age))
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
  for (const p of [s,b]) for(let slot=2;slot<10;slot++){
    const id=++g.serial
    p.army.push({slot,type:'orc',id,active:false})
  }
  const id=s.army[0].id
  move(g,'sell',{give:pack(0,0,[id]),want:pack(0,0,['orc'])})
  act(g,b.id,{kind:'accept',pay:pack(0,0,[b.army[2].id])})
  assert.ok(b.army.some(u=>u.id===id))
  assert.equal(b.army.length,10)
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
  assert.equal(g.phase,'Intrygi')
})

function intrigue(n=2) {
  const g=trade(n)
  runPhase(g,'Handel','ready')
  g.sites=[{key:'fort',name:'Twierdza',min:4,points:3,loot:[5,0,0]},
    {key:'guild',name:'Kontrakt',min:4,points:4,metal:2,loot:[2,0,0]}]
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
  assert.deepEqual(a.stock,[2,2,1])
  assert.equal(b.stock[0],11)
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
test('contract ties pay the metal fee once per gang, no prize',()=>{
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
test('a successful contract spends metal and awards prestige in the final round',()=>{
  const g=intrigue(), [a,b]=g.players
  g.round=8
  a.stock[2]=2
  a.army[0].type='cook'
  lock(g,a,'guild')
  lock(g,b)
  assert.equal(g.phase,'Koniec')
  assert.deepEqual(a.stock,[10,2,0])
  assert.equal(a.prestige,4)
  assert.equal(b.prestige,0)
})
