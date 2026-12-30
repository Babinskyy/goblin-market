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
    {key:'bank',name:'Napad na bank',min:6,metal:2,loot:[3,0,0],points:4},
    {key:'walls',name:'Budowa murów',min:7,metal:2,loot:[1,0,0],points:5},
  ]
]
export const units = Object.fromEntries([
  ['warrior','Goblin wojownik',2,1,8,4,'+1 siły, gdy idzie na wyprawę z kimś ze swojego gangu.'],
  ['hob','Hobgoblin',3,1,10,2,'Sabotaż odbiera rywalowi do 3 siły zamiast 2.'],
  ['troll','Troll',5,3,14,2,'Chroni swoją wyprawę przed utratą 2 siły przez sabotaż. Raz na wyprawę.'],
  ['rat','Szczur bojowy',1,1,7,3,'Kradnie do 2 złota zamiast 1.'],
  ['shaman','Szaman',2,2,12,2,'Daje po +2 siły dwóm pierwszym sojusznikom na swojej wyprawie. Pomija szamanów. Efekt się nie sumuje.'],
  ['scavenger','Padlinożerca',2,1,8,2,'Przynosi 1 metalu, jeśli jego gang nie wygra wyprawy.'],
  ['orc','Ork tarczownik',4,2,12,2,'Na warcie blokuje 2 próby kradzieży lub sabotażu zamiast 1.'],
  ['ogre','Ogr',6,4,16,1,'+2 siły, jeśli jako jedyny z gangu idzie na tę wyprawę.'],
].map(([type,name,power,food,price,count,info])=>[type,{name,power,food,price,count,info}]))
export const label = u => units[u.type].name + ' #' + u.id
export const amounts = a => a.map((n,i)=>n ? n+' '+resources[i] : '').filter(Boolean).join(', ')
export const sabotage = type=>type==='hob'?3:2
export const steal = type=>type==='rat'?2:1
export const guard = type=>type==='orc'?2:1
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

export function planStats(g,p,plan,boosts=[]) {
  let food=0,metal=0
  const scores={}
  for (const {id,type} of p.army) if (plan[id]) food+=units[type].food
  for (const s of g.sites) {
    const team=p.army.filter(u=>plan[u.id]===s.key)
    const boosted=team.length && boosts.includes(s.key)
    if (team.length) metal+=(s.metal||0)+(boosted?1:0)
    scores[s.key]=team.reduce((sum,u)=>sum+units[u.type].power+talentBonus(u,team),boosted?rules.boost:0)
  }
  return {scores,food,metal}
}
