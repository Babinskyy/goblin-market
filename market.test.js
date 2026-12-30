import {planning,summary,guide,budget} from './intrigue.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {baseGame} from './fixtures.js'
import {game,act,view} from './game.js'
import {jobs,units,rules} from './rules.js'
import {art,chooseLeader,renderMarket} from './market.js'
import {renderTrade,preview,updateBidActions} from './trade.js'

function render(g,id=g.actor,selection,local=true) {
  const commands=[]
  const room={local,members:g.players.map(()=>({online:true}))}
  const html=renderMarket(view(g,id),room,selection,(text,cmd,disabled)=>{
    if (!disabled) commands.push(cmd)
    return text
  })
  return {html,commands}
}
test('one cage per player, income choices and inspection before payout',()=>{
  const g=baseGame(['A','B'])
  const u=g.market[1]
  const {html,commands}=render(g,g.actor,u.id)
  assert.ok(html.includes('data-phase="Taktyka"'))
  assert.match(html,/class="tactics active".*Wybierz taktykę.*class="sites".*class="scene"/s)
  assert.equal(html.match(/data-unit=/g).length,2)
  assert.equal(html.match(/aria-pressed="true"/g).length,1)
  assert.ok(html.includes(units[u.type].info))
  assert.deepEqual(commands,jobs.map((_,id)=>({kind:'job',id})))
  const me=g.actor
  act(g,me,commands[0])
  const other=render(g,me,u.id,false)
  assert.deepEqual(other.commands,[])
  assert.doesNotMatch(other.html,/tactics active/)
  assert.match(other.html,/Twoja taktyka · Handel z karawaną/)
  assert.match(other.html,/id="clock"/)
})
test('round event highlights the name and effect before tactic selection',()=>{
  const g=baseGame(['A','B'])
  assert.doesNotMatch(render(g).html,/class="round-event"/)
  g.event='Wielka gonitwa · Oskubanie poborcy daje +2 prestiżu (wliczono)'
  assert.match(render(g).html,/Unikalne wydarzenie rundy.*<h2>Wielka gonitwa<\/h2>\s+Oskubanie poborcy daje \+2 prestiżu \(wliczono\).*class="tactics active"/s)
})
test('online tactics are available to everyone until they choose',()=>{
  const g=baseGame(['A','B'])
  const [first,last]=g.order
  const online=id=>render(g,id,undefined,false)
  assert.equal(online(last).commands.length,3)
  act(g,last,{kind:'job',id:1})
  const {html,commands}=online(first)
  assert.equal(commands.length,3)
  assert.match(html,/Gotowi · 1\/2/)
  assert.match(html,/class="condition">Gotowy</)
  assert.doesNotMatch(html,/class="condition">Polowanie|Twój ruch/)
  assert.deepEqual(online(last).commands,[])
})

