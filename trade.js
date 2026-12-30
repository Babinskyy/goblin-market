import {art,stock,renderBoard} from './market.js'
import {available,label,rules,units} from './rules.js'

function counter(id,title,value,max) {
  return `<span class="counter">
    <button data-step="-1" aria-label="Zmniejsz · ${title}">−</button>
    <input id="${id}" type="number" inputmode="numeric" min="0" max="${max}" value="${value}" aria-label="${title}">
    <button data-step="1" aria-label="Zwiększ · ${title}">+</button></span>`
}
function basket(p,key,title,initial={stock:[0,0,0],ids:[]},fixed=false) {
  const want=key==='want'
  const goods=['Złoto','Żywność','Metal'].map((name,i)=>{
    if (fixed) return `<input id="${key}-${i}" type="hidden" value="${initial.stock[i]}">`
    return `<div>${art(['gold','food','metal'][i])}<b>${name}</b>
      ${counter(key+'-'+i,title+' · '+name,initial.stock[i],want?9999:p.stock[i])}</div>`
  }).join('')
  if (fixed && !initial.ids.length) return goods
  const army=p.army.filter(u=>!fixed || initial.types.includes(u.type))
  const cards=want?Object.entries(units).map(([type,d])=>
    `<div title="${d.info}">${art(type)}<span>${d.name}</span>
      ${counter('want-'+type,d.name,0,rules.camp)}</div>`).join(''):
    army.map(u=>`<label title="${units[u.type].info}">${art(u.type)}${label(u)}
      <input id="${key}-u${u.id}" type="checkbox" value="${u.id}" ${initial.ids.includes(u.id)?'checked':''}></label>`).join('')
  return `<fieldset id="${key}"><legend>${title}</legend>
    <div class="goods">${goods}</div>
    ${fixed?'':`<h3>${want?'Typ i liczba jednostek':'Jednostki z obozu'}</h3>`}
    <div class="trade-units">${cards||'<small>Brak jednostek</small>'}</div></fieldset>`
}
function bundle(owner,b) {
  const cards=b.ids.map(id=>{
    const u=typeof id==='string'?null:owner.army.find(v=>v.id===id)
    return `<span>${art(u?.type||id)}${u?label(u):units[id].name}</span>`
  })
  return `<div class="bundle">${b.stock.some(Boolean)?stock(b.stock):''}${cards.join('')}</div>`
}
export function preview(p,give,want) {
  const show=(b,empty)=>b.ids.length || b.stock.some(Boolean)?bundle(p,b):`<small>${empty}</small>`
  return `<h3>Oddajesz</h3>${show(give,'Wybierz zasoby lub jednostki z obozu.')}
    <h3>W zamian otrzymasz</h3>${show(want,'Określ zapłatę kupca.')}`
}
export function updateBidActions(fields,save,confirm) {
  const changed=Array.from(fields).some(input=>input.type==='checkbox'
    ?input.checked!==input.defaultChecked
    :input.validity.badInput || +input.value!==+input.defaultValue)
  save.disabled=!changed
  save.classList.toggle('primary',changed)
  confirm.disabled=changed
  confirm.classList.toggle('primary',!changed)
}
function offer(g,o,room,btn,submit) {
  const p=g.players[g.me], seller=g.players[o.seller]
  const pending=o.pending.includes(p.id), choosing=o.stage==='Wybór'
  const reserved=p===seller?o.give:o.bids[p.id]
  const free=available(g,p,o)
  const action=(kind,data={})=>({kind,offer:o.id,...data})
  const pay=(kind,key)=>()=>submit(kind,o.id,key)
  const bids=Object.entries(o.bids).map(([id,b])=>{
    const buyer=g.players[id]
    return `<article><h3>${buyer.name} proponuje</h3>${bundle(buyer,b)}
      ${choosing&&pending?btn('Wybierz '+buyer.name,action('choose',{id:+id}),false,true):''}</article>`
  }).join('')
  let editor=''
  if (pending && o.stage==='Zgłoszenia') {
    const ids=[]
    for (const type of o.want.ids) {
      const unit=free.army.find(u=>u.type===type && !ids.includes(u.id))
      if (unit) ids.push(unit.id)
    }
    const missing=o.want.stock.some((n,i)=>n>free.stock[i]) || ids.length!==o.want.ids.length
    const diff=o.want.ids.length-o.give.ids.length
    const full=-diff>free.space || diff>available(g,seller,o).space
    const exact='pay'+o.id, change='counter'+o.id
    const initial={ids,types:o.want.ids,stock:o.want.stock}
    const alternate={ids,stock:o.want.stock.map((n,i)=>Math.min(n,free.stock[i]))}
    editor=(missing?'<small>Brakuje wolnych zasobów lub jednostek.</small>':
      full?'<small>Po wymianie zabraknie miejsca w obozie.</small>':
      basket(free,exact,'Twoja zapłata',initial,true))+
      `<div class="row">${btn('Akceptuję',pay('accept',exact),missing||full,true)}
        ${btn('Odmawiam',action('reject'))}</div>
      <details class="negotiate" id="edit${o.id}"><summary>Handluję</summary>
        ${basket(free,change,'Zaproponuj inną zapłatę',alternate)}
        ${btn('Wyślij kontrofertę',pay('counter',change),false,true)}</details>`
  } else if (pending && !choosing) {
    const key='bid'+o.id
    editor=basket(free,key,'Zmień zapłatę',reserved)+
      `<div class="row" data-bid="${key}">${btn('Zapisz zmiany',pay('bid',key),true)}
      ${btn('Zatwierdź zapisaną zapłatę',action('confirm'),false,true)}</div>`
  } else if (pending) editor=btn('Odmawiam',action('reject'))
  return `<article class="trade-offer">
    <div class="row"><strong>${seller.name} · ${o.stage}</strong>
      ${room.local?'':`<b data-until="${o.until}"></b>`}</div>
    <div class="exchange">
      <div><h3>Oddaje</h3>${bundle(seller,o.give)}</div>
      <div><h3>Oczekuje</h3>${bundle(null,o.want)}</div></div>
    ${reserved?`<div class="row reservation">Zarezerwowano ${bundle(p,reserved)}</div>`:''}
    ${bids?`<div class="bids">${bids}</div>`:''}
    ${editor}</article>`
}
export function renderTrade(g,room,btn,submit) {
  const p=g.players[g.me], free=available(g,p)
  const own=g.offers.some(o=>o.seller===p.id)
  const turn=room.local?'Steruje · '+p.name:'Handlujesz · '+p.name
  const hint='Wybierz zasoby lub jednostki po obu stronach wymiany.'
  const localResponse=room.local && g.offers.length
  const ready=localResponse?'':btn(p.ready?'Cofnij gotowość':'Gotowy · zakończ handel',{kind:'ready'})
  return renderBoard(g,room,turn,hint,`<div class="trade">
    <div class="trade-banner"><h2>Oferty · ${g.offers.length}</h2></div>
    ${g.offers.length?`<div class="offer-list">${g.offers.map(o=>offer(g,o,room,btn,submit)).join('')}</div>`:''}
    ${ready?`<div class="row trade-ready"><small>Handel kończy się, gdy wszyscy są gotowi i stół jest pusty.</small>${ready}</div>`:''}
    ${localResponse?'':`<div class="row"><h2>Nowa oferta</h2>Wolne zasoby ${stock(free.stock)}</div>
    <div class="exchange">${basket(free,'give','Oddaję')}${basket(p,'want','Oczekuję')}
      <div class="trade-review"><div id="preview" aria-live="polite"></div>
        <div class="row">${btn('Wystaw ofertę',()=>submit('sell'),own,true)}
        ${room.local?btn('Pomiń kolejkę',{kind:'skip'}):''}</div>
        ${own?'<small>Możesz wystawić kolejną ofertę po zamknięciu obecnej.</small>':''}</div></div>`}</div>`)
}
