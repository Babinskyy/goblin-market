import {renderBoard,art,siteDetails} from './market.js'
import {label,units,tasks,planStats} from './rules.js'

export function guide(g) {
  const hints={
    Taktyka:'Sprawdź trzy cele i wydarzenie. Jego efekt jest już wliczony na kartach. Wybierz dochód. Złoto służy do zakupów, żywność pozwala wysłać gang, a metal opłaca kontrakt. Wypłata nastąpi po ostatnim wyborze.',
    Rekrutacja:'Kliknij klatkę, żeby sprawdzić siłę, talent i koszt wyżywienia. Kup jedną postać albo zakończ zakupy. Każdy zakup przywraca wszystkich do kolejki.',
    Handel:'Wybierz, co oddajesz i czego oczekujesz. Wystaw ofertę lub pomiń kolejkę. Kliknij „Gotowy”, gdy chcesz zakończyć handel.',
    Zgłoszenia:'Kupcy mogą przyjąć warunki lub odmówić. Jeden chętny oznacza natychmiastową wymianę. Kilku chętnych rozpoczyna licytację.',
    Licytacja:'Kupcy mogą zmienić zapłatę. Najpierw zapisz zmianę, potem zatwierdź zapisaną zapłatę. Sprzedający czeka na wszystkie propozycje.',
    Wybór:'Sprzedający wybiera jednego kupca. Pozostali zachowują swoje zasoby.',
    Intrygi:'Wybierz po jednym zadaniu dla każdej postaci lub zostaw ją w obozie za darmo. Sprawdź siłę na kartach i zatwierdź tajny plan. W pokoju po upływie czasu niezatwierdzony gang zostaje w obozie.',
    Rozliczenie:'Porównaj ujawnione plany i wyniki. Do następnej rundy zachowasz najwyżej 2 żywności. Kliknij „Następna runda”, gdy skończysz czytać.',
    Koniec:'Porównaj prestiż gangów. Remis na szczycie oznacza wspólne zwycięstwo. Gospodarz może rozpocząć rewanż lub wrócić do lobby.'
  }
  const stage=g.offer?.stage||g.phase
  const details=['Intrygi','Rozliczenie'].includes(stage)
  return `<p>${hints[stage]}</p>
    <p>★ Wygrywa gang z największym prestiżem po 8 rundach.</p>
    ${details?`<p>Osiągnij wymagane minimum i zdobądź więcej siły niż rywale. Przy remisie liderów nagroda przepada. Metal za kontrakt płacisz raz, nawet po porażce.</p>
    <p>Warta blokuje jedną intrygę. Sabotaż odbiera 2 siły na najsilniejszym zadaniu rywala (przy remisie na pierwszym z nich). Kradzież zabiera 1 sztukę złota po podziale łupów. Kolejność graczy i postaci określa kolejność intryg. Talenty postaci mogą zmienić te wartości.</p>`:''}`
}
export function budget(g,plan) {
  const p=g.players[g.me], {food,metal,scores}=planStats(g,p,plan)
  const invalid=food>p.stock[1] || metal>p.stock[2]
  return {scores,food,metal,invalid,text:`Koszt planu · Żywność ${food}/${p.stock[1]} · Metal ${metal}/${p.stock[2]}${invalid?' · Brakuje zasobów':''}`}
}
function taskCards(g,u,plan,scores) {
  const d=units[u.type]
  const choice=(key,content)=>`<button data-order="${u.id}" data-task="${key}"
    aria-pressed="${(plan[u.id]||'')===key}">${content}</button>`
  const rivals=g.players.filter(v=>v.id!==g.me)
  const attack=(key,name,info)=>`<article><b>${name}</b>
    <span>${info}</span><div class="targets">${rivals.map(v=>
      choice(key+v.id,`<span class="sr">${name} · </span>${v.name}`)).join('')}</div></article>`
  return `<h3>Zadanie dla postaci · ${label(u)}</h3>
    <p>Osiągnij minimum i pokonaj rywali siłą. Przy remisie liderów nagroda przepada. Koszt ponosisz także po porażce.</p>
    <div class="sites">${g.sites.map(s=>choice(s.key,`${siteDetails(s,d.food)}
      <b>Siła gangu · ${scores[s.key]}</b>`)).join('')}</div>
    <h3>Obóz bez kosztu · warta i intrygi po ${d.food} żywności</h3>
    <div class="maneuvers">
      ${choice('','<b>Zostań w obozie</b>Postać odpoczywa bez kosztu i nie bierze udziału w zadaniach.')}
      ${choice('guard',`<b>Warta</b>Blokujesz ${d.talent==='guard'?'2 próby':'1 próbę'} kradzieży lub sabotażu przeciwko twojemu gangowi.`)}
      ${attack('steal','Kradzież',`Po podziale łupów zabierasz do ${d.talent==='steal'?3:1} złota. Wybierz rywala.`)}
      ${attack('sabotage','Sabotaż',`Odbierasz do ${d.talent==='sabotage'?4:2} siły na najsilniejszym zadaniu rywala. Wybierz rywala.`)}
    </div>`
}
export function planning(g,room,btn,plan,hidden,reveal,submitOrders,selectedUnit) {
  const p=g.players[g.me], options=tasks(g,p)
  const hint=room.local?'Plany zostaną ujawnione razem.':'Wszyscy planują jednocześnie. Plany ujawnimy po zatwierdzeniu przez wszystkich lub po upływie czasu.'
  const board=(content,showSites)=>renderBoard(g,room,p.name,hint,content,showSites)
  if (p.ready) return board('<section>Plan zamknięty. Czekamy na pozostałe gangi.</section>')
  if (hidden) return board(`<section class="handoff"><h2>Przekaż sterowanie · ${p.name}</h2>
    ${btn('Pokaż moje zadania',reveal,false,true)}</section>`)
  const cost=budget(g,plan)
  const selected=p.army.find(u=>u.id===selectedUnit)??p.army[0]
  return board(`<div class="orders">
    ${selected?`<h3>Wybierz postać, a potem jej zadanie</h3>
    <div class="squad">${p.army.map(u=>{
      const d=units[u.type], task=options.find(t=>t.key===plan[u.id])
      return `<button data-unit="${u.id}" aria-pressed="${u===selected}">${art(u.type)}
        <span><b>${label(u)}</b><span>${d.power} siły · ${d.food} żywności</span>
        <strong>→ ${task?.name??'Obóz'}</strong></span></button>`
    }).join('')}</div>
    <p>Talent · ${units[selected.type].info}</p>
    ${taskCards(g,selected,plan,cost.scores)}`:'Brak członków gangu. Możesz spasować.'}</div>
    <div class="commit"><b aria-live="polite" class="${cost.invalid?'expense':''}">${cost.text}</b>
      ${btn('Zatwierdź plan',()=>submitOrders(plan),cost.invalid,true)}</div>`,!selected)
}
export function report(r) {
  return `<section><h2>Rozliczenie · runda ${r.round}</h2>${r.lines.map(l=>`<p>${l}</p>`).join('')}
    <h2>Odkryte plany</h2>${r.plans.map(l=>`<p>${l}</p>`).join('')}</section>`
}
export function summary(g,room,btn) {
  const end=g.phase==='Koniec'
  const ranking=[...g.players].sort((a,b)=>b.prestige-a.prestige)
  const winners=ranking.filter(v=>v.prestige===ranking[0].prestige)
  const title=end?(winners.length>1?'Wspólne zwycięstwo · ':'Wygrywa ')+winners.map(v=>v.name).join(', '):'Odkrycie planów'
  const action=end?(room.host?btn(room.local?'Rewanż':'Powrót do lobby',{kind:'reset'},false,true):'Czekaj na gospodarza'):
    btn(g.players[g.me].ready?'Czekamy na pozostałych':'Następna runda',{kind:'next'},g.players[g.me].ready,true)
  return renderBoard(g,room,title,'',`<section><h2>${ranking.map(p=>p.name+' ★ '+p.prestige).join(' · ')}</h2></section>
    ${report(g.reports.at(-1))}<div class="commit">${action}</div>`)
}
