import fs from 'node:fs/promises'
import http from 'node:http'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {buildStatic} from './assemble.mjs'
const mime={'.md':'text/plain','.html':'text/html; charset=utf-8','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.wasm':'application/wasm','.traineddata':'application/octet-stream','.txt':'text/plain'}
export function serve(folder,prefix='/'){
 const base=path.resolve(folder)
 return http.createServer(async(req,res)=>{
  try{
   let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   if(name===prefix.slice(0,-1)){res.writeHead(302,{Location:prefix});return res.end()}
   if(!name.startsWith(prefix))throw Error()
   if(name.endsWith('/'))name+='index.html'
   const file=path.resolve(base,name.slice(prefix.length))
   if(!file.startsWith(base+path.sep)||!mime[path.extname(file)])throw Error()
   const body=await fs.readFile(file)
   res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'})
   res.end(body)
  }catch{res.writeHead(404);res.end('Not found')}
 })
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const out=fileURLToPath(new URL('../dist',import.meta.url))
 buildStatic(out)
 const port=Number(process.env.PORT||4187)
 const server=serve(out)
 server.on('error',e=>{console.error(e.message+'. Set PORT to use another local port.');process.exitCode=1})
 server.listen(port,'127.0.0.1',()=>console.log('Atlas Forge is ready at http://127.0.0.1:'+port+'/'))
}
