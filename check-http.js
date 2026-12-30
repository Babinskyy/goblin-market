import {rules} from './rules.js'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

const url='http://127.0.0.1:'+(process.env.PORT||3000)
async function request(data) {
  const res=await fetch(url+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  const result=await res.json()
  assert.equal(result.error,undefined)
  return result
}
for (const path of ['/','/client.js','/intrigue.js','/setup.css','/setup.js','/logo.svg','/avatars.png','/rules.js','/style.css','/market.js','/trade.js','/market.css','/rat.png','/cook.png','/scene.png','/hob.png','/shaman.png','/scavenger.png','/ogre.png','/troll.png']) assert.ok((await fetch(url+path)).ok)
for (const id of ['warrior','sapper','witch','orc','archer','blade','armor','poison','amulet','bow','life','gold','food','metal','coin','ration','bar','heart','sword']) {
  const response=await fetch(url+'/'+id+'.png')
  assert.equal(response.status,200,id)
  assert.equal(response.headers.get('content-type'),'image/png')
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
    if (!local && g.phase==='Intrygi') {
      const results=await Promise.all(sessions.map((session,me)=>request({
        ...session,kind:'action',match,key:randomUUID(),me,phase:g.phase,turn:g.turn,round:g.round,
        cmd:{kind:'lock',orders:[{id:g.players[me].army[0].id,key:g.sites[0].key}]}
      })))
      for (const {game} of results) assert.ok(game.players.every(p=>!('plan' in p)))
      const next=g.round===rules.rounds?'Koniec':'Rozliczenie'
      assert.equal(results.filter(r=>r.game.phase===next).length,1)
      g=(await request({...host,kind:'state'})).game
      assert.equal(g.phase,next)
      continue
    }
    const me=g.actor
    const session=local?host:sessions[me]
    const kind={Taktyka:'job',Rekrutacja:'pass',Handel:'ready',Intrygi:'lock',Rozliczenie:'next'}[g.phase]
    const payload={...session,kind:'action',match,key:randomUUID(),me,phase:g.phase,turn:g.turn,round:g.round,cmd:{kind,id:1,orders:[{id:g.players[me].army[0].id,key:g.sites[0].key}]}}
    g=(await request(payload)).game
    if (!i) assert.equal((await request(payload)).game.turn,g.turn)
  }
  assert.equal(g.phase,'Koniec')
  assert.equal(g.reports.length,8)
  console.log(local?'local':'room',n,'players',g.round,'rounds')
}
