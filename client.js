import {showBattle,closeBattle} from './arena.js'
import {renderHome,renderLobby,setupRequest,updateSetup} from './setup.js'
import {renderTrade,preview} from './trade.js'
import {renderMarket} from './market.js'
import {renderPreparation,slotName} from './preparation.js'
import {jobs,units,items,label,amounts,resources,rules} from './rules.js'

const $=s=>document.querySelector(s)
const main=$('main')
let session=JSON.parse(sessionStorage.getItem('market')||'null')
let room,g,p,busy=false,previous='',handlers=[],offset=0
const name=id=>g.players[id].name
const btn=(text,action,disabled=false,primary=false)=>{
  const i=handlers.push(typeof action==='function'?action:()=>send(action))-1
  return `<button data-action="${i}" ${disabled?'disabled':''} class="${primary?'primary':''}">${text}</button>`
}
const error=text=>$('#error').textContent=text
let selectedUnit,drag
main.ondragstart=e=>{
  const source=e.target.closest('[draggable=true]')
  if (!source || busy) return
  drag=source.dataset
  e.dataTransfer.effectAllowed='move'
  e.dataTransfer.setData('text/plain',source.innerText)
}
function destination(tile) {
  if (!tile || busy || !drag) return
  const {unit,slot}=tile.dataset
  if (drag.gear && unit) return {kind:'equip',id:+unit,item:+drag.gear}
  if (drag.unit && drag.slot!==slot) return {kind:'move',id:+drag.unit,slot:+slot}
}
main.ondragover=e=>{
  const tile=e.target.closest('[data-slot]')
  if (!destination(tile)) return
  e.preventDefault()
  tile.classList.add('drop')
}
main.ondragleave=e=>{
  const tile=e.target.closest('[data-slot]')
  if (tile && !tile.contains(e.relatedTarget)) tile.classList.remove('drop')
}
main.ondrop=e=>{
  const tile=e.target.closest('[data-slot]')
  tile?.classList.remove('drop')
  const cmd=destination(tile)
  drag=null
  if (cmd) {
    e.preventDefault()
    selectedUnit=cmd.id
    error('')
    send(cmd)
  }
}
main.ondragend=()=>drag=null
main.onclick=e=>{
  const empty=e.target.closest('button[data-move]')
  if (empty && !busy) {
    error('')
    send({kind:'move',id:+empty.dataset.move,slot:+empty.dataset.slot})
    return
  }
  const step=e.target.closest('[data-step]')
  if (step && !busy) {
    const input=step.parentElement.querySelector('input')
    input.stepUp(Number(step.dataset.step))
    updateTrade()
    return
  }
  const card=e.target.closest('[data-unit]')
  if (card && !busy) {
    selectedUnit=Number(card.dataset.unit)
    const open=[...main.querySelectorAll('details[open]')].map(d=>d.id)
    handlers=[]
    main.innerHTML=play()
    clock()
    for (const id of open) if (id) document.getElementById(id).open=true
    main.querySelector('[data-unit="'+selectedUnit+'"]').focus({preventScroll:true})
    return
  }
  const button=e.target.closest('[data-action]')
  if (button && !busy) {
    error('')
    handlers[button.dataset.action]()
  }
}
function updateTrade() {
  const panel=$('#preview')
  if (panel) panel.innerHTML=preview(p,pack('give'),pack('want'))
  for (const input of main.querySelectorAll('.counter input')) {
    input.parentElement.classList.toggle('filled',input.valueAsNumber>0)
  }
}
main.oninput=updateTrade
main.onchange=e=>{
  const {move,equip}=e.target.dataset
  if (move) send({kind:'move',id:+move,slot:+e.target.value})
  if (equip) send({kind:'equip',id:+equip,item:+e.target.value||null})
  if (e.target.form?.id==='setup') {
    error('')
    updateSetup(e.target.form)
  }
}
main.onsubmit=e=>{
  if (e.target.id!=='setup') return
  e.preventDefault()
  if (busy) return
  error('')
  connect(setupRequest(e.target))
}
function leave() {
  sessionStorage.removeItem('market')
  location.reload()
}
$('#leave').onclick=()=>{if(confirm('Opuścić grę? Utracisz dostęp do tego miejsca.')) leave()}

