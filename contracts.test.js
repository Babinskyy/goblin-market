import test from 'node:test'
import assert from 'node:assert/strict'
import {game,act,tick,view} from './game.js'
import {contracts,recordCamp,recordRound,scoreContracts} from './contracts.js'
import {chooseLeader} from './market.js'
import {planning} from './intrigue.js'
import {summary} from './replay.js'
import {rules} from './rules.js'

function draft(n=4) {
  const g=game(['Ada','Ola','Jan','Ewa'].slice(0,n),0,true)
  tick(g,g.until,g.order)
  assert.equal(g.phase,'Kontrakty')
  return g
}
const btn=text=>text
test('contracts use a separate private draft and a fresh deadline',()=>{
  const g=draft()
  assert.equal(g.until,2*rules.turn*1000)
  assert.deepEqual(new Set(g.pairs.flat()),new Set(Object.keys(contracts)))
  const state=view(g,0)
  assert.equal(state.pairs,undefined)
  assert.equal(state.choices.length,2)
  const hidden=chooseLeader(state,{local:true},btn,true)
  assert.doesNotMatch(hidden,/<article>/)
  assert.equal(chooseLeader(state,{local:true},btn,false).match(/<article>/g).length,2)
  assert.throws(()=>act(g,0,{kind:'contract',id:g.pairs[1][0]}))
  act(g,0,{kind:'contract',id:state.choices[1]})
  assert.throws(()=>act(g,0,{kind:'contract',id:state.choices[0]}))
  assert.equal(view(g,0).choices,undefined)
  assert.equal(view(g,1).players[0].contract,undefined)
  const pairs=g.pairs
  tick(g,g.until,g.order)
  assert.equal(g.phase,'Taktyka')
  assert.deepEqual(g.players.map(p=>p.contract.id),pairs.map((pair,i)=>pair[i===0?1:0]))
  assert.equal(view(g,1).players[0].contract,undefined)
  assert.ok(view(g,0,true).players.every(p=>!p.contract))
  assert.ok(!draft(2).pairs.flat().includes('merchant'))
})

test('handoff conceals goals, final balance reveals and scores them only once',()=>{
  const g=draft(2)
  g.pairs=[['thief','hunter'],['watch','collector']]
  tick(g,g.until,g.order)
  g.round=rules.rounds
  g.phase='Planowanie'
  const [a,b]=g.players
  a.stock[1]=1
  a.contract.progress=4
  b.prestige=2
  const screen=hidden=>planning(view(g,0,true),{local:true},btn,{order:[]},hidden)
  assert.doesNotMatch(screen(true),/Król złodziei/)
  assert.match(screen(false),/Król złodziei.*4\/5/)
  act(g,0,{kind:'lock',orders:[{id:a.army[0].id,key:'steal1'}]})
  act(g,1,{kind:'lock',orders:[]})
  assert.equal(g.phase,'Koniec')
  assert.equal(a.prestige,2)
  assert.equal(b.contract.bonus,0)
  assert.equal(view(g,1).players[0].contract.bonus,2)
  assert.equal(g.reports.at(-1).players[0].end.prestige,2)
  const html=summary(view(g,0),{local:true},btn)
  assert.match(html,/Wspólne zwycięstwo/)
  assert.match(html,/Król złodziei · \+2 ★/)
  assert.match(html,/Na warcie · cel niewykonany/)
})

const player=id=>({id:0,prestige:0,contract:{id,progress:0}})
test('collector retains the largest simultaneous collection and merchant counts distinct partners',()=>{
  const p=player('collector')
  p.army=['servant','rat','rat','hob','orc','ogre'].map(type=>({type}))
  recordCamp(p)
  p.army=[]
  recordCamp(p)
  assert.equal(p.contract.progress,5)
  const m=player('merchant')
  m.contract.partners=[]
  for (const id of [1,1,2]) recordCamp(m,{id})
  assert.equal(m.contract.progress,2)
  scoreContracts([m,p])
  assert.deepEqual([m.prestige,p.prestige],[1,1])
})

test('only actual losses count, with at most one sabotage per round',()=>{
  const thief=player('thief'), saboteur=player('saboteur'), watch=player('watch')
  const hit={kind:'sabotage',actor:0,target:1,loss:1}
  const theft={kind:'theft',actor:0,target:1,amount:2,bonus:1,night:1}
  recordRound(watch,[],[{...hit,target:0,loss:0},{...theft,target:0,amount:0}])
  assert.ok(!watch.contract.failed)
  recordRound(watch,[],[{...hit,target:0}])
  assert.ok(watch.contract.failed)
  for (const p of [thief,saboteur]) {
    recordRound(p,[],[{...hit,loss:0}])
    recordRound(p,[],[hit,hit,theft])
  }
  assert.equal(thief.contract.progress,2)
  assert.equal(saboteur.contract.progress,1)
})

test('expedition contracts distinguish solo, paid and simultaneous wins',()=>{
  const solo=player('lone'), hunter=player('hunter'), conqueror=player('conqueror')
  const easy={kind:'site',winner:0,site:{key:'fort'}}
  const hard={kind:'site',winner:0,site:{key:'bank',metal:2}}
  for (const p of [solo,hunter,conqueror]) {
    recordRound(p,[{key:'fort'},{key:'bank'},{key:'bank'}],[easy,hard])
    recordRound(p,[{key:'fort'},{key:'bank'}],[{...easy,winner:null},hard])
  }
  assert.equal(solo.contract.progress,2)
  assert.equal(hunter.contract.progress,2)
  assert.equal(conqueror.contract.progress,2)
  scoreContracts([solo,hunter,conqueror])
  assert.deepEqual([solo.prestige,hunter.prestige,conqueror.prestige],[0,2,1])
})

test('watch requires at least a tie after other bonuses',()=>{
  for (const prestige of [1,2]) {
    const watch=player('watch'), thief=player('thief')
    watch.prestige=prestige
    thief.contract.progress=5
    scoreContracts([watch,thief])
    assert.equal(watch.contract.bonus,prestige===2?2:0)
  }
})
