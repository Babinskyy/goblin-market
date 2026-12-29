import {renderMarket} from './market.js'
import {jobs,units,items,label,cost,amounts,resources,rules} from './rules.js'

const $=s=>document.querySelector(s)
const main=$('main')
let session=JSON.parse(sessionStorage.getItem('market')||'null')
let room,g,p,busy=false,previous='',handlers=[],offset=0
const name=id=>g.players[id].name
const btn=(text,action,disabled=false,primary=false)=>{
  const i=handlers.push(typeof action==='function'?action:()=>send(action))-1
  return `<button data-action="${i}" ${disabled?'disabled':''} class="${primary?'primary':''}">${text}</button>`
}
const option=(id,text,selected)=>`<option value="${id}" ${selected?'selected':''}>${text}</option>`
const error=text=>$('#error').textContent=text
let selectedUnit
main.onclick=e=>{
  const cage=e.target.closest('[data-unit]')
  if (cage && !busy) {
    selectedUnit=Number(cage.dataset.unit)
    const open=[...main.querySelectorAll('details[open]')].map(d=>d.id)
    handlers=[]
    main.innerHTML=play()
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
main.onchange=e=>{
  const {move,equip}=e.target.dataset
  if (move) send({kind:'move',id:+move,slot:+e.target.value})
  if (equip) send({kind:'equip',id:+equip,item:+e.target.value||null})
  if (e.target.id==='count') names()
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
    if (room?.match!==state.match || g?.round!==state.game?.round) selectedUnit=undefined
    room=state
    g=room.game
    p=g?.players[g.me]
    handlers=[]
    $('#leave').hidden=false
    $('#status').textContent=room.local?'Wspólny komputer · bez zegara':'Pokój '+session.code+' · '+room.members[room.index].name
    document.body.classList.toggle('at-market',isMarket())
    main.innerHTML=g?play():lobby()
    for (const [id,value,checked] of draft) {
      const input=document.getElementById(id)
      if (input) Object.assign(input,{value,checked})
    }
    for (const id of open) if (id && document.getElementById(id)) document.getElementById(id).open=true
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
function names() {
  $('#names').innerHTML=Array.from({length:+$('#count').value},(_,i)=>
    `<input maxlength="20" aria-label="Gracz ${i+1}" value="Gracz ${i+1}">`).join('<br>')
}
function home() {
  main.innerHTML=`<div class="home"><h1>Ostatni żywy watażka wygrywa</h1>
  <p>Wybierz dochód, rekrutuj na wspólnym targu i negocjuj wymiany. Ustaw oddział przed automatyczną bitwą. Porażka kosztuje 3 HP, remis 1 HP.</p>
  <div class="two"><section><h2>Przy jednym komputerze</h2>
  <p>Przekazujcie sobie sterowanie. Bez limitu czasu.</p>
  <label>Liczba graczy <select id="count"><option>2</option><option>3</option><option>4</option></select></label>
  <p id="names"></p>${btn('Rozpocznij partię',()=>connect({kind:'create',names:[...main.querySelectorAll('#names input')].map(i=>i.value.trim())}),false,true)}</section>
  <section><h2>Osobne karty lub urządzenia</h2><p>Każdy gracz otwiera tę stronę. Gospodarz przekazuje pozostałym kod pokoju.</p>
  <input id="name" maxlength="20" placeholder="Twoje imię"><br>
  ${btn('Utwórz pokój',()=>connect({kind:'create',name:$('#name').value.trim()}),false,true)}<hr>
  <input id="code" placeholder="Kod pokoju" maxlength="6">
  ${btn('Dołącz',()=>connect({kind:'join',name:$('#name').value.trim(),code:$('#code').value.trim().toUpperCase()}))}</section></div>
  <p><small>Gra zawiera motywy niewolnictwa i przemocy.</small></p></div>`
  names()
}
function lobby() {
  return `<section><h1>Pokój ${session.code}</h1>${room.members.map(m=>`<p>${m.name} · ${m.ready?'Gotowy':'Czeka'} ${m.online?'':'(offline)'}</p>`).join('')}
  ${btn(room.members[room.index].ready?'Cofnij gotowość':'Gotowy',{kind:'ready'})}
  ${room.host?btn('Rozpocznij',{kind:'start'},room.members.length<2||room.members.some(m=>!m.ready),true):'Grę rozpoczyna gospodarz.'}</section>`
}
function stats(u) {
  const d=units[u.type]
  return `<div>${d.hp} HP · ${d.atk} ATK · ${d.food} żywn.</div><small>${d.info}</small>`
}
function players() {
  return '<div class="players">'+[...g.order,...g.players.filter(v=>!v.hp).map(v=>v.id)].map(id=>{
    const v=g.players[id]
    const state=!v.hp?'Eliminacja':g.phase==='Handel'?(v.ready?'Gotowy':'Handluje'):
      g.phase==='Rekrutacja'&&v.passed?'Koniec zakupów':jobs[v.job]?.[0]||'—'
    return `<article class="${p.id===id?'focus':''}"><b>${v.name} · ${v.hp} HP</b> ${!room.local&&!room.members[id].online?'offline':''}
      <div>${v.stock[0]} złota · ${v.stock[1]} żywn. · ${v.stock[2]} met.</div>${state}
      <details id="camp${id}"><summary>Obóz (${v.army.length}/10)</summary>
      ${v.army.map(u=>label(u)).join('<br>')}<hr>${v.items.map(i=>items[i.type][0]).join(', ')||'Bez sprzętu'}</details></article>`
  }).join('')+'</div>'
}
function isMarket() {
  return g?.phase==='Taktyka' || g?.phase==='Rekrutacja'
}
function basket(key,title,want=false,initial={stock:[0,0,0],ids:[]},fixed=false) {
  const number=(id,n,max)=>`<input id="${key}-${id}" type="number" min="0" max="${max}" value="${n}" ${fixed?'disabled':''}>`
  return `<fieldset id="${key}"><legend>${title}</legend>
    ${resources.map((r,i)=>`<label>${number(i,initial.stock[i],want?9999:p.stock[i])} ${r}</label>`).join('')}
    <hr>${want?Object.entries(units).map(([t,d])=>`<label>${number(t,0,10)} ${d.name}</label>`).join(''):
      p.army.map(u=>`<label><input id="${key}-u${u.id}" type="checkbox" value="${u.id}" ${initial.ids.includes(u.id)?'checked':''}>${label(u)}</label>`).join('')}</fieldset>`
}
function pack(key) {
  const n=id=>+$('#'+key+'-'+id).value
  const ids=key==='want'?Object.keys(units).flatMap(t=>Array(Math.min(10,Math.max(0,Math.trunc(n(t))))).fill(t)):
    [...main.querySelectorAll('#'+key+' input:checked')].map(i=>+i.value)
  return {stock:resources.map((_,i)=>n(i)),ids}
}
function describe(b) {
  return [amounts(b.stock),...b.ids.map(id=>typeof id==='string'?units[id].name:label(g.players.flatMap(v=>v.army).find(u=>u.id===id)))].filter(Boolean).join(', ')
}
function trading() {
  const o=g.offer
  const ready=p.hp?btn(p.ready?'Cofnij gotowość':'Gotowy · zakończ handel',{kind:'ready'}):''
  if (!o) return ready+(p.id!==g.actor?'':`
    ${btn('Pomiń kolejkę',{kind:'skip'})}
    <p>Możesz wrócić po pominięciu. Gdy wszyscy będą gotowi, przejdziecie do przygotowań.</p>
    <div class="two">${basket('give','Oddaję')}${basket('want','Oczekuję',true)}</div>
    ${btn('Wystaw ofertę',()=>send({kind:'sell',give:pack('give'),want:pack('want')}),false,true)}`)
  const pending=o.pending.includes(p.id)
  const reserved=p.id===o.seller?o.give:o.bids[p.id]
  return `<h2>${o.stage} · ${name(o.seller)} oddaje ${describe(o.give)}</h2>
    <p>Oczekuje — ${describe(o.want)}. Ruch — ${o.pending.map(name).join(', ')}</p>
    ${Object.entries(o.bids).map(([id,b])=>`<p>${name(id)} proponuje ${describe(b)}
    ${pending&&o.stage==='Wybór'?btn('Wybierz '+name(id),{kind:'choose',id:+id},false,true):''}</p>`).join('')}
    ${reserved?'<p>Zablokowano — '+describe(reserved)+'. Wolne zasoby — '+(amounts(p.stock.map((n,i)=>n-reserved.stock[i]))||'brak')+'</p>':''}
    ${!pending?'':o.stage==='Zgłoszenia'?basket('pay','Twoja zapłata · zaznacz wymagane jednostki',false,o.want,true)+
      btn('Akceptuję wymianę',()=>send({kind:'accept',pay:pack('pay')}),false,true)+' '+btn('Odmawiam',{kind:'reject'}):
      o.stage==='Licytacja'?basket('pay','Edycja zapłaty',false,reserved)+
      btn('Zapisz zmianę',()=>send({kind:'bid',pay:pack('pay')}))+' '+btn('Zatwierdź zapisaną zapłatę',{kind:'confirm'},false,true):''}
    ${room.local?'':'<hr>'+ready}`
}
const slotName=i=>i<3?'Przód '+(i+1):i<6?'Tył '+(i-2):'Rezerwa '+(i-5)
function preparation() {
  const pairs=g.pairs.map(pair=>pair.map(name).join(' vs ')).join(' · ')
  const heading='<h2>'+pairs+(g.bye!==null?' · Pauza — '+name(g.bye):'')+'</h2>'
  if (g.actor!==p.id) return heading+'Trwa ustawianie oddziałów.'
  const bye=p.id===g.bye
  const deficit=cost(p)-p.stock[1]
  const must=!cost(p)&&p.army.some(u=>units[u.type].food<=p.stock[1])
  const slots=Array.from({length:10},(_,i)=>i)
  const card=i=>{
    const u=p.army.find(v=>v.slot===i)
    if (!u) return '<article>'+slotName(i)+' · wolne</article>'
    const id=u.id
    return `<article class="${u.active&&!bye?'focus':''}"><b>${label(u)}</b>${stats(u)}
      <div><select aria-label="Pozycja" data-move="${id}">${slots.map(s=>option(s,slotName(s),s===i)).join('')}</select>
      ${i<6&&!bye?btn(u.active?'Wycofaj':'Wystaw',{kind:'active',id}):''}</div>
      <select aria-label="Sprzęt" data-equip="${id}">${option(0,'Bez sprzętu',!u.item)}
      ${p.items.map(v=>{
        const holder=p.army.find(w=>w.item===v.id)
        return option(v.id,items[v.type][0]+' #'+v.id+(holder?' (na #'+holder.id+')':''),v.id===u.item)
      }).join('')}</select>
      ${room.local?'':btn('Priorytet '+(p.priority.indexOf(id)+1)+' → 1',{kind:'first',id})}</article>`
  }
  return heading+`<div class="row">${bye?'Pauzujesz bez kosztu żywności.':
    `<b>Koszt armii ${cost(p)} / ${p.stock[1]} żywności</b>
    ${deficit>0?'Brakuje '+deficit+' racji.':must?'Wystaw jednostkę.':''}
    ${btn('Kup rację za 2 złota ('+p.rations+'/2)',{kind:'ration'},p.stock[0]<2||p.rations>=2)}`}
    ${btn(bye?'Zakończ przygotowania':'Zatwierdź armię',{kind:'lock'},!bye&&(deficit>0||must),true)}</div>
    <p>Wybierz pozycję, aby zamienić miejsca. Wycofane jednostki nie walczą. Wybór zajętego sprzętu przenosi go.</p>
    <div class="grid">${slots.slice(0,6).map(card).join('')}</div>
    <div class="players">${slots.slice(6).map(card).join('')}</div>
    <h2>Kuźnia · ${p.stock[2]} metalu · magazyn ${p.items.length}/12</h2>
    <div class="grid">${Object.entries(items).map(([type,[title,price,info]])=>
      '<div>'+btn(title+' · '+price,{kind:'craft',type},price>p.stock[2]||p.items.length>=12)+'<br><small>'+info+'</small></div>').join('')}</div>
    <details id="discard"><summary>Usuń wolny sprzęt bez zwrotu metalu</summary>
    ${p.items.filter(v=>!p.army.some(u=>u.item===v.id)).map(v=>btn('Usuń '+items[v.type][0]+' #'+v.id,{kind:'discard',id:v.id})).join(' ')}</details>`
}
function reports() {
  if (!g.reports.length) return ''
  return '<section><h2>Raporty bitew</h2>'+[...g.reports].reverse().map((r,i)=>{
    const result=r.winner===null?'Remis':'Wygrywa '+name(r.pair[r.winner])
    const line=r.pair.map((id,j)=>name(id)+' '+r.before[j]+' → '+r.after[j]+' HP').join(' · ')
    return `<details id="report${g.reports.length-i}" ${r.round===g.reports.at(-1).round?'open':''}>
      <summary>Runda ${r.round} · ${result} · ${line}</summary>
      <div>Trwała strata — ${r.dead||'brak'} · Łup zwycięzcy — ${r.loot&&amounts(r.loot)||'brak'}</div>
      <details id="log${g.reports.length-i}"><summary>Oddziały i przebieg walki · taktów ${r.tick}</summary>
      ${r.sides.map((side,j)=>'<p>'+name(r.pair[j])+' — '+(side.map(u=>slotName(u.slot)+' '+label(u)+(u.gear?' + '+items[u.gear][0]:'')).join(', ')||'pusto')+
        '<br>Wyłączeni — '+(r.out[j].map(id=>'#'+id).join(', ')||'brak')+'</p>').join('')}
      <div class="log">${r.log.join('\n')}</div></details></details>`
  }).join('')+'</section>'
}
function play() {
  const end=g.phase==='Koniec'
  const title=end?(g.order.length?'Wygrywa '+name(g.order[0]):'Remis partii'):
    g.phase+' · '+(g.offer?'Odpowiada '+g.offer.pending.map(name).join(', '):'Ruch — '+name(g.actor))
  const board=isMarket()?renderMarket(g,room,selectedUnit,btn):`<section><h1>Runda ${g.round} · ${title}</h1>
    ${!end&&!room.local?'<b id="clock"></b> · ':''}
    ${!end?'Kolejność — '+g.order.map(name).join(' → '):''}
    ${room.local&&!end?' · Steruje '+p.name:!p.hp?' · Obserwujesz':''}
    ${end&&room.host?btn(room.local?'Rewanż':'Powrót do lobby',{kind:'reset'},false,true):''}
    </section>${players()}
    ${end?'':g.phase==='Handel'?'<section>'+trading()+'</section>':
      '<section>'+preparation()+'</section>'}`
  return `${board}
    ${reports()}
    <details id="history"><summary>Historia rund i transakcji</summary><div class="log">${[...g.history].reverse().map(e=>'R'+e.round+' · '+e.text).join('\n')}</div></details>
    <details id="guide"><summary>Zasady i jednostki</summary>
    <p>Wszyscy dostają dochód po ostatnim wyborze. Co rundę niesprzedane jednostki tanieją o 2, po trzech rundach znikają. Handel wymaga zgody kupca. Przy kilku chętnych sprzedający wybiera zapłatę.</p>
    <p>Przód osłania tył. Jednostki celują w tę samą lub najbliższą kolumnę. Po 20 taktach następuje remis. Przegrany traci pierwszą wyłączoną jednostkę oraz 25% zapasów. Po rundzie zostają do 2 racji. Sprzęt pozostaje w magazynie.</p>
    <div class="grid">${Object.entries(units).map(([type,d])=>'<article><b>'+d.name+'</b>'+stats({type})+'</article>').join('')}</div></details>`
}
if (session) refresh()
else home()
setInterval(()=>{if(session&&!busy) refresh()},900)
setInterval(clock,250)
