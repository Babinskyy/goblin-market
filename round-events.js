import {randomInt} from 'node:crypto'

const events={
  famine:()=>'Wielki głód · Po rundzie przepada cała pozostała żywność, także z łupów.',
  market:()=>'Dzień targowy · Wszystkie postacie kosztują o 2 złota mniej (wliczono).',
  thieves:()=>'Noc złodziei · Każda udana kradzież daje dodatkowo 1 złota z banku.',
  strike:()=>'Strajk ochrony · Każda postać na warcie blokuje o jedną próbę więcej.',
  feast:()=>'Goblińska uczta · W każdym gangu pierwsza postać, której przydzielisz zadanie, nie zużywa żywności.',
  scrapyard:()=>'Złomowisko · Wzmocnienie metalem daje +3 siły przed premią przywódcy.',
  bounty:g=>'Łowcy nagród · +1 prestiżu za każdą wygraną wyprawę z udziałem lidera z początku rundy ('+g.players[g.bountyTarget].name+').',
  blackMarket:()=>'Czarny rynek · Pierwsza udana wymiana w rundzie daje obu stronom po 1 złota z banku.',
  fog:g=>{
    for (const s of g.sites) s.min--
    return 'Gęsta mgła · Sabotaż odbiera o 1 siły mniej. Każda wyprawa wymaga o 1 siły mniej (wliczono).'
  },
  race:g=>{
    const easy=g.sites.reduce((a,b)=>a.min<=b.min?a:b)
    easy.points+=2
    return 'Wielka gonitwa · '+easy.name+' daje +2 prestiżu (wliczono)'
  }
}

export function drawEvent(g,pick=pool=>pool[randomInt(pool.length)]) {
  const best=Math.max(...g.players.map(p=>p.prestige))
  const leaders=g.players.filter(p=>p.prestige===best)
  const pool=Object.keys(events).filter(key=>key!=='bounty' || leaders.length===1)
  g.eventKey=pick(pool)
  g.bountyTarget=g.eventKey==='bounty'?leaders[0].id:null
  g.tradeBonusPaid=false
  g.event=events[g.eventKey](g)
}
