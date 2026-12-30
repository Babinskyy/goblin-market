export const rules = {
  version:'0.5', turn:90, offer:20, idle:90, disconnect:120,
  rounds:8, foodCap:2, startGold:9, boost:2, theftCap:2,
  camp:6, discount:1, lifetime:3,
}
export const resources = ['złota', 'żywności', 'metalu']
export const jobs = [
  ['Karawana', [3,2,0]], ['Polowanie', [1,5,0]], ['Złom', [1,1,2]],
]
// One expedition per difficulty, so a lone warrior always has a reachable target.
export const trips=[
  [
    {key:'fort',name:'Oskubanie poborcy',min:2,loot:[2,0,0],points:1},
    {key:'mine',name:'Złomowanie rycerza',min:2,loot:[1,0,1],points:1},
  ],[
    {key:'cave',name:'Skok na owczy targ',min:3,loot:[1,2,0],points:2},
    {key:'docks',name:'Rabunek w porcie',min:4,loot:[2,0,0],points:2},
  ],[
    {key:'smuggle',name:'Przemyt broni',min:5,metal:1,loot:[2,0,0],points:3},
    {key:'bank',name:'Napad na bank',min:6,metal:1,loot:[3,0,0],points:4},
    {key:'walls',name:'Budowa murów',min:7,metal:2,loot:[2,0,0],points:5},
  ]
]
export const units = Object.fromEntries([
  ['servant','Goblin sługa',1,1,0,0,'Brak talentu.'],
  ['warrior','Goblin wojownik',2,1,8,4,'+1 siły, gdy idzie na wyprawę z kimś ze swojego gangu.'],
  ['hob','Hobgoblin',3,1,10,2,'Sabotaż odbiera rywalowi do 3 siły zamiast 2.'],
  ['troll','Troll',5,3,14,2,'Chroni swoją wyprawę przed utratą 2 siły przez sabotaż. Raz na wyprawę.'],
  ['rat','Szczur bojowy',2,1,7,3,'Kradnie do 2 złota zamiast 1.'],
  ['shaman','Szaman',2,2,12,2,'Daje po +2 siły dwóm pierwszym sojusznikom na swojej wyprawie. Pomija szamanów. Efekt się nie sumuje.'],
  ['scavenger','Padlinożerca',2,1,8,2,'Przynosi 1 metalu, jeśli jego gang nie wygra wyprawy.'],
  ['orc','Ork tarczownik',4,2,12,2,'Na warcie blokuje 2 próby kradzieży lub sabotażu zamiast 1.'],
  ['ogre','Ogr',6,4,16,1,'+2 siły, jeśli jako jedyny z gangu idzie na tę wyprawę.'],
].map(([type,name,power,food,price,count,info])=>[type,{name,power,food,price,count,info}]))
export const label = u => units[u.type].name + ' #' + u.id
export const amounts = a => a.map((n,i)=>n ? n+' '+resources[i] : '').filter(Boolean).join(', ')
export const sabotage = (type,g)=>(type==='hob'?3:2)-(g?.eventKey==='fog'?1:0)
export const steal = type=>type==='rat'?2:1
export const guard = (type,g)=>(type==='orc'?2:1)+(g?.eventKey==='strike'?1:0)
export function tasks(g,p) {
  return [
    ...g.sites.map(s=>({key:s.key,name:s.name})),
    {key:'guard',name:'Warta'},
    ...g.players.filter(v=>v.id!==p.id).flatMap(v=>[
      {key:'steal'+v.id,name:'Kradzież · '+v.name},
      {key:'sabotage'+v.id,name:'Sabotaż · '+v.name}
    ])
  ]
}

export function talentBonus(u,team) {
  let bonus=0
  if (u.type==='warrior' && team.length>1) bonus++
  if (u.type==='ogre' && team.length===1) bonus+=2
  if (team.some(v=>v.type==='shaman') && team.filter(v=>v.type!=='shaman').slice(0,2).includes(u)) bonus+=2
  return bonus
}

