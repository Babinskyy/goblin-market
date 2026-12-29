import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,act,view} from './game.js'
import {jobs,units,rules} from './rules.js'
import {renderMarket} from './market.js'

function render(g,id=g.actor,selection,local=true) {
  const commands=[]
  const room={local,members:g.players.map(()=>({online:true}))}
  const html=renderMarket(view(g,id),room,selection,(text,cmd,disabled)=>{
    if (!disabled) commands.push(cmd)
    return text
  })
  return {html,commands}
}
test('six cages, income choices and inspection before payout',()=>{
  const g=game(['A','B'])
  const u=g.market[4]
  const {html,commands}=render(g,g.actor,u.id)
  assert.ok(html.includes('data-phase="Taktyka"'))
  assert.equal(html.match(/data-unit=/g).length,6)
  assert.equal(html.match(/aria-pressed="true"/g).length,1)
  assert.ok(html.includes(units[u.type].info))
  assert.deepEqual(commands,jobs.map((_,id)=>({kind:'job',id})))
  const me=g.actor
  act(g,me,commands[0])
  const other=render(g,me,u.id,false)
  assert.deepEqual(other.commands,[])
  assert.match(other.html,/Twoja taktyka · Handel z karawaną/)
  assert.match(other.html,/id="clock"/)
})
test('selected cage purchase, stale selection and turn change',()=>{
  const g=game(['A','B'])
  for (const id of g.order) act(g,id,{kind:'job',id:0})
  const me=g.actor
  const u=g.market.findLast(v=>v.price<=8)
  const {commands}=render(g,me,u.id)
  assert.deepEqual(commands,[{kind:'buy',id:u.id,price:u.price},{kind:'pass'}])
  act(g,me,commands[0])
  assert.deepEqual(render(g,me,u.id,false).commands,[])
  const next=render(g,g.actor,u.id)
  assert.ok(next.html.includes('data-phase="Rekrutacja"'))
  assert.ok(!next.html.includes('data-unit="'+u.id+'"'))
  assert.match(next.html,/aria-pressed="true"/)
  g.players[g.actor].stock[0]=0
  assert.deepEqual(render(g).commands,[{kind:'pass'}])
  g.players[g.actor].army.length=rules.camp
  assert.match(render(g).html,/Pełny obóz/)
})
test('every unit has an illustration and last-round price information',()=>{
  const g=game(['A','B'])
  for (const type of Object.keys(units)) {
    Object.assign(g.market[0],{type,age:2,price:units[type].min})
    const {html}=render(g)
    const cell=html.split('class="cell">')[1].split('class="rails"')[0]
    if (['rat','hob','shaman','scavenger','ogre','troll'].includes(type)) {
      assert.ok(cell.includes(`src="/${type}.png"`))
      const png=readFileSync(new URL(`./assets/${type}.png`,import.meta.url))
      assert.equal(png.toString('ascii',1,4),'PNG')
      assert.equal(png[25],6,'Expected RGBA sprite')
    } else assert.match(cell,/atlas.png/)
    assert.match(html,/Ostatnia szansa/)
    assert.ok(html.includes(units[type].info))
  }
})
