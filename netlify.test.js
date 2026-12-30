import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import server from './netlify/server/index.mjs'

test('Netlify serves only the API and limits new rooms without blocking existing players',async t=>{
  server.listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await once(server,'listening')
  const base='http://127.0.0.1:'+server.address().port
  const post=data=>fetch(base+'/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
  assert.equal((await fetch(base+'/server.js')).status,404)
  assert.equal((await post({kind:'state',code:'missing'})).status,410)
  const create=()=>post({kind:'create',name:'A'})
  const host=await (await create()).json()
  const guest=await (await post({kind:'join',code:host.code,name:'B'})).json()
  assert.ok(guest.token && guest.token!==host.token)
  for (let i=1;i<10;i++) assert.equal((await create()).status,200)
  assert.equal((await create()).status,429)
  const response=await post({...host,kind:'state'})
  assert.equal(response.headers.get('cache-control'),'no-store')
  const state=await response.json()
  assert.deepEqual(state.members.map(m=>m.name),['A','B'])
  assert.ok(state.members.every(m=>!('token' in m)))
})
