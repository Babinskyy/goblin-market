import {planning,summary,guide,budget} from './intrigue.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,act,view} from './game.js'
import {jobs,units,rules} from './rules.js'
import {renderMarket} from './market.js'
import {renderTrade,preview} from './trade.js'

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
    if (['cook','rat','hob','shaman','scavenger','ogre','troll'].includes(type)) {
      assert.ok(cell.includes(`src="/${type}.png"`))
      const file=['rat','ogre'].includes(type) ? type+'-v2' : type
      const png=readFileSync(new URL(`./assets/${file}.png`,import.meta.url))
      assert.equal(png.toString('ascii',1,4),'PNG')
      assert.equal(png[25],6,'Expected RGBA sprite')
    } else assert.match(cell,/atlas.png/)
    assert.match(html,/Ostatnia szansa/)
    assert.ok(html.includes(units[type].info))
  }
})


function tradeView(g,id,local=true) {
  const actions={}
  const html=renderTrade(view(g,id),{local,members:g.players.map(()=>({online:true}))},
    (text,cmd,disabled)=>{
      if (!disabled) actions[text]=cmd
      return text
    },kind=>kind)
  return {html,actions}
}
function startTrade() {
  const g=game(['A','B','C'])
  for (const id of g.order) act(g,id,{kind:'job',id:0})
  for (const id of g.order) act(g,id,{kind:'pass'})
  return g
}
test('trade editor, waiting player and unit requests',()=>{
  const g=startTrade(), [a,b,c]=g.order
  const {html,actions}=tradeView(g,a)
  assert.equal(actions['Wystaw ofertę'](),'sell')
  for (const type of Object.keys(units)) assert.ok(html.includes('id="want-'+type+'"'))
  const waiting=tradeView(g,b,false)
  assert.match(waiting.html,/id="clock"/)
  assert.deepEqual(Object.values(waiting.actions),[{kind:'ready'}])
  const give={stock:[1,0,0],ids:[]},want={stock:[0,0,0],ids:['rat']}
  assert.match(preview(g.players[a],give,want),/Szczur bojowy/)
  g.players[b].army.push({type:'rat',id:99})
  act(g,a,{kind:'sell',give,want})
  assert.match(tradeView(g,b).html,/id="pay-u99"/)
  assert.equal(tradeView(g,c).actions['Akceptuję wymianę'],undefined)
  assert.deepEqual(tradeView(g,c).actions['Odmawiam'],{kind:'reject'})
})
test('offer, bidding, reservations and seller choice',()=>{
  const g=startTrade(), [a,b,c]=g.order
  const pay={stock:[2,0,0],ids:[]}
  act(g,a,{kind:'sell',give:{stock:[0,1,0],ids:[]},want:pay})
  for (const id of [b,c]) {
    const {html,actions}=tradeView(g,id)
    assert.match(html,/id="pay-0" type="hidden" value="2"/)
    act(g,id,{kind:actions['Akceptuję wymianę'](),pay})
  }
  for (const id of [b,c]) {
    const {html,actions}=tradeView(g,id)
    assert.match(html,/Zarezerwowano/)
    assert.equal(actions['Zapisz zmianę'](),'bid')
    act(g,id,actions['Zatwierdź zapisaną zapłatę'])
  }
  assert.deepEqual(Object.values(tradeView(g,b,false).actions),[{kind:'ready'}])
  const choices=Object.values(tradeView(g,a).actions)
  assert.deepEqual(choices.map(cmd=>cmd.id).sort(),[b,c].sort())
  act(g,a,choices[0])
  assert.equal(g.offer,null)
})

test('contextual help, private handoff, plan costs and shared final ranking',()=>{
  const g=game(['A','B']), room={local:true}
  const btn=text=>text
  for (let i=0;i<100;i++) {
    const v=view(g,g.actor)
    const html=g.phase==='Handel'?renderTrade(v,room,btn):
      g.phase==='Intrygi'?planning(v,room,btn,{},false):
      ['Rozliczenie','Koniec'].includes(g.phase)?summary(v,room,btn):render(g).html
    assert.match(html,/id="help"/)
    assert.doesNotMatch(html+guide(v),/undefined|NaN/)
    if (g.phase==='Koniec') {
      assert.match(html,/Wspólne zwycięstwo/)
      return
    }
    if (g.phase==='Intrygi') {
      assert.doesNotMatch(planning(v,room,btn,{},true),/data-order/)
      assert.match(html,/data-order/)
      assert.equal(budget(v,{[v.players[v.me].army[0].id]:'guard'}).food,1)
    }
    const kind={Taktyka:'job',Rekrutacja:'pass',Handel:'ready',Intrygi:'lock',Rozliczenie:'next'}[g.phase]
    act(g,g.actor,{kind,id:0,orders:[]})
  }
  assert.fail('Expected final ranking')
})
