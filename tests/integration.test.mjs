import test from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {buildStatic} from '../scripts/assemble.mjs'
import {serve} from '../scripts/serve.mjs'
import {catalog,battleIds,linkTo,toolSearch,navigation} from '../app/lib/catalog.mjs'

test('fourteen distinct destinations, one navigation model',()=>{
 assert.equal(new Set(catalog.map(tool=>linkTo(tool.id))).size,14)
 assert.equal(linkTo('temple'),'./temple/')
 assert.equal(linkTo('temple','formation'),'../temple/')
 assert.equal(linkTo('formation','temple'),'../battles/#formation')
 assert.equal(linkTo('craft','temple'),'../#craft')
 assert.ok(!battleIds.includes('temple'))
 assert.match(navigation('tools'),/href="\.\/temple\/"/)
 assert.deepEqual(toolSearch('power fit').map(t=>t.id),['formation'])
 assert.ok(toolSearch('Waystone').some(t=>t.id==='craft'))
 assert.match(navigation('formation'),/href="\.\.\/#craft"/)
 assert.match(navigation('tools'),/href="\.\/battles\/#formation"/)
 for(const id of battleIds)assert.equal(linkTo(id,'formation'),'#'+id)
})
test('static bundle serves every file under a project prefix and renders all planner sections',async t=>{
 const out=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-suite-'))
 t.after(()=>fs.rmSync(out,{recursive:true,force:true}))
 buildStatic(out)
 const server=serve(out,'/test-site/')
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>{server.close();server.closeAllConnections()})
 const base='http://127.0.0.1:'+server.address().port+'/test-site/'
 const battle=base+'battles/'
 const originalFetch=globalThis.fetch
 const html=await (await fetch(battle)).text()
 assert.match(html,/id="suite-header"/)
 assert.match(html,/id="battle-tabs"/)
 assert.match(html,/href="\.\.\/#ledger"/)
 assert.ok(html.includes('href="../temple/"'))
 const temple=await (await fetch(base+'temple/')).text()
 assert.ok(temple.includes('href="./" aria-current="page"'))
 assert.ok(temple.includes('href="../battles/#formation"'))
 assert.ok(!temple.includes('id="battle-tabs"'))
 assert.ok(temple.includes('src="../battles/temple.mjs"'))
 assert.equal((html.match(/id="nav"/g)||[]).length,1)
 assert.equal((await fetch(base)).status,200)
 assert.equal((await fetch(base+'../planner/public/data.json')).status,404)
 for(const rel of fs.readdirSync(out,{recursive:true})){
  if(!fs.statSync(path.join(out,rel)).isFile()||rel==='.nojekyll')continue
  const res=await fetch(new URL(rel.replaceAll('\\','/'),base))
  assert.equal(res.status,200,rel)
  if(rel.endsWith('.mjs'))assert.match(res.headers.get('Content-Type'),/javascript/)
  assert.equal((await res.arrayBuffer()).byteLength,fs.statSync(path.join(out,rel)).size)
 }
 const wasm=await fetch(battle+'vendor/ocr/tesseract-core-fallback.wasm')
 assert.ok(WebAssembly.validate(await wasm.arrayBuffer()))
 // Exercise the shipped code with the Node fallback for the planner worker.
 const nodes={'#main':{},'#battle-tabs':{},'#nav':{},'#files':{},'#modal':{addEventListener(){}}}
 const store=new Map([['atlas-forge/v1//test-site/','craft-data']])
 const hooks={
  fetch:file=>originalFetch(new URL(file,battle)),
  document:{querySelectorAll:()=>[],querySelector:q=>nodes[q],addEventListener(){}},
  window:{scrollTo(){}},location:{hash:'#formation'},
  localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
 }
 for(const [key,value] of Object.entries(hooks)){
  const old=globalThis[key];globalThis[key]=value;t.after(()=>{globalThis[key]=old})
 }
 await import(pathToFileURL(path.join(out,'battles/app.mjs')).href)
 const main=nodes['#main']
 assert.ok(!main.textContent,main.textContent)
 for(let n=0;n<100&&main.innerHTML.includes('Calculating formation.');n++)await new Promise(resolve=>setTimeout(resolve,30))
 assert.ok(!main.innerHTML.includes('Calculating formation.'))
 assert.ok(main.innerHTML.includes('Your deployment'))
 for(const key of battleIds){
  location.hash='#'+key;window.onhashchange()
  assert.ok(nodes['#nav'].innerHTML.includes('href="#'+key+'" class="active"'),key)
  assert.ok(!nodes['#nav'].innerHTML.includes('#temple'))
  assert.ok(main.innerHTML.includes('<h1>'),key)
 }
 let redirect
 location.replace=url=>{redirect=url}
 location.hash='#temple';window.onhashchange()
 assert.equal(redirect,'../temple/')
 assert.equal(store.get('atlas-forge/v1//test-site/'),'craft-data')
})
