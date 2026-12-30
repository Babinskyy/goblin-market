import {renderBoard,art,siteDetails} from './market.js'
import {foodCost,boostPower,label,units,tasks,planStats,guard,steal,sabotage,rules} from './rules.js'

export function guide(g) {
  const hints={
    Taktyka:'Sprawdź trzy cele i wydarzenie. Wybierz dochód. Złoto służy do zakupów, żywność pozwala wysłać gang, a metal otwiera trudne wyprawy i wzmacnia gang. Gra ujawni taktyki i wypłaci dochód po ostatnim wyborze.',
    Rekrutacja:'Kliknij klatkę, żeby sprawdzić siłę, talent i koszt wyżywienia. Na każdego gracza przypada jedna klatka. Każda zawiera inny typ postaci. Możesz kupić jedną postać na rundę. Puste klatki zapełnią się na początku kolejnej rundy. Niewydane złoto zachowujesz, ale rywale mogą je ukraść.',
    Handel:'Wybierz, co oddajesz i czego oczekujesz. Wystaw ofertę lub pomiń kolejkę. Kliknij „Gotowy”, gdy chcesz zakończyć handel.',
    Zgłoszenia:'Kupcy mogą przyjąć warunki lub odmówić. Jeden chętny oznacza natychmiastową wymianę. Kilku chętnych rozpoczyna licytację.',
    Licytacja:'Kupcy mogą zmienić zapłatę. Najpierw zapisz zmianę, potem zatwierdź zapisaną zapłatę. Sprzedający czeka na wszystkie propozycje.',
    Wybór:'Sprzedający wybiera jednego kupca. Pozostali zachowują swoje zasoby.',
    Planowanie:'Wybierz po jednym zadaniu dla każdej postaci lub zostaw ją w obozie za darmo. Sprawdź siłę na kartach i zatwierdź tajny plan. W pokoju po upływie czasu niezatwierdzony gang zostaje w obozie.',
    Rozliczenie:'Przeglądaj ruchy przyciskami „Wstecz” i „Dalej”. „Bilans” pokazuje wynik. Gotowość możesz potwierdzić w każdej chwili. Następna runda zacznie się po potwierdzeniu przez wszystkich lub po upływie czasu.',
    Koniec:'Porównaj prestiż gangów. Remis na szczycie oznacza wspólne zwycięstwo. Gospodarz może rozpocząć rewanż lub wrócić do lobby.'
  }
  const stage=g.offer?.stage||g.phase
  return `<p>${hints[stage]}</p>
    <p>★ Wygrywa gang z największym prestiżem po 8 rundach.</p>
    <p>Za 1 metalu dodasz +${boostPower(null,g)} siły na wybranej wyprawie.${g.players[g.me].leader==='scrapper'?' Pierwsze wybrane wzmocnienie w rundzie daje dodatkowo +1 siły.':''} Możesz to zrobić raz na każdej wyprawie, na którą wysyłasz gang. Niektóre wyprawy mają też opłatę za udział.</p>
    <p>Osiągnij wymagane minimum i zdobądź więcej siły niż rywale. Przy remisie liderów nagroda przepada. Metal za udział i wzmocnienia wydajesz także po porażce.</p>
    <p>Warta blokuje ${g.eventKey==='strike'?'2 próby':'jedną próbę'} kradzieży lub sabotażu. Sabotaż odbiera ${sabotage(null,g)} siły na najsilniejszym zadaniu rywala (przy remisie na pierwszym z nich). Kradzież zabiera 1 sztukę złota po podziale łupów. Łącznie gang może stracić do ${rules.theftCap} złota na rundę. O tym, którą próbę zatrzyma warta, decyduje kolejność graczy, a następnie postaci w gangu. Talenty postaci mogą zmienić te wartości.</p>`
}
export function budget(g,plan,boosts=[]) {
  const p=g.players[g.me], {food,metal,scores}=planStats(g,p,plan,boosts)
  const invalid=food>p.stock[1] || metal>p.stock[2]
  return {scores,food,metal,invalid,text:`Koszt planu · Żywność ${food}/${p.stock[1]} · Metal ${metal}/${p.stock[2]}${invalid?' · Brakuje zasobów':''}`}
}
function taskCards(g,u,plan,scores,boosts) {
  const food=foodCost(g,u,plan), blocks=guard(u.type,g)
  const choice=(key,content)=>`<button data-order="${u.id}" data-task="${key}"
    aria-pressed="${(plan[u.id]||'')===key}">${content}</button>`
  const rivals=g.players.filter(v=>v.id!==g.me)
  const attack=(key,name,info)=>`<article><b>${name}</b>
    <span>${info}</span><div class="targets">${rivals.map(v=>
      choice(key+v.id,`<span class="sr">${name} · </span>${v.name}`)).join('')}</div></article>`
  return `<h3>Zadanie dla postaci · ${label(u)}</h3>
    <p>Osiągnij minimum i pokonaj rywali siłą. Przy remisie liderów nagroda przepada. Koszt ponosisz także po porażce.</p>
    <div class="sites">${g.sites.map(s=>{
      const after=planStats(g,g.players[g.me],{...plan,[u.id]:s.key},boosts).scores[s.key]
      const current=scores[s.key]
      const boost=boosts.includes(s.key)
      const power=boostPower(g.players[g.me],g,!boosts.length || boosts[0]===s.key)
      return `<div class="expedition">
        ${choice(s.key,`${siteDetails(s,food)}
          <b>Siła gangu · ${current}${current!==after?' → '+after+' po wysłaniu':''}</b>`)}
        <button data-boost="${s.key}" aria-pressed="${boost}" ${current?'':'disabled'}
          aria-label="Wzmocnienie · ${s.name} · 1 metalu za +${power} siły">
          ${boost?'Cofnij wzmocnienie':'Wzmocnij'} · 1 metalu za +${power} siły</button>
      </div>`
    }).join('')}</div>
    <h3>Obóz bez kosztu · warta, kradzież i sabotaż po ${food} żywności</h3>
    <div class="maneuvers">
      ${choice('','<b>Zostań w obozie</b>Postać odpoczywa bez kosztu i nie bierze udziału w zadaniach.')}
      ${choice('guard',`<b>Warta</b>Blokujesz ${blocks===1?'1 próbę':blocks+' próby'} kradzieży lub sabotażu przeciwko twojemu gangowi.`)}
      ${attack('steal','Kradzież',`Po podziale łupów zabierasz do ${steal(u.type)} złota. Rywal może stracić łącznie do ${rules.theftCap} złota w rundzie.`)}
      ${attack('sabotage','Sabotaż',`Odbierasz do ${sabotage(u.type,g)} siły na najsilniejszym zadaniu rywala. Wybierz rywala.`)}
    </div>`
}
export function planning(g,room,btn,plan,hidden,reveal,submitOrders,selectedUnit,boosts=[],protect=false,toggleProtection) {
  const p=g.players[g.me], options=tasks(g,p)
  const hint=room.local?'Plany zostaną ujawnione razem.':'Wszyscy planują jednocześnie. Plany ujawnimy po zatwierdzeniu przez wszystkich lub po upływie czasu.'
  const board=(content,showSites)=>renderBoard(g,room,p.name,hint,content,showSites,'',hidden)
  if (p.ready) return board('<section>Plan zamknięty. Czekamy na pozostałe gangi.</section>')
  if (hidden) return board(`<section class="handoff"><h2>Przekaż sterowanie · ${p.name}</h2>
    ${btn('Pokaż moje zadania',reveal,false,true)}</section>`)
  const cost=budget(g,plan,boosts)
  const selected=p.army.find(u=>u.id===selectedUnit)??p.army[0]
  return board(`<div class="orders">
    ${p.leader==='red' && !p.usedRound?btn('Wymień 2 złota na 1 metal',{kind:'convert'},p.stock[0]<2):''}
    ${p.leader==='witch' && !p.wardUsed?btn(protect?'Ochrona włączona · Wyłącz':'Włącz ochronę przed sabotażem',toggleProtection,false,protect):''}
    ${selected?`<h3>Wybierz postać, a potem jej zadanie</h3>
    <div class="squad">${p.army.map(u=>{
      const d=units[u.type], task=options.find(t=>t.key===plan[u.id])
      return `<button data-unit="${u.id}" aria-pressed="${u===selected}">${art(u.type)}
        <span><b>${label(u)}</b><span>${d.power} siły · ${task?foodCost(g,u,plan):d.food} żywności</span>
        <strong>→ ${task?.name??'Obóz'}</strong></span></button>`
    }).join('')}</div>
    <p>Talent bazowy · ${units[selected.type].info}</p>
    ${taskCards(g,selected,plan,cost.scores,boosts)}`:'Brak członków gangu. Możesz spasować.'}</div>
    <div class="commit"><b aria-live="polite" class="${cost.invalid?'expense':''}">${cost.text}</b>
      ${btn('Zatwierdź plan',()=>submitOrders(plan),cost.invalid,true)}</div>`,!selected)
}
export {summary} from './replay.js'
