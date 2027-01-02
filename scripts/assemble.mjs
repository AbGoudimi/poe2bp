import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {navigation} from '../app/lib/catalog.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const src=name=>path.join(root,name)
const read=name=>fs.readFileSync(src(name),'utf8')
const template=read('app/app.vue').split('<template>')[1].split('</template>')[0].replace('ref="root"','')

// Keep the original planner modules, relative worker/wasm paths and storage keys intact.
// Only replace the outer header at build time. No embedding or second deployment.
export function assemble(target){
 const at=file=>path.join(target,file)
 fs.mkdirSync(at('art'),{recursive:true})
 fs.cpSync(src('planner/public'),at('battles'),{recursive:true,filter:file=>file!==src('planner/public/temple.html')})
 const portraits=JSON.parse(read('planner/public/portraits.json'))
 for(const id of [13,14,75]){
  const data=portraits[id].src
  if(!data.startsWith('data:image/webp;base64,'))throw Error('Missing portrait '+id)
  fs.writeFileSync(at('art/'+id+'.webp'),Buffer.from(data.split(',')[1],'base64'))
 }
 const header=(active,anchor)=>template.match(/<header id="suite-header">[\s\S]+?<\/header>/)[0]
  .replace('href="#tools"','href="../#tools"')
  .replace(/<nav id="nav".*?<\/nav>/,'<nav class="site-links" aria-label="Main">'+navigation(active)+'</nav>')
  .replace(/<button data-act="sources".*?<\/button>/,'<a id="book" href="#'+anchor+'">Sources</a>')
 // Share the reader and UI assets, but give Temple its own entry point and navigation.
 const temple=read('planner/public/temple.html')
  .replaceAll('"./','"../battles/')
  .replace('</head>','<link rel="stylesheet" href="../battles/suite.css"></head>')
  .replace(/<header>[\s\S]*?<\/header>/,()=>header('temple','temple-sources'))
 fs.mkdirSync(at('temple'),{recursive:true})
 fs.writeFileSync(at('temple/index.html'),temple)
 const html=read('planner/public/index.html')
  .replace(/<title>.*?<\/title>/,'<title>Battle Planner · Atlas Forge</title>')
  .replace('</head>','<link rel="stylesheet" href="./suite.css"></head>')
  .replace(/<header>[\s\S]*?<\/header>/,()=>header('formation','battle-sources')+'<div id="battle-tabs"><div class="wrap bar"><nav id="nav" aria-label="Battle tools"></nav></div></div>')
  .replace('<aside class="wrap project-credits"','<aside id="battle-sources" class="wrap project-credits"')
  .replace('href="#battle-sources"','href="#battle-sources" data-credits')
  .replace('</body>','<script type="module" src="./suite.mjs"></script></body>')
 if(!html.includes('id="battle-tabs"'))throw Error('Battle template changed')
 fs.writeFileSync(at('battles/index.html'),html)
 fs.copyFileSync(src('app/assets/suite.css'),at('battles/suite.css'))
 fs.writeFileSync(at('battles/suite.mjs'),`document.querySelector('[data-credits]').addEventListener('click',event=>{
 event.preventDefault()
 document.getElementById('battle-sources').scrollIntoView({block:'start'})
})\n`)
}

// The same HTML, styles and modules can be served without installing npm dependencies.
export function buildStatic(out=src('dist')){
 fs.mkdirSync(out,{recursive:true})
 fs.cpSync(src('public'),out,{recursive:true,filter:file=>![src('public/art'),src('public/battles'),src('public/temple')].includes(file)})
 assemble(out)
 fs.cpSync(src('app/lib'),path.join(out,'lib'),{recursive:true})
 fs.cpSync(src('app/assets'),path.join(out,'styles'),{recursive:true})
 const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atlas Forge · PoE 2 Endgame Tools</title>
<link rel="icon" href="./battles/mark.svg">
<link rel="stylesheet" href="./styles/main.css"><link rel="stylesheet" href="./styles/suite.css"><link rel="stylesheet" href="./styles/hub.css">
</head><body>${template}
<script type="module" src="./main.mjs"></script></body></html>`
 fs.writeFileSync(path.join(out,'index.html'),html)
 fs.writeFileSync(path.join(out,'main.mjs'),"import {mount} from './lib/workbench.mjs'\nmount(document.querySelector('#forge'),'./')\n")
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.includes('--static'))buildStatic()
 else assemble(src('public'))
}
