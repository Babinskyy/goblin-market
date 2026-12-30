import {rules,units,recruitPrice} from './rules.js'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

const url='http://127.0.0.1:'+(process.env.PORT||3000)
async function request(data) {
  const res=await fetch(url+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const result=await res.json()
  assert.equal(result.error,undefined)
  return result
}
for (const path of ['/','/audio.js','/contracts.js','/client.js','/intrigue.js','/replay.js','/replay.css','/setup.css','/setup.js','/logo.svg','/avatars.png','/street-leaders.png','/rules.js','/style.css','/market.js','/trade.js','/market.css','/scene.png','/market-square.svg','/market-effects.svg']) assert.ok((await fetch(url+path)).ok)
for (const id of [...Object.keys(units),'blade','armor','poison','amulet','bow','life','gold','food','metal','coin','ration','bar','heart','sword']) {
  const response=await fetch(url+'/'+id+'.png')
  assert.equal(response.status,200,id)
  assert.equal(response.headers.get('content-type'),'image/png')
}
for (const id of ['goblin-tinker-soldier-spy',...Object.keys(units).filter(id=>units[id].count)]) {
  const response=await fetch(url+'/audio/'+id+'.mp3')
  assert.equal(response.status,200,id)
  assert.equal(response.headers.get('content-type'),'audio/mpeg')
  assert.ok((await response.arrayBuffer()).byteLength>0)
}
for (const local of [true,false]) for (const n of [2,3,4]) {
  const names=['A','B','C','D'].slice(0,n)
  const host=await request({kind:'create',name:'A',names:local?names:undefined})
  const sessions=[host]
  if (!local) {
    for (const name of names.slice(1)) sessions.push(await request({kind:'join',code:host.code,name}))
    for (const player of sessions) await request({...player,kind:'action',key:randomUUID(),cmd:{kind:'ready'}})
    await request({...host,kind:'action',key:randomUUID(),cmd:{kind:'start'}})
  }
  let {game:g,match}=await request({...host,kind:'state'})
  for(let i=0;i<400 && g.phase!=='Koniec';i++) {
    const lock=me=>({kind:'lock',orders:[{id:g.players[me].army[0].id,key:g.sites[0].key}],
      boosts:g.players[me].stock[2]?[g.sites[0].key]:[]})
    if (!local && ['Taktyka','Planowanie'].includes(g.phase)) {
      const tactics=g.phase==='Taktyka'
      const results=await Promise.all(sessions.map((session,me)=>request({
        ...session,kind:'action',match,key:randomUUID(),me,phase:g.phase,turn:g.turn,round:g.round,
        cmd:tactics?{kind:'job',id:g.round%2?2:0}:lock(me)
      })))
      for (const {game} of results) assert.ok(game.players.every(p=>!('plan' in p) && !('boosts' in p)))
      const next=tactics?'Rekrutacja':g.round===rules.rounds?'Koniec':'Rozliczenie'
      assert.equal(results.filter(r=>r.game.phase===next).length,1)
      g=(await request({...host,kind:'state'})).game
      assert.equal(g.phase,next)
      continue
    }
    const me=g.actor
    const session=local?host:sessions[me]
    if (!local && g.phase==='Handel' && g.round===1 && !g.offers.length && !g.players.some(p=>p.ready)) {
      const action=(me,cmd)=>request({...sessions[me],kind:'action',match,key:randomUUID(),
        me,phase:g.phase,turn:g.turn,round:g.round,cmd})
      const give={stock:[0,1,0],ids:[]},want={stock:[0,0,0],ids:['servant']}
      await Promise.all(sessions.map((_,id)=>action(id,{kind:'sell',give,want})))
      const {game:table}=await request({...host,kind:'state'})
      assert.equal(table.offers.length,n)
      const replies=table.offers.flatMap(o=>o.pending.map(id=>{
        const unit=table.players[id].army.find(u=>u.type==='servant')
        return action(id,id===(o.seller+1)%n?
          {kind:'accept',offer:o.id,pay:{...want,ids:[unit.id]}}:{kind:'reject',offer:o.id})
      }))
      await Promise.all(replies)
      g=(await request({...host,kind:'state'})).game
      assert.equal(g.offers.length,0)
      for (const p of g.players) {
        const servant=table.players[(p.id+1)%n].army.find(u=>u.type==='servant')
        assert.ok(p.army.some(u=>u.id===servant.id))
      }
    }
    if (g.phase==='Przywódcy' || g.phase==='Kontrakty') {
      const state=await request({...session,kind:'state'})
      assert.equal(state.game.choices.length,2)
      g=(await request({...session,kind:'action',match,key:randomUUID(),me,phase:g.phase,turn:g.turn,round:g.round,
        cmd:{kind:g.phase==='Kontrakty'?'contract':'leader',id:state.game.choices[1]}})).game
      if (g.phase==='Taktyka') assert.equal(new Set(g.players.map(p=>p.leader)).size,n)
      continue
    }
    const kind={Taktyka:'job',Rekrutacja:'pass',Handel:'ready',Planowanie:'lock',Rozliczenie:'next'}[g.phase]
    const cmd=kind==='lock'?lock(me):{kind,id:g.round%2?2:0}
    if (kind==='pass') {
      const recruit=g.market.find(u=>u && recruitPrice(g,g.players[me],u)<=g.players[me].stock[0])
      if (recruit && g.players[me].army.length<rules.camp) Object.assign(cmd,{kind:'buy',id:recruit.id,price:recruitPrice(g,g.players[me],recruit)})
    }
    const payload={...session,kind:'action',match,key:randomUUID(),me,phase:g.phase,turn:g.turn,round:g.round,cmd}
    g=(await request(payload)).game
    if (g.round===1) assert.equal((await request(payload)).game.turn,g.turn)
  }
  assert.equal(g.phase,'Koniec')
  assert.equal(g.reports.length,8)
  assert.ok(g.players.every(p=>p.contract))
  assert.equal(new Set(g.players.map(p=>p.contract.id)).size,n)
  assert.ok(g.reports[0].players.every(p=>p.boosts.length===1 && p.metal===1))
  console.log(local?'local':'room',n,'players',g.round,'rounds')
}
