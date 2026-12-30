import {contracts} from './contracts.js'
import {foodCarryLimit,leaders,recruitPrice,income,amounts, jobs, label, resources, rules, units} from './rules.js'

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
  const shared=['Taktyka','Planowanie','Rozliczenie'].includes(g.phase)
  const parallel=!room.local && g.phase!=='Rozliczenie' && shared
  const tactics=g.phase==='Taktyka'
  return `<aside class="queue"><h2>${parallel?(tactics?'Tajne taktyki':'Tajne plany'):g.phase==='Handel'&&!room.local?'Gracze':'Kolejność'}</h2>${ids.map(id=>{
    const v=g.players[id]
    const trading=g.phase==='Handel'
    const current=trading?(room.local?g.me===id:!v.ready):
      shared?(room.local?g.actor===id:!v.ready):g.phase!=='Koniec' && g.actor===id
    const status=shared?(v.ready?'Gotowy':current?(parallel?(tactics?'Wybiera':'Planuje'):'W toku'):'Czeka'):g.phase==='Koniec'?'Koniec':g.phase==='Handel'?
      [g.offers.some(o=>o.seller===id)?'Sprzedaje':g.offers.some(o=>o.bids[id])?'Kupuje':current?'Handluje':'',v.ready?'Gotowy':''].filter(Boolean).join(' · '):
      current?'Teraz':v.passed?'Koniec zakupów':jobs[v.job]?.[0] || 'Czeka'
    return `<details id="camp${id}" class="${current?'current':''}">
      <summary><span class="owner">${v.name}${!room.local&&g.me===id?' (Ty)':''}</span>
      <span class="health">★ ${v.prestige}</span>
      <span class="condition">${current?'▶ ':''}${status}${!room.local&&!room.members[id].online?' · offline':''}</span>
      ${v.leader?`<span class="chief-info">${avatar(v.leader)}${leaders[v.leader].name}</span>`:''}
      ${stock(v.stock)}<span class="camp-size">Obóz ${v.army.length}/${rules.camp}</span></summary>
      ${v.leader?`<p>${leaders[v.leader].info}</p>`:''}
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
      <span class="tag">${d.price>u.price?`<s>${d.price}</s>`:''}${art('coin')}${u.price}</span>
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
  return `<div class="tactics${!p.ready?' active':''}"><div class="prompt"><h2>${p.ready?'Twoja taktyka · '+titles[p.job]:'Wybierz taktykę na tę rundę'}</h2>
    <span>${g.round===1?`Na start masz ${rules.startGold} złota i darmowego goblina sługę. `:''}Wypłata po wyborze wszystkich graczy.</span></div>
    <div class="choices">${jobs.map((_,id)=>btn(
      `${art(['gold','food','metal'][id])}<span>${titles[id]}${stock(income(p,id),id)}</span>`,
      {kind:'job',id},p.ready,p.job===id)).join('')}</div></div>`
}
export function renderMarket(g,room,selected,btn) {
  const mine=g.actor===g.me
  const choosing=g.phase==='Taktyka'
  const turn=choosing && !room.local
    ? 'Gotowi · '+g.players.filter(p=>p.ready).length+'/'+g.players.length
    : `${mine?'Twój ruch':'Ruch'} · ${g.players[g.actor].name}`
  const hint=choosing
    ? g.players[g.me].ready?'Czekamy na pozostałe gangi.':'Wybierz kartę. Twój wybór pozostanie tajny do końca fazy.'
    : 'Kup jedną postać albo zachowaj złoto na później.'
  const market=g.market.map(u=>u && {...u,price:recruitPrice(g,g.players[g.me],u)})
  const u=market.find(v=>v && v.id===selected) || market.find(Boolean)
  return renderBoard(g,room,turn,
    hint,
    `<div class="market-rule">Puste klatki zapełnią się w następnej rundzie. Co rundę cena postaci spada o <b>${rules.discount} złota</b>. Po <b>${rules.lifetime} rundach</b> znika z targu.</div>
      <div class="scene" data-phase="${g.phase}" style="--cages:${g.market.length}">${market.map(v=>cage(v,v===u)).join('')}</div>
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
function contractStatus(p) {
  const c=p.contract
  const d=contracts[c.id]
  const status=c.progress>=d.goal?'Cel wykonany':c.progress+'/'+d.goal
  return `<div class="chief-info"><span><b>Tajny cel · ${d.name} · +${d.points} ★</b> · ${d.info} <strong>${status}</strong></span></div>`
}
function leaderInfo(p) {
  if (!p.leader) return ''
  const leader=leaders[p.leader]
  return `<div class="chief-info">${avatar(p.leader)}<span><b>${leader.name}</b> · ${leader.info}
    ${p.wardUsed?'Ochrona wykorzystana.':''}</span></div>`
}
function playerInfo(g,room,hidden) {
  const p=g.players[g.me], leader=leaderInfo(p)
  if (!p.contract || hidden || g.phase==='Koniec' || (room.local && g.phase==='Rozliczenie')) return leader
  const goal=contractStatus(p)
  const privateTurn=room.local && g.phase!=='Planowanie'
  return `<div class="player-info">${leader}
    ${privateTurn?`<details id="goal-${g.turn}-${p.id}">
      <summary>Tajny cel · ${p.name}</summary>${goal}</details>`:goal}
  </div>`
}
function roundEvent(g) {
  if (!g.event) return ''
  const [name,...effect]=g.event.split(' · ')
  return `<div class="round-event">
    <div class="event-label">Unikalne wydarzenie rundy</div>
    <h2>${name}</h2>
    ${effect.join(' · ')}${g.tradeBonusPaid?' Premia została już wypłacona.':''}
  </div>`
}
export function renderBoard(g,room,turn,hint,content,showSites=true,beforeSites='',hidden=false) {
  const p=g.players[g.me]
  return `<div class="market">
    <div class="hud"><b>Runda ${g.round}/${rules.rounds}</b><h1>${g.phase} <button type="button" id="help" aria-label="Ściąga na tę fazę" title="Co teraz zrobić?">?</button></h1>
      <div class="reserves">${stock(p.stock)}
        <small>Złoto i metal możesz oszczędzać. <br>Na kolejną rundę zachowasz maks. ${foodCarryLimit(g,p)} żywności.</small>
      </div></div>
    <div class="turn-line"><strong>${turn}</strong><span>${hint}</span>
      ${room.local||g.phase==='Koniec'||g.phase==='Rozliczenie'?'':'<b id="clock"></b>'}</div>
    ${playerInfo(g,room,hidden)}
    ${roundEvent(g)}
    ${beforeSites}
    ${showSites?`<div class="sites">${g.sites.map(s=>`<article>${siteDetails(s)}</article>`).join('')}</div>`:''}
    <div class="board"><div class="stall">${content}</div>${queue(g,room)}</div>
    <details id="my-camp"><summary>Twój obóz · ${p.name} · ${p.army.length}/${rules.camp}</summary>
      <div class="roster">${p.army.map(v=>`<div>${art(v.type)}${label(v)}</div>`).join('')||'Pusty obóz'}</div></details>
    </div>`
}

function avatar(id) {
  const {avatar:n}=leaders[id]
  return `<span aria-hidden="true" class="chief" style="background-image:url(/${n>4?'street-leaders':'avatars'}.png);background-position:${n%2?'left':'right'} ${(n-1)%4<2?'top':'bottom'}"></span>`
}
export function chooseLeader(g,room,btn,hidden,reveal) {
  const p=g.players[g.me]
  const secret=g.phase==='Kontrakty'
  const kind=secret?'contract':'leader'
  const title=secret?(p.ready?'Twój tajny cel':'Wybierz tajny cel'):(p.ready?'Twój przywódca':'Wybierz przywódcę')
  if (hidden) return `<section class="draft"><h1>Przekaż sterowanie · ${p.name}</h1>
    ${btn(secret?'Pokaż moje kontrakty':'Pokaż moich przywódców',reveal,false,true)}</section>`
  return `<section class="draft">
    <h1>${p.name} · ${title}</h1>
    <p>${p.ready?'Czekamy na pozostałe gangi.':'Wybierz jedną z dwóch kart na całą grę.'}
    ${room.local?'':`Gotowi · ${g.players.filter(v=>v.ready).length}/${g.players.length} · <b id="clock"></b>`}</p>
    ${secret?leaderInfo(p):''}
    <div class="candidates">${(p.ready?[secret?p.contract.id:p.leader]:g.choices).map(id=>{
      const d=secret?contracts[id]:leaders[id]
      return `<article>${secret?art(d.art):avatar(id)}<h2>${d.name}</h2>
        ${secret?'<b>+'+d.points+' ★ na koniec partii</b>':''}<p>${d.info}</p>
        ${p.ready?'':btn('Wybierz · '+d.name,{kind,id},false,true)}</article>`
    }).join('')}</div>
    ${room.local||p.ready?'':'<small>Po upływie czasu zostanie wybrana pierwsza karta.</small>'}
  </section>`
}
