import test from 'node:test'
import assert from 'node:assert/strict'
import {mount} from '../app/lib/workbench.mjs'
import {bases,plans,levels} from '../app/lib/strategy.mjs'
import fs from 'node:fs'

test('render panel markup in a minimal event harness, navigate and restore saved state',()=>{
 const nodes={},events={},state=new Map()
 const vue=fs.readFileSync('app/app.vue','utf8')
 for(const key of vue.matchAll(/id="([^"]+)"/g)) nodes['#'+key[1]]={style:{},showModal(){this.open=true},close(){this.open=false}}
 const root={dataset:{},append(){},querySelector:s=>nodes[s],style:{setProperty(){}},addEventListener:(e,f)=>events[e]=f}
 const saved={window:globalThis.window,location:globalThis.location,localStorage:globalThis.localStorage}
 Object.assign(globalThis,{window:root,location:{pathname:'/test/',hash:''},localStorage:{setItem:(k,v)=>state.set(k,v),getItem:k=>state.get(k)}})
 const view=()=>nodes['#view'].innerHTML
 const click=act=>events.click({target:{closest:()=>({dataset:{act}})}})
 const choose=(field,value)=>events.change({target:{value,dataset:{field}}})
 const go=hash=>{location.hash='#'+hash;events.hashchange()}
 try {
  let stop=mount(root,'/test/')
  assert.match(view(),/Battle planner/)
  assert.equal(view().match(/class="tool-card/g).length,10)
  events.input({target:{id:'find-tool',value:'siege'}})
  assert.match(view(),/Castle/)
  assert.doesNotMatch(view(),/Crafting workbench/)
  go('craft')
  assert.match(view(),/Temple Tablet/)
  for(const [i,base] of bases.entries()){
   click('mechanic-'+i)
   const picker=nodes['#controls'].innerHTML
   assert.ok(picker.includes('src="/test/tablets/'+base+'.png"'))
   assert.equal(picker.match(/role="option"/g).length,bases.length)
   assert.equal(picker.match(/aria-selected="true"/g).length,1)
   assert.ok(picker.includes('data-act="mechanic-'+i+'" aria-selected="true"'))
   assert.ok(picker.split('role="listbox"')[0].includes('/tablets/'+base+'.png'))
   const png=fs.readFileSync('public/tablets/'+base+'.png')
   assert.equal(png.readUInt32BE(16),108)
   assert.equal(png.readUInt32BE(20),108)
   for(const [j,p] of plans.filter(x=>x.base===base).entries()){
    choose('plan',j)
    for(let b=0;b<levels.length;b++){
     choose('budget',b)
     for(let w=0;w<2;w++){
      click('type'+w)
      for(let k=0;k<4;k++){
       click('stage'+k)
       assert.ok(view().includes('id="query"')&&!view().includes('undefined'),p.name)
      }
     }
     go('guide');assert.ok(view().includes(p.name)&&!view().includes('undefined'));go('craft')
    }
   }
  }
  for(const k of ['ranks','sources','atlas','backup','new','league','import']){
   click(k);assert.ok(nodes['#modal'].innerHTML.length>150);click('close')
  }
  go('market');assert.match(view(),/Expected sellable/)
  go('ledger');assert.match(view(),/Log session/)
  go('craft');click('type0');click('mode1')
  stop();stop=mount(root,'/test/')
  assert.match(view(),/Price check first/)
  events.paste({target:{tagName:'BODY'},preventDefault(){},clipboardData:{getData:()=> 'Rarity: Normal\nTemple Tablet\n--------\n<script>alert(1)</script>'}})
  assert.match(view(),/Review item/)
  assert.ok(!view().includes('<script>'))
  stop()
 }finally{Object.assign(globalThis,saved)}
})

