import {battle} from './battle.js'
import {colors,field,fighter} from './pixels.js'
import {amounts,label} from './rules.js'

export function replay(sides) {
  const scenes=[]
  let previous
  battle(...sides,(tick,team,effects)=>{
    const groups=new Map()
    for(const e of effects) {
      if(!groups.has(e.from)) groups.set(e.from,[])
      groups.get(e.from).push(e)
    }
    const actions=[...groups.values()]
    const duration=!previous?850:actions.length*520+480
    scenes.push({tick,team,previous:previous||team,actions,duration})
    previous=team
  })
  return scenes
}

const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))
const lane=slot=>56+32*(slot%3)
const home=(side,slot)=>128+(side?1:-1)*(slot<3?26:76)
export function draw(c,scene,ms,time) {
  const {team,previous,actions,tick,duration}=scene
  field(c,time)
  const elapsed=ms-200
  const effects=actions[Math.floor(elapsed/520)]||[]
  const attack=effects.find(e=>e.source==='atak')||effects[0]
  const actor=team.find(u=>u.id===attack?.from)
  const target=team.find(u=>u.id===attack?.to)
  const melee=attack?.source==='atak' && !['archer','witch'].includes(actor.type) && actor.gear!=='bow'
  const phase=elapsed%520/520
  const impact=phase>=.46
  const settle=clamp(1-(duration-ms)/280)
  const poses=team.map((u,i)=>{
    const old=previous[i]
    const entry=home(u.side,u.slot)+(u.side?1:-1)*80
    const start=tick?home(u.side,old.slot):entry
    const progress=clamp(ms/(tick?200:750))
    let x=mix(start,home(u.side,u.slot),progress),y=lane(u.slot)
    let walking=start!==home(u.side,u.slot)&&progress<1
    if(u===actor && melee) {
      const travel=clamp(Math.min(phase/.46,(1-phase)/.4))
      x=mix(x,home(target.side,target.slot)+(u.side?19:-19),travel)
      y=mix(y,lane(target.slot),travel)
      walking=travel<1
    }
    const hits=effects.filter(e=>e.to===u.id)
    const hurt=impact&&hits.some(e=>e.n<0)
    if(hurt) x+=(u.side?1:-1)*Math.round((1-phase)*10)
    return {u,old,x,y,hits,hurt,walking}
  })
  const rect=(x,y,w,h,color)=>{
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),w,h)
  }
  for(const {u,old,x,y,hurt,walking} of poses.slice().sort((a,b)=>Number(a.u===actor)-Number(b.u===actor))) {
    if(old.hp<=0 || (u.hp<=0 && settle===1)) continue
    c.save()
    if(u.hp<=0) c.globalAlpha=1-settle
    fighter(c,u,x,y,time,walking,u===actor&&phase>.37&&phase<.66,hurt&&phase<.63)
    rect(x-9,y-24,18,3,'#140c1c')
    rect(x-8,y-23,Math.ceil(16*Math.max(0,mix(old.hp,u.hp,settle))/u.max),1,colors[u.side])
    c.restore()
  }
  if(actor && !melee && !impact && actor!==target && !['wybuch','trucizna'].includes(attack.source)) {
    const x=mix(home(actor.side,actor.slot),home(target.side,target.slot),phase/.46)
    const y=mix(lane(actor.slot),lane(target.slot),phase/.46)-9
    rect(x-3,y-1,6,2,attack.n>0?'#84ff99':actor.type==='witch'?'#f68afe':'#ffe6a1')
  }
  if(impact) for(const {x,y,hits} of poses) {
    if(!hits.length) continue
    const n=hits.reduce((sum,e)=>sum+e.n,0)
    const color=n>=0?'#96ff9c':hits[0].source==='trucizna'?'#d8ff57':'#ffe598'
    for(let i=0;i<8;i++) {
      const radius=4+22*(phase-.46)
      rect(x+Math.cos(i*Math.PI/4)*radius,y-9+Math.sin(i*Math.PI/4)*radius,2,2,color)
    }
    const value=(n>=0?'+':'')+n
    c.font='bold 10px monospace'
    c.textAlign='center'
    c.lineWidth=2
    c.strokeStyle='#170f23'
    const top=Math.round(y-17-12*(phase-.46))
    c.strokeText(value,Math.round(x),top)
    c.fillText(value,Math.round(x),top)
  }
  if(!actor) return ''
  const targets=effects.length===1?label(target):effects.map(e=>'#'+e.to).join(', ')
  return label(actor)+' · '+[...new Set(effects.map(e=>e.source))].join(' + ')+' → '+targets
}

