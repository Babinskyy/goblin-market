import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from './resolution.js'
import {frame,replay,summary} from './replay.js'

function fixture() {
  const players=['A','B','C'].map((name,id)=>({
    name,id,contract:{id:['watch','saboteur','thief'][id],progress:0},stock:[0,6,2],prestige:1,army:[],plan:{}
  }))
  const add=(player,type,key)=>{
    const p=players[player], id=player*10+p.army.length+1
    p.army.push({id,type})
    p.plan[id]=key
  }
  add(0,'warrior','fort')
  add(0,'warrior','fort')
  add(0,'warrior','guard')
  add(1,'warrior','steal0')
  add(1,'shaman','sabotage0')
  add(2,'rat','steal0')
  const sites=[{key:'fort',name:'Fort',min:2,points:2,loot:[5,0,0]},
    {key:'guild',name:'Bank',min:6,points:4,metal:2,loot:[7,0,0]}]
  return {players,sites,order:[0,1,2],reports:[],round:1,phase:'Rozliczenie',actor:0,me:0,event:''}
}

test('replay shows costs, guard, sabotage, loot, theft and food cap in order',()=>{
  const g=fixture()
  resolve(g)
  const r=JSON.parse(JSON.stringify(g.reports[0]))
  const at=index=>frame(r,index).players[0]
  assert.deepEqual(r.events.map(e=>e.kind),['block','sabotage','site','site','theft'])
  assert.deepEqual(at(0).stock,[0,3,2])
  assert.equal(at(0).scores.fort,6)
  assert.equal(r.events[0].guard,3)
  assert.equal(r.events[2].scores[0],4)
  assert.equal(at(2).scores.fort,4)
  assert.equal(at(2).prestige,1)
  assert.equal(at(3).prestige,3)
  assert.deepEqual(at(3).stock,[5,3,2])
  assert.deepEqual(at(5).stock,[3,3,2])
  assert.deepEqual(at(6).stock,[3,2,2])
  assert.equal(at(6).discard,1)
  assert.deepEqual(at(0).stock,[0,3,2])
  const stages=["Plany","Warta","Sabotaż","Wyprawy 1/2","Wyprawy 2/2","Kradzież","Wynik"]
  const scenes=['Plany','blokuje kradzież','6 → 4','Wygrywasz','Nikt nie wysłał tu goblinów','A −2 → C','Bilans']
  scenes.forEach((text,index)=>{
    const html=summary(g,{local:true},text=>text,{index})
    assert.doesNotMatch(html,/undefined|NaN/)
    assert.match(html,/Następna runda/)
    assert.doesNotMatch(html,/Pauza|Odtwórz|data-play="toggle"/)
    assert.ok(html.includes(`aria-current="step">${stages[index]}</span>`))
    assert.ok(replay(r,{index},0).includes(text),text)
  })
})

test('replays skip empty phases, keep ties and preserve original results',()=>{
  const g=fixture()
  for (const p of g.players) p.plan=p.id<2?{[p.army[0].id]:'fort'}:{}
  resolve(g)
  const r=g.reports[0]
  g.players[0].stock[0]=100
  g.players[0].prestige=20
  const html=replay(r,{index:1},0)
  assert.doesNotMatch(html,/Warta|Sabotaż|Kradzież/)
  assert.match(html,/Remis na pierwszym miejscu/)
  assert.equal(frame(r,3).players[0].prestige,1)
  assert.equal(frame(r,3).players[0].stock[0],0)
})

