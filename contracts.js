export const contracts={
  thief:{name:'Król złodziei',info:'Ukradnij rywalom łącznie 4 złota.',goal:4,points:2,art:'rat'},
  collector:{name:'Kolekcjoner',info:'Miej w obozie jednocześnie 4 różnych typów postaci.',goal:4,points:1,art:'hob'},
  merchant:{name:'Kupiec',info:'Dokonaj wymian z dwoma różnymi graczami.',goal:2,points:1,art:'gold'},
  lone:{name:'Samotny wilk',info:'Wygraj 2 wyprawy, wysyłając na każdą tylko jedną postać.',goal:2,points:2,art:'warrior'},
  saboteur:{name:'Sabotażysta',info:'Odbierz rywalom siłę sabotażem w 2 różnych rundach.',goal:2,points:2,art:'poison'},
  conqueror:{name:'Zdobywca',info:'Wygraj 2 wyprawy w jednej rundzie.',goal:2,points:1,art:'sword'},
  watch:{name:'Na warcie',info:'Zablokuj wartą łącznie 3 próby kradzieży lub sabotażu.',goal:3,points:2,art:'orc'},
  hunter:{name:'Łowca trofeów',info:'Wygraj 2 wyprawy z obowiązkową opłatą w metalu.',goal:2,points:2,art:'ogre'}
}

export function recordCamp(p,partner) {
  const c=p.contract
  if (c?.id==='collector') c.progress=Math.max(c.progress,new Set(p.army.map(u=>u.type)).size)
  if (c?.id==='merchant' && partner && !c.partners.includes(partner.id)) {
    c.partners.push(partner.id)
    c.progress=c.partners.length
  }
}

export function recordRound(p,army,events) {
  const c=p.contract
  const wins=events.filter(e=>e.kind==='site' && e.winner===p.id)
  switch (c.id) {
    case 'thief':
      for (const e of events) if (e.kind==='theft' && e.actor===p.id) c.progress+=e.amount
      break
    case 'lone':
      c.progress+=wins.filter(e=>army.filter(u=>u.key===e.site.key).length===1).length
      break
    case 'saboteur':
      if (events.some(e=>e.kind==='sabotage' && e.actor===p.id && e.loss>0)) c.progress++
      break
    case 'conqueror':
      c.progress=Math.max(c.progress,wins.length)
      break
    case 'watch':
      c.progress+=events.filter(e=>e.kind==='block' && e.target===p.id).length
      break
    case 'hunter':
      c.progress+=wins.filter(e=>e.site.metal>0).length
      break
  }
}

export function scoreContracts(players) {
  for (const p of players) {
    const c=p.contract, d=contracts[c.id]
    c.bonus=c.progress>=d.goal?d.points:0
    p.prestige+=c.bonus
  }
}
