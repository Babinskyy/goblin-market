import {amounts, jobs, label, resources, rules, units} from './rules.js'

export function art(type) {
  return `<img class="art ${type}" src="/${type}.png" alt="">`
}
export function stock(values,bonus=-1) {
  return `<span class="stock">${values.map((n,i)=>
    `<span class="${bonus===i?'boost':''}" title="${n} ${resources[i]}">
    ${art(['coin','ration','bar'][i])}${n}<span class="sr"> ${resources[i]}</span></span>`).join('')}</span>`
}
function queue(g,room) {
  const ids=g.order
  const parallel=!room.local && g.phase==='Planowanie'
  return `<aside class="queue"><h2>${parallel?'Tajne plany':'Kolejność'}</h2>${ids.map(id=>{
    const v=g.players[id], shared=['Planowanie','Rozliczenie'].includes(g.phase)
    const current=shared?(room.local?g.actor===id:!v.ready):g.phase!=='Koniec' && (g.offer?g.offer.pending.includes(id):g.actor===id)
    const status=shared?(v.ready?'Gotowy':current?(parallel?'Planuje':'W toku'):'Czeka'):g.phase==='Koniec'?'Koniec':g.phase==='Handel'?
      [g.offer?.seller===id?'Sprzedaje':current?'Ruch':g.offer?.bids[id]?'Kupuje':'Czeka',v.ready?'Gotowy':''].filter(Boolean).join(' · '):
      current?'Teraz':v.passed?'Koniec zakupów':jobs[v.job]?.[0] || 'Czeka'
    return `<details id="camp${id}" class="${current?'current':''}">
      <summary><span class="owner">${v.name}${!room.local&&g.me===id?' (Ty)':''}</span>
      <span class="health">★ ${v.prestige}</span>
      <span class="condition">${current?'▶ ':''}${status}${!room.local&&!room.members[id].online?' · offline':''}</span>
      ${stock(v.stock)}<span class="camp-size">Obóz ${v.army.length}/${rules.camp}</span></summary>
      <div class="camp-portraits">${v.army.map(u=>`
        <span title="${label(u)}">${art(u.type)}<span class="sr">${units[u.type].name} </span>#${u.id}</span>
      `).join('')||'Pusty obóz'}</div></details>`
  }).join('')}</aside>`
}
function cage(u,selected) {
  if (!u) return `<div class="cage empty"><span class="cell"><span class="rails"></span></span>
    <span class="unit-name">Sprzedano</span></div>`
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
      ${btn('Oszczędzaj',{kind:'pass'})}</div>`:''
  return `<div class="inspection" aria-live="polite">
    <div><h2>${d.name} <small>#${u.id}</small></h2>
    <div class="attributes">${d.power} siły ${art('ration')}${d.food} żywn.</div></div>
    <div>${d.info}<div class="age">Na targu ${u.age+1}/${rules.lifetime} rund</div></div>${controls}</div>`
}
function tactics(g,btn) {
  const p=g.players[g.me]
  const titles=['Handel z karawaną','Polowanie','Zbieranie złomu']
  return `<div class="tactics${g.actor===g.me?' active':''}"><div class="prompt"><h2>${p.job!==null?'Twoja taktyka · '+titles[p.job]:g.actor===g.me?'Wybierz taktykę na tę rundę':'Wybór taktyki'}</h2>
    <span>${g.round===1?`Na start masz ${rules.startGold} złota i pusty obóz. `:''}Wypłata po wyborze wszystkich graczy.</span></div>
    <div class="choices">${jobs.map(([,income],id)=>btn(
      `${art(['gold','food','metal'][id])}<span>${titles[id]}${stock(income,id)}</span>`,
      {kind:'job',id},g.actor!==g.me,p.job===id)).join('')}</div></div>`
}
export function renderMarket(g,room,selected,btn) {
  const mine=g.actor===g.me
  const choosing=g.phase==='Taktyka'
  const hint=choosing
    ? mine?'Kliknij jedną z trzech kart, żeby wybrać dochód.':'Trwa wybór taktyki.'
    : 'Kup jedną postać albo zachowaj złoto na później.'
  const u=g.market.find(v=>v && v.id===selected) || g.market.find(Boolean)
  return renderBoard(g,room,`${mine?'Twój ruch':'Ruch'} · ${g.players[g.actor].name}`,
    hint,
    `<div class="market-rule">Puste klatki zapełnią się w następnej rundzie. Co rundę cena postaci spada o <b>${rules.discount} złota</b>. Po <b>${rules.lifetime} rundach</b> znika z targu.</div>
      <div class="scene" data-phase="${g.phase}" style="--cages:${g.market.length}">${g.market.map(v=>cage(v,v===u)).join('')}</div>
      ${inspection(g,u,btn)}`,
    true,choosing?tactics(g,btn):'')
}
export function siteDetails(s,food) {
  const cost=food===undefined?'żywność za każdą postać':food+' żywności za tę postać'
  return `<span class="site-title">${s.name}</span>
    <span>Wyprawa · min. ${s.min} siły</span>
    <span class="expense"><b>Koszt</b> · ${cost}${s.metal?' + '+s.metal+' metalu raz za gang':''}</span>
    <span class="reward"><b>Nagroda</b> · ★ ${s.points} prestiżu · ${amounts(s.loot)}</span>`
}
export function renderBoard(g,room,turn,hint,content,showSites=true,beforeSites='') {
  const p=g.players[g.me]
  return `<div class="market">
    <div class="hud"><b>Runda ${g.round}/${rules.rounds}</b><h1>${g.phase} <button type="button" id="help" aria-label="Ściąga na tę fazę" title="Co teraz zrobić?">?</button></h1>${stock(p.stock)}</div>
    <div class="turn-line"><strong>${turn}</strong><span>${hint}</span>
      ${room.local||g.phase==='Koniec'||g.phase==='Rozliczenie'?'':'<b id="clock"></b>'}</div>
    ${beforeSites}
    <div class="notice">${g.event}</div>
    ${showSites?`<div class="sites">${g.sites.map(s=>`<article>${siteDetails(s)}</article>`).join('')}</div>`:''}
    <div class="board"><div class="stall">${content}</div>${queue(g,room)}</div>
    <details id="my-camp"><summary>Twój obóz · ${p.name} · ${p.army.length}/${rules.camp}</summary>
      <div class="roster">${p.army.map(v=>`<div>${art(v.type)}${label(v)}</div>`).join('')||'Pusty obóz'}</div></details>
    </div>`
}
