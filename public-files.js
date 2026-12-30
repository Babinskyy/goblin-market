import {units} from './rules.js'

export const files={
  '/audio.js':'audio.js',
  '/audio/credits.txt':'assets/audio/credits.txt',
  ...Object.fromEntries(['goblin-tinker-soldier-spy',...Object.keys(units).filter(id=>units[id].count)]
    .map(id=>['/audio/'+id+'.mp3','assets/audio/'+id+'.mp3'])),
  '/contracts.js':'contracts.js',
  '/street-leaders.png':'assets/leaders.png',
  '/avatars.png':'assets/avatars.png',
  '/setup.css':'setup.css','/setup.js':'setup.js','/logo.svg':'logo.svg',
  '/intrigue.js':'intrigue.js','/replay.js':'replay.js','/replay.css':'replay.css',
  '/trade.js':'trade.js','/market.js':'market.js','/market.css':'market.css',
  ...Object.fromEntries([
    ...Object.keys(units),
    'blade','armor','poison','amulet','bow','life','gold','food','metal','coin','ration','bar','heart','sword',
  ].map(id=>['/'+id+'.png','assets/'+id+'.png'])),
  '/scene.png':'docs/art-reference/rekrutacja.png',
  '/market-square.svg':'assets/market-square.svg',
  '/market-effects.svg':'assets/market-effects.svg',
  '/':'index.html','/client.js':'client.js','/rules.js':'rules.js','/style.css':'style.css'}
