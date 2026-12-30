import test from 'node:test'
import assert from 'node:assert/strict'
import {renderHome,renderLobby,setupRequest,updateSetup} from './setup.js'

test('home defaults to joining a room and keeps local play under more options',()=>{
  const html=renderHome()
  assert.doesNotMatch(html,/name="secretGoals"/)
  const tabs=html.match(/class="setup-options modes"[^>]*>(.*?)<\/div>/s)[1]
  assert.deepEqual([...tabs.matchAll(/value="(\w+)"( checked)?/g)].map(m=>[m[1],!!m[2]]),
    [['join',true],['create',false]])
  assert.match(html,/<details class="other-modes">.*?name="mode" value="local"\s*>.*?<\/details>/s)
})

test('changing mode and player count preserves names and excludes inactive fields',()=>{
  const html=renderHome()
  const player=Array.from(html.matchAll(/name="player".*?value="([^"]+)"/g),m=>({value:m[1],parentElement:{}}))
  assert.equal(player.length,4)
  const elements={player,mode:{value:'local'},count:{value:'2'},nickname:{value:' Ola '},code:{value:'ab123c'}}
  const groups={button:{}}
  for (const id of ['local','remote','join','create']) {
    assert.ok(html.includes('id="'+id+'"'))
    groups['#'+id]={}
  }
  const form={elements,querySelector:key=>groups[key]}
  player[0].value=' Ada '
  player[2].value='Jan'
  updateSetup(form)
  assert.deepEqual(setupRequest(form),{kind:'create',names:['Ada','Gracz 2']})
  assert.equal(player[2].parentElement.hidden,true)
  elements.mode.value='create'
  updateSetup(form)
  assert.ok(elements.code.disabled)
  assert.deepEqual(setupRequest(form),{kind:'create',name:'Ola'})
  elements.mode.value='join'
  updateSetup(form)
  assert.ok(!elements.code.disabled)
  assert.deepEqual(setupRequest(form),{kind:'join',name:'Ola',code:'AB123C'})
  elements.mode.value='local'
  elements.count.value='3'
  updateSetup(form)
  assert.deepEqual(setupRequest(form),{kind:'create',names:['Ada','Gracz 2','Jan']})
})

test('only the host sees start and needs at least two ready players',()=>{
  const members=[{name:'Ada',ready:true,online:true}]
  const button=(text,action,disabled)=>`[${action.kind} ${disabled}]`
  const lobby=index=>renderLobby({members,index,host:index===0},'123ABC',button)
  assert.equal(lobby(0).match(/Wolne miejsce/g).length,3)
  assert.ok(lobby(0).includes('[start true]'))
  members.push({name:'Jan',ready:false,online:true})
  assert.ok(lobby(0).includes('[start true]'))
  members[1].ready=true
  assert.ok(lobby(0).includes('[start false]'))
  assert.ok(!lobby(1).includes('[start'))
})

test('local setup keeps portraits and lobby lists only names',()=>{
  const members=['Ada','Jan','Ola','Ewa'].map(name=>({name,online:true,ready:false}))
  const lobby=renderLobby({members,index:0,host:true},'123ABC',()=>'')
  assert.deepEqual(renderHome().match(/avatar-\d/g),['avatar-1','avatar-2','avatar-3','avatar-4'])
  assert.deepEqual(lobby.match(/<li>.*?<\/li>/g),members.map(m=>`<li><b>${m.name}</b></li>`))
})
