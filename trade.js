import {art,stock,renderBoard} from './market.js'
import {label,rules,units} from './rules.js'

function counter(id,title,value,max) {
  return `<span class="counter">
    <button data-step="-1" aria-label="Zmniejsz · ${title}">−</button>
    <input id="${id}" type="number" inputmode="numeric" min="0" max="${max}" value="${value}" aria-label="${title}">
    <button data-step="1" aria-label="Zwiększ · ${title}">+</button></span>`
}
function basket(p,key,title,initial={stock:[0,0,0],ids:[]},fixed=false) {
  const want=key==='want'
  const goods=['Złoto','Żywność','Metal'].map((name,i)=>{
    return `<div>${art(['gold','food','metal'][i])}<b>${name}</b>
      ${fixed?`<input id="pay-${i}" type="hidden" value="${initial.stock[i]}"><b>${initial.stock[i]}</b>`:
        counter(key+'-'+i,title+' · '+name,initial.stock[i],want?9999:p.stock[i])}</div>`
  }).join('')
  const army=p.army.filter(u=>!fixed || initial.ids.includes(u.type))
  const cards=want?Object.entries(units).map(([type,d])=>
    `<div title="${d.info}">${art(type)}<span>${d.name}</span>
      ${counter('want-'+type,d.name,0,rules.camp)}</div>`).join(''):
    army.map(u=>`<label title="${units[u.type].info}">${art(u.type)}${label(u)}
      <input id="${key}-u${u.id}" type="checkbox" value="${u.id}" ${initial.ids.includes(u.id)?'checked':''}></label>`).join('')
  return `<fieldset id="${key}"><legend>${title}</legend>
    <div class="goods">${goods}</div>
    ${fixed&&!initial.ids.length?'':`<h3>${want?'Typ i liczba jednostek':fixed?'Wybierz wymagane jednostki':'Jednostki z obozu'}</h3>
    <div class="trade-units">${cards||'<small>Brak jednostek</small>'}</div>`}</fieldset>`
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
function offer(g,btn,submit) {
  const o=g.offer, p=g.players[g.me], seller=g.players[o.seller]
  const pending=o.pending.includes(p.id), choosing=o.stage==='Wybór'
  const reserved=p===seller?o.give:o.bids[p.id]
  const bids=Object.entries(o.bids).map(([id,b])=>{
    const buyer=g.players[id]
    return `<article><h3>${buyer.name}</h3>${bundle(buyer,b)}
      ${choosing&&pending?btn('Wybierz '+buyer.name,{kind:'choose',id:+id},false,true):''}</article>`
  }).join('')
  let editor=''
  if (pending && o.stage==='Zgłoszenia') {
    const missing=o.want.stock.some((n,i)=>n>p.stock[i]) || o.want.ids.some((type,i)=>
      o.want.ids.slice(0,i+1).filter(t=>t===type).length>p.army.filter(u=>u.type===type).length)
    editor=(missing?'<p>Nie masz wymaganych zasobów lub jednostek.</p>':
      basket(p,'pay','Twoja zapłata',o.want,true))+
      `<div class="row">${btn('Akceptuję wymianę',()=>submit('accept'),missing,true)}${btn('Odmawiam',{kind:'reject'})}</div>`
  } else if (pending && !choosing) {
    editor=basket(p,'pay','Zmień zapłatę',reserved)+
      `<div class="row">${btn('Zapisz zmianę',()=>submit('bid'))}
      ${btn('Zatwierdź zapisaną zapłatę',{kind:'confirm'},false,true)}</div>`
  }
  return `<div class="exchange">
    <article><h3>${seller.name} oddaje</h3>${bundle(seller,o.give)}</article>
    <article><h3>Oczekuje</h3>${bundle(null,o.want)}</article></div>
    ${reserved?`<div class="row reservation">Zarezerwowano ${bundle(p,reserved)}
      <span>Wolne zasoby</span>${stock(p.stock.map((n,i)=>n-reserved.stock[i]))}</div>`:''}
    ${editor}
    ${bids?`<h2>${choosing&&pending?'Wybierz kupca':'Propozycje kupców'}</h2><div class="bids">${bids}</div>`:''}`
}
export function renderTrade(g,room,btn,submit) {
  const p=g.players[g.me], o=g.offer
  const active=o?o.pending.includes(p.id):g.actor===p.id
  const turn=!p.hp?'Obserwujesz':room.local?'Steruje · '+p.name:active?'Twój ruch · '+p.name:'Czekasz · '+p.name
  const hint=o?'Ruch · '+o.pending.map(id=>g.players[id].name).join(', '):
    active?'Wybierz przynajmniej jeden składnik po każdej stronie.':g.players[g.actor].name+' przygotowuje ofertę.'
  const ready=p.hp && (!room.local||!o)?btn(p.ready?'Cofnij gotowość':'Gotowy · zakończ handel',{kind:'ready'}):''
  const content=o?offer(g,btn,submit):active?
    `<div class="exchange">${basket(p,'give','Oddaję')}${basket(p,'want','Oczekuję')}
      <div class="trade-review"><div id="preview" aria-live="polite"></div>
        <div class="row">${btn('Wystaw ofertę',()=>submit('sell'),false,true)}
        ${btn('Pomiń kolejkę',{kind:'skip'})}</div>
        <small>Po pominięciu możesz wrócić w kolejnym obiegu.</small></div></div>`:
    `<div class="waiting">${art('gold')}<p>Sprawdź obozy graczy, zanim pojawi się oferta.</p></div>`
  return renderBoard(g,room,turn,hint,`<div class="trade">
    <div class="trade-banner"><h2>${o?.stage||(active?'Nowa oferta':'Stół handlowy')}</h2></div>
    ${content}
    ${ready?`<div class="row trade-ready"><small>Handel kończy się, gdy wszyscy są gotowi i stół jest pusty.</small>${ready}</div>`:''}</div>`)
}
