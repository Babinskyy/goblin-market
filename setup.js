const portraits=[1,2,3,4].map(n=>
  `<span aria-hidden="true" class="avatar avatar-${n}"></span>`)
const modes=[
  ['local','Jeden komputer','Rozpocznij partię'],
  ['create','Nowy pokój','Utwórz pokój'],
  ['join','Dołącz','Dołącz do pokoju']
]

function frame(content) {
  return `<div class="setup">
    <div class="banner">
      <img src="/hob.png" alt="">
      <img src="/logo.svg" alt="Goblin Market">
      <img src="/shaman.png" alt="">
    </div>
    ${content}
  </div>`
}

function option(name,value,text,checked) {
  return `<label><input type="radio" name="${name}" value="${value}" ${checked?'checked':''}><span>${text}</span></label>`
}

export function renderHome() {
  return frame(`<h1>Zdobądź największy prestiż w 8 rundach</h1>
    <p>Zbuduj gang, zbieraj łupy i przechytrz rywali na wyprawach.</p>
    <form id="setup">
      <div class="setup-options modes" role="group" aria-label="Tryb gry">
        ${modes.map(([id,text])=>option('mode',id,text,id==='local')).join('')}
      </div>
      <div class="panel">
        <fieldset id="local">
          <div class="count">Liczba graczy
            <div class="setup-options" role="group" aria-label="Liczba graczy">
              ${[2,3,4].map(n=>option('count',n,n,n===2)).join('')}
            </div>
          </div>
          <div id="names">${portraits.map((portrait,i)=>`<label>${portrait}
            <input name="player" aria-label="Gracz ${i+1}" maxlength="20" required value="Gracz ${i+1}"></label>`).join('')}
          </div>
          <p>Przekazujcie sobie sterowanie. Tylko rozliczenie ma limit czasu.</p>
        </fieldset>
        <fieldset id="remote">
          <label>Twoje imię<input name="nickname" maxlength="20" required autocomplete="nickname"></label>
          <div id="join">
            <label>Kod pokoju<input name="code" minlength="6" maxlength="6" required autocomplete="off" placeholder="ABC123"></label>
            <p>Wpisz kod otrzymany od gospodarza.</p>
          </div>
          <p id="create">Podaj kod pokoju pozostałym graczom. Każdy gra w osobnej karcie lub na swoim urządzeniu.</p>
        </fieldset>
        <label class="secret-goals"><input type="checkbox" name="secretGoals">
          <span><b>Tajne cele osobiste</b><br>Tryb zaawansowany · wybierz 1 z 2 kontraktów za 1–2 prestiżu.</span>
        </label>
        <button class="primary" type="submit"></button>
      </div>
    </form>`)
}

export function updateSetup(form) {
  const {mode,count,player,code}=form.elements
  const local=mode.value==='local'
  for (const id of ['local','remote','join','create']) {
    const group=form.querySelector('#'+id)
    group.hidden=id==='remote'?local:id!==mode.value
    if (group.tagName==='FIELDSET') group.disabled=group.hidden
  }
  form.elements.secretGoals.parentElement.hidden=mode.value==='join'
  code.disabled=mode.value!=='join'
  player.forEach((input,i)=>input.disabled=input.parentElement.hidden=i>=Number(count.value))
  form.querySelector('button').textContent=modes.find(([id])=>id===mode.value)[2]
}

export function setupRequest(form) {
  const {mode,player,nickname,code}=form.elements
  const create=form.elements.secretGoals.checked?{kind:'create',secretGoals:true}:{kind:'create'}
  if (mode.value==='local') return {...create,names:Array.from(player).filter(i=>!i.disabled).map(i=>i.value.trim())}
  const name=nickname.value.trim()
  return mode.value==='join'?{kind:'join',name,code:code.value.trim().toUpperCase()}:{...create,name}
}

export function renderLobby(room,code,btn) {
  const {members,index,host}=room
  const canStart=members.length>=2 && members.every(m=>m.ready)
  return frame(`<h1>Kod pokoju</h1><strong class="room-code">${code}</strong>
    <p>Przekaż kod pozostałym graczom.</p>
    <div class="panel">
      ${room.secretGoals?'<p>Tajne cele osobiste · włączone</p>':''}
      <h2>Gracze · ${members.length}/4</h2>
      <ol>${portraits.map((portrait,i)=>{
        const m=members[i]
        if (!m) return '<li class="vacant">Wolne miejsce</li>'
        return `<li>${portrait}<b>${m.name}${i===index?' (Ty)':''}${i===0?'<small>Gospodarz</small>':''}</b>
          <span class="${m.online&&m.ready?'ready':''}">${!m.online?'Offline':m.ready?'Gotowy':'Czeka'}</span></li>`
      }).join('')}</ol>
      <p>${members.length<2?'Do gry potrzeba co najmniej dwóch osób.':canStart?'Wszyscy gotowi. Grę rozpoczyna gospodarz.':'Każdy gracz musi potwierdzić gotowość.'}</p>
      <div class="actions">
        ${btn(members[index].ready?'Cofnij gotowość':'Gotowy',{kind:'ready'},false,!members[index].ready)}
        ${host?btn('Rozpocznij',{kind:'start'},!canStart,canStart):''}
      </div>
    </div>`)
}
