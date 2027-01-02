import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./public/',import.meta.url))
const port=Number(process.env.PORT||4187)
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.wasm':'application/wasm','.traineddata':'application/octet-stream'}
http.createServer(async(req,res)=>{
  try{
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const file=resolve(root,'.'+(path==='/'?'/index.html':path))
    const type=types[extname(file)]
    if(!file.startsWith(root)||file.slice(root.length).split(sep).includes('..')||!type)throw Error()
    const body=await readFile(file)
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache','Content-Security-Policy':"default-src 'self'; connect-src 'self' https://raw.githubusercontent.com/AbGoudimi/poe2bp/temple-prices/prices.json; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'"})
    res.end(body)
  }catch{res.writeHead(404).end('Not found')}
}).listen(port,'127.0.0.1',()=>console.log('Battle planner at http://127.0.0.1:'+port))
