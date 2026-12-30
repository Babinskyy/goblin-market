import {randomBytes,randomUUID} from 'node:crypto'
import {game,act,check,tick,view} from './game.js'
import {rules} from './rules.js'

const rooms=new Map()
function join(room,name) {
  check(!room.g && room.members.length<4,'Pokój pełny lub gra już trwa')
  check(typeof name==='string' && /^[\p{L}\p{N} _-]{1,20}$/u.test(name) && name.trim(),'Podaj imię (litery, cyfry, spacje)')
  check(!room.members.some(m=>m.name===name),'Imię zajęte')
  const member={name,token:randomUUID(),last:Date.now(),ready:room.local}
  room.members.push(member)
  return member
}
function start(room) {
  room.g=game(room.members.map(m=>m.name),Date.now(),room.secretGoals)
  room.match=randomUUID()
}
function seat(room,index) {
  return room.local ? room.g.offer?.pending[0] ?? room.g.actor ?? 0 : index
}
function online(room,now) {
  return room.members.flatMap((m,i)=>now-m.last<6000?[i]:[])
}
function update(room,now) {
  const g=room.g, connected=online(room,now)
  const present=g && g.phase!=='Koniec'?g.order.some(i=>connected.includes(i)):connected.length
  if (present) room.last=now
  if (now-room.last>rules.disconnect*1000) {
    rooms.delete(room.code)
    return
  }
  if (g && (!room.local || g.phase==='Rozliczenie')) tick(g,now,connected)
}
setInterval(()=>{for (const room of rooms.values()) update(room,Date.now())},250).unref()

function api(a) {
  if (a.kind==='create') {
    check(rooms.size<100,'Brak wolnych pokoi. Spróbuj ponownie później.')
    let code
    do code=randomBytes(3).toString('hex').toUpperCase()
    while (rooms.has(code))
    const local=Array.isArray(a.names)
    const room={code,local,secretGoals:a.secretGoals===true,members:[],last:Date.now(),actions:new Set()}
    for (const name of local?a.names:[a.name]) join(room,name)
    if (local) start(room)
    rooms.set(code,room)
    return {code,token:room.members[0].token}
  }
  const room=rooms.get(a.code)
  if (!room) throw new ApiError(410,'Pokój nie istnieje lub sesja wygasła')
  if (a.kind==='join') {
    check(!room.local)
    return {code:a.code,token:join(room,a.name).token}
  }
  const index=room.members.findIndex(m=>m.token===a.token)
  if (index<0) throw new ApiError(410,'Sesja wygasła')
  const member=room.members[index]
  member.last=Date.now()
  update(room,member.last)
  const g=room.g
  if (a.kind==='action' && !room.actions.has(a.key)) {
    check(typeof a.key==='string' && a.key.length<=100)
    check(a.match===room.match,'Zmieniła się partia')
    const cmd=a.cmd
    if (!g) {
      if (cmd.kind==='ready') member.ready=!member.ready
      else {
        check(index===0 && cmd.kind==='start' && room.members.every(m=>m.ready),'Poczekaj na gotowość graczy')
        start(room)
      }
    } else if (cmd.kind==='reset') {
      check(index===0 && g.phase==='Koniec')
      if (room.local) start(room)
      else {
        room.g=null
        room.match=randomUUID()
        room.members.forEach(m=>m.ready=false)
      }
    } else {
      const me=seat(room,index)
      check(a.me===me && a.turn===g.turn && a.round===g.round && a.phase===g.phase,'Ruch wygasł')
      if (room.local) g.now=member.last
      act(g,me,cmd)
      if (room.local && cmd.kind==='next') {
        while (g.phase==='Rozliczenie') act(g,g.actor,cmd)
      }
    }
    room.actions.add(a.key)
  }
  return {local:room.local,secretGoals:room.secretGoals,host:index===0,index,match:room.match,
    members:room.members.map(({name,ready},i)=>({name,ready,online:online(room,member.last).includes(i)})),
    game:room.g && view(room.g,seat(room,index),room.local)}
}

class ApiError extends Error {
  constructor(status,message) {
    super(message)
    this.status=status
  }
}

const visitors=new Map()
setInterval(()=>visitors.clear(),60000).unref()

function visitor(ip) {
  let slot=visitors.get(ip)
  if (!slot) {
    if (visitors.size>=10000) throw new ApiError(429,'Serwer jest zajęty')
    slot={requests:0,rooms:0,joins:0}
    visitors.set(ip,slot)
  }
  if (++slot.requests>600) throw new ApiError(429,'Za dużo zapytań. Spróbuj za minutę.')
  return slot
}

export async function handleApi(req,res,hosted=false) {
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Type','application/json')
  try {
    if (req.method!=='POST' || req.url!=='/api') throw new ApiError(404,'Nie znaleziono')
    const slot=hosted && visitor(req.socket.remoteAddress)
    check(req.headers['content-type']==='application/json')
    let body=''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      body+=chunk
      check(body.length<16384)
    }
    const data=JSON.parse(body)
    check(['create','join','state','action'].includes(data?.kind))
    if (slot && data.kind==='create' && ++slot.rooms>10)
      throw new ApiError(429,'Za dużo nowych pokoi. Spróbuj za minutę.')
    if (slot && data.kind==='join' && ++slot.joins>30)
      throw new ApiError(429,'Za dużo prób dołączenia. Spróbuj za minutę.')
    res.end(JSON.stringify(api(data)))
  } catch (e) {
    const error=e.constructor===Error || e instanceof ApiError?e.message:'Nieprawidłowe dane'
    res.writeHead(e.status||400).end(JSON.stringify({error}))
  }
}
