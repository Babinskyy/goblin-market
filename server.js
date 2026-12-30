import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {files} from './public-files.js'
import {handleApi} from './api.js'

export const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if (req.url==='/api') return handleApi(req,res)
  try {
    if (Object.hasOwn(files,req.url)) {
      const file=files[req.url]
      const type=file.split('.').pop()
      res.setHeader('Content-Type',({txt:'text/plain; charset=utf-8',mp3:'audio/mpeg',js:'text/javascript',css:'text/css',html:'text/html',png:'image/png',svg:'image/svg+xml'})[type])
      if (type==='png' || type==='mp3') res.setHeader('Cache-Control','private, max-age=3600')
      res.end(await readFile(new URL(file,import.meta.url)))
    } else res.writeHead(404).end()
  } catch (e) {
    res.writeHead(400).end(JSON.stringify({error:e.message}))
  }
})
if (import.meta.main) server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',
  ()=>console.log('Goblin Market — http://'+server.address().address+':'+server.address().port))