export function foodCarryLimit(g,p) {
  return g.eventKey==='famine'?0:rules.foodCap+(p.leader==='cook'?1:0)
}
export function foodCost(g,u,plan) {
  if (g.eventKey!=='feast') return units[u.type].food
  const [first]=plan.order??Object.keys(plan).map(Number)
  return first===undefined || first===u.id?0:units[u.type].food
}

export function planStats(g,p,plan,boosts=[]) {
  let food=0,metal=0,boss=p.leader==='boss'
  const scores={}
  for (const u of p.army) if (plan[u.id]) food+=foodCost(g,u,plan)
  for (const s of g.sites) {
    const team=p.army.filter(u=>plan[u.id]===s.key)
    const boosted=team.length && boosts.includes(s.key)
    if (team.length) metal+=(s.metal||0)+(boosted?1:0)
    scores[s.key]=team.reduce((sum,u)=>sum+units[u.type].power+talentBonus(u,team),boosted?boostPower(p,g,boosts[0]===s.key):0)
    if (boss && team.length>=3) {
      scores[s.key]++
      boss=false
    }
  }
  return {scores,food,metal}
}

export const leaders={
  miser:{name:'Grosik Skąpiec',avatar:5,info:'W rundach 1, 3, 5 i 7 płacisz o 1 złota mniej za rekrutację.'},
  red:{name:'Ruda Złomiara',avatar:1,info:'Raz na rundę podczas planowania możesz wymienić 2 złota na 1 metal.'},
  cook:{name:'Kieł Kucharz',avatar:4,info:'Polowanie daje ci o 1 żywności więcej. Możesz zachować 3 porcje na kolejną rundę, chyba że trwa Wielki głód.'},
  king:{name:'Szczurzy Król',avatar:6,info:'Po pierwszej skutecznej kradzieży w rundzie dostajesz 1 złota z banku.'},
  boss:{name:'Gruby Boss',avatar:2,info:'W każdej rundzie pierwsza wyprawa od lewej z co najmniej trzema twoimi postaciami dostaje +1 siły.'},
  trickster:{name:'Krętacz',avatar:7,info:'Po pierwszej udanej wymianie w rundzie dostajesz 1 złota z banku.'},
  witch:{name:'Stary Wiedźmiarz',avatar:3,info:'Raz na grę możesz podczas planowania włączyć ochronę. Anuluje pierwszy sabotaż, który odebrałby ci siłę w tej rundzie.'},
  scrapper:{name:'Brudny Złomiarz',avatar:8,info:'Pierwsze wybrane wzmocnienie metalem w każdej rundzie daje dodatkowo +1 siły.'},
}
export const boostPower=(p,g,first=true)=>rules.boost+(g?.eventKey==='scrapyard'?1:0)+(first && p?.leader==='scrapper'?1:0)
export const recruitPrice=(g,p,u)=>u.price-(g.eventKey==='market'?2:0)-(p.leader==='miser' && g.round%2===1?1:0)
export const income=(p,id)=>p.leader==='cook' && id===1?[1,6,0]:jobs[id][1]

// An auction can settle with just one buyer. Reserve the largest possible camp gain.
export function available(g,p,except) {
  const stock=[...p.stock], locked=new Set()
  let space=rules.camp-p.army.length
  for (const o of g.offers) {
    if (o===except) continue
    const seller=o.seller===p.id
    const pack=seller?o.give:o.bids[p.id]
    if (!pack) continue
    pack.stock.forEach((n,i)=>stock[i]-=n)
    pack.ids.forEach(id=>locked.add(id))
    const incoming=seller?Object.values(o.bids).map(b=>b.ids.length):[o.give.ids.length]
    space-=Math.max(pack.ids.length,...incoming)-pack.ids.length
  }
  return {stock,army:p.army.filter(u=>!locked.has(u.id)),space}
}
