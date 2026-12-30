export const rules = {
  version: '0.4', turn: 90, offer: 20, idle: 90, disconnect: 120,
  rounds:8, foodCap:2,
  camp:10,
  cages: 6, discount: 2, lifetime: 3,
}
export const resources = ['złota', 'żywności', 'metalu']
export const jobs = [
  ['Karawana', [8,3,1]], ['Polowanie', [5,6,1]], ['Złom', [5,3,3]],
]
export const trips=[
  {key:'fort',name:'Oskubanie poborcy',min:4,loot:[5,0,0],points:2},
  {key:'mine',name:'Złomowanie rycerza',min:3,loot:[2,0,3],points:2},
  {key:'cave',name:'Skok na owczy targ',min:5,loot:[3,2,0],points:3}
]
export const units = Object.fromEntries([
  ['warrior','Goblin wojownik',2,1,3,1,4,'fort'],
  ['hob','Hobgoblin',3,2,4,1,2,'guild'],
  ['troll','Troll',6,3,9,5,2,'fort'],
  ['rat','Szczur bojowy',1,1,3,1,3,'steal'],
  ['shaman','Szaman',4,2,7,3,2,'cave'],
  ['sapper','Goblin saper',2,1,3,1,2,'mine'],
  ['scavenger','Padlinożerca',2,1,5,1,2,'mine'],
  ['witch','Wiedźma',3,2,6,2,2,'sabotage'],
  ['orc','Ork tarczownik',4,2,6,2,2,'guard'],
  ['archer','Goblin łucznik',3,1,5,1,2,'cave'],
  ['cook','Goblin kucharz',2,1,4,1,2,'guild'],
  ['ogre','Ogr',7,3,8,4,1,'guard'],
].map(([type,name,power,food,price,min,count,talent])=>{
  const trip=trips.find(s=>s.key===talent)
  const info=trip ? `+2 siły na wyprawie „${trip.name}”` : {
    guild:'+2 siły przy kontrakcie',steal:'Kradnie 3 złota zamiast 1',
    sabotage:'Sabotaż odbiera 4 siły zamiast 2',guard:'Blokuje 2 intrygi zamiast 1'
  }[talent]
  return [type,{name,power,food,price,min,count,talent,info}]
}))
export const label = u => units[u.type].name + ' #' + u.id
export const amounts = a => a.map((n,i)=>n ? n+' '+resources[i] : '').filter(Boolean).join(', ')
export const contracts=[
  {key:'guild',name:'Napad na bank',min:6,metal:2,loot:[7,0,0],points:4},
  {key:'guild',name:'Budowa murów',min:8,metal:3,loot:[3,0,0],points:6},
  {key:'guild',name:'Przemyt broni',min:5,metal:1,loot:[4,0,0],points:3}
]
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
export function planStats(g,p,plan) {
  let food=0,metal=0
  const scores=Object.fromEntries(g.sites.map(s=>[s.key,0]))
  for (const {id,type} of p.army) {
    const key=plan[id], d=units[type]
    if (!key) continue
    food+=d.food
    if (Object.hasOwn(scores,key)) scores[key]+=d.power+(d.talent===key?2:0)
  }
  if (scores.guild) metal=g.sites.find(s=>s.key==='guild').metal
  return {scores,food,metal}
}
