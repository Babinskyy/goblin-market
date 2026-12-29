import {amounts, jobs, label, resources, rules, units} from './rules.js'

// Source rectangles on the supplied 1672 × 941 reference sheets.
const atlas = {
  blade:[38,764,150,148], armor:[222,764,148,148], poison:[402,764,150,148],
  amulet:[582,764,146,148], bow:[762,764,150,148], life:[945,764,144,148],
  warrior:[24,12,370,323], sapper:[430,12,360,323], witch:[794,10,406,325],
  orc:[425,340,370,365],
  archer:[800,340,370,365],
  gold:[1125,766,141,141], food:[1300,766,151,141], metal:[1492,766,140,141],
}
const props = {
  coin:[1244,17,48,48], ration:[1390,11,56,56], bar:[1546,16,56,50],
  heart:[686,832,64,64], sword:[505,829,74,74],
}
export function art(type) {
  const box=atlas[type] || props[type]
  if (!box) return `<img class="art ${type}" src="/${type}.png" alt="">`
  return `<svg class="art ${type}" aria-hidden="true" viewBox="${box.join(' ')}" overflow="hidden">
    <image href="/${atlas[type]?'atlas':'scene'}.png" width="1672" height="941"/></svg>`
}
export function stock(values,bonus=-1) {
  return `<span class="stock">${values.map((n,i)=>
    `<span class="${bonus===i?'boost':''}" title="${n} ${resources[i]}">
    ${art(['coin','ration','bar'][i])}${n}<span class="sr"> ${resources[i]}</span></span>`).join('')}</span>`
}
function queue(g,room) {
  const ids=g.order
  return `<aside class="queue"><h2>Kolejność</h2>${ids.map(id=>{
    const v=g.players[id], shared=['Intrygi','Rozliczenie'].includes(g.phase)
    const current=shared?(room.local?g.actor===id:!v.ready):g.phase!=='Koniec' && (g.offer?g.offer.pending.includes(id):g.actor===id)
    const status=shared?(v.ready?'Gotowy':current?'W toku':'Czeka'):g.phase==='Koniec'?'Koniec':g.phase==='Handel'?
      [g.offer?.seller===id?'Sprzedaje':current?'Ruch':g.offer?.bids[id]?'Kupuje':'Czeka',v.ready?'Gotowy':''].filter(Boolean).join(' · '):
      current?'Teraz':v.passed?'Koniec zakupów':jobs[v.job]?.[0] || 'Czeka'
    return `<details id="camp${id}" class="${current?'current':''}">
      <summary><span class="owner">${v.name}${!room.local&&g.me===id?' (Ty)':''}</span>
      <span class="health">★ ${v.prestige}</span>
      <span class="condition">${current?'▶ ':''}${status}${!room.local&&!room.members[id].online?' · offline':''}</span>
      ${stock(v.stock)}<span class="camp-size">Obóz ${v.army.length}/${rules.camp}</span></summary>
      <div>${v.army.map(label).join('<br>')||'Pusty obóz'}
</div></details>`
  }).join('')}</aside>`
}
function cage(u,selected) {
  const d=units[u.type]
  return `<button class="cage" data-unit="${u.id}" aria-pressed="${selected}" aria-label="${label(u)}, ${u.price} złota">
    <span class="cell">${art(u.type)}<span class="rails"></span>
      <span class="tag">${u.age&&d.price>u.price?`<s>${d.price}</s>`:''}${art('coin')}${u.price}</span>
    </span><span class="unit-name">${d.name}</span></button>`
}
function inspection(g,u,btn) {
  const d=units[u.type], p=g.players[g.me], mine=g.me===g.actor
  const reason=p.army.length>=rules.camp?'Pełny obóz':p.stock[0]<u.price?
    'Brakuje '+(u.price-p.stock[0])+' złota':''
  const controls=g.phase==='Rekrutacja' && mine?
    `<div class="purchase">${btn(reason||'Kup za '+u.price+' złota',{kind:'buy',id:u.id,price:u.price},!!reason,true)}
      ${btn('Zakończ zakupy',{kind:'pass'})}</div>`:''
  return `<div class="inspection" aria-live="polite">
    <div><h2>${d.name} <small>#${u.id}</small></h2>
    <div class="attributes">${d.power} siły ${art('ration')}${d.food} żywn.</div></div>
    <div>${d.info}<div class="age">Na targu ${u.age+1}/${rules.lifetime} rund · ${u.age+1===rules.lifetime?'Ostatnia szansa':
      'Za rundę '+Math.max(d.min,u.price-rules.discount)+' złota'}</div></div>${controls}</div>`
}
function tactics(g,btn) {
  const p=g.players[g.me]
  const titles=['Handel z karawaną','Polowanie','Zbieranie złomu']
  return `<div class="tactics"><div class="prompt"><h2>${p.job!==null?'Twoja taktyka · '+titles[p.job]:g.actor===g.me?'Wybierz taktykę na tę rundę':'Wybór taktyki'}</h2>
    <span>Pełny dochód po wyborze wszystkich graczy</span></div>
    <div class="choices">${jobs.map(([,income],id)=>btn(
      `${art(['gold','food','metal'][id])}<span>${titles[id]}${stock(income,id)}</span>`,
      {kind:'job',id},g.actor!==g.me,p.job===id)).join('')}</div></div>`
}
export function renderMarket(g,room,selected,btn) {
  const mine=g.actor===g.me
  const u=g.market.find(v=>v.id===selected) || g.market[0]
  return renderBoard(g,room,`${mine?'Twój ruch':'Ruch'} · ${g.players[g.actor].name}`,
    g.phase==='Taktyka'?'Wybierz klatkę, żeby obejrzeć jednostkę.':'Każdy zakup przywraca wszystkich do kolejki.',
    `<div class="scene" data-phase="${g.phase}">${g.market.map(v=>cage(v,v.id===u.id)).join('')}</div>
      ${inspection(g,u,btn)}
      ${g.phase==='Taktyka'?tactics(g,btn):''}`)
}
export function renderBoard(g,room,turn,hint,content) {
  const p=g.players[g.me]
  return `<div class="market">
    <div class="hud"><b>Runda ${g.round}/${rules.rounds}</b><h1>${g.phase} <button type="button" id="help" aria-label="Ściąga na tę fazę" title="Co teraz zrobić?">?</button></h1>${stock(p.stock)}</div>
    <div class="turn-line"><strong>${turn}</strong><span>${hint}</span>
      ${room.local||g.phase==='Koniec'?'':'<b id="clock"></b>'}</div>
    <div class="notice">${g.event}</div>
    <div class="sites">${g.sites.map(s=>`<article>
      <small>${s.metal?'Kontrakt · koszt '+s.metal+' metalu':'Wyprawa'}</small>
      <h2>${s.name} <strong>★ ${s.points}</strong></h2>
      <span data-score="${s.key}"></span>Min. ${s.min} siły · ${amounts(s.loot)}</article>`).join('')}</div>
    <div class="board"><div class="stall">${content}</div>${queue(g,room)}</div>
    <details id="my-camp"><summary>Twój obóz · ${p.name} · ${p.army.length}/${rules.camp}</summary>
      <div class="roster">${p.army.map(v=>`<div>${art(v.type)}${label(v)}</div>`).join('')||'Pusty obóz'}</div></details>
    </div>`
}
