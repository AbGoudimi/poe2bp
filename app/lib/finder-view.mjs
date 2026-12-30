import {finder,pipeline,eightSearch,countWaystones,goal,metrics,presets,riskIds,inspectBatch} from './finder.mjs'
import {crystalFarm,crystalCaveat} from './strategy.mjs'
import {defaultCuts,resaleStats,saleSearches} from './resale.mjs'
import {byId} from './engine.mjs'

export const finderPages={finder:'Tablet Finder',tablets:'Tablet crafting',waystones:'Waystone crafting'}
export const finderTabs=page=>Object.keys(finderPages).map((id,i)=>
 `<a href="#${id}" ${page===id?'aria-current="page"':''}>${['Finder','Craft Tablets','Craft Waystones'][i]}</a>`).join('')

export function eightResults(raw,p,s,esc){
 const list=countWaystones(raw,p,s)
 if(!list.length)return ''
 const hits=list.filter(x=>x.eight),other=list.filter(x=>!x.eight)
 const render=items=>items.map(x=>`<li><span>${esc(x.name)}</span><b>${x.status}</b>${x.flag?'<em>'+x.flag+'</em>':''}</li>`).join('')
 return `<strong>${hits.length} of ${list.length} with eight recognized modifiers</strong>
  <ul>${render(hits)}</ul>
  ${other.length?`<details><summary>Other results and items to review (${other.length})</summary><ul>${render(other)}</ul></details>`:''}`
}
export function renderFinder({page,p,s,override,inputs,eightText='',esc,btn,icon,pick,art,tabletImage}){
 const way=page==='waystones'
 const temple=page==='tablets'&&crystalFarm(p)
 const automatic=crystalFarm(p)&&!override&&page!=='tablets'
 const objective=pick('reward','Waystone target',['Auto · '+goal(p)[0],...metrics.map(m=>m[0])],override)
 const flags=riskIds(s)
 const risks=`<details class="risk-summary"><summary>${flags.length} build exclusions · ${esc(s.build)}</summary>
 <ul>${flags.map(id=>'<li>'+esc(byId[id].t)+'</li>').join('')}</ul>${btn('atlas','Edit exclusions','text')}</details>`
 function row(q,i,id,active){
  const fits=q.query.length<=250
  return `<article class="filter-row ${active?'chosen':''}">
   <div class="filter-top"><div class="filter-title"><span class="rank-dot">${page==='finder'?['I','II','III'][i]:String(i+1).padStart(2,'0')}</span>
   <strong>${q.title}</strong></div>
   ${fits?btn('filter-copy-'+id,icon('copy')+'Copy regex',active?'gold':'quiet'):''}</div>
   <p>${esc(q.note)}</p>
   ${q.blocked?'<div class="guard">'+esc(q.blocked)+' Copy for sorting only.</div>':''}
   ${fits?`<details class="filter-code"><summary>Show regex · ${q.query.length}/250</summary><code id="filter-${id}">${esc(q.query)}</code></details>`:
    '<div class="guard">Over 250 characters. Remove extra exclusions in Atlas setup to enable copying.</div>'}
  </article>`
 }
 const heading=w=>`<div class="head"><h2>${w?art('way'):tabletImage(p.base)}${w?'Waystones':p.base+' Tablets'}</h2>
 <a href="#${w?'waystones':'tablets'}">Craft ${w?'Waystones':'Tablets'} →</a></div>`
 const subtitle=`<div class="finder-intro"><div><small>${p.base} · ${esc(p.name)}</small><h2>${page==='finder'?'Compare stash searches':presets[s.budget]+' crafting steps'}</h2>
 <p>Copy a search into your English stash with Ctrl+F. ${temple?'Transmute, then Augment. Separate Crystal hits before using Alchemy on misses. Regal and Exalt are optional upgrades for keepers.':automatic?'The search checks tier and build risks. Paste a Waystone to count its modifiers.':page==='finder'?'Higher presets include stricter targets.':'Check each candidate before spending currency.'}</p></div>
 ${page!=='tablets'?objective:'<a href="#finder">Compare all presets →</a>'}</div>`
 const notes=automatic?`<p class="hint finder-notes">${crystalCaveat} English fixture tests only. ${btn('sources','Sources & limits','text')}</p>`:`<p class="hint finder-notes">${crystalFarm(p)&&override&&way?'Custom reward filter. ':''}Suggested thresholds for this farm. “Best” is the strictest screen, with no price or profit guarantee. Tested against English fixtures only. ${btn('sources','Sources & limits','text')}</p>`
 if(page==='finder'){
  const panel=w=>`<section class="panel">${heading(w)}${presets.map((_,i)=>row(finder(p,s,w,i,override),i,(w?'w':'t')+i,i===s.budget)).join('')}
  <div class="filter-foot">${w?risks:crystalFarm(p)?'Keep any additional Crystal roll. Best highlights 9–10%.':'Best requires a second roll. Includes matching corrupted items.'}</div></section>`
  return `<div class="finder">${subtitle}<div class="finder-grid">${panel(false)}${panel(true)}</div>${notes}</div>`
 }
 const eightPanel=way?`<section id="eight-screen" aria-label="Find eight-modifier Waystones">
  ${row(eightSearch(),3,'eight',true)}
  <div class="eight-check">
   <label>Count modifiers in copied Waystones<textarea id="eight-text" maxlength="120000" placeholder="Paste one or more complete English items, each starting with Item Class.">${esc(eightText)}</textarea></label>
   <div class="sale-tools">${btn('eight-sample','Try a mixed batch','text')}${btn('eight-clear','Clear batch','text')}</div>
   <div id="eight-results" aria-live="polite">${eightResults(eightText,p,s,esc)}</div>
  </div>
 </section>`:''
 const rows=pipeline(p,s,way,override)
 const resale=way&&crystalFarm(p)
 const cuts=s.saleCuts??defaultCuts
 const trade='<a href="https://www.pathofexile.com/trade2" target="_blank" rel="noopener noreferrer">Official trade ↗</a>'
 const salePanel=resale?`<section class="sale-panel" id="resale-screen" aria-label="Check for resale">
  <div class="sale-intro"><small>After corruption · T15 and T16</small>
   <h2>${icon('market')}Check for resale</h2>
   <p>Run both searches separately. Move matches to a price-check tab, then use the ordinary maps you can clear for Crystals. Your build exclusions don’t apply here.</p>
   <div class="sale-tools">${btn('sale-sample','Try a resale example','text')}${trade}</div>
   <details class="sale-settings" ><summary>Adjust minimum rolls</summary>
    <div class="sale-grid">${resaleStats.map((stat,i)=>pick('sale'+i,stat.name,stat.options.map(v=>v+'%'),stat.options.indexOf(cuts[i]))).join('')}</div>
    <div class="sale-tools"><span>Mixed rolls use 20 percentage points less for both stats.</span>${btn('sale-reset','Reset','text')}</div>
   </details>
  </div>
  ${saleSearches(cuts).map((q,i)=>row(q,i+4,'sale'+i,true)).join('')}
  <div class="filter-foot">Suggested cutoffs only. Compare similar listings before selling. Lower rolls can still have value.</div>
 </section>`:''
 const input=inputs[+way]
 const check=input.trim()?inspectBatch(input,p,s,way,override):null
 const target=finder(p,s,way,s.budget,override)
 return `<div class="finder">${subtitle}<div class="finder-grid batch">
  <section class="panel"><div class="head"><h2>${way?art('way'):tabletImage(p.base)}Batch searches</h2><small>${presets[s.budget]}</small></div>
   ${rows.map((q,i)=>(i===3?eightPanel+salePanel:'')+row(q,i+(way&&i>=3?(resale?3:1):0),'b'+i,false)).join('')}</section>
  <aside class="panel batch-check"><div class="head"><h2>${icon('paste')}Check one ${way?'Waystone':'Tablet'}</h2>${btn('batch-clear','Clear','text')}</div>
   <div class="body">${resale?'<button class="sale-jump text" type="button" data-act="jump-resale">Check for resale after corruption ↓</button>':''}<small>Keep target</small><p class="keep-goal">${temple?'Keep every 5–10% additional Crystal roll. Save currency on 5–7%. Consider upgrading 8% or higher if you have the Atlas passives.':esc(target.note)}</p>
   <form id="batch-check"><label>Copied item text<textarea name="batch" id="batch-text" maxlength="12000" required placeholder="Hover over your item in game, press Ctrl+C and paste here.">${esc(input)}</textarea></label>
   <div class="batch-actions"><button class="gold">Check item</button><button type="button" data-act="batch-sample" class="text">Load example</button></div></form>
   <div aria-live="polite" id="item-result">${check?`<div class="batch-result ${check[0]==='Check for resale'?'sell-first':''}"><small>${esc(check[2]||'Review')}</small><h3>${esc(check[0])}</h3><p>${esc(check[1])}</p>${check[0]==='Check for resale'?trade:''}</div>`:''}</div>
   <p class="hint">Searches cannot count open slots. Paste after each roll. Discard searches only flag items for review. Check other uses before selling or deleting anything.</p>
   ${way?risks:`<div class="filter-foot">${2+Number(s.divine)+Number(s.exceptional)} maximum modifiers before corruption · ${btn('atlas','Atlas setup','text')}</div>`}
   </div></aside></div>${notes}</div>`
}