async function request(data) {
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...session,...data})})
  const result=await res.json()
  if (result.error) throw Error(result.error)
  return result
}
async function connect(data) {
  busy=true
  try {
    session=await request(data)
    sessionStorage.setItem('market',JSON.stringify(session))
    await refresh()
  } catch(e) {error(e.message)}
  finally {busy=false}
}
function send(cmd) {
  if (busy) return
  busy=true
  const key=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
  refresh({kind:'action',cmd,key,match:room.match,turn:g?.turn,me:g?.me,round:g?.round,phase:g?.phase})
    .finally(()=>busy=false)
}
let version=0
async function refresh(data={kind:'state'}) {
  const requestId=++version
  try {
    const state=await request(data)
    if (requestId!==version) return
    const signature=JSON.stringify(state,(key,value)=>key==='now'?undefined:value)
    if (state.game) offset=state.game.now-Date.now()
    if (signature===previous) return
    const same=g && state.game && g.turn===state.game.turn && g.me===state.game.me && room.match===state.match
    const draft=same?[...main.querySelectorAll('fieldset input')].map(i=>[i.id,i.value,i.checked]):[]
    const open=[...main.querySelectorAll('details[open]')].map(d=>d.id)
    previous=signature
    drag=null
    if ((!same && state.game?.phase==='Przygotowanie') || room?.match!==state.match || g?.round!==state.game?.round) selectedUnit=undefined
    const newMatch=room?.match!==state.match
    const previousCount=g?.reports.length
    if (newMatch) closeBattle()
    room=state
    g=room.game
    p=g?.players[g.me]
    handlers=[]
    $('#leave').hidden=false
    $('#status').textContent=room.local?'Wspólny komputer · bez zegara':'Pokój '+session.code+' · '+room.members[room.index].name
    document.body.classList.toggle('at-market',g?.phase!=='Koniec')
    document.body.classList.toggle('setting-up',!g)
    main.innerHTML=g?play():renderLobby(room,session.code,btn)
    for (const [id,value,checked] of draft) {
      const input=document.getElementById(id)
      if (input) Object.assign(input,{value,checked})
    }
    for (const id of open) if (id && document.getElementById(id)) document.getElementById(id).open=true
    if (g?.phase==='Handel') updateTrade()
    if (!newMatch && previousCount!==undefined && g?.reports.length>previousCount) {
      const fresh=g.reports.slice(previousCount)
      const own=fresh.findIndex(r=>r.pair.includes(g.me))
      showBattle(fresh,room.local?0:Math.max(0,own),name,room.local,true)
    }
    if (!same) window.scrollTo(0,0)
    clock()
  } catch(e) {
    if (requestId!==version) return
    error(e.message)
    $('#leave').hidden=false
  }
}
function clock() {
  if (!$('#clock')) return
  const left=t=>Math.max(0,Math.ceil((t-Date.now()-offset)/1000))+' s'
  $('#clock').textContent=left(g.until)+(g.idleUntil?' · Koniec handlu po bezczynności za '+left(g.idleUntil):'')
}
function stats(u) {
  const d=units[u.type]
  return `<div>${d.hp} HP · ${d.atk} ATK · ${d.food} żywn.</div><small>${d.info}</small>`
}
function players() {
  return '<div class="players">'+[...g.order,...g.players.filter(v=>!v.hp).map(v=>v.id)].map(id=>{
    const v=g.players[id]
    const state=!v.hp?'Eliminacja':g.phase==='Rekrutacja'&&v.passed?'Koniec zakupów':jobs[v.job]?.[0]||'—'
    return `<article class="${p.id===id?'focus':''}"><b>${v.name} · ${v.hp} HP</b> ${!room.local&&!room.members[id].online?'offline':''}
      <div>${v.stock[0]} złota · ${v.stock[1]} żywn. · ${v.stock[2]} met.</div>${state}
      <details id="camp${id}"><summary>Obóz (${v.army.length}/10)</summary>
      ${v.army.map(u=>label(u)).join('<br>')}<hr>${v.items.map(i=>items[i.type][0]).join(', ')||'Bez sprzętu'}</details></article>`
  }).join('')+'</div>'
}
function isMarket() {
  return g?.phase==='Taktyka' || g?.phase==='Rekrutacja'
}
function submitTrade(kind) {
  const invalid=main.querySelector('.counter input:invalid')
  if (invalid) return invalid.reportValidity()
  send(kind==='sell'?{kind,give:pack('give'),want:pack('want')}:{kind,pay:pack('pay')})
}
function pack(key) {
  const n=id=>+$('#'+key+'-'+id).value
  const ids=key==='want'?Object.keys(units).flatMap(t=>Array(Math.min(rules.camp,Math.max(0,Math.trunc(n(t))))).fill(t)):
    [...main.querySelectorAll('#'+key+' input:checked')].map(i=>+i.value)
  return {stock:resources.map((_,i)=>n(i)),ids}
}
function reports() {
  if (!g.reports.length) return ''
  return '<section><h2>Raporty bitew</h2>'+[...g.reports].reverse().map((r,i)=>{
    const result=r.winner===null?'Remis':'Wygrywa '+name(r.pair[r.winner])
    const line=r.pair.map((id,j)=>name(id)+' '+r.before[j]+' → '+r.after[j]+' HP').join(' · ')
    return `<details id="report${g.reports.length-i}" ${r.round===g.reports.at(-1).round?'open':''}>
      <summary>Runda ${r.round} · ${result} · ${line}</summary>
      ${btn('Obejrzyj bitwę',()=>showBattle([r],0,name,room.local))}
      <div>Trwała strata — ${r.dead||'brak'} · Łup zwycięzcy — ${r.loot&&amounts(r.loot)||'brak'}</div>
      <details id="log${g.reports.length-i}"><summary>Oddziały i przebieg walki · taktów ${r.tick}</summary>
      ${r.sides.map((side,j)=>'<p>'+name(r.pair[j])+' — '+(side.map(u=>slotName(u.slot)+' '+label(u)+(u.gear?' + '+items[u.gear][0]:'')).join(', ')||'pusto')+
        '<br>Wyłączeni — '+(r.out[j].map(id=>'#'+id).join(', ')||'brak')+'</p>').join('')}
      <div class="log">${r.log.join('\n')}</div></details></details>`
  }).join('')+'</section>'
}
function play() {
  const end=g.phase==='Koniec'
  const board=g.phase==='Handel'?renderTrade(g,room,btn,submitTrade):
    isMarket()?renderMarket(g,room,selectedUnit,btn):
    !end?renderPreparation(g,room,selectedUnit,btn):
    `<section><h1>Runda ${g.round} · ${g.order.length?'Wygrywa '+name(g.order[0]):'Remis partii'}</h1>
    ${!p.hp?' · Obserwujesz':''}
    ${room.host?btn(room.local?'Rewanż':'Powrót do lobby',{kind:'reset'},false,true):''}
    </section>${players()}`
  return `${board}
    ${reports()}
    <details id="history"><summary>Historia rund i transakcji</summary><div class="log">${[...g.history].reverse().map(e=>'R'+e.round+' · '+e.text).join('\n')}</div></details>
    <details id="guide"><summary>Zasady i jednostki</summary>
    <p>Wszyscy dostają dochód po ostatnim wyborze. Co rundę niesprzedane jednostki tanieją o 2, po trzech rundach znikają. Handel wymaga zgody kupca. Przy kilku chętnych sprzedający wybiera zapłatę.</p>
    <p>Przód osłania tył. Jednostki celują w tę samą lub najbliższą kolumnę. Po 20 taktach następuje remis. Przegrany traci pierwszą wyłączoną jednostkę oraz 25% zapasów. Po rundzie zostają do 2 racji. Sprzęt pozostaje w magazynie.</p>
    <div class="grid">${Object.entries(units).map(([type,d])=>'<article><b>'+d.name+'</b>'+stats({type})+'</article>').join('')}</div></details>`
}
if (session) refresh()
else {
  main.innerHTML=renderHome()
  updateSetup($('#setup'))
}
setInterval(()=>{if(session&&!busy) refresh()},900)
setInterval(clock,250)
