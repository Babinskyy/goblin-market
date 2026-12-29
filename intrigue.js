import {renderBoard,art} from './market.js'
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
  return {scores,food,metal,invalid,text:`Żywność ${food}/${p.stock[1]} · Metal ${metal}/${p.stock[2]}${invalid?' · Brakuje zasobów':''}`}
}
export function planning(g,room,btn,plan,hidden,reveal,submitOrders) {
  const p=g.players[g.me], options=tasks(g,p)
  const board=content=>renderBoard(g,room,p.name,'Plany zostaną ujawnione razem.',content)
  if (p.ready) return board('<section>Plan zamknięty. Czekamy na pozostałe gangi.</section>')
  if (hidden) return board(`<section class="handoff"><h2>Przekaż sterowanie · ${p.name}</h2>
    ${btn('Pokaż moje zadania',reveal,false,true)}</section>`)
  const cost=budget(g,plan)
  return board(`<div class="orders">${p.army.map(u=>{
    const d=units[u.type]
    return `<label>${art(u.type)}<span><b>${label(u)}</b> · ${d.power} siły · ${d.food} żywn.
      <small>${d.info}</small></span><select data-order="${u.id}" aria-label="Zadanie · ${label(u)}">
      <option value="">Zostań w obozie</option>${options.map(t=>`<option value="${t.key}" ${plan[u.id]===t.key?'selected':''}>${t.name}</option>`).join('')}</select></label>`
  }).join('')||'Brak członków gangu. Możesz spasować.'}</div>
  <div class="commit"><b aria-live="polite">${cost.text}</b>
    ${btn('Zatwierdź plan',()=>submitOrders(plan),cost.invalid,true)}</div>`)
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
