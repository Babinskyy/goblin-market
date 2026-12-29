export const rules = {
  version: '0.3', turn: 90, offer: 20, idle: 90, disconnect: 120,
  hp: 12, loss: 3, draw: 1, loot: 0.25, foodCap: 2, ticks: 20,
  camp: 10, active: 6, storage: 12, rationPrice: 2, rationLimit: 2,
  cages: 6, discount: 2, lifetime: 3,
}
export const resources = ['złota', 'żywności', 'metalu']
export const jobs = [
  ['Karawana', [8,3,1]], ['Polowanie', [5,6,1]], ['Złom', [5,3,3]],
]
export const units = Object.fromEntries([
  ['warrior','Goblin wojownik',6,2,1,3,1,4,'+1 ATK za każdego innego goblina w rzędzie.'],
  ['hob','Hobgoblin',6,3,2,4,1,2,'Pozostałe gobliny mają +1 ATK.'],
  ['troll','Troll',21,12,3,9,5,2,'Atakuje w parzystych taktach i leczy się o 2.'],
  ['rat','Szczur bojowy',4,3,1,3,1,3,'Atakuje z obu rzędów, najpierw tył.'],
  ['shaman','Szaman',8,1,2,7,3,2,'W parzystych taktach leczy najbardziej rannego o 3.'],
  ['sapper','Goblin saper',5,2,1,3,1,2,'Po wyłączeniu zadaje 4 obrażenia całemu wrogiemu frontowi.'],
  ['scavenger','Padlinożerca',8,2,1,5,1,2,'Goblin. +1 ATK za każdą wyłączoną jednostkę po obu stronach.'],
  ['witch','Wiedźma',7,2,2,6,2,2,'Dystans. Cel otrzymuje połowę leczenia przez 3 takty.'],
  ['orc','Ork tarczownik',13,3,2,6,2,2,'−1 obrażeń od ataku bezpośredniego, minimum 1.'],
  ['archer','Goblin łucznik',6,3,1,5,1,2,'Atakuje z obu rzędów.'],
  ['cook','Goblin kucharz',7,1,1,4,1,2,'W 4. takcie leczy własne gobliny o 2 zamiast ataku.'],
  ['ogre','Ogr',24,4,3,8,4,1,'Zadaje także 2 obrażenia sąsiadom celu.'],
].map(([type,name,hp,atk,food,price,min,count,info]) =>
  [type,{name,hp,atk,food,price,min,count,info,
    goblin:['warrior','hob','sapper','archer','cook','scavenger'].includes(type),
    ranged:['witch','rat','archer'].includes(type)}]))
export const items = {
  sword:['Żelazny miecz',2,'+2 ATK'],
  armor:['Żelazna zbroja',2,'+5 HP'],
  poison:['Zatrute ostrze',3,'Trucizna po ataku, 1 obrażenie przez 3 takty'],
  amulet:['Amulet śmierci',3,'+1 ATK za wyłączonego sojusznika'],
  bow:['Kusza',2,'Atak z tyłu'],
  life:['Talizman życia',3,'Leczy 2 HP co trzeci takt'],
}
export const label = u => units[u.type].name + ' #' + u.id
export const cost = p => p.army.reduce((s,u)=>s+(u.active ? units[u.type].food : 0),0)
export const amounts = a => a.map((n,i)=>n ? n+' '+resources[i] : '').filter(Boolean).join(', ')
