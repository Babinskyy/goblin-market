const music=document.querySelector('#music')
const effects=document.querySelector('#effects')
let context,theme,effect
const buffers=new Map()

function load(name) {
  if (!buffers.has(name)) {
    const buffer=fetch('/audio/'+name+'.mp3')
      .then(response=>response.arrayBuffer())
      .then(data=>context.decodeAudioData(data))
      .catch(error=>{
        buffers.delete(name)
        throw error
      })
    buffers.set(name,buffer)
  }
  return buffers.get(name)
}

function play(buffer,volume,loop=false) {
  const source=context.createBufferSource()
  const gain=context.createGain()
  gain.gain.value=volume
  source.buffer=buffer
  source.loop=loop
  source.connect(gain).connect(context.destination)
  source.start()
  return source
}

async function startMusic() {
  if (theme || !music.checked || document.hidden) return
  const buffer=await load('goblin-tinker-soldier-spy')
  if (!theme && music.checked && !document.hidden) theme=play(buffer,.12,true)
}

function updateAudio() {
  if (document.hidden || !music.checked) {
    theme?.stop()
    theme=null
  }
  if (document.hidden || !effects.checked) effect?.stop()
  if (document.hidden || (!music.checked && !effects.checked)) return
  try {
    context??=new AudioContext()
    if (context.state==='suspended') context.resume().catch(console.warn)
    startMusic().catch(console.warn)
  } catch (error) {
    console.warn(error)
  }
}

for (const input of [music,effects]) {
  const key='market.'+input.id
  try { input.checked=localStorage.getItem(key)!=='off' } catch {}
  input.onchange=()=>{
    try { localStorage.setItem(key,input.checked?'on':'off') } catch {}
    updateAudio()
  }
}

// A click also covers keyboard activation of game buttons.
document.querySelector('main').addEventListener('click',updateAudio,true)
document.addEventListener('visibilitychange',()=>{
  if (context) updateAudio()
})

export async function playPurchase(type) {
  if (!context || !effects.checked || document.hidden) return
  try {
    const buffer=await load(type)
    if (effects.checked && !document.hidden) effect=play(buffer,.6)
  } catch (error) {
    console.warn(error)
  }
}
