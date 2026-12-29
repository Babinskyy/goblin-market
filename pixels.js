const ink='#170f23', gold='#ffc455', steel='#c3d6e1'
export const colors=['#53e4cc','#ff8065']
const skins={
  warrior:'#93cd4e',hob:'#d98147',troll:'#64b5af',rat:'#bd9591',
  shaman:'#89c57e',sapper:'#b5c747',scavenger:'#92a857',witch:'#bc88d9',
  orc:'#639963',archer:'#74b557',cook:'#acd957',ogre:'#efa667'
}

function box(c,x,y,w,h,color) {
  c.fillStyle=color
  c.fillRect(Math.round(x),Math.round(y),w,h)
}

export function field(c,time) {
  const rect=(...args)=>box(c,...args)
  ;['#352342','#573051','#88435a','#bf6558','#ef995e'].forEach((color,i)=>rect(0,i*6,256,6,color))
  for(let i=0;i<32;i++) rect(i*73%256,i*13%19,1,1,'#ffdea0')
  for(let i=-8;i<=8;i++) {
    const w=Math.round(Math.sqrt(72-i*i))
    rect(128-w,13+i,2*w,1,'#ffe7a4')
  }
  for(let i=0;i<35;i++) {
    const x=i*8,h=5+(i*17%19)
    for(let j=0;j<h;j++) rect(x-(j>>2),31-h+j,1+2*(j>>2),1,i%2?'#45243e':'#301e37')
  }
  rect(0,30,256,100,'#281a30')
  for(let i=0;i<3;i++) {
    rect(0,33+i*32,256,29,'#402639')
    rect(0,34+i*32,256,5,'#352136')
    rect(0,59+i*32,256,2,'#543043')
  }
  for(let i=0;i<290;i++) rect(i*83%256,34+(i*i*13+i)%92,1+i%4,1,i%3?'#512f40':'#302036')
  for(const side of [0,1]) {
    const x=side?231:24
    rect(x,5,2,29,ink)
    rect(x,4,2,2,gold)
    const wave=Math.round(Math.sin(time/300))
    for(let i=0;i<14;i++) rect(x+(side?2+i:-1-i),7+(i>6?wave:0),1,10-Math.max(0,i-9),colors[side])
    rect(x+(side?6:-7),9,2,6,ink)
    rect(x+(side?4:-9),11,6,2,ink)
    for(const dx of [-17,17]) {
      rect(x+dx,25,2,9,ink)
      rect(x+dx-1,21,4,5,'#ff7634')
      rect(x+dx,19+Math.floor(time/125)%3,2,6,gold)
    }
  }
}

// Local coordinates are relative to the feet. Mirror the whole pose for the right side.
export function fighter(c,u,x,y,time,walking,strike,hit) {
  const {type:t,side}=u, big=t==='ogre'||t==='troll', rat=t==='rat'
  const skin=hit?'#fff5ce':skins[t], team=colors[side]
  const rect=(...args)=>box(c,...args)
  c.save()
  c.translate(Math.round(x),Math.round(y))
  c.scale(side?-1:1,1)
  rect(-8,-1,16,2,'#241326')
  const step=walking?Math.floor(time/80)%2:0
  for(const i of [-1,1]) {
    const foot=i*3+(step?-i*2:0)
    rect(foot-2,-4,5,4,ink)
    rect(foot-1,-3,3,2,'#9b6143')
  }
  const bob=walking?step:Math.floor(time/420+u.id)%2
  c.translate(strike?2:0,-bob)
  if(rat) {
    rect(-11,-5,7,1,'#e79595')
    rect(-12,-7,2,3,'#e79595')
    rect(-7,-8,13,6,ink)
    rect(-6,-7,11,4,skin)
    rect(3,-6,6,3,skin)
    rect(8,-5,2,2,'#ff9288')
    rect(1,-10,3,3,'#ffaaa2')
    rect(5,-6,1,1,ink)
    rect(-2,-8,2,6,team)
  } else {
    const w=big?7:5, head=big?-17:-14
    rect(-w,head+5,w*2,-head-7,ink)
    rect(-w+1,head+6,w*2-2,-head-10,u.gear==='armor'?steel:'#805139')
    rect(-w+1,-6,w*2-2,2,team)
    rect(-w-2,head+7,3,4,skin)
    rect(-w+1,head-1,w*2,8,ink)
    rect(-w+2,head,w*2-2,6,skin)
    rect(-w-3,head+1,5,2,skin)
    rect(-w-1,head+3,3,1,skin)
    rect(w-4,head+2,3,2,ink)
    rect(w-3,head+2,2,1,'#fffbc2')
    rect(w-2,head+4,3,1,skin)
    rect(w-4,head+5,1,2,'#fffbc2')
    if(t==='witch') {
      for(let i=0;i<6;i++) rect(-4,i+head-6,i+1,1,'#9755ba')
      rect(-7,head,13,2,'#532463')
    } else if(t==='cook') {
      rect(-5,head-4,10,3,'#fff3cd')
      rect(-3,head-1,7,2,'#fff3cd')
    } else if(t==='shaman'||big) {
      for(const i of [-1,1]) rect(i*4-1,head-3,2,4,'#ffdfa2')
    } else {
      rect(-5,head-1,9,2,t==='orc'||t==='warrior'?steel:team)
      if(t==='archer'||t==='hob') rect(-5,head-4,2,3,t==='hob'?gold:team)
    }
    const hand=w+(strike?4:0)
    if(t==='orc') {
      rect(hand-3,-10,7,9,steel)
      rect(hand-2,-9,5,7,team)
      rect(hand,-7,1,3,ink)
    } else if(t==='sapper') {
      rect(hand-2,-10,6,6,ink)
      rect(hand,-12,2,2,gold)
    } else if(t==='archer'||u.gear==='bow') {
      rect(hand,-12,1,10,'#f3d9a8')
      rect(hand+2,-10,2,6,'#cf8744')
      for(const h of [-12,-4]) rect(hand,h,3,2,gold)
    } else if(t==='shaman'||t==='witch'||t==='cook') {
      rect(hand,-14,2,12,'#ba834e')
      rect(hand-1,-16,4,4,t==='cook'?steel:t==='witch'?'#f68afe':'#8cffa6')
    } else {
      const blade=t==='ogre'?'#ce8952':u.gear==='poison'?'#b9fa58':steel
      if(strike) rect(hand,-8,8,3,blade)
      else rect(hand,-14,big?4:2,8,blade)
      rect(hand-1,-9,4,2,gold)
      if(t==='scavenger') rect(hand-3,-14,5,2,blade)
    }
    rect(hand-2,-7,3,3,skin)
  }
  c.restore()
}
