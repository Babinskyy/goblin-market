import test from 'node:test'
import assert from 'node:assert/strict'
import {game,act,view} from './game.js'
import {renderPreparation} from './preparation.js'

function prepare(names=['A','B']) {
  const g=game(names)
  for (const kind of ['job','pass','ready']) {
    for (const id of g.order) act(g,id,{kind,id:2})
  }
  assert.equal(g.phase,'Przygotowanie')
  return g
}
function render(g,me=g.actor,selection,local=false) {
  const room={local,members:g.players.map(()=>({online:true}))}
  const actions=[]
  const html=renderPreparation(view(g,me),room,selection,(text,cmd,disabled)=>{
    if (!disabled) actions.push(cmd)
    return text
  })
  return {html,actions,can:kind=>actions.some(a=>a.kind===kind)}
}
test('formation, reserve, selected unit, gear and local controls',()=>{
  const g=prepare(), p=g.players[g.actor], u=p.army[1]
  assert.ok(!render(g).can('first'))
  const initial=render(g,p.id,u.id)
  assert.equal(initial.html.match(/data-slot=/g).length,10)
  assert.ok(initial.can('first'))
  act(g,p.id,initial.actions.find(a=>a.kind==='craft'&&a.type==='armor'))
  const item=p.items[0].id
  assert.ok(render(g).can('discard'))
  act(g,p.id,{kind:'equip',id:u.id,item})
  act(g,p.id,{kind:'move',id:u.id,slot:8})
  const result=render(g,p.id,u.id,true)
  assert.ok(result.html.includes('data-gear="'+item+'"'))
  assert.ok(result.html.includes('data-equip="'+u.id+'"'))
  assert.match(result.html,/value="8" selected>Rezerwa 3/)
  assert.match(result.html,/\+5 HP/)
  for (const kind of ['active','first','discard']) assert.ok(!result.can(kind))
})
test('food deficit and mandatory deployment block confirmation',()=>{
  const g=prepare(), p=g.players[g.actor]
  p.stock[1]=1
  assert.match(render(g).html,/Brakuje 1 racji/)
  assert.ok(!render(g).can('lock'))
  act(g,p.id,{kind:'ration'})
  assert.ok(render(g).can('lock'))
  for (const u of p.army) act(g,p.id,{kind:'active',id:u.id})
  assert.match(render(g).html,/Wystaw jednostkę/)
  assert.ok(!render(g).can('lock'))
  p.stock[1]=0
  assert.ok(render(g).can('lock'))
})
test('waiting and locked players have no editing controls, bye allows crafting',()=>{
  const g=prepare(['A','B','C'])
  const waiting=render(g,g.order[1])
  assert.match(waiting.html,/id="clock"/)
  assert.doesNotMatch(waiting.html,/data-slot|data-equip/)
  assert.deepEqual(waiting.actions,[])
  while (g.actor!==g.bye) {
    const id=g.actor
    act(g,id,{kind:'lock'})
    assert.deepEqual(render(g,id).actions,[])
  }
  const bye=render(g)
  assert.match(bye.html,/Pauzujesz/)
  assert.ok(bye.can('craft')&&bye.can('lock'))
  assert.ok(!bye.can('ration')&&!bye.can('active'))
})
