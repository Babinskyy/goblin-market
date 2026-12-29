import test from 'node:test'
import assert from 'node:assert/strict'
import {replay,draw} from './arena.js'
import {battle} from './battle.js'
import {units} from './rules.js'

const unit=(id,type,slot=0,gear)=>({id,type,slot,gear})

test('replay keeps simultaneous strikes, then resolves the sapper explosion separately',()=>{
  const scenes=replay([[unit(1,'sapper')],[unit(2,'hob',0,'sword')]])
  assert.deepEqual(scenes.map(s=>s.tick),[0,1,1])
  assert.deepEqual(scenes.map(s=>s.team.map(u=>u.hp)),[[5,6],[0,4],[0,0]])
  assert.deepEqual(scenes.flatMap(s=>s.actions.flat().map(e=>e.source)),['atak','atak','wybuch'])
})

test('advancing, poison and equipment are reflected without changing report inputs',()=>{
  const sides=[[unit(1,'warrior',3,'poison')],[unit(2,'orc',0,'armor')]]
  const scenes=replay(sides)
  assert.equal(scenes[0].team[1].slot,3)
  assert.equal(scenes[0].team[0].hp,18)
  assert.equal(scenes[1].team[1].slot,0)
  assert.equal(scenes[2].actions[0][0].source,'trucizna')
  assert.equal(sides[0][0].slot,3)
})

test('all unit types can be drawn through the final frame and match the report',()=>{
  const team=Object.keys(units).map((type,i)=>unit(i+1,type,i%6))
  const sides=[team.slice(0,6),team.slice(6)]
  const scenes=replay(sides)
  const report=battle(...sides)
  const check=(...args)=>assert.ok(args.every(Number.isFinite))
  const ctx={fillRect:check,translate:check,scale:check,save(){},restore(){},strokeText(){},fillText(){}}
  for(const s of scenes) {
    for(let ms=0;ms<s.duration;ms+=80) draw(ctx,s,ms,ms)
    draw(ctx,s,s.duration,s.duration)
  }
  assert.equal(scenes.at(-1).tick,report.tick)
  for(const u of scenes.at(-1).team) assert.equal(u.hp<=0,report.out[u.side].includes(u.id))
  assert.deepEqual(replay([[],[]])[0].team,[])
})
