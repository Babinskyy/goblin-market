import {playPurchase} from './audio.js'
import {summary,report,replay} from './replay.js'
import {planning,guide} from './intrigue.js'
import {renderHome,renderLobby,setupRequest,updateSetup} from './setup.js'
import {renderTrade,preview,updateBidActions} from './trade.js'
import {chooseLeader,renderMarket} from './market.js'
import {units,resources,rules} from './rules.js'

const $=s=>document.querySelector(s)
const main=$('main')
let session=JSON.parse(sessionStorage.getItem('market')||'null')
let room,g,p,busy=false,previous='',handlers=[],offset=0
const btn=(text,action,disabled=false,primary=false)=>{
  const i=handlers.push(typeof action==='function'?action:()=>send(action))-1
  return `<button data-action="${i}" ${disabled?'disabled':''} class="${primary?'primary':''}">${text}</button>`
}
const error=text=>$('#error').textContent=text
let protect=false,selectedUnit,plan={order:[]},boosts=[],hidden=false
let playback,recording
const archive=$('#archive')
function startReplay(r) {
  return {round:r.round,index:0,last:r.events.length+1}
}
function animatePrize() {
  const prize=main.querySelector('.prize')
  if (!prize || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const target=main.querySelector('#camp'+prize.dataset.winner+' .stock')
  const from=prize.getBoundingClientRect(), to=target.getBoundingClientRect()
  if (to.top>innerHeight || to.bottom<0) return
  const x=to.left+to.width/2-from.left-from.width/2
  const y=to.top+to.height/2-from.top-from.height/2
  const token=prize.cloneNode(true)
  token.setAttribute('aria-hidden','true')
  token.className='flying-prize'
  token.style.font=getComputedStyle(prize).font
  token.style.left=from.left+'px'
  token.style.top=from.top+'px'
  main.append(token)
  token.animate([{opacity:0},{opacity:1,offset:.12,transform:'translate(0,0)'},{transform:`translate(${x}px,${y}px) scale(.5)`,opacity:0}],
    {duration:600,delay:1250,easing:'ease-in',fill:'backwards'}).onfinish=()=>token.remove()
}
function move(key) {
  const state=archive.open?recording:playback
  if (!state) return
  const root=archive.open?archive:main
  const focus=document.activeElement?.dataset.play
  state.index={restart:0,back:state.index-1,skip:state.last,forward:state.index+1}[key]
  if (archive.open) {
    $('#recording').innerHTML=replay(g.reports[state.round-1],state,room.local?null:g.me)
  } else {
    redraw()
    if (key==='forward') animatePrize()
  }
  if (focus) (root.querySelector('[data-play="'+focus+'"]:enabled')||root.querySelector('[data-play]:enabled'))?.focus({preventScroll:true})
  root.querySelector('.replay').scrollIntoView({block:'nearest'})
}
archive.onclick=e=>{
  const button=e.target.closest('[data-play]')
  if (button) move(button.dataset.play)
}
function redraw() {
  const open=[...main.querySelectorAll('details[open]')].map(d=>d.id)
  handlers=[]
  main.innerHTML=play()
  for (const id of open) if (id) document.getElementById(id).open=true
  clock()
}
main.onclick=e=>{
  const history=e.target.closest('[data-replay]')
  if (history) {
    const r=g.reports[Number(history.dataset.replay)-1]
    recording=startReplay(r)
    $('#archive-title').textContent='Rozliczenie · runda '+r.round
    $('#recording').innerHTML=replay(r,recording,room.local?null:g.me)
    archive.showModal()
    return
  }
  const control=e.target.closest('[data-play]')
  if (control) return move(control.dataset.play)
  if (e.target.closest('#help')) {
    $('#help-title').textContent=g.phase
    $('#cheat div').innerHTML=guide(g)
    $('#cheat').showModal()
    return
  }
  const step=e.target.closest('[data-step]')
  if (step && !busy) {
    const input=step.parentElement.querySelector('input')
    input.stepUp(Number(step.dataset.step))
    updateTrade()
    return
  }
  const boost=e.target.closest('[data-boost]')
  if (boost && !busy) {
    const key=boost.dataset.boost
    boosts=boosts.includes(key)?boosts.filter(k=>k!==key):[...boosts,key]
    redraw()
    main.querySelector('[data-boost="'+key+'"]').focus({preventScroll:true})
    return
  }
  const task=e.target.closest('[data-order]')
  if (task && !busy) {
    selectedUnit=Number(task.dataset.order)
    if (task.dataset.task) {
      if (!plan[selectedUnit]) plan.order.push(selectedUnit)
      plan[selectedUnit]=task.dataset.task
    } else {
      delete plan[selectedUnit]
      plan.order=plan.order.filter(id=>id!==selectedUnit)
    }
    boosts=boosts.filter(key=>Object.values(plan).includes(key))
    redraw()
    main.querySelector('[data-task][aria-pressed="true"]').focus({preventScroll:true})
    return
  }
  const card=e.target.closest('[data-unit]')
  if (card && !busy) {
    selectedUnit=Number(card.dataset.unit)
    redraw()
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
  for (const row of main.querySelectorAll('[data-bid]')) {
    const fields=document.getElementById(row.dataset.bid)
    updateBidActions(fields.querySelectorAll('input'),...row.querySelectorAll('button'))
  }
  const panel=$('#preview')
  if (panel) panel.innerHTML=preview(p,pack('give'),pack('want'))
  for (const input of main.querySelectorAll('.counter input')) {
    input.parentElement.classList.toggle('filled',input.valueAsNumber>0)
  }
}
main.oninput=updateTrade
main.onchange=e=>{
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
    signal:AbortSignal.timeout(12000),body:JSON.stringify({...session,...data})})
  const result=await res.json()
  if (!res.ok || result.error) throw Object.assign(Error(result.error||'Błąd serwera'),{status:res.status})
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
let version=0,polling=false,retryAt=0
async function refresh(data={kind:'state'}) {
  const requestId=++version
  try {
    const state=await request(data)
    if (requestId!==version) return
    if (retryAt) {
      retryAt=0
      error('')
    }
    if (data.cmd?.kind==='buy') {
      const unit=g.market.find(u=>u?.id===data.cmd.id)
      if (unit) playPurchase(unit.type)
    }
    const signature=JSON.stringify(state,(key,value)=>key==='now'?undefined:value)
    if (state.game) offset=state.game.now-Date.now()
    if (signature===previous) return
    const same=g && state.game && g.turn===state.game.turn && g.me===state.game.me && room.match===state.match
    const editing=same && g.phase==='Handel'
    const focus=editing && document.activeElement?.id
    const draft=editing?[...main.querySelectorAll('fieldset input')]
      .filter(i=>data.cmd?.kind!=='sell' || !i.closest('#give,#want'))
      .map(i=>[i.id,i.value,i.checked]):[]
    const open=[...main.querySelectorAll('details[open]')].map(d=>d.id)
    previous=signature
    if (!same) {
      selectedUnit=undefined
      hidden=state.local
      protect=false
      plan={order:[]}
      boosts=[]
      $('#cheat').close()
    }
    const changed=room?.match!==state.match || g?.round!==state.game?.round || g?.phase!==state.game?.phase
    room=state
    g=room.game
    p=g?.players[g.me]
    if (changed) {
      archive.close()
      playback=['Rozliczenie','Koniec'].includes(g?.phase)?startReplay(g.reports.at(-1)):null
    }
    handlers=[]
    $('#leave').hidden=false
    $('#status').textContent=room.local?'Wspólny komputer':'Pokój '+session.code+' · '+room.members[room.index].name
    document.body.classList.toggle('setting-up',!g)
    main.innerHTML=g?play():renderLobby(room,session.code,btn)
    for (const [id,value,checked] of draft) {
      const input=document.getElementById(id)
      if (input?.type==='checkbox') input.checked=checked
      if (input?.type==='number') input.value=value
    }
    for (const id of open) if (id && document.getElementById(id)) document.getElementById(id).open=true
    if (g?.phase==='Handel') updateTrade()
    if (focus) document.getElementById(focus)?.focus({preventScroll:true})
    if (!same) window.scrollTo(0,0)
    clock()
  } catch(e) {
    if (requestId!==version) return
    if (e.status===410) {
      sessionStorage.removeItem('market')
      session=null
      main.innerHTML=renderHome()
      updateSetup($('#setup'))
      $('#leave').hidden=true
      $('#status').textContent='Prototyp · 2–4 graczy'
      document.body.classList.add('setting-up')
      archive.close()
      $('#cheat').close()
      previous=''
      error(e.message)
      return
    }
    if (e.status===429 || !e.status || e.status>=500) {
      retryAt=Date.now()+(e.status===429?60000:3000)
      error(e.status===429?e.message:'Brak połączenia. Ponawiam pobieranie stanu gry…')
    } else error(e.message)
    $('#leave').hidden=false
  }
}
function clock() {
  if (!$('#clock')) return
  const left=t=>Math.max(0,Math.ceil((t-Date.now()-offset)/1000))+' s'
  for (const timer of main.querySelectorAll('[data-until]')) timer.textContent=left(+timer.dataset.until)
  $('#clock').textContent=g.offers?.length?'Czas przy ofertach':
    (g.phase==='Rozliczenie'?'Następna runda za maks. ':'')+left(g.until)
}
function isMarket() {
  return g?.phase==='Taktyka' || g?.phase==='Rekrutacja'
}
function submitTrade(kind,offer,key) {
  const invalid=main.querySelector(kind==='sell'?'#give input:invalid,#want input:invalid':'#'+key+' input:invalid')
  if (invalid) return invalid.reportValidity()
  send(kind==='sell'?{kind,give:pack('give'),want:pack('want')}:{kind,offer,pay:pack(key)})
}
function pack(key) {
  const n=id=>+$('#'+key+'-'+id).value
  const ids=key==='want'?Object.keys(units).flatMap(t=>Array(Math.min(rules.camp,Math.max(0,Math.trunc(n(t))))).fill(t)):
    [...main.querySelectorAll('#'+key+' input:checked')].map(i=>+i.value)
  return {stock:resources.map((_,i)=>n(i)),ids}
}
function submitOrders(plan) {
  const orders=plan.order.map(id=>({id,key:plan[id]}))
  send({kind:'lock',orders,boosts,protect})
}
function play() {
  const reveal=()=>{hidden=false;redraw()}
  if (g.phase==='Przywódcy' || g.phase==='Kontrakty') return chooseLeader(g,room,btn,hidden,reveal)
  const board=g.phase==='Handel'?renderTrade(g,room,btn,submitTrade):
    isMarket()?renderMarket(g,room,selectedUnit,btn):
    g.phase==='Planowanie'?planning(g,room,btn,plan,hidden,reveal,submitOrders,selectedUnit,boosts,protect,()=>{protect=!protect;redraw()}):
    summary(g,room,btn,playback)
  return `${board}
    ${g.reports.filter(r=>r.round<g.round).reverse().map(r=>`<details id="report${r.round}"><summary>Raport · runda ${r.round}</summary>${report(r)}</details>`).join('')}
    <details id="history"><summary>Historia rund i transakcji</summary><div class="log">${[...g.history].reverse().map(e=>'R'+e.round+' · '+e.text).join('\n')}</div></details>
    <details id="guide"><summary>Zasady i jednostki</summary>
    ${guide(g)}
    <div class="grid">${Object.values(units).map(d=>`<article><b>${d.name}</b><div>${d.power} siły · ${d.food} żywn. · ${d.count?d.price+' złota':'na start'}</div><small>${d.info}</small></article>`).join('')}</div></details>`
}
async function poll() {
  if (!session || busy || polling || Date.now()<retryAt) return
  polling=true
  try {await refresh()}
  finally {polling=false}
}
if (session) poll()
else {
  main.innerHTML=renderHome()
  updateSetup($('#setup'))
}
setInterval(poll,1500)
setInterval(clock,250)
