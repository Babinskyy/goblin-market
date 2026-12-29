import test from 'node:test'
import assert from 'node:assert/strict'
import {game,act,tick,view} from './game.js'
import {battle} from './battle.js'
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
test('deck, discount, expiry and three unique byes',()=>{
  const g=setup(3), first=g.market.map(u=>u.id), byes=[]
  assert.equal(g.deck.length,20)
  for(let i=0;i<4;i++){
    runPhase(g,'Taktyka','job',{id:1})
    runPhase(g,'Rekrutacja','pass')
    runPhase(g,'Handel','ready')
    byes.push(g.bye)
    runPhase(g,'Przygotowanie','lock')
    for (const u of g.market) {
      assert.equal(u.price,Math.max(units[u.type].min,units[u.type].price-2*u.age))
      assert.equal(first.includes(u.id),i<2)
    }
  }
  assert.equal(new Set(byes.slice(0,3)).size,3)
  assert.notEqual(byes[2],byes[3])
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
test('exchange between full camps leaves equipment with owner',()=>{
  const g=trade(), [s,b]=g.order.map(i=>g.players[i])
  for (const p of [s,b]) for(let slot=2;slot<10;slot++){
    const id=++g.serial
    p.army.push({slot,type:'orc',id,active:false})
    p.priority.push(id)
  }
  const id=s.army[0].id
  s.items.push({id:99,type:'sword'})
  s.army[0].item=99
  move(g,'sell',{give:pack(0,0,[id]),want:pack(0,0,['orc'])})
  act(g,b.id,{kind:'accept',pay:pack(0,0,[b.army[2].id])})
  assert.equal(b.army.find(u=>u.id===id).item,null)
  assert.equal(s.items.length,1)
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
  assert.equal(g.phase,'Przygotowanie')
})
test('food, crafting, privacy and settlement',()=>{
  const g=trade()
  runPhase(g,'Handel','ready')
  const [a,b]=g.order, p=g.players[a]
  p.stock=[9,1,2]
  assert.throws(()=>move(g,'lock'))
  move(g,'ration')
  move(g,'ration')
  assert.throws(()=>move(g,'ration'))
  move(g,'craft',{type:'sword'})
  const item=p.items[0].id
  for (const u of p.army) move(g,'equip',{id:u.id,item})
  assert.equal(p.army[0].item,null)
  move(g,'lock')
  assert.deepEqual(p.stock,[5,1,0])
  const publicView=view(g,b)
  assert.equal(publicView.players[a].stock[1],3)
  assert.ok(!('deck' in publicView || 'slot' in publicView.players[a].army[0]))
  assert.throws(()=>act(g,a,{kind:'lock'}))
  g.players[b].stock=[9,4,4]
  move(g,'active',{id:g.players[b].army[1].id})
  move(g,'lock')
  assert.deepEqual(g.reports[0].loot,[2,0,1])
  assert.equal(g.players[b].army.length,1)
  assert.equal(g.players[b].hp,9)
})
const unit=(id,type,slot=0,gear)=>({id,type,slot,gear})
test('simultaneous knockouts, explosions, immutable inputs',()=>{
  const sides=[[unit(1,'sapper')],[unit(2,'warrior',0,'sword')]]
  const r=battle(...sides)
  assert.deepEqual(battle(...sides),r)
  assert.equal(r.winner,null)
  assert.equal(r.log.filter(l=>l.includes('wybuch')).length,1)
  assert.deepEqual(r.out,[[1],[2]])
})
test('all unit types and equipment produce deterministic duels',()=>{
  for (const type of Object.keys(units)) for(const gear of ['armor','poison','bow','life','sword','amulet']){
    const sides=[[unit(1,'orc'),unit(2,type,3,gear)],[unit(3,'troll'),unit(4,'witch',3)]]
    const r=battle(...sides)
    assert.deepEqual(r,battle(...sides))
    assert.ok(r.tick>0 && r.tick<=20)
  }
})
for (const n of [2,3,4]) test('full match with '+n+' players',()=>{
  const g=setup(n)
  for(let i=0;i<50 && g.phase!=='Koniec';i++) {
    runPhase(g,'Taktyka','job',{id:2})
    runPhase(g,'Rekrutacja','pass')
    runPhase(g,'Handel','ready')
    if (i===0) {
      move(g,'craft',{type:'sword'})
      const p=g.players[g.actor]
      move(g,'equip',{id:p.army[0].id,item:p.items[0].id})
    }
    runPhase(g,'Przygotowanie','lock')
    assert.ok(g.players.every(p=>p.stock.every(x=>x>=0)))
  }
  assert.equal(g.phase,'Koniec')
  assert.ok(g.order.length<=1)
})

test('goblin bonuses stack, orc blocks direct damage only',()=>{
  const r=battle([unit(1,'warrior'),unit(2,'hob',1),unit(3,'ogre',2)],
    [unit(4,'orc'),unit(5,'orc',1),unit(6,'orc',2)])
  assert.match(r.log[0],/#1 → .*#4  -3 HP/)
  assert.ok(r.log.some(l=>l.includes('#3 → Ork tarczownik #5  -2 HP (rozmach)')))
})
test('witch halves healing on the following tick and troll attacks every other tick',()=>{
  const r=battle([unit(1,'witch')],[unit(2,'troll')])
  assert.ok(r.log.includes('2 · Troll #2 → Troll #2  +1 HP (troll)'))
  assert.ok(!r.log.some(l=>l.startsWith('1 · Troll')))
})
test('rat selects back row while archer and crossbow attack from cover',()=>{
  const r=battle([unit(1,'rat'),unit(2,'warrior',3,'bow')],
    [unit(3,'orc'),unit(4,'archer',3)])
  assert.match(r.log[0],/#1 → .*#4/)
  assert.ok(r.log.some(l=>l.startsWith('1 · Goblin wojownik #2 →')))
  assert.ok(r.log.some(l=>l.startsWith('1 · Goblin łucznik #4 →')))
})
test('shaman, cook, talisman, poison and armor',()=>{
  const r=battle([unit(1,'hob',0,'life'),unit(2,'cook',3),unit(3,'shaman',4)],
    [unit(4,'orc',0,'poison')])
  for(const [tick,source] of [[2,'trucizna'],[2,'szaman'],[3,'talizman'],[4,'kucharz']])
    assert.ok(r.log.some(l=>l.startsWith(tick+' ·') && l.endsWith('('+source+')')),source)
  assert.equal(battle([unit(1,'warrior',0,'armor')],[unit(2,'warrior')]).winner,0)
})
test('scavenger with amulet gains both bonuses after allied knockout',()=>{
  const r=battle([unit(1,'rat'),unit(2,'scavenger',1,'amulet')],[unit(3,'ogre')])
  assert.ok(r.log.includes('2 · Padlinożerca #2 → Ogr #3  -4 HP (atak)'))
})
test('three down to two, last survivor and eliminated first seat',()=>{
  const g=trade(4), [a,b,c,d]=g.order
  g.players[a].hp=1
  runPhase(g,'Handel','ready')
  runPhase(g,'Przygotowanie','lock')
  assert.deepEqual(g.order,[b,c,d])
  assert.throws(()=>act(g,a,{kind:'ready'}))
  runPhase(g,'Taktyka','job',{id:1})
  runPhase(g,'Rekrutacja','pass')
  runPhase(g,'Handel','ready')
  const [x,y]=g.pairs[0]
  g.players[x].hp=1
  runPhase(g,'Przygotowanie','lock')
  assert.equal(g.order.length,2)
  g.players[y].hp=1
  runPhase(g,'Taktyka','job',{id:1})
  runPhase(g,'Rekrutacja','pass')
  runPhase(g,'Handel','ready')
  runPhase(g,'Przygotowanie','lock')
  assert.equal(g.phase,'Koniec')
  assert.equal(g.order.length,1)
  assert.notEqual(g.order[0],y)
})

test('scavenger benefits from the banner and cook and counts for warriors',()=>{
  const team=[unit(1,'warrior'),unit(2,'scavenger',1,'armor'),unit(3,'hob',2),unit(4,'cook',3)]
  const {log}=battle(team,[unit(5,'troll',0,'armor'),unit(6,'troll',1)])
  assert.ok(log.includes('1 · Padlinożerca #2 → Troll #6  -3 HP (atak)'))
  assert.ok(log.includes('1 · Goblin wojownik #1 → Troll #5  -5 HP (atak)'))
  assert.ok(log.includes('4 · Goblin kucharz #4 → Padlinożerca #2  +2 HP (kucharz)'))
})

test('ogre has more health but troll wins a single-target duel',()=>{
  assert.ok(units.ogre.hp>units.troll.hp)
  assert.ok(units.troll.atk>2*units.ogre.atk)
  const duel=battle([unit(1,'ogre')],[unit(2,'troll')])
  assert.equal(duel.winner,1)
  assert.equal(duel.tick,4)
})
