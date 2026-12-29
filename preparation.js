import {art,renderBoard} from './market.js'
import {items,units,label,cost,rules} from './rules.js'

export const slotName=i=>i<3?'Przód '+(i+1):i<6?'Tył '+(i-2):'Rezerwa '+(i-5)
const slots=Array.from({length:rules.camp},(_,i)=>i)
const gear=type=>art(type==='sword'?'blade':type)
const option=(id,text,selected)=>`<option value="${id}" ${selected?'selected':''}>${text}</option>`

function supplies(p,bye,btn) {
  if (bye) return `<div class="supplies">Pauzujesz bez kosztu żywności.
    ${btn('Zakończ przygotowania',{kind:'lock'},false,true)}</div>`
  const food=cost(p), deficit=food-p.stock[1]
  const warning=deficit>0?'Brakuje '+deficit+' racji.':
    !food && p.army.some(u=>units[u.type].food<=p.stock[1])?'Wystaw jednostkę.':''
  return `<div class="supplies">
    <strong>${art('ration')} Żywność ${food} / ${p.stock[1]}</strong>
    ${warning?`<b role="alert">${warning}</b>`:!food?'Pusta formacja':''}
    ${btn('Kup rację za '+rules.rationPrice+' złota ('+p.rations+'/'+rules.rationLimit+')',
      {kind:'ration'},p.stock[0]<rules.rationPrice||p.rations>=rules.rationLimit)}
    ${btn('Zatwierdź armię',{kind:'lock'},!!warning,true)}</div>`
}
function formation(p,selected,bye) {
  function tile(i) {
    const u=p.army.find(v=>v.slot===i)
    if (!u) return `<button class="place vacant" data-slot="${i}" data-move="${selected?.id||''}"
      aria-label="${slotName(i)} · wolne${selected?' · przenieś '+label(selected):''}" ${selected?'':'disabled'}>
      <span aria-hidden="true">+</span>${slotName(i)}</button>`
    const item=p.items.find(v=>v.id===u.item)
    const inactive=!bye && i<rules.active && !u.active
    return `<button class="place" draggable="true" data-slot="${i}" data-unit="${u.id}"
      aria-pressed="${selected===u}" aria-label="${slotName(i)} · ${label(u)}${inactive?' · wycofany':''}">
      ${art(u.type)}<span>${label(u)}</span>
      ${inactive?'<b>Wycofany</b>':''}
      ${item?`<span class="worn" title="${items[item.type][0]}">${gear(item.type)}</span>`:''}
      </button>`
  }
  return `<div class="ranks">${['Przód','Tył','Rezerwa'].map((title,r)=>
    `<div class="rank"><h2>${title}</h2>${slots.slice(r*3,r===2?rules.camp:r*3+3).map(tile).join('')}</div>`).join('')}</div>`
}
function inspect(p,u,bye,local,btn) {
  if (!u) return '<div class="soldier"><h2>Pusty obóz</h2>Możesz zatwierdzić pustą formację.</div>'
  const d=units[u.type], priority=p.priority.indexOf(u.id)+1
  const item=p.items.find(v=>v.id===u.item)
  return `<div class="soldier">
    <h2>${label(u)}</h2>
    <div class="attributes">${art('sword')}${d.atk} ATK ${art('heart')}${d.hp} HP ${art('ration')}${d.food} żywn.</div>
    <div>${d.info}</div>
    <label>Pozycja<select data-move="${u.id}">${slots.map(s=>option(s,slotName(s),s===u.slot)).join('')}</select></label>
    ${u.slot<rules.active&&!bye?btn(u.active?'Wycofaj':'Wystaw',{kind:'active',id:u.id}):''}
    <label>Sprzęt<select data-equip="${u.id}">${option(0,'Bez sprzętu',!item)}
    ${p.items.map(v=>{
      const owner=p.army.find(w=>w.item===v.id)
      return option(v.id,items[v.type][0]+' #'+v.id+(owner?' (na #'+owner.id+')':''),v===item)
    }).join('')}</select></label>
    ${item?'<small>'+items[item.type][2]+'</small>':''}
    ${local||bye?'':btn('Priorytet '+priority+' → 1',{kind:'first',id:u.id},priority===1)+
      '<small>Przy braku racji po upływie czasu priorytet 1 chroni najdłużej.</small>'}
    </div>`
}
function workshop(p,btn) {
  const full=p.items.length>=rules.storage
  const free=p.items.filter(v=>!p.army.some(u=>u.item===v.id))
  return `<div class="workshop">
    <h2>Magazyn · ${p.items.length}/${rules.storage}${full?' · pełny':''}</h2>
    <div class="equipment">${p.items.map(v=>{
      const owner=p.army.find(u=>u.item===v.id)
      return `<div draggable="true" data-gear="${v.id}" title="${items[v.type][2]}">
        ${gear(v.type)}<span>${items[v.type][0]} #${v.id}<br><small>${owner?'Na jednostce #'+owner.id:'Wolny'}</small></span></div>`
    }).join('')||'Brak sprzętu. Wykuj przedmiot w kuźni.'}</div>
    ${free.length?`<details id="discard"><summary>Usuń wolny sprzęt bez zwrotu metalu</summary>
      ${free.map(v=>btn('Usuń '+items[v.type][0]+' #'+v.id,{kind:'discard',id:v.id})).join(' ')}</details>`:''}
    <h2>Kuźnia · ${p.stock[2]} metalu</h2>
    <div class="recipes">${Object.entries(items).map(([type,[title,price,info]])=>
      btn(`${gear(type)}<span>${title}<br><small>${info}</small></span><b>${art('bar')}${price}<span class="sr"> metalu</span></b>`,
        {kind:'craft',type},full||price>p.stock[2])).join('')}</div></div>`
}
export function renderPreparation(g,room,selection,btn) {
  const p=g.players[g.me], mine=g.actor===g.me, bye=g.bye===p.id
  const name=id=>g.players[id].name
  const pairs=g.pairs.map(pair=>pair.map(name).join(' vs ')).join(' · ')
  const selected=p.army.find(u=>u.id===selection)||p.army[0]
  return renderBoard(g,room,`${mine?'Twój ruch':'Ruch'} · ${name(g.actor)}`,
    pairs+(g.bye!==null?' · Pauza — '+name(g.bye):''),
    mine?`<div class="preparation">${supplies(p,bye,btn)}
      <p>Przeciągnij jednostkę lub sprzęt na pole. Możesz też wybrać jednostkę i zmienić pozycję lub sprzęt z listy.</p>
      <div class="deployment">${formation(p,selected,bye)}${inspect(p,selected,bye,room.local,btn)}</div>
      ${workshop(p,btn)}</div>`:
      `<div class="inspection">${!p.hp?'Obserwujesz grę.':g.order.indexOf(p.id)<g.order.indexOf(g.actor)?
        'Przygotowania zakończone.':'Czekasz na swój ruch.'} Trwa ustawianie oddziałów.</div>`)
}
