import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import os from 'node:os'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {serve} from '../scripts/serve.mjs'
const dir=path.resolve(process.argv[2]||'dist'),base=process.env.SITE_PATH||'/atlas-forge/'
const check=fs.readFileSync(new URL('browser.js',import.meta.url),'utf8')
const battleCheck=`window.addEventListener('load',()=>setTimeout(()=>{
 const main=document.querySelector('#main')
 const nav=document.querySelector('#battle-tabs #nav')
 const link=document.querySelector('#suite-header a[href="../#craft"]')
 document.body.dataset.result=main?.querySelector('h1')&&link&&nav?.querySelectorAll('a').length===7&&nav.querySelector('a[href="#temple"]')?'pass':'Battle planner startup failed'
},700))`
const pages=[['',check],['battles/',battleCheck]]
const files=serve(dir,base)
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
 if(name==='/favicon.ico'){res.writeHead(204);return res.end()}
 for(const [sub,test] of pages)if(name===base+sub){
  res.setHeader('Content-Type','text/html;charset=utf-8')
  const html=fs.readFileSync(path.join(dir,sub,'index.html'),'utf8')
  return res.end(html.replace('</body>',()=>'<script>'+test+'</script></body>'))
 }
 files.emit('request',req,res)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'forge-test-'))
try{
 for(const [sub] of pages)for(const width of [1440,390]){
  const args=['--headless=new','--disable-gpu','--no-first-run','--disable-extensions','--disable-background-networking','--user-data-dir='+path.join(temp,(sub?'battle':'hub')+width),'--window-size='+width+',1150','--virtual-time-budget=6500','--dump-dom','http://127.0.0.1:'+server.address().port+base+sub]
  const child=spawn(process.env.CHROME||(process.platform==='win32'?'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe':'google-chrome'),args,{timeout:40000,windowsHide:true})
  let out='',err=''
  child.stdout.on('data',chunk=>out+=chunk);child.stderr.on('data',chunk=>err+=chunk)
  const status=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)})
  const result=out.match(/data-result="([^"]*)"/)?.[1]
  console.log({sub,width,status,result})
  if(status||!result)console.log(err.slice(-550),out.slice(0,310))
  assert.equal(status,0)
  assert.equal(result,'pass')
 }
}finally{server.close();fs.rmSync(temp,{recursive:true,force:true,maxRetries:3})}
