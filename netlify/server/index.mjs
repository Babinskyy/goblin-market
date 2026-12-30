import {createServer} from 'node:http'
import {handleApi} from '../../api.js'

// Netlify exposes the visitor address on req.socket.remoteAddress.
export default createServer((req,res)=>handleApi(req,res,true))