test('plans separate food per goblin from total costs and explain talent and sabotage',()=>{
  const g=fixture()
  resolve(g)
  const r=g.reports[0], html=replay(r,{index:0},0)
  assert.match(html,/2 siły <em>\+1 za talent/)
  assert.match(html,/4 siły bazowej \+ 2 za talent = 6 siły/)
  assert.match(html,/Kradzież · A[\s\S]*?Goblin wojownik #11<\/div>\s*<span>1 żywności/)
  assert.match(html,/Koszt całego planu <b>3 żywności/)
  assert.match(replay(r,{index:3},0),/4 siły bazowej \+ 2 za talent − 2 za sabotaż = 4 siły/)
})

test('empty sites differ from trips weakened to zero',()=>{
  const g=fixture()
  g.players[0].army[0].type='scavenger'
  g.players[0].plan={1:'fort'}
  resolve(g)
  const r=g.reports[0]
  for (const [i,e] of r.events.entries()) {
    if (e.kind!=='site') continue
    const html=replay(r,{index:i+1},0)
    if (e.site.key==='fort') {
      assert.match(html,/Za mało siły/)
      assert.match(html,/za sabotaż = 0 siły/)
    } else assert.doesNotMatch(html,/Za mało siły|class="race/)
  }
  assert.match(r.lines.join(),/Bank · Nikt nie wysłał tu goblinów/)
})

test('ready is independent from navigation in a room',()=>{
  const g=fixture()
  resolve(g)
  const room={local:false,members:g.players.map(()=>({online:true}))}
  const btn=(text,cmd,disabled)=>cmd.kind+' '+text+' '+disabled
  for (const index of [0,2,6]) {
    const html=summary(g,room,btn,{index})
    assert.match(html,/next Gotowy · następna runda false/)
    assert.equal(html.match(/id="clock"/g).length,1)
  }
  g.players[0].ready=true
  assert.match(summary(g,room,btn,{index:1}),/next Czekamy na pozostałych true/)
  g.phase='Koniec'
  assert.doesNotMatch(summary(g,room,btn,{index:0}),/id="clock"|Gotowy · następna runda|reset/)
})

test('scavenger recovers metal on a loss, replay accounts for both salvage and boosts',()=>{
  const g=fixture()
  for (const p of g.players) p.plan={}
  const [a,b]=g.players
  a.army[0].type='scavenger'
  a.plan={1:'fort'}
  b.plan={11:'fort'}
  b.boosts=['fort']
  resolve(g)
  const r=g.reports[0]
  assert.deepEqual(r.events[0].salvage,[1,0,0])
  assert.deepEqual(frame(r,1).players.map(p=>p.stock[2]),[3,1,2])
  assert.deepEqual(g.players.map(p=>p.stock[2]),[3,1,2])
  assert.match(replay(r,{index:1},0),/Padlinożerca \+1 metalu/)
  assert.match(replay(r,{index:1},0),/2 siły bazowej \+ 2 za metal = 4 siły/)
})

test('one shaman buffs up to two allies on its own trip, ogre benefits only when alone',()=>{
  const g=fixture(), a=g.players[0]
  a.stock[1]=20
  a.army=['shaman','shaman','warrior','rat','orc','ogre'].map((type,i)=>({type,id:i+1}))
  a.plan={1:'fort',2:'fort',3:'fort',4:'fort',5:'fort',6:'guild'}
  for (const p of g.players.slice(1)) p.plan={}
  resolve(g)
  const r=g.reports[0]
  assert.deepEqual(r.players[0].scores,{fort:17,guild:8})
  const html=replay(r,{index:0},0)
  assert.match(html,/Goblin wojownik #3<small>2 siły <em>\+3 za talent/)
  assert.match(html,/Szczur bojowy #4<small>2 siły <em>\+2 za talent/)
  assert.match(html,/Ork tarczownik #5<small>4 siły<\/small>/)
  assert.match(html,/Ogr #6<small>6 siły <em>\+2 za talent/)
})

test('scrapper replay follows selection order for two scrapyard boosts',()=>{
  const g=fixture(), a=g.players[0]
  g.eventKey='scrapyard'
  a.leader='scrapper'
  a.stock[2]=4
  a.plan={1:'fort',2:'guild'}
  a.boosts=['guild','fort']
  for (const p of g.players.slice(1)) p.plan={}
  resolve(g)
  const r=g.reports[0]
  assert.deepEqual(r.players[0].scores,{fort:5,guild:6})
  assert.match(replay(r,{index:1},0),/2 siły bazowej \+ 3 za metal = 5 siły/)
  assert.match(replay(r,{index:2},0),/2 siły bazowej \+ 4 za metal = 6 siły/)
})
