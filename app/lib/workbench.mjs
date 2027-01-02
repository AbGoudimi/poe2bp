import {defaultCuts,resaleStats,validCuts} from './resale.mjs'
import {finderPages,finderTabs,renderFinder,eightResults} from './finder-view.mjs'
import {presets,goal} from './finder.mjs'
import {plans,bases,builds,levels,loadout,refill,crystalFarm,crystalTargets,crystalCaveat} from './strategy.mjs'
import {mods,byId,parse,sample,crystalExample,crystalSteps,search,stages,target,grade,totals,exchange,batchCost,exclusive} from './engine.mjs'
import {references} from './sources.mjs'
import {battleIds,linkTo,navigation,directory} from './catalog.mjs'

const paths={
 craft:'M3 21l12-12M9 5l4-3 8 8-3 4zM6 14l4 4M16 16l5 5M3 3l5 2-3 3z',
 guide:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15',
 ledger:'M3 3v18h18M7 15l5-6 4 3 5-7M16 5h5v5',
 market:'M3 9l2-6h14l2 6q-3 5-6 0-3 5-6 0-3 5-6 0M5 12v9h14v-9M10 21v-6h4v6',
 copy:'M8 8h12v13H8zM4 16H3V3h12v2',
 paste:'M8 5H4v16h16V5h-4M9 3h6v4H9zM8 12h8M8 16h5',
 book:'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',
 star:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
 list:'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1',
 gear:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
 photo:'M2 4h20v16H2zM2 16l6-6 7 7 3-3 4 4M16 9h.1',
 cross:'M6 6l12 12M18 6 6 18',
 search:'M17 17l5 5M18 10A8 8 0 1 1 2 10a8 8 0 0 1 16 0',
 check:'M4 13l5 5L21 6',
 shield:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 12l3 3 5-6'
}
const icon=k=>`<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const esc=v=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))
const btn=(a,t,cl='quiet')=>`<button class="${cl}" data-act="${a}">${t}</button>`
const pick=(key,title,items,val)=>`<label>${title}<select data-field="${key}">${items.map((v,i)=>`<option value="${i}" ${val===i?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`
const toggle=(key,values,v)=>`<div class="switch">${values.map((label,i)=>btn(key+i,label,i===v?'on':'')).join('')}</div>`
const tier=t=>t==='Budget'?'<small>Budget</small>':`<span class="tier t${t[0]}">${t}</span>`
const art=(type)=>`<i aria-hidden="true" class="art ${type}"></i>`
const head=(i,title,r='')=>`<div class="head"><h2>${icon(i)}${title}</h2>${r}</div>`
const num=n=>n==null?'—':Number(n.toFixed(2)).toLocaleString('en-US')
const metric=(label,value)=>`<div class="metric"><small>${label}</small><strong>${value}</strong></div>`
const pageNames={...finderPages,tools:'Endgame tools',craft:'Crafting workbench',guide:'Strategy guide',ledger:'Profit tracker',market:'Market prices'}
const defaults={saleCuts:defaultCuts,plan:0,budget:1,resale:false,build:'General',avoid:[],slots:3,city:false,divine:false,exceptional:false,records:[],league:'Conquerors of Wraeclast',prices:null}
const isNum=x=>Number.isFinite(x)&&x>=0&&x<=1e12
function validated(d){
 if(!d||!Number.isInteger(d.plan)||!plans[d.plan]||!Number.isInteger(d.budget)||!levels[d.budget]||!Object.hasOwn(builds,d.build)||![1,2,3].includes(d.slots)||!Array.isArray(d.avoid)||!d.avoid.every(x=>byId[x]?.way)||!['resale','city','divine','exceptional'].every(x=>typeof d[x]==='boolean')||typeof d.build!=='string'||typeof d.league!=='string'||!Array.isArray(d.records))throw Error('Invalid Atlas Forge backup.')
 for(const r of d.records)if(!Number.isInteger(r.plan)||!plans[r.plan]||typeof r.league!=='string'||!['baseCost','currencyCost','sales','minutes','wins','losses','qty'].every(k=>isNum(r[k]))||!['date','currency','item','note'].every(k=>typeof r[k]==='string'))throw Error('Invalid session.')
 if(d.prices&&(!isNum(d.prices.end)||!Object.values(d.prices.rates).every(isNum)))throw Error('Invalid exchange rates.')
 if(d.saleCuts!==undefined&&!validCuts(d.saleCuts))throw Error('Invalid resale thresholds.')
 return {...Object.fromEntries(Object.keys(defaults).map(k=>[k,d[k]])),saleCuts:d.saleCuts??[...defaultCuts]}
}
export function mount(root,url){
 const tabletImage=base=>`<img class="mechanic-icon" src="${url}tablets/${base}.png" width="32" height="32" alt="">`
 function mechanic(selected){
  return `<div class="mechanic">
   <span id="mechanic-label">Mechanic</span>
   <button type="button" role="combobox" id="mechanic-toggle" aria-labelledby="mechanic-label" aria-expanded="false" aria-controls="mechanic-menu" data-act="toggle-mechanic">
    ${tabletImage(selected)}<span>${selected}</span><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
   </button>
   <div id="mechanic-menu" role="listbox" aria-labelledby="mechanic-label" hidden>
    ${bases.map((name,i)=>`<div role="option" id="mechanic-${i}" data-act="mechanic-${i}" aria-selected="${selected===name}">${tabletImage(name)}${name}${selected===name?icon('check'):''}</div>`).join('')}
   </div>
  </div>`
 }
 let override=0,eightText=''
 const inputs=['','']
 let highlighted=0
 function setMenu(open,index=bases.indexOf(plan().base)){
  const trigger=$('mechanic-toggle'),menu=$('mechanic-menu')
  if(!trigger||!menu)return
  menu.hidden=!open
  trigger.setAttribute('aria-expanded',String(open))
  trigger.removeAttribute('aria-activedescendant')
  if(!open)return
  highlighted=(index+bases.length)%bases.length
  const active=$('mechanic-'+highlighted)
  for(const option of menu.children)option.classList.toggle('highlight',option===active)
  trigger.setAttribute('aria-activedescendant',active.id)
  const rect=trigger.getBoundingClientRect()
  const below=innerHeight-rect.bottom-12,above=rect.top-12
  const up=below<350&&above>below
  menu.classList.toggle('up',up)
  menu.style.maxHeight=Math.max(96,Math.min(360,up?above:below))+'px'
  active.scrollIntoView({block:'nearest'})
 }
 const $=k=>root.querySelector('#'+k), modal=$('modal')
 const key='atlas-forge/v1/'+location.pathname.replace(/index\.html$/,'')
 let s=structuredClone(defaults),page='craft',raw='',way=false,stage=1,crystalStage=0,group='All',timer,controller=new AbortController()
 const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:controller.signal})
 const notify=t=>{const toast=$('toast');(modal.open?modal:root).append(toast);toast.textContent=t;clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',3500)}
 let writable=true
 try{const saved=localStorage.getItem(key);if(saved)s=validated(JSON.parse(saved))}
 catch{writable=false;$('warning').textContent='Local storage unavailable or backup unreadable. Export this session before leaving.'}
 function save(){try{if(writable)localStorage.setItem(key,JSON.stringify(s))}catch{$('warning').textContent='Save failed. Export a backup before leaving.'}}
 const plan=()=>plans[s.plan]
 const example=()=>way&&crystalFarm(plan())?crystalExample(s.budget):sample(plan(),way)
 const evaluate=()=>parse(raw||example(),plan(),s)
 function show(title,body){
  if($('toast'))root.append($('toast'))
  modal.innerHTML=`<div class="head"><h2>${title}</h2>${btn('close',icon('cross')+'<span class="sr">Close</span>','text')}</div><div class="body">${body}</div>`
  if(!modal.open)modal.showModal()
 }
 const check=(key,title,checked)=>`<label class="check"><input type="checkbox" name="${key}" ${checked?'checked':''}>${title}</label>`
 function draw(){
  const p=plan(), choices=plans.filter(x=>x.base===p.base)
  $('title').textContent=pageNames[page]
  root.dataset.page=page
  $('nav').innerHTML=navigation(page)
  if(page==='tools'){
   $('modes').innerHTML=`<label class="hub-search">${icon('search')}<input id="find-tool" type="search" aria-label="Find a tool" autocomplete="off" placeholder="Find a tool, item or task…"></label>`
   $('controls').innerHTML=''
   $('view').innerHTML=directory(url)
   return
  }
  const finding=Object.hasOwn(finderPages,page)
  $('modes').innerHTML=finding?finderTabs(page):['craft','guide'].includes(page)?[btn('mode0',icon('shield')+'Personal farming',!s.resale?'on':''),btn('mode1',icon('ledger')+'Profit & resale',s.resale?'on':'')].join(''):btn('backup',icon('copy')+'Backup & restore')
  $('controls').innerHTML=finding||['craft','guide'].includes(page)?`<section class="bar">${mechanic(p.base)}${pick('plan','Strategy',choices.map(x=>x.name),choices.indexOf(p))}${pick('budget',finding?'Preset':'Investment',finding?presets:levels,s.budget)}${pick('build','Build profile',Object.keys(builds),Object.keys(builds).indexOf(s.build))}${btn('atlas',icon('gear')+'Atlas setup','quiet atlas')}</section>`:''
  $('view').innerHTML=finding?renderFinder({page,p,s,override,inputs,eightText,esc,btn,icon,pick,art,tabletImage}):({craft,guide,ledger,market})[page]()
 }
 function craft(){
  const p=plan(),e=evaluate(),list=e.matched,ok=!e.bad.length&&!e.danger
  const steps=!way&&crystalFarm(p)?[...crystalSteps(s),{...search(p,s.budget,false,3),title:'Selling',note:'Compare paired rolls matching this preset before selling.'}]:null
  const query=steps?steps[crystalStage]:search(p,s.budget,way,stage,s)
  return `<div class="grid">
   <section class="panel item">${head('paste','Item evaluator',toggle('type',['Tablet','Waystone'],+way))}
   <div class="body">
    <div class="tooltip">
     <div class="itemname">${art(way?'way':'tab')}<div><small>${esc(e.rarity||'Unverified')} · ${!raw?'Example':'Imported'}</small><h3>${way?'Waystone · T'+(e.tier||'?'):esc(e.base||'Unknown')+' Tablet'}</h3></div></div>
     <div class="etched"></div>
     <div class="statlines">${list.map(m=>`<p>${esc(m.line)}</p>`).join('')||'No matching explicit modifiers'}</div>
     <div class="etched"></div>
     <div class="spread"><span>${e.pre} prefix · ${e.suf} suffix</span><span>${e.readOnly?list.length+' modifiers · Corrupted':list.length+' / '+e.cap+' modifiers'}</span></div>
    </div>
    <div class="actions">${btn('paste',icon('paste')+'Paste item <kbd>Ctrl V</kbd>','gold')}${btn('photo',icon('photo')+'Screenshot')}</div>
    <div class="spread hint">${btn('inspect','View item text','text')}${raw?btn('reset','Restore example','text'):'English item text'}</div>
   </div></section>
   <section class="panel analysis">${head('star','Modifier analysis',btn('ranks','Tier list ↗','text'))}
    <div class="body"><div class="spread hint"><small>Strategy fit</small><small>Roll range</small></div>
    ${[...list].sort((a,b)=>['S+','S','A','B','C','D'].indexOf(a.rank)-['S+','S','A','B','C','D'].indexOf(b.rank)).map(m=>{
     const pct=m.n==null?100:Math.min(100,Math.max(0,100*(m.n-m.min)/(m.max-m.min||1)))
     return `<div class="affix">${tier(m.rank)}<div>${esc(m.line)}<div class="hint">${m.kind} · ${m.way?m.bonus.filter(x=>!x.includes('#')).slice(0,1).join(''):m.id===p.first?'Primary target':m.id===p.second?'Secondary target':m.id===p.prefix?'Preferred support':'Other modifier'}</div></div><div class="range">${m.n==null?'Fixed':m.min+' – '+m.max}<div><i style="width:${pct}%"></i></div></div></div>`
    }).join('')}
    <div class="next ${ok?'':'danger'}">${art('coin')}<div><small>Suggested next step</small><h3>${e.action}</h3><p>${esc(e.why)}</p></div></div>
    <div class="spread hint"><span>${way?'Check map tier before rolling':(e.cap-2)+' / 2 rare passives selected'}</span>${e.sale?'<a href="#waystones">Review resale filters →</a>':s.resale?'<a href="#market">Check prices →</a>':'<a href="#guide">View strategy →</a>'}</div>
    </div></section></div>
    <section class="panel regex">${head('search','Stash regex',steps?pick('crystal-stage','Step',steps.map(r=>r.title),crystalStage):toggle('stage',stages,stage))}
    <div class="body">${query.ok?`<div class="copyline"><code id="query">${esc(query.query)}</code>${btn('copy',icon('copy')+'Copy regex','gold')}</div>`:query.blocked||'Search failed its fixture checks. Copy disabled.'}
    <div class="spread hint"><a href="#finder">Tablet Finder →</a><a href="#${way?'waystones':'tablets'}">Batch crafting &amp; corruption →</a></div>
    <div class="hint">${query.note||(['Find normal bases','Find magic items with the priority roll','Find rare items with the priority roll','Find priority rolls for comparison'][stage]+'. Verify open slots and restrictions in game.')} ${!query.note&&stage===3&&way?'Includes Chilled Ground as a secondary rarity roll. ':''}${query.query.length}/250 characters.</div></div></section>`
 }

 function guide(){
  const p=plan(),w=byId[p.way],slots=loadout(p,s)
  return `<div class="grid"><section class="panel">${head('guide',p.name)}<div class="body">
   <small>${s.resale?'Resale screening':'Suggested farming plan'} · ${levels[s.budget]}</small><p>${s.resale?'Check price differences between the primary roll alone and a paired support roll. Use actual sales in the tracker. ':''}${p.why}</p><p class="hint">${crystalFarm(p)?'Transmute and Augment first. Keep every additional Crystal roll. Alchemy is for misses only. <a href="#tablets">Craft Tablets →</a>':['Keep magic pairs and skip extra rolls.','Regal strong pairs if the rare upgrade is unlocked.','Check both rare passives and price the next roll before adding modifiers.'][s.budget]}</p>
   <h3>${slots.length} Tablet${slots.length===1?'':'s'} to try</h3>
   ${refill(p)?'<p>For a fast refill, stack Temple Tablets. Aim for 9–10% on each. A 5% roll still helps. In a four-slot City map you can also try three Temple plus one Irradiated with Hilda for a mixed run.</p>':''}
   ${slots.map(({base,stat,extra},i)=>`<div class="entry"><img alt="" width="55" height="55" src="${url}tablets/${base}.png"><div><b>${i+1}. ${base} Tablet</b><p>${target(byId[stat],s.budget)}</p>${byId[extra].kind!==byId[stat].kind?`<p>Optional support · ${target(byId[extra],s.budget)}</p>`:''}</div></div>`).join('')}
   <p>${s.city?'City option selected. Weigh the 25% reduced effect on explicit Tablet modifiers against the extra slot.':'Use Atlas setup to enter the slots shown by your Map Device.'}</p>
   <div class="entry">${art('way')}<div><b>Waystone target</b>${crystalFarm(p)?`<p>${tier(crystalTargets[s.budget].rank)} ${crystalTargets[s.budget].label}</p><p>${crystalCaveat}</p><a href="#waystones">Check a Waystone →</a>`:`${s.avoid.includes(p.way)?'<p class="risk">You marked this roll unsafe. Skip this setup.</p>':''}<p>${target(w,0)}</p><p>${w.bonus[0]} · prefer the lowest available hazard roll in your tier.</p>`}</div></div>
   <p class="hint">These are trials. Verify stackability, area and league eligibility in game. Target roll bands use the minimum, midpoint or maximum by budget. No optimal threshold is established.</p>
   </div></section>
   <section class="panel">${head('star','Atlas priorities',btn('atlas','Edit setup','text'))}<div class="body">
   <small>Priority order · check paths in game</small>
   ${p.tree.map((v,i)=>`<div class="entry">${tier(String(i+1))}<b>${v}</b></div>`).join('')}
   <p>For rare crafting, check Divine Power after the Precursor Fortress Pinnacle Boss and Environment of the Exceptional after the Burning Monolith. Both list level 75+ areas.</p>
   <h3>Atlas Master</h3><p>${refill(p)?'Jado · Partial Translations (T3) gives 0–40% increased explicit Tablet effect at random. For a mixed run, Hilda’s Ancient Inscriptions lists 8% per distinct type.':slots.length>2&&s.budget===2?'Hilda · Ancient Inscriptions (T3) grants 8% increased Tablet explicit effect per distinct Tablet type. Choose it for a mixed setup.':'Doryani · Stitch the Flesh (T1) adds a revival up to six. Favor it if deaths interrupt progression.'}</p>
   <h3>Character rarity</h3><p>No verified breakpoint for this farm. Keep defenses and clear time stable, then compare runs with one change to character rarity.</p>
   <h3>Build risks · ${s.build}</h3>${[...new Set([...builds[s.build],...s.avoid])].map(id=>`<p class="risk">${byId[id].t}</p>`).join('')}
   <div class="actions">${btn('ranks','Modifier tiers','gold')}${btn('sources','Evidence')}</div>
   </div></section></div>`
 }
 function ledger(){
  const records=s.records.filter(r=>r.league===s.league)
  const shown=records.filter(r=>group==='All'||plans[r.plan].base===group)
  const t=totals(shown)
  return `<section class="panel">${head('ledger','Sessions · '+esc(s.league),btn('new','+ Log session','gold'))}
   <div class="body"><div class="metrics">${metric('Spent',num(t.spent)+' ex')}${metric('Sales',num(t.revenue)+' ex')}${metric('Net profit',num(t.profit)+' ex')}${metric('ROI',num(t.roi)+'%')}${metric('Profit / hour',num(t.hour)+' ex')}</div>
    <div class="spread">${pick('group','Filter by mechanic',['All',...bases],['All',...bases].indexOf(group))}${btn('league','Change league','text')}</div>
    ${shown.length?`<div class="scroll"><table><thead><tr><th>Date / Session</th><th>Success / Fail</th><th>Cost</th><th>Sales</th><th>Net</th><th></th></tr></thead><tbody>${shown.map(r=>`<tr><td>${esc(r.date)} · ${r.qty} × ${esc(r.item)}<div class="hint">${plans[r.plan].name} · ${esc(r.currency)} · ${esc(r.note)}</div></td><td>${r.wins} / ${r.losses}</td><td>${num(r.baseCost+r.currencyCost)}</td><td>${num(r.sales)}</td><td>${num(totals([r]).profit)}</td><td>${btn('edit'+s.records.indexOf(r),'Edit')}</td></tr>`).join('')}</tbody></table></div>
    <h3>Historical returns</h3>${[...new Set(shown.map(r=>r.item+' · '+plans[r.plan].name))].map(label=>{
     const a=shown.filter(r=>r.item+' · '+plans[r.plan].name===label),h=totals(a)
     return `<div class="entry">${esc(label)} · ${a.length} sessions · ${num(h.profit)} ex · ${num(h.roi)}% ROI · ${num(h.hour)} ex/h</div>`
    }).join('')}`:'<p>No sessions here yet. Log a batch with its costs, time and completed sales.</p>'}
    <p class="hint">Values in Exalted Orbs. Unsold stock contributes no revenue. Edit a session as sales settle. Browser data needs a backup before clearing site storage.</p></div></section>`
 }
 const digest=()=> 'https://web.poecdn.com/api/currency-exchange/poe2/'+(Math.floor(Date.now()/3600000)-1)*3600
 const field=(key,label,val='',type='number',required=true)=>`<label>${label}<input type="${type}" name="${key}" value="${esc(val)}" ${required?'required':''} ${type==='number'?'min="0" max="1000000000000" step="any"':'maxlength="160"'}></label>`
 const outbound=(href,name)=>`<a target="_blank" rel="noopener noreferrer" href="${esc(href)}">${esc(name)} ↗</a>`
 function market(){
  const d=s.prices?.league===s.league?s.prices:null
  const e=evaluate()
  return `<div class="grid"><section class="panel">${head('market','Currency exchange',btn('league','Change league','text'))}<div class="body">
    <small>${esc(s.league)}</small>
    <p>Hourly volume ratios in Exalted Orbs from GGG. Prices reflect completed trades, with at least one hour of granularity.</p>
    <div class="actions">${btn('refresh','Refresh rates','gold')}${btn('import','Import JSON')}</div>
    <p>${outbound(digest(),'Download latest completed hour')}</p><div id="priceStatus" role="status"></div>
    ${d?`<p>Hour ending ${new Date(d.end*1000).toUTCString()} ${Date.now()-d.end*1000>7200000?'· Stale':''}</p><div class="ratebox">${Object.entries(d.rates).sort().map(([k,v])=>`<div class="spread"><span>${esc(({CurrencyUpgradeToRare:'Orb of Alchemy',CurrencyUpgradeMagicToRare:'Regal Orb',CurrencyModValues:'Divine Orb'})[k]||k)}</span><b>${Number(v.toPrecision(5))} ex</b></div>`).join('')}</div>`:'<p>No exchange rates loaded. If access is blocked, download and import the official digest.</p>'}
    </div></section>
    <section class="panel">${head('search','Resale estimate')}<div class="body">
    <small>${raw?'Current input':'Example'} · ${e.way?'Waystone':esc(e.base)+' Tablet'}</small>
    ${e.matched.map(m=>`<p>${esc(m.line)}</p>`).join('')}
    <p>${outbound('https://www.pathofexile.com/trade2','Official trade')} · ${outbound('https://poe.ninja/poe2/economy','Economy overview')}</p>
    <p class="hint">Compare exact rolls and uses manually. No verified listing feed for custom affixes. Asking prices are estimates.</p>
    <form id="estimate" class="form">${field('base','Cost per base · ex')}${field('cost','Craft spend per attempt · ex')}${field('price','Comparable price · ex')}${field('chance','Expected sellable share · %')}<button class="gold">Estimate return</button></form>
    <p id="result"></p>
    </div></section></div>`
 }
 const currencies=[['Alchemy','CurrencyUpgradeToRare'],['Regal','CurrencyUpgradeMagicToRare'],['Exalted',null]]
 function calculator(){
  const price=s.prices?.league===s.league?s.prices:null
  return `<details class="wide"><summary>Calculate currency spend</summary>
   <p>Optional helper. Enter the quantity and cost per orb in ex. ${price?'Imported rates through '+new Date(price.end*1000).toUTCString()+'. Check them before use.':'Use actual costs or load a snapshot in Market.'}</p>
   <div class="form">${currencies.map(([name,k],i)=>field('units'+i,name+' used',0,'number',false)+field('rate'+i,'ex per '+name,k?(price?.rates[k]??''):1,'number',false)).join('')}</div>
   <button class="quiet" type="button" data-act="calculate">Apply to session</button></details>`
 }
 function session(i){
  const r=s.records[i]||{plan:s.plan,item:way?'Waystone':plan().base+' Tablet',date:new Date().toLocaleDateString('sv-SE')}
  show('Crafting session',`<form id="record" data-index="${i}" class="form">
   ${field('date','Session date',r.date,'date')}<label>Strategy<select name="plan">${plans.map(p=>`<option value="${p.id}" ${p.id===r.plan?'selected':''}>${p.base} · ${p.name}</option>`).join('')}</select></label>
   ${field('item','Base type',r.item,'text')}${field('qty','Bases acquired',r.qty??1)}
   ${field('baseCost','Total acquisition · ex',r.baseCost)}${field('currency','Currency used (names × counts)',r.currency,'text')}
   ${calculator()}${field('currencyCost','Total crafting spend · ex',r.currencyCost)}${field('minutes','Session minutes',r.minutes)}
   ${field('wins','Successful crafts',r.wins)}${field('losses','Failed crafts',r.losses)}
   ${field('sales','Actual sales · ex',r.sales??0)}${field('note','Sale details / notes',r.note,'text',false)}
   <button class="gold">Save session</button>${i>=0?'<button type="button" class="quiet" data-act="delete'+i+'">Delete session</button>':''}</form>`)
 }
 function setup(){
  show('Atlas setup',`<form id="setup"><h3>Rare Tablet crafting</h3>
   ${check('divine','Divine Power · Precursor Fortress Pinnacle Boss',s.divine)}
   ${check('exceptional','Environment of the Exceptional · Burning Monolith',s.exceptional)}
   <p>Each allocated passive adds one maximum modifier. Leave unchecked unless unlocked. Both list level 75+ areas.</p>
   <label>Base Tablet slots shown by your Map Device<select name="slots">${[1,2,3].map(n=>`<option ${n===s.slots?'selected':''}>${n}</option>`).join('')}</select></label>
   ${check('city','Eligible City map with History of the Precursors extra Tablet selected',s.city)}
   <p>Requires Burning Monolith and level 75+ area. Extra slot reduces explicit Tablet effect by 25%. Original rolls remain visible.</p>
   <details><summary>Additional Waystone risks</summary>${mods.filter(m=>m.way).map(m=>check(m.id,m.t,s.avoid.includes(m.id))).join('')}</details>
   <button class="gold">Apply setup</button></form>`)
 }


 function paste(photo=false){
  show('Evaluate item',`<form id="input"><p>Copy one item in the English client. Verify the text before evaluating.</p>
   ${photo?'<input type="file" id="image" accept="image/*"><img id="preview" alt="" hidden><p id="ocr">Local text recognition requires browser TextDetector support. Otherwise use the preview to transcribe the item.</p>':''}
   <textarea aria-label="Item text" name="text" rows="12" maxlength="12000" required placeholder="Paste item text here…">${photo?'':esc(raw)}</textarea>
   <button class="gold">Evaluate item</button></form>`)
  if(!photo)modal.querySelector('textarea').focus()
 }
 function accept(t){
  raw=t.trim().slice(0,12000)
  way=/Waystone \(Tier |Item Class: Waystones/i.test(raw)
  const base=bases.find(b=>raw.includes(b+' Tablet')||raw.includes(b+' Precursor Tablet'))
  if(base&&base!==plan().base){override=0;s.plan=plans.find(x=>x.base===base).id;notify('Changed to '+plan().name+' for this base.')}
  if(modal.open)modal.close()
  save()
  if(page!=='craft')location.hash='craft'
  else draw()
 }
 function rates(data){
  s.prices=exchange(data,s.league)
  save();draw();notify('Imported completed trades.')
 }
 async function act(a){
  if(!a)return
  if(a==='toggle-mechanic'){
   $('mechanic-toggle').focus()
   return setMenu($('mechanic-menu').hidden)
  }
  if(a.startsWith('mechanic-')){
   const base=bases[Number(a.slice(9))]
   if(base!==plan().base)override=0
   if(base!==plan().base)s.plan=plans.find(p=>p.base===base).id
   save();draw();$('mechanic-toggle')?.focus({preventScroll:true});return
  }
  if(/^mode|^type|^stage/.test(a)){
   if(a.startsWith('mode'))s.resale=a==='mode1'
   if(a.startsWith('type')){raw='';way=a==='type1'}
   if(a.startsWith('stage'))stage=+a.slice(-1)
   save();draw();return
  }
  if(a==='close')return modal.close()
  if(a==='atlas')return setup()
  if(a==='photo')return paste(true)
  if(a==='paste'){
   try{const t=await navigator.clipboard.readText();if(t.trim())return accept(t)}catch{}
   return paste()
  }
  if(a==='inspect'){paste();modal.querySelector('textarea').value=raw||example();return}
  if(a==='reset'){raw='';draw();return}
  if(a==='eight-sample'||a==='eight-clear'){
   eightText=a==='eight-clear'?'':[crystalExample(1),crystalExample(2)].join('\n\n')
   draw();return
  }
  if(a==='jump-resale'){$('resale-screen')?.scrollIntoView({block:'start'});return}
  if(a==='sale-reset'){s.saleCuts=[...defaultCuts];save();draw();const box=root.querySelector('.sale-settings');if(box)box.open=true;return}
  if(a==='sale-sample'){
   inputs[1]=crystalExample(2).replace('Waystone Tier: 16','Waystone Tier: 16\nItem Rarity: +82%\nMonster Effectiveness: +35%')
   draw();notify('Example loaded · synthetic item');return
  }
  if(a==='batch-clear'||a==='batch-sample'){
   const stone=page==='waystones'
   const [label,,cuts]=goal(plan(),override)
   inputs[+stone]=a==='batch-clear'?'':stone&&crystalFarm(plan())&&!override?crystalExample(s.budget):sample(plan(),stone)+(stone?'\n'+label+': +'+cuts[s.budget]+'%':'')
   draw();if(a==='batch-sample')notify('Example loaded · synthetic item');return
  }
  if(a==='copy'||a.startsWith('filter-copy-')){
   const q=$(a==='copy'?'query':'filter-'+a.slice(12))
   try{await navigator.clipboard.writeText(q.textContent);notify('Regex copied')}
   catch{const detail=q.closest("details");if(detail)detail.open=true;const sel=getSelection();sel.selectAllChildren(q);notify('Selected. Press Ctrl+C to copy.')}
   return
  }
  if(a==='ranks'){
   const p=plan(),ranks=['S+','S','A','B','C','D']
   show('Modifier tiers',`<p>${p.name} · S+ is the primary target, S the secondary target, A preferred support, B general value, C situational and D a build risk. Below-target rolls lose one priority level. These are editorial rankings.</p>
   <p>Tablet targets reflect ${levels[s.budget].toLowerCase()} investment. ${crystalFarm(p)?'Waystone grades apply to the whole item. Individual rolls are neutral (C) unless flagged for your build (D).':'Waystones show indexed bands across tiers. Confirm availability in game.'}</p>
   ${crystalFarm(p)?crystalTargets.slice().reverse().map(x=>`<div class="entry">${tier(x.rank)} ${x.label}</div>`).join(''):''}
   ${[false,true].map(w=>`<h3>${w?'Waystones':p.base+' Tablet candidates'}</h3>${ranks.map(rank=>mods.filter(m=>m.way===w&&(!exclusive(m)||exclusive(m)===p.base)&&grade(m.id,p,s)===rank).map(m=>`<div class="entry">${tier(rank)}<div>${esc(target(m,s.budget))}<div class="hint">${m.kind} · ${m.bands.length?m.bands.map(r=>r.join('–')).join(' / '):'Fixed'}</div></div></div>`).join('')).join('')}`).join('')}`)
   return
  }
  if(a==='calculate'){
   const form=$('record'),v=Object.fromEntries(new FormData(form))
   const lines=currencies.map(([name],i)=>({name,units:+v['units'+i],rate:+v['rate'+i]}))
   try{
    form.elements.currencyCost.value=batchCost(lines)
    form.elements.currency.value=lines.filter(x=>x.units).map(x=>x.name+' × '+x.units+' @ '+x.rate).join(', ')||'None'
    form.querySelector('details').open=false
   }catch(err){notify(err.message)}
   return
  }
  if(a==='new'||a.startsWith('edit'))return session(a==='new'?-1:+a.slice(4))
  if(a.startsWith('delete')){
   if(confirm('Delete this session from this browser?')){s.records.splice(+a.slice(6),1);modal.close();save();draw()}return
  }
  if(a==='league')return show('League',`<form id="setleague">${field('league','Exact league name',s.league,'text')}<button class="gold">Switch league</button></form>`)
  if(a==='refresh'){
   const key='atlas-forge-attempt'
   try{
    if(Date.now()-Number(localStorage.getItem(key))<60000)throw Error('Wait one minute or import a digest.')
    localStorage.setItem(key,Date.now())
    $('priceStatus').textContent='Requesting the last completed hour…'
    const res=await fetch(digest(),{credentials:'omit',signal:AbortSignal.timeout(9000)})
    if(!res.ok)throw Error('Exchange HTTP '+res.status)
    rates(await res.json())
   }catch(e){if($('priceStatus'))$('priceStatus').textContent='Refresh unavailable. '+e.message+' Try manual import.'}
   return
  }
  if(a==='import')return show('Exchange digest','<p>Choose a downloaded GGG Currency Exchange JSON file. Existing rates change only on a successful import.</p><input id="digest" type="file" accept=".json">')
  if(a==='sources')return show('Sources & limitations',references)
  if(a==='backup')return show('Backup & restore',`<p>History and settings stay in this browser. Export them before clearing site data or switching devices. Pasted text and screenshots are never saved.</p>${btn('export','Export backup','gold')}<p>Restore replaces current settings and all leagues after confirmation.</p><input type="file" accept=".json" id="restore">`)
  if(a==='export'){
   const link=document.createElement('a')
   link.download='AtlasForge-'+new Date().toISOString().slice(0,10)+'.backup.json'
   link.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}))
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
  }
 }
 on(window,'pointerdown',e=>{
  if(!e.target.closest('.mechanic'))setMenu(false)
  else if(e.target.closest('[role="option"]')&&e.pointerType==='mouse')e.preventDefault()
 })
 on(window,'focusin',e=>{if(!e.target.closest('.mechanic'))setMenu(false)})
 on(root,'keydown',e=>{
  if(e.target.id!=='mechanic-toggle')return
  const open=!$('mechanic-menu').hidden
  const i=open?highlighted:bases.indexOf(plan().base)
  if(e.key==='Tab'){setMenu(false);return}
  if(e.key==='Escape'){e.preventDefault();setMenu(false);return}
  if(open&&['Enter',' '].includes(e.key)){e.preventDefault();act('mechanic-'+i);return}
  const step={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:bases.length-1}[e.key]
  const next=step??(e.key.length===1?bases.findIndex(b=>b.toLowerCase().startsWith(e.key.toLowerCase())):-1)
  if(step!==undefined||next>=0){e.preventDefault();setMenu(true,next)}
 })
 on(root,'click',e=>act(e.target.closest('[data-act]')?.dataset.act))
 on(root,'change',async e=>{
  const el=e.target,f=el.dataset.field,i=+el.value
  if(f){
   if(/^sale[0-3]$/.test(f)){
    const index=Number(f.slice(-1)),value=resaleStats[index].options[i]
    if(value===undefined)return
    s.saleCuts[index]=value
    save();draw()
    const box=root.querySelector('.sale-settings')
    if(box)box.open=true
    root.querySelector('[data-field="'+f+'"]')?.focus?.({preventScroll:true})
    return
   }
   if(f==='crystal-stage')crystalStage=i
   if(f==='reward')override=i
   if(f==='plan')override=0
   if(f==='plan')s.plan=plans.filter(p=>p.base===plan().base)[i].id
   if(f==='budget')s.budget=i
   if(f==='build')s.build=Object.keys(builds)[i]
   if(f==='group')group=['All',...bases][i]
   save();draw();return
  }
  const file=el.files?.[0]
  if(!file)return
  try{
   if(file.size>25000000)throw Error('File too large (25 MB limit).')
   if(el.id==='image'){
    const img=$('preview');img.hidden=false
    img.src=URL.createObjectURL(file)
    try{
     await img.decode()
     if('TextDetector' in window){
      const lines=await new window.TextDetector().detect(img)
      modal.querySelector('textarea').value=lines.map(l=>l.rawValue).join('\n')
      $('ocr').textContent='Check every line and number before evaluating.'
     }
    }finally{URL.revokeObjectURL(img.src)}
    return
   }
   const data=JSON.parse(await file.text())
   if(el.id==='digest')rates(data)
   if(el.id==='restore'){
    const next=validated(data)
    if(!confirm('Replace all local Atlas Forge data with this backup?'))return
    s=next;writable=true;save();draw()
   }
   modal.close()
  }catch(err){notify(err.message);el.value=''}
 })
 on(root,'submit',e=>{
  e.preventDefault()
  const form=e.target,v=Object.fromEntries(new FormData(form))
  if(form.id==='batch-check'){inputs[+(page==='waystones')]=String(v.batch).slice(0,12000);draw();return}
  if(form.id==='input')return accept(v.text)
  if(form.id==='setup'){
   s.divine=!!v.divine;s.exceptional=!!v.exceptional;s.city=!!v.city;s.slots=+v.slots
   s.avoid=mods.filter(m=>m.way&&v[m.id]).map(m=>m.id)
  }
  if(form.id==='setleague'){if(!v.league.trim())return;s.league=v.league.trim();group='All'}
  if(form.id==='estimate'){
   if(+v.chance>100)return notify('Sellable share must be 0–100%.')
   const spend=+v.base + +v.cost,net=+v.price*v.chance/100-spend
   $('result').textContent='Expected net per attempt ≈ '+num(net)+' ex · '+(spend?num(net/spend*100)+'% ROI':'ROI unavailable')+'. Assumes other crafts return zero.'
   return
  }
  if(form.id==='record'){
   for(const k of ['plan','wins','losses','qty','baseCost','currencyCost','minutes','sales'])v[k]=Number(v[k])
   if(![v.qty,v.wins,v.losses].every(Number.isInteger)||!v.qty||v.wins+v.losses>v.qty)return notify('Check whole base and outcome counts.')
   for(const k of Object.keys(v))if(/^(units|rate)\d+$/.test(k))delete v[k]
   v.league=s.league
   const i=+form.dataset.index
   if(i>=0)s.records[i]=v
   else s.records.unshift(v)
   group='All'
  }
  modal.close();save();draw()
 })
 on(window,'paste',e=>{if(page==='craft'&&!modal.open&&!/INPUT|TEXTAREA/.test(e.target.tagName)){
  const t=e.clipboardData.getData('text/plain')
  if(t){e.preventDefault();accept(t)}
 }})
 on(root,'input',e=>{
  if(e.target.id==='eight-text'){
   eightText=e.target.value
   $('eight-results').innerHTML=eightResults(eightText,plan(),s,esc)
  }
  if(e.target.id==='batch-text'){inputs[+(page==='waystones')]=e.target.value;$('item-result').innerHTML=''}
  if(e.target.id==='find-tool')$('view').innerHTML=directory(url,e.target.value)
 })
 const route=()=>{
  const id=location.hash.slice(1)
  if(id==='temple'||battleIds.includes(id)){location.replace(linkTo(id));return}
  page=Object.hasOwn(pageNames,id)?id:'tools'
  draw()
 }
 on(window,'hashchange',route)
 root.style.setProperty('--hero','url("'+url+'temple.png")')
 root.style.setProperty('--items','url("'+url+'items.png")')
 $('book').innerHTML=icon('book')+'Sources'
 route()
 return ()=>{clearTimeout(timer);controller.abort()}
}