let dialog
export function closeBattle() {
  dialog?.close()
}

export function showBattle(reports,index,name,local,automatic=false) {
  closeBattle()
  const panel=document.createElement('dialog')
  dialog=panel
  panel.className='arena'
  panel.setAttribute('aria-label','Przebieg bitwy')
  document.body.append(panel)
  const r=reports[index], scenes=replay(r.sides)
  const total=scenes.reduce((sum,s)=>sum+s.duration,0)
  const result=r.winner===null?'Remis':'Wygrywa '+name(r.pair[r.winner])
  panel.innerHTML=`
    <div class="arena-title">Runda ${r.round} · Bitwa ${index+1}/${reports.length}
      <button data-close>Wróć do gry</button></div>
    <div class="duel">${r.pair.map((id,i)=>`<b style="color:${colors[i]}">${name(id)} <span></span></b>`).join('<strong></strong>')}</div>
    <canvas width="256" height="130" aria-label="Pole bitwy"></canvas>
    <progress max="${total}"></progress>
    <div class="event"></div>
    <div class="outcome" role="status" hidden><h2>${result}</h2>
      Trwała strata — ${r.dead||'brak'} · Łup — ${r.loot&&amounts(r.loot)||'brak'}</div>
    <div class="controls"><button data-play>Pauza</button><button data-speed>1×</button>
      <button data-end>Wynik</button>
      ${reports.length>1?'<button class="primary" data-next>Kolejna bitwa</button>':''}</div>
    ${local?'':'<small>Zegar gry biegnie podczas powtórki.</small>'}`
  const find=s=>panel.querySelector(s)
  const ctx=find('canvas').getContext('2d')
  const play=find('[data-play]'),speed=find('[data-speed]')
  let position=automatic&&matchMedia('(prefers-reduced-motion: reduce)').matches?total:0
  let paused=false,rate=1,frame,last
  let lastEvent, lastTick, finished
  function render(now) {
    cancelAnimationFrame(frame)
    if(!paused && last!==undefined) position=Math.min(total,position+(now-last)*rate)
    last=now
    const done=position===total
    let ms=position,scene
    for(scene of scenes) {
      if(ms<=scene.duration) break
      ms-=scene.duration
    }
    const event=draw(ctx,scene,ms,position)
    find('progress').value=position
    if(scene.tick!==lastTick || finished!==done) {
      find('strong').textContent=done?'Koniec':scene.tick?'Takt '+scene.tick:'Start'
      lastTick=scene.tick
    }
    const caption=event||(scene.tick?'Takt '+scene.tick:'Oddziały wkraczają na pole bitwy')
    if(lastEvent!==caption) {
      find('.event').textContent=caption
      lastEvent=caption
    }
    if(finished!==done) {
      finished=done
      find('.event').hidden=done
      find('.outcome').hidden=!done
      panel.querySelectorAll('.duel span').forEach((el,i)=>{
        el.textContent=r.before[i]+(done?' → '+r.after[i]:'')+' HP'
      })
      find('[data-end]').disabled=done
    }
    const action=done?'Powtórz':paused?'Wznów':'Pauza'
    if(play.textContent!==action) play.textContent=action
    if(!done&&!paused) frame=requestAnimationFrame(render)
  }
  function update() {
    last=undefined
    render(performance.now())
  }
  play.onclick=()=>{
    if(position===total) { position=0; paused=false }
    else paused=!paused
    update()
  }
  speed.onclick=()=>{
    rate=rate===4?1:rate*2
    speed.textContent=rate+'×'
  }
  find('[data-end]').onclick=()=>{position=total; update()}
  find('[data-close]').onclick=closeBattle
  if(find('[data-next]')) find('[data-next]').onclick=()=>showBattle(reports,(index+1)%reports.length,name,local)
  panel.onclose=()=>{
    cancelAnimationFrame(frame)
    panel.remove()
    if(dialog===panel) dialog=null
  }
  panel.showModal()
  update()
}