test('market explains discounts and expiry above the cages and keeps inspection short',()=>{
  const g=baseGame(['A','B'])
  g.market[0].age=1
  const {html}=render(g)
  assert.match(html,/1 złota.*3 rundach.*znika z targu.*class="scene"/s)
  assert.ok(html.includes('class="age">Na targu 2/3 rund</div>'))
})
test('queue shows a numbered portrait for each gang member, including duplicates',()=>{
  const g=baseGame(['A','B'])
  g.players[0].army=[{type:'warrior',id:3},{type:'warrior',id:4},{type:'rat',id:15}]
  g.players[1].army=[]
  const {html}=render(g)
  const camp=html.match(/<details id="camp0".*?<\/details>/s)[0]
  assert.equal(camp.split(art('warrior')).length-1,2)
  assert.ok(camp.includes(art('rat')))
  assert.match(camp,/>#3.*>#4.*>#15/s)
  assert.match(html,/class="camp-portraits">Pusty obóz/)
})
test('selected cage purchase, stale selection and turn change',()=>{
  const g=baseGame(['A','B'])
  for (const id of g.order) act(g,id,{kind:'job',id:0})
  const me=g.actor
  const u=g.market[0]
  const {commands}=render(g,me,u.id)
  assert.deepEqual(commands,[{kind:'buy',id:u.id,price:u.price},{kind:'pass'}])
  act(g,me,commands[0])
  assert.deepEqual(render(g,me,u.id,false).commands,[])
  const next=render(g,g.actor,u.id)
  assert.ok(next.html.includes('data-phase="Rekrutacja"'))
  assert.doesNotMatch(next.html,/class="tactics/)
  assert.ok(!next.html.includes('data-unit="'+u.id+'"'))
  assert.match(next.html,/aria-pressed="true"/)
  assert.match(next.html,/Sprzedano/)
  assert.equal(next.html.match(/data-unit=/g).length,1)
  assert.equal(next.commands[0].id,g.market[1].id)
  g.players[g.actor].stock[0]=0
  assert.deepEqual(render(g).commands,[{kind:'pass'}])
  g.players[g.actor].army.length=rules.camp
  assert.match(render(g).html,/Pełny obóz/)
})
test('units, items and resources use individual RGBA images',()=>{
  for (const type of [...Object.keys(units),'blade','armor','poison','amulet','bow','life','gold','food','metal','coin','ration','bar','heart','sword']) {
    assert.ok(art(type).includes(`src="/${type}.png"`))
    const png=readFileSync(new URL(`./assets/${type}.png`,import.meta.url))
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png[25],6,type)
  }
})

test('every unit has an illustration and a last-round counter',()=>{
  const g=baseGame(['A','B'])
  for (const type of Object.keys(units)) if (units[type].count) {
    Object.assign(g.market[0],{type,age:2,price:units[type].price-2*rules.discount})
    const {html}=render(g)
    const cell=html.split('class="cell">')[1].split('class="rails"')[0]
    assert.ok(cell.includes(`src="/${type}.png"`))
    assert.ok(html.includes('class="age">Na targu 3/3 rund</div>'))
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
  const g=baseGame(['A','B','C'])
  for (const id of g.order) act(g,id,{kind:'job',id:0})
  for (const id of g.order) act(g,id,{kind:'pass'})
  return g
}
test('parallel trade editors and unit requests',()=>{
  const g=startTrade(), [a,b,c]=g.order
  const {html,actions}=tradeView(g,a)
  assert.equal(actions['Wystaw ofertę'](),'sell')
  for (const type of Object.keys(units)) assert.ok(html.includes('id="want-'+type+'"'))
  const waiting=tradeView(g,b,false)
  assert.match(waiting.html,/id="clock"/)
  assert.equal(waiting.actions['Wystaw ofertę'](),'sell')
  const give={stock:[1,0,0],ids:[]},want={stock:[0,0,0],ids:['rat']}
  assert.match(preview(g.players[a],give,want),/Szczur bojowy/)
  g.players[b].army.push({type:'rat',id:99})
  act(g,a,{kind:'sell',give,want})
  assert.match(tradeView(g,b).html,/id="pay1-u99"/)
  assert.equal(tradeView(g,c).actions['Akceptuję'],undefined)
  assert.deepEqual(tradeView(g,c).actions['Odmawiam'],{kind:'reject',offer:1})
})
test('bid actions follow resource and unit edits, undo and saved values',()=>{
  const gold={value:'2',defaultValue:'2',validity:{badInput:false}}
  const unit={type:'checkbox',checked:false,defaultChecked:false}
  function check(changed) {
    const button=()=>({classList:{toggle(name,on){this[name]=on}}})
    const save=button(),confirm=button()
    updateBidActions([gold,unit],save,confirm)
    assert.equal(save.disabled,!changed)
    assert.equal(save.classList.primary,changed)
    assert.equal(confirm.disabled,changed)
    assert.equal(confirm.classList.primary,!changed)
  }
  check(false)
  gold.value='3'
  check(true)
  unit.checked=true
  gold.value='2'
  check(true)
  unit.checked=false
  check(false)
  unit.checked=true
  gold.value='4'
  check(true)
  gold.defaultValue='4'
  unit.defaultChecked=true
  check(false)
})
test('offer, bidding, reservations and seller choice',()=>{
  const g=startTrade(), [a,b,c]=g.order
  const pay={stock:[2,0,0],ids:[]}
  act(g,a,{kind:'sell',give:{stock:[0,1,0],ids:[]},want:pay})
  for (const id of [b,c]) {
    const {html,actions}=tradeView(g,id)
    assert.match(html,/id="pay1-0" type="hidden" value="2"/)
    act(g,id,{kind:actions['Akceptuję'](),offer:1,pay})
  }
  for (const id of [b,c]) {
    const {html,actions}=tradeView(g,id)
    assert.match(html,/Zarezerwowano/)
    assert.match(html,/data-bid="bid1">Zapisz zmiany/)
    assert.equal(actions['Zapisz zmiany'],undefined)
    act(g,id,actions['Zatwierdź zapisaną zapłatę'])
  }
  assert.equal(tradeView(g,b,false).actions['Wystaw ofertę'](),'sell')
  const choices=Object.values(tradeView(g,a).actions).filter(cmd=>cmd.kind==='choose')
  assert.deepEqual(choices.map(cmd=>cmd.id).sort(),[b,c].sort())
  act(g,a,choices[0])
  assert.deepEqual(g.offers,[])
})

test('contextual help, private handoff, plan costs and shared final ranking',()=>{
  const g=baseGame(['A','B']), room={local:true}
  for (const p of g.players) p.army.push({id:++g.serial,type:'warrior'})
  const btn=text=>text
  for (let i=0;i<100;i++) {
    const v=view(g,g.actor)
    const html=g.phase==='Handel'?renderTrade(v,room,btn):
      g.phase==='Planowanie'?planning(v,room,btn,{},false):
      ['Rozliczenie','Koniec'].includes(g.phase)?summary(v,room,btn):render(g).html
    assert.match(html,/id="help"/)
    assert.doesNotMatch(html+guide(v),/undefined|NaN/)
    if (g.phase==='Koniec') {
      assert.match(html,/Wspólne zwycięstwo/)
      return
    }
    if (g.phase==='Planowanie') {
      assert.doesNotMatch(planning(v,room,btn,{},true),/data-order/)
      assert.match(html,/data-order/)
      assert.equal(budget(v,{[v.players[v.me].army[0].id]:'guard'}).food,g.eventKey==='feast'?0:1)
    }
    const kind={Taktyka:'job',Rekrutacja:'pass',Handel:'ready',Planowanie:'lock',Rozliczenie:'next'}[g.phase]
    act(g,g.actor,{kind,id:0,orders:[]})
  }
  assert.fail('Expected final ranking')
})

test('planning cards show private assignments, costs, strengths and rival choices',()=>{
  const g=startTrade()
  for (const id of g.order) act(g,id,{kind:'ready'})
  for (const p of g.players) p.army=[{id:++g.serial,type:'warrior'},{id:++g.serial,type:'warrior'}]
  const me=g.order[2], p=g.players[me], [first,second]=p.army
  const room={local:false,members:g.players.map(()=>({online:true}))}
  const site=g.sites.find(s=>s.metal)
  const plan={[first.id]:site.key,[second.id]:site.key}
  p.stock[2]=site.metal-1
  let disabled
  const html=planning(view(g,me),room,(_,cmd,invalid)=>{disabled=invalid;return ''},
    plan,false,null,null,second.id)
  assert.equal(disabled,true)
  assert.doesNotMatch(html,/<select|Kolejność/)
  assert.match(html,/Wszyscy planują jednocześnie/)
  assert.ok(html.includes(`data-order="${second.id}" data-task="${site.key}"`))
  assert.ok(html.includes(`Koszt</b> · 1 żywności za tę postać + ${site.metal} metalu raz za gang`))
  assert.ok(html.includes(`Nagroda</b> · ★ ${site.points} prestiżu`))
  assert.match(html,/Siła gangu · 6/)
  assert.equal(budget(view(g,me),plan).metal,site.metal)
  assert.match(html,/bez kosztu/)
  assert.match(html,/Blokujesz 1 próbę/)
  assert.match(html,/Po podziale łupów/)
  assert.match(html,/najsilniejszym zadaniu/)
  for (const id of g.order) for (const key of ['steal','sabotage'])
    assert.equal(html.includes(`data-task="${key}${id}"`),id!==me)
})

test('planning shows current and predicted group strength and optional metal cost',()=>{
  const g=startTrade()
  for (const id of g.order) act(g,id,{kind:'ready'})
  const p=g.players[g.actor], [s]=g.sites
  p.army=[{type:'warrior',id:10},{type:'shaman',id:11}]
  p.stock=[0,3,1]
  const v=view(g,p.id), plan={10:s.key}
  const html=planning(v,{local:true},text=>text,plan,false,null,null,11,[s.key])
  assert.match(html,/Siła gangu · 4 → 9 po wysłaniu/)
  assert.match(html,/Cofnij wzmocnienie/)
  assert.match(html,/Metal 1\/1/)
  assert.doesNotMatch(html+guide(v),/kontrakt/i)
  assert.equal(budget(v,{...plan,11:s.key},[s.key]).scores[s.key],9)
})

test('leader cards are hidden at handoff and replaced by one locked portrait',()=>{
  const g=game(['A','B']), me=g.actor, room={local:true}
  const actions=[]
  const btn=(text,cmd)=>{actions.push(cmd);return text}
  const state=view(g,me)
  assert.doesNotMatch(chooseLeader(state,room,btn,true,()=>{}),/class="chief"/)
  actions.length=0
  const html=chooseLeader(state,room,btn,false)
  assert.equal(html.match(/class="chief"/g).length,2)
  assert.deepEqual(actions,state.choices.map(id=>({kind:'leader',id})))
  act(g,me,actions[1])
  actions.length=0
  const waiting=chooseLeader(view(g,me),{local:false},btn,false)
  assert.equal(waiting.match(/class="chief"/g).length,1)
  assert.equal(actions.length,0)
})

test('all unit types in parallel editors, previews and independent counteroffers',()=>{
  const g=startTrade(), [a,b,c]=g.order
  const types=Object.keys(units)
  const give={stock:[1,0,0],ids:[]},want={stock:[0,0,0],ids:['rat','rat']}
  for (const id of [a,b]) act(g,id,{kind:'sell',give,want})
  for (const type of types) {
    const player=g.players[c]
    player.army=[{type,id:90},{type,id:91}]
    const {html}=tradeView(g,c,false)
    const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
    assert.equal(new Set(ids).size,ids.length)
    for (const key of ['give','counter1','counter2']) {
      for (const u of player.army) assert.ok(ids.includes(key+'-u'+u.id))
    }
    for (const t of types) assert.ok(ids.includes('want-'+t))
    if (type==='rat') assert.equal((html.match(/id="pay[12]-u9[01]"[^>]*checked/g)||[]).length,4)
    const shown=preview(player,{...give,ids:[90,91]},{...want,ids:[type,type]})
    assert.equal(shown.split(units[type].name).length,5)
  }
})
