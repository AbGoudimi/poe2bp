import {price,budget,upgrades,mission,siegeCapacity} from './economy.mjs'
import {types,version,snapshot,record,trends,csv,clean,restore} from './journal.mjs'
import {tactics} from './tactics.mjs'
import {manualEdit,changed} from './manual.mjs'
import {SIEGE_SLOT,SOLO_SLOT,weakestLane,survivalLoad} from './strategy.mjs'
import {counters,uniqueReserves} from './matchups.mjs'
import {run,cancel} from './work.mjs'
import {evaluate,powerFitTarget,total,targetFor,approach,rankGap} from './planner.mjs'
import {identity,rankOf,ranks,mergeReadings,suggestRank,patchData,card,usable} from './rules.mjs'
import {applyLosses,permanent} from './roster.mjs'
import {temple} from './temple.mjs'
const $=s=>document.querySelector(s)
const icons={
  temple:'M2 21h20M3 18h18L19 12h-3V8h-1V3H9v5H8v4H5zM8 8h8M8 12h8M10 18l1-6h2l1 6',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  army:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M17 4a4 4 0 0 1 0 7M22 21v-2q0-4-5-5',
  book:'M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14',
  upload:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  edit:'m15 5 4 4M4 16l-1 5 5-1L21 7l-4-4Z',
  swords:'M3 3l5 1 12 14-2 2L4 8ZM14 20l6-6m-1 5 3 3M14 8l2-4 5-1-1 5-4 3M4 14l6 6m-5-1-3 3m7-9-5 5 2 2 5-5',
  shield:'M12 2Q8 5 3 5v6q1 7 9 11 8-4 9-11V5q-5 0-9-3ZM12 6v12M6 9h12',
  power:'m13 2-10 12h8l-1 8 11-13h-9z',
  check:'m4 12 5 5L20 6',close:'M5 5l14 14M19 5 5 19',
  info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 8v.1',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
  plus:'M4 12h16M12 4v16',arrow:'m6 9 6 6 6-6',bow:'M3 4q17 0 17 17L3 4ZM3 21 20 4M15 4h5v5',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>n==null?'—':n.toLocaleString('en-US')
// Keep a narrow hold visibly below the 100% warning threshold.
const pressureText=n=>n>.99&&n<1?(n>=.999?'>99.9':Math.ceil(n*1000)/10)+'%':Math.ceil(n*100)+'%'
const btn=(action,label,k,cls='')=>`<button class="${cls}" data-action="${action}" ${!label?'aria-label="'+(action==='cancel'?'Close':'Remove entry')+'"':''}>${k?icon(k):''}${label}</button>`
const select=(name,items,value)=>`<select aria-label="${name}" name="${name}">${items.map(([k,v])=>`<option value="${k}" ${k==value?'selected':''}>${v}</option>`).join('')}</select>`
const num=(name,v,min=0,placeholder='')=>`<input aria-label="${name}" name="${name}" type="number" min="${min}" max="9999999" value="${v??''}" placeholder="${placeholder}">`
const link=(url,t)=>`<a target="_blank" rel="noopener" href="${url}">${t} ↗</a>`
const pos=i=>(i<4?'II':'I')+' · '+(i%4+1)
const modal=$('#modal')
let db,units,ref,example,state,draft,mode,page,rank=0,choice=9,output,query='',notice='',timer
let ownedOnly=false,enemyChoice=null,enemyQuery='',enemyFilter='all'
const key='poe2bp-profiles-v2'
let profiles=[],active=0,demo=false
function tell(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,4400)}
async function pixels(source){
  const bmp=await createImageBitmap(typeof source==='string'?await (await fetch(source)).blob():source)
  const canvas=document.createElement('canvas')
  const [left,top,right,bottom,zoom]=['left','top','right','bottom','zoom'].map(k=>+$('#crop'+k)?.value||0)
  const w=bmp.width-left-right,h=bmp.height-top-bottom,scale=(zoom||100)/100
  if(w<=0||h<=0||scale<=0||w*h*scale*scale>25000000){bmp.close();throw Error('Check crop and scale. Use a smaller panel.')}
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(bmp,left,top,w,h,0,0,canvas.width,canvas.height);bmp.close()
  return {canvas,pic:ctx.getImageData(0,0,canvas.width,canvas.height)}
}
function crop(source,{x,y,s=1},full=false) {
  const c=document.createElement('canvas')
  c.width=122;c.height=full?104:75
  c.getContext('2d').drawImage(source.canvas,x-61*s,y-87*s,c.width*s,c.height*s,0,0,c.width,c.height)
  return c.toDataURL(full?'image/jpeg':'image/png',.89)
}
function cropSettings(){
  return '<details><summary>Crop and scale before importing</summary><div class="options">'+['left','top','right','bottom','zoom'].map(k=>'<label>'+(k==='zoom'?'Scale %':k+' px')+'<input type="number" min="0" id="crop'+k+'" value="'+(k==='zoom'?100:0)+'"></label>').join('')+'</div></details>'
}
function clearBattle(){
  return {...state,pins:[],board:Array.from({length:8},()=>({id:null,count:0})),name:'New battle',required:null,enemyPower:null,review:false,siege:false}
}
function sample(){
  return {...structuredClone(example),reserves:[],name:'Enslavement Quarry',prefs:{},strategy:'safe',limit:null,split:false,reverse:false,verified:false}
}
function save(){
  if(demo)return true
  const reserves=state.reserves.map(c=>({...card(c),cap:c.cap,keep:c.keep,excluded:c.excluded}))
  try{
    profiles[active]=clean({...state,reserves})
    localStorage.setItem(key,JSON.stringify({version,profiles,active}))
    return true
  }catch{tell('Storage unavailable. Changes will last until you reload.');return false}
}
function task(kind,army){
  const {reserves,board,required,enemyPower,pins,flank,limit,split,siege,reverse,extraPower,strategy,targetMode,targetValue,minStack,ceiling,surplus}=state
  return run(kind==='plan'?'plan':'dialog',{kind,units,army,state:clean({reserves,board,required,enemyPower,pins,flank,limit,split,siege,reverse,extraPower,strategy,targetMode,targetValue,minStack,ceiling,surplus})})
}
let generation=0
function compute(){
  state.strategy??='safe'
  state.extraPower??=0
  state.siege??=false
  for(const u of Object.values(units))u.preference.row=state.prefs[u.id]||db.troops[u.id].preference.row
  const id=++generation
  output={pending:true,error:'Calculating formation…'}
  rank=0
  task('plan').then(result=>{
    if(generation!==id)return
    output=result
    if(result.preview)result.results.splice(1,0,result.preview)
    if(page==='profiles'){
      for(const b of document.querySelectorAll('[data-action=keepPlan],[data-action=share]'))b.disabled=!result.results?.length
      if($('#planStatus'))$('#planStatus').textContent=result.error||'Ready to save'
    }
    if(page==='economy'){
      const summary=$('#capacity')
      if(summary)summary.innerHTML=capacitySummary()
    }
    if(page==='formation'){
      const focus=document.activeElement?.dataset.action
      const slider=document.activeElement?.id==='extraPower'
      render()
      if(focus)document.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true})
      if(slider)$('#extraPower')?.focus({preventScroll:true})
    }
  }).catch(e=>{if(id===generation){output={error:e.message};render()}})
}
function render(){
  page=location.hash.slice(1)||'formation'
  $('#nav').innerHTML=[['formation','Formation','grid'],['codex','Troop codex','book'],['enemies','Enemy forces','swords'],['economy','Castle','map'],['temple','Temple','temple'],['journal','Journal','book'],['profiles','Profiles','army']].map(([p,t,k])=>
    `<a href="#${p}" class="${page===p?'active':''}">${icon(k)}${t}</a>`).join('')
  if(page==='temple'){
    $('#main').innerHTML='<div id="temple"></div>'
    temple.mount($('#temple'),{esc,fmt,icon,tell})
    return
  }
  temple.leave()
  $('#main').innerHTML=(demo?'<div class="practice">Practice roster · changes stay in this demo. '+btn('demo','Return to profile')+'</div>':'')+(page==='economy'?economyPage():page==='profiles'?profilePage():page==='journal'?journalPage():page==='enemies'?enemyCodex():page==='codex'?codex():formation())+
    `<footer>Path of Exile 2 · v${db.version}<span>Runs in your browser · ${db.date}</span>${btn('patch','Patch notes',null,'plain')}${btn('reset','Restore sample',null,'plain')}</footer>`
}
function portrait(id,count=null){
  const u=units[id],ranged=u.tags.includes('Ranged')
  const type=ranged?'Ranged':'Melee'
  const family=u.tags.find(t=>['Human','Beast','Undead'].includes(t))||u.tags.find(t=>t==='Lightweight')
  const chip=`<span class="type-chip ${ranged?'ranged':'melee'}">${icon(ranged?'bow':'swords')}<small class="${family==='Lightweight'?'longTag':''}">${family?family+' · ':''}</small>${type}</span>`
  return `<span class="thumb" title="${u.tags.join(' · ')}"><img class="portrait" src="${ref.portraits[id].src}" alt="">
  ${count===null?chip:`<span class="artMeta">${chip}<strong>${fmt(count)}</strong></span>`}</span>`
}
function hero(title,actions){
  return `<section class="hero"><div><div class="league"><i></i>Conquerors of Wraeclast</div><h1>${esc(title)}</h1></div><div class="actions">${actions}</div></section>`
}
function fitSlider(){
  const percent=Number(state.extraPower)
  return `<div class="fitSlider" style="--fill:${percent}%">
    <label for="extraPower">Extra Power <strong id="fitPercent" aria-hidden="true">+${percent}%</strong></label>
    <span class="fitGoal">Target ${icon('power')}<output for="extraPower" id="fitTarget">${fmt(powerFitTarget(state.required,percent))}</output></span>
    <div class="fitTrack">
      <input id="extraPower" type="range" min="0" max="100" step="1" value="${percent}" aria-valuetext="${percent}% above Required Power">
      <div class="fitScale" aria-hidden="true">${[0,25,50,75,100].map(n=>`<span>${n}%</span>`).join('')}</div>
    </div>
  </div>`
}
function targetOptions(){
  return `<details class="wrapCard"><summary>Power Fit settings · ${fmt(targetFor(state))} target</summary>
    <form id="targets" class="options">
    <label>Target ${select('targetMode',[['entry','Required + slider'],['absolute','Absolute Power'],['enemy','% of Enemy Power']],state.targetMode||'entry')}</label>
    <label>Power or % ${num('targetValue',state.targetValue??100,1)}</label>
    <label>Min. stack ${num('minStack',state.minStack||1,1)}</label>
    <label>Ceiling ${num('ceiling',state.ceiling,1,'None')}</label>
    <label>Try up to +${num('surplus',state.surplus||0)}</label>
    <button class="primary">Apply Power Fit</button></form>
    <small>Entry always requires ${fmt(state.required)}. The first plan stays closest to the target. If a lane needs help, Power Fit can preview reinforcements up to 10% above target. Set “Try up to” to compare alternatives within your own surplus. The ceiling applies to every option.</small></details>`
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='targets')return
  e.preventDefault()
  const f=new FormData(e.target)
  for(const k of ['minStack','targetValue','surplus','ceiling'])state[k]=f.get(k)?+f.get(k):null
  state.surplus??=0;state.minStack??=1
  state.targetMode=f.get('targetMode');state.strategy='fit'
  save();compute();render()
})
function strategyControls(result){
  const aggressive=state.strategy==='aggressive',fit=state.strategy==='fit'
  const toggle=(value,title,k)=>`<button data-action="strategy-${value}" aria-pressed="${state.strategy===value}">${icon(k)}${title}</button>`
  const blurb=state.strategy==='flank'?'Concentrate '+state.flank+'. Cover the open lanes yourself.':state.strategy==='preserve'?'Minimizes estimated opening pressure across occupied lanes.':aggressive?'Prioritizes counters and damage. Accepts risky trades.':'Protects the weakest lane first. Matchups break ties.'
  return `<div class="tactics">
    <div class="approach" role="group" aria-label="Formation strategy">
      ${toggle('safe','Safe','shield')}${toggle('aggressive','Aggressive','swords')}${toggle('fit','Power Fit','power')}${toggle('preserve','Preserve','shield')}${toggle('flank','Flank','swords')}
    </div>
    <div class="tradeSummary">
      ${fit?(!state.targetMode||state.targetMode==='entry'?fitSlider():'Custom Power target'):`<span>${blurb}</span>`}
      ${result?`<div class="tradeStats" aria-live="polite"><b>${result.countered} of ${state.board.filter(c=>c?.id).length} matchups countered · ${result.effective} supported by stack strength</b>
      ${fit?`<span class="gain">${result.power===state.required?'Exact Power match':'+'+fmt(result.power-state.required)+' Power over required'}</span><small>Closest Power first, then weakest lane.</small>`:''}
      <span class="${result.risks?'warn':'gain'}">${result.risks} ${result.risks===1?'unfavorable matchup':'unfavorable matchups'}</span>
      ${aggressive&&result.risks>output.minRisks?`<small>Minimum possible · ${output.minRisks}</small>`:''}</div>`:''}
    </div>
    <button role="switch" aria-checked="${state.siege}" class="siegeSwitch" data-action="siege"><span><b>Siege required</b><small>${state.siege?'II · 3 occupied':'Reserves II · 3'}</small></span><i></i></button>
  </div>`
}
function soloReport(r){
  if(!r?.solo)return ''
  const {loss,first,firstTarget,holds}=r.solo
  const stack=r.army[SOLO_SLOT]
  const name=units[stack.id].name+' × '+fmt(stack.count)
  const margin=holds?'Projected to hold alone':output.soloWarning
  const estimate=Number.isFinite(loss)?
    'Estimated life needed to clear the lane · '+pressureText(loss)+' of this stack':
    'This stack cannot damage one of the opposing groups.'
  const pace=Number.isFinite(first)?' · '+firstTarget+' first in ~'+Math.max(.01,first).toFixed(2)+' attack cycles':''
  return `<aside class="soloReport ${holds?'':'danger'}" role="${holds?'status':'alert'}">
    <b>Solo · I · 3 &nbsp; ${esc(name)}</b> <strong>${esc(margin)}</strong>
    <div>${estimate}${esc(pace)}</div>
    <small>Equal attack rates, full stacks, no allied support. See How scoring works for assumptions.</small></aside>`
}
function weakestLabel(r){
  const lane=weakestLane(r.lanes)
  if(!lane)return 'No contested lanes'
  const peak=survivalLoad(lane)
  const text=lane.uncovered?'open':!Number.isFinite(peak)?'cannot clear':
    pressureText(peak)+(peak>lane.load?' opening hit':' pressure')
  return 'Lane '+(lane.col+1)+' · '+text
}
function rankLabel(r){
  if(state.strategy==='fit')return fmt(r.power)+' Power · '+weakestLabel(r)
  if(state.strategy==='safe')return weakestLabel(r)
  return r.score.toFixed(1)+' pts · '+r.risks+' at risk'
}
function formation(){
  const r=output.results?.[rank]
  const enemy=state.board
  const actual=total(enemy,units)
  const mismatch=state.enemyPower!=null&&state.enemyPower!==actual
  const hasBattle=state.board.some(c=>c.id)||state.required!=null||state.enemyPower!=null||state.siege||state.name!=='New battle'
  const clearBattleButton=hasBattle?btn('clearBattle','Clear battle',null,'plain'):''
  const clearRosterButton=state.reserves.length||state.tracked?btn('clearRoster','Clear saved troops',null,'plain'):''
  return hero(state.name,(state.lossUndo?btn('undoLoss','Undo last losses'):'' )+clearBattleButton+clearRosterButton+btn('import','Import screenshots','upload','primary'))+
  strategyControls(r)+'<div class="command">'+planningBar(r)+`<details class="wrapCard"><summary>Mission notes</summary><p>${mission(state.name,state.siege)}</p></details>`+targetOptions()+'</div>'+advice(r)+`<div class="choiceLine powerLine"><b>Required ${fmt(state.required)}</b> · Enemy ${fmt(state.enemyPower)} · Target ${fmt(output.target??state.required)} · Deployed ${fmt(r?.power)} ${r?.improvement||''}${r?.army.some(c=>c?.rank==='Veteran'&&units[c.id].power%2)?'<span class="warn">Check Veteran rounding in game</span>':''}</div>`+soloReport(r)+`<div class="boards">
    ${panel(enemy,false,state.enemyPower,'Enemy lineup',mismatch?'Calculated '+fmt(actual)+' · check counts':(state.enemyPower==null?'Calculated '+fmt(actual):'Power matches the lineup'))}
    ${panel(r?.army,true,r?.power,'Your deployment',r?'Meets required power':'Check requirements',r?.reasons,r?.slots)}
  </div>
  <div class="strip"><span>${icon('map')} <b>${state.verified?'Mapping confirmed':'Provisional mapping'}</b> · I front, II rear · ${state.reverse?'Reversed columns':'Matching columns'}</span>${btn('enemy','Check mapping',null,'plain')}</div>
  ${state.tracked||r?`<div class="tracking">
    ${state.tracked?`<span>Tracking deployment for <b>${esc(state.tracked.name)}</b></span>${btn('survivors','Update after fight','upload','primary')}${btn('retry','Retry')}${btn('abandon','Abandon')}`:
    `<div class="options"><label>Battle ${select('battleType',types.map(t=>[t,t]),state.lastType||types[0])}</label><label>Tier ${num('tier',state.tier,1,'—')}</label><label>Player ${select('player',['Assisted','Solo army','Party'].map(t=>[t,t]),'Assisted')}</label></div>${btn('track','Track this deployment','check','primary')}`}
  </div>`:''}
  ${r?`<div class="ranking"><div><b>Ranked formations</b><span>${fmt(output.checked)} formations scored</span></div><div class="ranks">${output.results.slice(0,3).map((a,i)=>btn('rank-'+i,'#'+(i+1)+' &nbsp; '+rankLabel(a),null,i===rank?'selected':'')).join('')}</div>${btn('model','How scoring works','info','plain')}</div>`:''}`
}
function panel(cards,friendly,power,title,msg,reasons,matchups){
  const count=cards?.reduce((s,c)=>s+(c?.count||0),0)??0
  const n=cards?.filter(c=>c?.id).length??0
  const hasTroops=state.reserves.some(c=>c.count>0)
  return `<section class="panel ${friendly?'friendly':'enemy'}">
    <div class="heading"><div class="crest">${icon(friendly?'shield':'swords')}</div>
    <div><h2>${title}</h2><div class="small">${n} groups · ${fmt(count)} troops</div></div>
    <div class="metric"><strong>${icon('power')}${fmt(power)}</strong>${friendly?'Total':'Enemy'} Power</div></div>
    ${cards?`<div class="board"><div></div>${[1,2,3,4].map(c=>'<div class="col">'+c+'</div>').join('')}
      ${cards.map((c,i)=>`${i%4===0?'<div class="row">'+((i<4)===friendly?'I':'II')+'</div>':''}${slot(c,i,friendly,reasons?.[i],matchups?.[i])}`).join('')}
    </div>`:`<div class="fail">${icon('info')}<h2>${output.pending?'Planning…':hasTroops?'No valid formation':'Add troops to your roster'}</h2><p>${esc(hasTroops?output.error:'Import screenshots or enter counts below. '+(output.error||''))}</p></div>`}
    <div class="end"><span class="${msg.startsWith('Calculated')?'warn':''}">${friendly?
      `<b>Required Power</b> ${fmt(state.required)} ${cards?'<em>'+icon('check')+'Met</em>':''}`:
      (msg.startsWith('Calculated')?icon('info'):icon('check'))+msg}</span>
    ${btn(friendly?'reserves':'enemy',friendly?'Edit troop roster':'Edit lineup','edit','plain')}</div>
  </section>`
}
function slot(c,i,friendly,reason,matchup){
  if(friendly&&state.siege&&i===SIEGE_SLOT)return `<div class="slot reserved" aria-label="Siege occupies row II, column 3">
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 4v8l3 3v12h7v-6a3 3 0 0 1 6 0v6h7V15l3-3V4h-5v4h-6V4h-4v4H8V4ZM5 14h22M3 27h26"/></svg>
    <b>Siege</b><span>II · 3 occupied</span></div>`
  if(!c?.id)return `<button class="slot empty" data-action="${friendly?'reserves':'enemy'}"><i></i>Empty</button>`
  const u=units[c.id]
  const pairs=matchup?.pairs??[]
  const tag=['direct','tactical'].map(kind=>{
    const foes=pairs.filter(p=>p.counter&&p.kind===kind).map(p=>p.enemy)
    if(!foes.length)return ''
    const names=foes.length===2&&foes[0]===foes[1]?foes[0]+' (both rows)':foes.join(' & ')
    return `<span class="counterTag">${kind==='direct'?'Counters':'Tactic vs'} ${esc(names)}</span>`
  }).join('')
  const danger=pairs.filter(p=>p.kind==='trade'||p.kind==='weak')
  const riskNotes=danger.map(p=>p.incoming>1?'Takes ×'+p.incoming+' '+(p.element||'damage')+' if hit':'Deals ×'+(+p.out.toFixed(2))+' damage')
  const risk=danger.length?`<span class="exposed" title="${danger.map(t=>t.enemy).join(' · ')}">${[...new Set(riskNotes)].join(' · ')}</span>`:''
  return `<button ${friendly?'data-slot="'+i+'"':'data-enemy="'+i+'"'} class="slot ${friendly&&state.pins?.[i]?'pinned':''}" data-action="${friendly?'explain-'+i:'foe-'+c.id}" title="${u.name} × ${c.count} · ${esc(reason||u.description)}">
    <div class="art">${portrait(c.id,c.count)}</div>
    <div class="caption"><b class="${u.name.includes('Sharpshooter')?'wide':''}">${c.rank&&c.rank!=='Regular'?'<span class="rankName">'+esc(c.rank)+'</span>':''}${u.name}</b>${friendly?`${state.pins?.[i]?'<span>◆ Pinned</span>':''}${tag}${matchup?.screened?'<span class="warn">Needs front protection</span>':matchup?.fragile?'<span class="warn">Fragile · check lane</span>':''}<span>${reason.replace('Inspired · +50% damage · ','').replace(' · Inspired · +50% damage','')}</span>${risk}`:`<span class="role">Counters ${icon('arrow')}</span>`}</div></button>`
}
const sorted=()=>Object.values(units).sort((a,b)=>a.name.localeCompare(b.name))
function list(){
  return sorted().filter(u=>u.name.toLowerCase().includes(query.toLowerCase())).map(u=>
    `<button class="${u.id===choice?'selected':''}" data-action="unit-${u.id}">${portrait(u.id)}${u.name}${u.conflicts.length?'<span class="warn">!</span>':''}</button>`).join('')||'No matching troop'
}
function codex(){
  const u=units[choice]
  return hero('Troop codex','')+`<div class="codex"><div class="panel inset"><input id="search" placeholder="Find a troop…" aria-label="Search troops" value="${esc(query)}"><div id="list">${list()}</div></div>
  <section class="panel inset profile"><div class="identity">${portrait(choice)}<div><h2>${u.name}</h2><p>${u.faction} · ${u.tags.join(' · ')}</p></div></div>
  <div class="stats">${['power','life','damage'].map(k=>`<div>${k}<strong>${fmt(u[k])}</strong></div>`).join('')}</div>
  <h3>In-game description</h3><p>${u.description}</p>
  <label>Placement preference ${select('preference',[['front','Front · I'],['rear','Rear · II'],['none','No preference']],u.preference.row)}</label>
  <p>Default from the ${link(u.preference.source,'description and tags')} · ${u.preference.basis} Your choice breaks scoring ties.</p>
  <h3>Traits</h3>${u.traits.map(t=>`<p><b>${t.name}</b> · ${t.text} ${!t.effect?'<span class="warn">Unscored</span>':''}</p>`).join('')||'<p>None listed</p>'}
  <p>Resistances · ${u.resistances.join(', ')||'None listed'}<br>Vulnerabilities · ${u.vulnerabilities.join(', ')||'None listed'}<br>Stack limit · ${u.stackLimit??'Unknown'}</p>
  ${u.conflicts.length?`<div class="warning"><b>Source differences · check in game</b><p>${u.conflicts.join('<br>')}</p>Using reviewed PoE2DB stats.</div>`:''}
  <h3>Sources · PoE 2 ${db.version} · ${db.date}</h3><p>Regular base values. Veterans gain 50% Power and Elites gain 100%. Verify fractional rounding in game. Life and Damage use regular estimates from PoE2DB. Cross-checked with PoE2DB and TH.GL.</p>
  <div class="actions">${db.sources.map((s,i)=>link(s,['Vaal Tools','PoE2DB','TH.GL'][i])).join('')}${link(u.guide,'TH.GL troop')}</div></section></div>`
}

function fields(enemy){
  const cards=enemy?draft.board:draft.reserves
  const items=sorted().map(u=>[u.id,u.name])
  if(enemy)items.unshift([0,'Empty'])
  return `<div class="editor">${cards.map((c,i)=>{
    const warning=c.review||c.readings?(c.issue||'Review match'):''
    return `<div class="entry ${warning?'flag':''}">
      ${enemy?select('slot-'+i,cards.map((_,j)=>[j,pos(j)]),i):''}
      ${c.scan?'<img class="scan" tabindex="0" src="'+c.scan+'" alt="Original screenshot card">':portrait(c.id)}
      <div>${select('id-'+(enemy?'board':'reserves')+'-'+i,items,c.id||0)}${warning?'<small class="warn">'+esc(warning)+'</small>':''}
        ${c.alternatives&&warning?'<small>Also check '+c.alternatives.map(id=>units[id].name).join(', ')+'</small>':''}</div>
      ${c.id?select('rank-'+(enemy?'board':'reserves')+'-'+i,ranks.map(k=>[k,k]),rankOf(c)).replace('<select','<select class="rankPick"'):''}
      ${c.readings?'<div class="choices">Choose count '+c.readings.map((x,j)=>btn('reading-'+i+'-'+j,(x.scan?'<img src="'+x.scan+'" alt="Crop"> ':'')+(j?'Incoming ':'Current ')+fmt(x.count))).join('')+btn('separate-'+i,'Keep as separate rank')+'</div>':''}
      ${num('count-'+(enemy?'board':'reserves')+'-'+i,c.count)}${enemy?'':btn('delete-'+i,'','close','plain remove')}
    </div>`
  }).join('')}</div>`
}
function editor(enemy){
  const mismatch=draft.enemyPower!=null&&draft.enemyPower!==total(draft.board,units)
  return (enemy?`<div class="fields"><label>Battle name<input name="name" maxlength="60" value="${esc(draft.name)}"></label>
    <label>Required Power${num('required',draft.required)}</label><label>Enemy Power${num('enemyPower',draft.enemyPower)}</label></div>
    <label class="siegeReview"><input type="checkbox" name="siege" ${draft.siege?'checked':''}> Siege required · reserve friendly II · 3</label>
    <div class="options"><label><input name="reverse" type="checkbox" ${draft.reverse?'checked':''}>Reverse enemy columns</label>
    <label><input type="checkbox" name="verified" ${draft.verified?'checked':''}>I confirmed the mapping</label></div>
    <small>Friendly I is front. Enemy II is rear. Siege II · 3 is an assumption. Check your tray.</small>
    <p>Change a position to swap cards. Row II is on top. Check each crop against the selected troop.</p>
    ${draft.review?'<p class="warning">Check the Power readings and siege setting.</p>':''}
    <p id="mismatch" class="warn">${mismatch?'Lineup totals '+fmt(total(draft.board,units))+' Power. Check the reading.':''}</p>`:
    `<p>Enter your total owned troops. Check ranks and resolve differing totals. Partial imports preserve your other troops. Your roster carries over to the next battle.</p>
    <div class="actions">${btn('browse','Add screenshots','plus')}${btn('add','Add troop','plus')}${btn('clear','Clear draft',null,'plain')}</div>`)+fields(enemy)
}
const rosterStamp=rows=>JSON.stringify(rows.map(c=>[identity(c),c.count]).sort())
function reviewWarning(){
  return (mode!=='reserves'&&(draft.review||draft.enemyPower!=null&&draft.enemyPower!==total(draft.board,units)||draft.board.some(c=>c.review)))||
    draft.reserves.some(c=>c.review||c.readings)
}
function lossPreview(){
  const result=applyLosses(draft.reserves,draft.tracked.army,draft.survivors)
  return result.error||fmt(result.lost)+' permanent losses · '+fmt(draft.survivors.reduce((n,r)=>n+r.count,0))+' battlefield survivors'
}
function survivorsEditor(){
  const tools=cropSettings()+`<div class="actions">${btn('browse',draft.survivors?'Choose another screenshot':'Choose army screenshot','upload','primary')}
    ${draft.survivors?'':btn('manualSurvivors','Enter counts manually','edit','plain')}
    ${btn('discard','Discard tracking',null,'plain')}</div>`
  const frozen='<p><b>'+esc(draft.tracked.name)+'</b> · Frozen deployment</p>'+draft.tracked.army.map((c,i)=>c?'<small>'+pos(i^4)+' '+rankOf(c)+' '+units[c.id].name+' × '+fmt(c.count)+'</small>':'').filter(Boolean).join(' / ')+(draft.tracked.stamp&&draft.tracked.stamp!==rosterStamp(draft.reserves)?'<p class="warn">Roster changed since tracking. Check for previous deductions.</p>':'')
  if(!draft.survivors)return frozen+`<p>Paste, drop, or choose the full army tray after the fight. Include rows I and II and their labels on the right.</p>${tools}`
  return frozen+`<p>Permanent losses default to zero for Undying and the entire stack for Martyr. Override if your tray already accounts for this.</p><p>Check the survivors against the tracked deployment. Enter 0 for a stack that was wiped out.</p>${tools}
    <div class="editor">${draft.tracked.army.map((stack,i)=>{
      const row=draft.survivors[i]
      const position=(i<4?'I':'II')+' · '+(i%4+1)
      return `<div class="entry survivorEntry ${row.issue?'flag':''}">
        ${row.scan?`<img class="scan" tabindex="0" src="${row.scan}" alt="Army screenshot, ${position}">`:(stack?portrait(stack.id):'')}
        <div><b>${position} · ${stack?rankOf(stack)+' '+esc(units[stack.id].name):'No troop deployed'}</b>
          ${stack?`<small>${fmt(stack.count)} deployed</small>`:''}
          ${row.issue?`<small class="warn">${esc(row.issue)}</small>`:''}</div>
        <label>Survived <input name="survivor-${i}" type="number" min="0" max="${stack?.count??0}" value="${row.count??''}" aria-label="Survivors in ${position}"></label>
        ${stack?`<label>Permanent ${num('debit-'+i,row.debit,0,row.count==null?'Auto':permanent(stack,{count:row.count}))}</label>`:''}
      </div>`
    }).join('')}</div><p id="debits" role="status">${lossPreview()}</p>
    <div class="options"><label>Supplies spent ${num('supplies',0)}</label><label>Other Gold ${num('reward',0)}</label>
    <label><input name="owner" type="checkbox"> Map owner</label><label>Owner cache Gold ${num('cache',0)}</label></div>
    ${select('outcome',[['Win','Victory'],['Loss','Defeat']],'Win')}<label><input type="checkbox" name="approveLoss"> I checked wipes, ranks and roster changes</label>`
}
const timingNote=`Ranged troops fire immediately. Melee troops need an estimated ${approach} attack cycles to engage, plus ${rankGap} for each rear rank crossed. A living front stack protects ranged troops behind it. Travel times are estimates.`
function model(){
  return `<h3>Entry and siege</h3><p>Only Required Power gates entry. Each troop contributes its count × Power. Siege locks friendly row II, column 3. Its Power is unknown, so the planner checks the requirement using the seven troop slots alone.</p>
  <h3>Solo defender · I · 3</h3><p>When siege leaves a stack alone against enemies, Safe and Aggressive require a projected hold if one fits. Safe then balances survival across all lanes. Aggressive favors the fastest first kill among stacks that can hold. Power Fit requires a hold if one fits at the closest qualifying Power. If none can hold, the planner warns you and ranks fallback options.</p>
  <p>The defender faces each enemy until it falls. Incoming damage starts when each enemy can attack. A hold requires surviving both the strongest volley and the full exchange. This estimate keeps starting enemy buffs and assumes equal attack rates after contact. It excludes allied support, isolation bonuses and unquantified healing.</p>
  <h3>Enemy Forces counters</h3><p>All strategies favor covering occupied enemy columns. Each friendly group is checked against both enemies in its column, even if a front group could screen it. A risky trade or a disadvantage marks that friendly group at risk once. Each enemy group counts once toward counter coverage, even if two allies counter it.</p>
  <p><b>Safe</b> covers as many enemy lanes as possible, then compares the weakest lane first. Ties move to the next weakest lane. Each lane uses the higher of its estimated pressure and the fraction of Life any exposed stack could lose in one opening volley. At 100% or more, plan to help that lane. If all lanes tie, Safe prefers fewer unfavorable matchups and exposed groups before weighing counters. A large stack can protect a lane better than a small counter.</p>
  <p><b>Aggressive</b> prioritizes direct counters, then total counter coverage, then the combat score with twice the weight on offense. Fewer risks break score ties. It can select risky trades even when Safe could avoid them.</p>
  <p><b>Power Fit</b> targets Required Power plus the Extra Power percentage, rounded up. At +100% the target is double the requirement. The first plan uses the closest attainable Power at or above target. At that total it follows Safe’s lane coverage and survival priorities, shifting troops between stacks while preserving Power. It can leave slots empty.</p>
  <p>If all lanes can be brought below 100%, you may see an optional preview costing up to 10% above target. A positive custom surplus replaces that allowance and also tests options near its midpoint and limit. The ceiling always applies. Previews must improve lane safety and clear the enemy in the attrition simulation without increasing estimated troop losses. Those estimates exclude player actions and permanent loss rules.</p>
  <p>Counter coverage includes tactical options when positioning allows them. Shield breaking needs opposite front groups and a friendly ranged group behind the breaker. Close and distant dazes count against the enemy front and rear respectively. A counter in one matchup can be vulnerable to the other group in that column.</p>
  <p>Safe and Aggressive start with a minimum-risk assignment and rotations of high-power and high-damage stacks. Power Fit tries different group counts at the closest total. All strategies swap and replace groups. The combat search is approximate. Scores are only comparable within one mode. Ranking priorities can place a lower raw score first.</p>
  <h3>Stack strength</h3><p>Opening pressure estimates incoming damage during a lane clear at full strength. A stack is flagged fragile when its lane needs at least 100% Life, it could fall to one direct return hit if exposed, or it contributes under 5% of lane damage. This is a heuristic. Preserve minimizes summed lane pressure capped at 20 per lane.</p>
  <h3>Attack timing and protection</h3><p>${timingNote} Both armies use the same rules. Ranged attacks can land before melee contact. Shield breaking begins on contact. A rear-targeting trait can still reach rear melee troops.</p>
  <p>Opening pressure assumes full-strength friendly stacks. Each defeated enemy stops attacking. Safe and Power Fit also simulate casualties. Among plans that cover and hold every lane within the same budget, they favor a simulated clear over a wipeout.</p>
  <p>Each contested lane scores log(1 + 1 / clear time) + log(1 + exposed Life / peak incoming damage). Empty lanes get no points. Scores compare formations and do not predict win probability.</p>
  <h3>Effects</h3><p>Named traits apply once. Descriptions never add a multiplier. Verified elemental, tag, hit, ranged block, physical reduction apply on both sides. Vampiric applies only to friendly troops. Untyped attacks count as physical unless marked unholy. Shield breaking assumes opposing front cards touch. A unit in front means the ally directly ahead. Siphoning affects the opposing column. Identical buffs apply once.</p>
  <p>${link(db.glossary.Adjacent,'Adjacent')} means direct horizontal or vertical neighbours. ${link(db.glossary.Aligned,'Aligned')} includes the entire row and column. ${link(db.glossary.Inspired,'Inspired')} grants 50% more damage once per recipient.</p>
  <p>${link(db.glossary.Endurance,'Endurance')} adds 50% life. ${link(db.glossary.Invigorated,'Invigorated')} doubles damage. ${link(db.glossary.Siphoned,'Siphoned')} halves life. If the rear is targeted, incoming pressure is the sum of damage divided by each target’s life.</p>
  <p>At equal scores rounded to a tenth, preferred rows, adjacent healing, melee empowerment and plausible daze targets break ties. Higher Power breaks remaining ties. No numerical bonus for corpses, regeneration, leech, or unverified interactions. Review source differences in the troop codex.</p>`
}
function open(next,keep=false){
  if(!keep){
    cancel('ocr');importVersion++
    draft=structuredClone(state);notice=''
    if(next==='survivors'){delete draft.approveLoss;delete draft.survivors}
  }
  mode=next
  const reviewReason=keep?$('#reviewReason')?.value||'':''
  const scroll=keep&&modal.open?modal.querySelector('.body')?.scrollTop:0
  const body=next==='import'?`<div class="drop">${icon('upload')}<h2>Paste or drop screenshots</h2><p>Use Ctrl + V anywhere, or browse for images. Include the full panel at native resolution.</p>${cropSettings()}${btn('browse','Choose screenshots','upload','primary')}</div>
  <p>Import an enemy panel, troop roster screenshots, or both. Your saved roster will be used for new enemy panels.</p>`:
  next==='survivors'?survivorsEditor():
  next==='clearRoster'?`<p>Remove all saved troop counts from this browser?${draft.tracked?' This also discards your tracked deployment.':''}</p>`:
  next==='discard'?'<p>Discard the record of your deployed stacks? Your saved roster will be kept.</p>':
  next==='model'?model():next==='clearBattle'?'<p>Clear the enemy lineup, Power readings, and siege setting?</p>':next==='reset'?'<p>Replace the enemy lineup with the supplied example?</p>':
  (next==='both'?'<h3>Enemy lineup</h3>'+editor(true)+'<h3>Troop roster</h3>'+editor(false):editor(next==='enemy'))
  const title={import:'Import screenshots',enemy:'Review enemy lineup',reserves:'Review troop roster',clearBattle:'Clear battle',clearRoster:'Clear saved troops',
    both:'Review screenshots',model:'How scoring works',reset:'Restore sample',survivors:'Update after fight',discard:'Discard tracking'}[next]
  const saveLabel={clearBattle:'Clear battle',clearRoster:'Clear saved troops',reset:'Restore sample',survivors:'Apply losses',discard:'Discard tracking'}[next]??'Confirm & plan'
  const canSave=!['model','import'].includes(next)&&(next!=='survivors'||draft.survivors)
  modal.innerHTML=`<div class="top"><h2>${title}</h2>${btn('cancel','','close','plain')}</div><div class="body">${body}${['enemy','reserves','both'].includes(mode)?'<div id="reviewPanel" class="wrapCard" '+(reviewWarning()?'':'hidden')+'><label>Explain how you verified flagged ranks, counts and Power <input id="reviewReason" placeholder="Checked against the game tray"></label></div>':''}</div>
  <div class="bottom"><span id="notice" class="warn">${esc(notice)}</span>${btn('cancel',canSave?'Cancel':'Close',null,'plain')}${canSave?btn('save',saveLabel,'check','primary'):''}</div>`
  if($('#reviewReason'))$('#reviewReason').value=reviewReason
  if(!modal.open)modal.showModal()
  modal.querySelector('.body').scrollTop=scroll||0
}
function alertDraft(t){notice=t;if(modal.open)$('#notice').textContent=t;else tell(t)}
function commit(){
  if(mode==='clearBattle'||mode==='reset'){
    state=mode==='clearBattle'?clearBattle():{...state,...sample(),pins:[],reserves:state.reserves}
    finishBattleEdit()
    return
  }
  if(mode==='clearRoster'){
    delete state.lossUndo;delete state.planUndo;delete state.examples;state.pins=[]
    state.reserves=[]
    delete state.tracked
    finishBattleEdit('Saved troops cleared.')
    return
  }
  if(mode==='discard'){
    delete state.tracked
    finishBattleEdit()
    return
  }
  if(mode==='survivors'){
    const result=applyLosses(state.reserves,state.tracked.army,draft.survivors)
    if(result.error)return alertDraft(result.error)
    if((draft.tracked.stamp&&draft.tracked.stamp!==rosterStamp(draft.reserves)||draft.survivors.some((r,i)=>r.issue||draft.tracked.army[i]&&(!r.count||r.debit!=null)))&&!draft.approveLoss)return alertDraft('Confirm flagged survivors, losses and roster changes.')
    if(['reward','cache','supplies'].some(k=>!input(k).checkValidity()))return alertDraft('Check Gold and Supplies amounts.')
    const event=record(state,result.reserves,units,input('outcome').value,draft.survivors)
    Object.assign(event,{reward:numberField('reward')||0,owner:input('owner').checked,cache:input('owner').checked?numberField('cache')||0:0,supplies:numberField('supplies')||0})
    Object.assign(event,budget(event,state,db))
    ;(state.log??=[]).push(event)
    state.lossUndo={reserves:state.reserves,tracked:state.tracked,stamp:rosterStamp(result.reserves)}
    state.reserves=result.reserves;state.pins=[]
    delete state.tracked;delete state.planUndo
    finishBattleEdit(result.lost?`Roster updated · ${fmt(result.lost)} troops lost`:'Roster updated · no troops lost')
    return
  }
  if(draft.reserves.some(c=>c.readings))return alertDraft('Choose one count for each conflict.')
  if(uniqueReserves(draft.reserves).length!==draft.reserves.length)return alertDraft('Combine duplicate entries of the same rank first.')
  if(reviewWarning()&&!$('#reviewReason')?.value.trim())return alertDraft('Review flagged readings and enter your verification note.')
  draft.reviewNote=$('#reviewReason')?.value.trim()
  for(const c of [...draft.board,...draft.reserves])if(c.id&&c.signature){
    draft.examples??={}
    draft.examples[c.id]??={}
    draft.examples[c.id][rankOf(c)]=c.signature
  }
  if(draft.reserves.some(c=>!units[c.id]||!Number.isSafeInteger(c.count)||c.count<0))
    return alertDraft('Enter a valid owned troop count for each roster entry.')
  if(mode!=='reserves'){
    if(draft.enemyPower!==null&&(!Number.isSafeInteger(draft.enemyPower)||draft.enemyPower<0))return alertDraft('Enter a valid Enemy Power or leave it blank.')
    if(draft.board.some(c=>!c.id&&c.count))return alertDraft('Choose a troop for the nonzero count in the empty slot.')
    if(!Number.isSafeInteger(draft.required)||draft.required<0)return alertDraft('Enter Required Power.')
    if(!draft.board.some(c=>c.id)||draft.board.some(c=>c.id&&(!Number.isSafeInteger(c.count)||c.count<=0)))return alertDraft('Enter positive counts for each selected enemy.')
    for(const c of draft.board)c.review=false
    draft.review=false
  }
  for(const c of draft.reserves)c.review=false
  delete draft.planUndo
  state=draft
  finishBattleEdit()
}
function finishBattleEdit(message){
  importVersion++
  draft=null
  enemyChoice=null
  const saved=save()
  compute();modal.close()
  location.hash='formation'
  render()
  if(saved&&message)tell(message)
}
let importVersion=0
async function importImages(files){
  if(page==='temple')return temple.importImages(files)
  if(!files.length)return
  if(!modal.open)open('import')
  alertDraft('Reading screenshots…')
  const version=++importVersion
  const continuing=modal.open&&['reserves','both','enemy'].includes(mode)
  const reviewingReserves=continuing&&mode==='reserves'
  try{
    if(modal.open&&mode==='survivors'){
      if(files.length!==1)throw Error('Choose one post-fight army screenshot.')
      const src=await pixels(files[0])
      if(version!==importVersion||!modal.open)return
      const {cards}=await run('ocr',{kind:'army',pic:src.pic})
      if(version!==importVersion||!modal.open)return
      draft.survivors=cards.map((card,i)=>{
        const stack=draft.tracked.army[i]
        const predicted=suggestRank(card,state.examples)
        const mismatch=card.id&&(card.id!==stack?.id||predicted&&predicted!==rankOf(stack))
        const issue=mismatch?'Check troop against the tracked slot':card.review?'Check the screenshot and count':stack&&units[stack.id].ranks.length?'Check rank against deployment':''
        return {count:mismatch&&!card.review&&stack?null:card.count,issue,scan:crop(src,card,true)}
      })
      notice=''
      open('survivors',true)
      return
    }
    const tmp=structuredClone(continuing?draft:state)
    let hasEnemy=false,hasReserve=false
    const newTroops=[]
    for(const f of files){
      const src=await pixels(f)
      if(version!==importVersion)return
      const {enemy,cards:rows}=await run('ocr',{kind:'read',pic:src.pic})
      if(version!==importVersion)return
      for(const c of rows)c.scan=crop(src,c,true)
      if(enemy){
        if(hasEnemy)throw Error('Import just one enemy panel at a time.')
        Object.assign(tmp,enemy)
        hasEnemy=true
      }else{
        newTroops.push(...rows);hasReserve=true
      }
    }
    for(const c of [...(hasEnemy?tmp.board:[]),...newTroops])if(c.id){
      const suggested=suggestRank(c,state.examples)
      c.rank=suggested||'Regular'
      if(units[c.id].ranks.length||suggested||newTroops.includes(c)){
        c.review=true
        c.issue=[c.issue,suggested?'Check learned rank':'Verify rank'].filter(Boolean).join(' · ')
      }
    }
    if(hasEnemy){tmp.verified=false;tmp.pins=[];tmp.reviewNote=''}
    tmp.reserves=mergeReadings(tmp.reserves,newTroops)
    draft=tmp;notice=''
    const showBoard=hasEnemy||continuing&&mode!=='reserves'
    const showReserves=hasReserve||reviewingReserves||!hasEnemy&&continuing&&mode==='both'
    open(showBoard&&showReserves?'both':showBoard?'enemy':'reserves',true)
  }catch(err){if(version===importVersion)alertDraft('Could not read the panel. '+err.message)}
}
document.addEventListener('paste',e=>{
  if(e.clipboardData.files.length){e.preventDefault();importImages([...e.clipboardData.files])}
})
document.addEventListener('dragover',e=>e.preventDefault())
document.addEventListener('drop',e=>{e.preventDefault();importImages([...e.dataTransfer.files])})
$('#files').onchange=e=>{importImages([...e.target.files]);e.target.value=''}
modal.addEventListener('cancel',()=>{importVersion++;cancel('ocr');cancel('dialog')})
document.addEventListener('input',e=>{
  const t=e.target
  if(t.id==='extraPower'){
    t.closest('.fitSlider').style.setProperty('--fill',t.value+'%')
    $('#fitPercent').textContent='+'+t.value+'%'
    $('#fitTarget').value=fmt(powerFitTarget(state.required,t.valueAsNumber))
    t.setAttribute('aria-valuetext',t.value+'% above Required Power')
    return
  }
  if(t.id==='enemySearch'){enemyQuery=t.value;refreshEnemyList();return}
  if(t.id==='search'){query=t.value;$('#list').innerHTML=list();return}
  if(!modal.contains(t))return
  if(t.name==='name')draft.name=t.value.trim()||'New battle'
  if(t.type==='number'){
    const value=t.value===''?null:Number(t.value)
    if(t.name.startsWith('debit-'))draft.survivors[+t.name.split('-')[1]].debit=value
    else if(t.name.startsWith('survivor-')){
      draft.survivors[+t.name.split('-')[1]].count=value
    }else if(t.name.startsWith('count-')){
      const [_,which,i]=t.name.split('-')
      draft[which][i].count=value
    }else draft[t.name]=value
    if($('#debits')){
      $('#debits').textContent=lossPreview()
      draft.tracked.army.forEach((stack,i)=>{if(stack)$(`[name="debit-${i}"]`).placeholder=draft.survivors[i].count==null?'Auto':permanent(stack,{count:draft.survivors[i].count})})
    }
    if($('#mismatch')){
      const p=total(draft.board,units)
      $('#mismatch').textContent=draft.enemyPower!=null&&p!==draft.enemyPower?'Lineup totals '+fmt(p)+' Power. Check counts and ranks.':''
      $('#reviewPanel').hidden=!reviewWarning()
    }
  }
})
document.addEventListener('change',e=>{
  const t=e.target
  if(t.id==='extraPower'){
    state.extraPower=t.valueAsNumber
    save();compute();render()
    $('#extraPower').focus({preventScroll:true})
    return
  }
  if(t.name==='enemyFilter'){enemyFilter=t.value;refreshEnemyList();return}
  if(t.name==='preference'){state.prefs[choice]=t.value;save();compute();tell('Preference saved · formations recalculated');return}
  if(!modal.contains(t))return
  const [kind,which,index]=t.name.split('-')
  if(kind==='slot'){
    const j=+t.value
    ;[draft.board[which],draft.board[j]]=[draft.board[j],draft.board[which]]
  }else if(kind==='rank'){draft[which][index].rank=t.value
  }else if(kind==='id'){
    const c=draft[which][index]
    c.id=+t.value||null
    c.count=c.id?c.count||1:0
    c.review=false
  }else if(t.type==='checkbox'){draft[t.name]=t.checked;if(t.name==='reverse'){draft.verified=false;$('[name=verified]').checked=false}return}
  else return
  notice=''
  open(mode,true)
})
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]')
  if(!b)return
  const [a,n]=b.dataset.action.split('-')
  if(a==='owned'){ownedOnly=!ownedOnly;render();return}
  if(a==='explain'){explain(+n);return}
  if(a==='unit'&&modal.open)modal.close()
  if(a==='savePrices'){
    const prices={...state.prices}
    for(const [i,c] of state.reserves.entries()){
      const key=db.version+'|'+identity(c)
      const value=$('[name=price'+i+']').value
      if(!value)delete prices[key]
      else if(Number.isSafeInteger(+value)&&+value>=0)prices[key]=+value
      else return tell('Enter a non-negative Gold price.')
    }
    state.prices=prices;state.market=$('[name=market]').value;save();render();tell('Recruitment settings saved.');return
  }
  if(journalAction(a,n)||planningAction(a,n))return
  if(a==='separate'){
    const c=draft.reserves[+n]
    const rank=ranks.find(r=>!draft.reserves.some(x=>x.id===c.id&&rankOf(x)===r))
    if(!rank)return alertDraft('All ranks already have entries.')
    const read=c.readings.pop()
    if(c.readings.length===1)delete c.readings
    draft.reserves.push({...read,id:c.id,rank,review:true,issue:'Verify separate rank'})
    open(mode,true);return
  }
  if(a==='reading'){
    const c=draft.reserves[+n],x=c.readings[+b.dataset.action.split('-')[2]]
    c.count=x.count;c.scan=x.scan;c.signature=x.signature;delete c.readings;c.issue='Verify selected count';open(mode,true);return
  }
  if(a==='undoLoss'){
    if(state.lossUndo.stamp!==rosterStamp(state.reserves)||state.tracked)return tell('Undo unavailable after roster changes or new tracking.')
    state.log?.pop()
    state.reserves=state.lossUndo.reserves;state.tracked=state.lossUndo.tracked;delete state.lossUndo;delete state.planUndo
    finishBattleEdit('Restored roster and deployment.');return
  }
  if(a==='cancel'){notice='';importVersion++;cancel('ocr');cancel('dialog');modal.close()}
  else if(a==='save')commit()
  else if(a==='track'){
    const army=output.results?.[rank]?.army
    if(!army||state.tracked)return
    state.lastType=$('[name=battleType]').value
    const tier=+$('[name=tier]').value||null
    if(tier!==null&&(!Number.isSafeInteger(tier)||tier<1))return tell('Enter a positive integer for the Waystone tier.')
    state.tier=tier
    state.tracked={...snapshot(state,army,db,{type:state.lastType,tier:state.tier,player:$('[name=player]').value}),stamp:rosterStamp(state.reserves)}
    delete state.lossUndo;delete state.planUndo
    save();render()
    document.querySelector('[data-action="survivors"]')?.focus()
  }
  else if(a==='manualSurvivors'){
    importVersion++
    draft.survivors=draft.tracked.army.map(stack=>({count:stack?null:0}))
    open('survivors',true)
  }
  else if(a==='strategy'||a==='siege'){
    if(a==='strategy'){delete state.planUndo;state.strategy=n;state.flank??='left'}
    else state.siege=!state.siege
    save();compute();render()
    document.querySelector('[data-action="'+b.dataset.action+'"]')?.focus({preventScroll:true})
  }
  else if(a==='rank'){rank=+n;render()}
  else if(a==='foe'){
    enemyChoice=+n
    if(page==='enemies'){
      const scroll=$('#enemyList').scrollTop
      render()
      $('#enemyList').scrollTop=scroll
      if(matchMedia('(max-width:850px)').matches)$('#enemyDetails').scrollIntoView({block:'start'})
    }else{
      enemyQuery='';enemyFilter='all';location.hash='enemies'
    }
  }
  else if(a==='unit'){
    const scroll=$('#list')?.scrollTop||0
    choice=+n
    if(page==='codex'){render();$('#list').scrollTop=scroll}
    else{query='';location.hash='codex'}
  }else if(a==='browse')$('#files').click()
  else if(['delete','clear','add'].includes(a)){
    if(a==='delete')draft.reserves.splice(+n,1)
    if(a==='clear')draft.reserves=[]
    if(a==='add'){
      const u=sorted().find(u=>!draft.reserves.some(c=>c.id===u.id))
      draft.reserves.unshift({id:u?.id||1,count:1})
    }
    notice='';open(mode,true)
    if(a==='add')modal.querySelector('.entry:has([name^="id-reserves"])')?.scrollIntoView()
  }else open(a)
})
function boardCount(id){
  return state.board.reduce((sum,c)=>sum+(c?.id===id?c.count:0),0)
}
function enemyList(){
  const q=enemyQuery.toLowerCase().trim()
  const hits=sorted().filter(u=>{
    if(enemyFilter==='board'&&!boardCount(u.id))return false
    if(!['board','all'].includes(enemyFilter)&&u.faction!==enemyFilter&&!u.tags.includes(enemyFilter))return false
    return [u.name,u.faction,...u.tags,...u.traits.map(t=>t.name),...u.ranks].join(' ').toLowerCase().includes(q)
  })
  if(!hits.length)return '<p class="none">No troops match. Try another name or filter.</p>'
  const group=(title,items)=>!items.length?'':`<div class="groupTitle">${title}<span>${items.length}</span></div>`+items.map(u=>{
    const count=boardCount(u.id)
    return `<button class="enemyPick ${u.id===enemyChoice?'selected':''}" aria-pressed="${u.id===enemyChoice}" data-action="foe-${u.id}">
      ${portrait(u.id)}<span>${u.name}<small>${u.faction}</small></span>${count?'<b>×'+fmt(count)+'</b>':''}</button>`
  }).join('')
  return group('On your board',hits.filter(u=>boardCount(u.id)))+group('Other troops',hits.filter(u=>!boardCount(u.id)))
}
function refreshEnemyList(){
  const el=$('#enemyList')
  el.innerHTML=enemyList()
  el.scrollTop=0
}
function counterRow(r){
  const u=units[r.id]
  const factor=(n,incoming)=>`<b class="${n===1?'':(incoming?n<1:n>1)?'gain':'loss'}">×${+n.toFixed(2)}</b>`
  const positives=[...r.benefits,...r.tactics]
  const note=positives.length?positives.join(' · '):r.kind==='neutral'?'No specific advantage':''
  return `<button class="counterRow" data-action="unit-${r.id}" title="Inspect ${u.name}">
    ${portrait(r.id)}
    <span class="versus"><strong>${u.name}</strong>${u.conflicts.length?'<small>Check source</small>':''}
    ${ownedOnly?'<small>'+rankOf(r)+' · '+r.available+' owned · '+r.count+' usable · '+fmt(Math.round(r.strength))+' stack strength</small>':''}
    ${note?'<span>'+note+'</span>':''}${r.risks.length?'<span class="loss">'+r.risks.join(' · ')+'</span>':''}</span>
    ${factor(r.out,false)}${factor(r.incoming,true)}
  </button>`
}
function counterGroup(title,rows,expanded){
  if(!rows.length)return ''
  return `<details ${expanded?'open':''} class="matchGroup"><summary>${title} <small>${rows.length}</small>${icon('arrow')}</summary>
    <div class="counterHead"><span>Troop</span><span>Deal</span><span>Take</span></div>${rows.map(counterRow).join('')}</details>`
}
function enemyCodex(){
  if(!units[enemyChoice])enemyChoice=state.board.find(c=>c?.id)?.id||49
  const u=units[enemyChoice]
  const rows=counters(u.id,ownedOnly?state.reserves:sorted().filter(t=>t.id!==u.id).map(t=>({id:t.id,count:1})),units,ownedOnly?state.limit:null)
  const groups=state.board.flatMap((c,i)=>c?.id===u.id?[pos(i)+' × '+c.count]:[])
  const options=[['all','All troops'],['board','On your board'],...['Melee','Ranged','Human','Beast','Undead','Lightweight','Gargantuan',...new Set(sorted().map(t=>t.faction))].map(t=>[t,t])]
  const good=rows.filter(r=>r.kind==='direct'||r.kind==='tactical')
  const trades=rows.filter(r=>r.kind==='trade')
  const neutral=rows.filter(r=>r.kind==='neutral')
  const weak=rows.filter(r=>r.kind==='weak')
  const line=(title,values,css)=>`<span class="${css}">${title} <b>${values.join(', ')||'None listed'}</b></span>`
  return hero('Enemy forces','')+
  `<div class="enemyCodex">
    <aside class="panel catalogue"><div class="filters"><input id="enemySearch" placeholder="Search ${sorted().length} troop types…" aria-label="Search enemy forces" value="${esc(enemyQuery)}">${select('enemyFilter',options,enemyFilter)}</div>
      <div id="enemyList">${enemyList()}</div>
      <div class="catalogueNote">All published troops are included as potential opponents. Only the current lineup confirms who you face.</div>
    </aside>
    <section id="enemyDetails">
    <div class="panel enemyProfile">
      <div class="identity">${portrait(u.id)}<div><h2>${u.name}</h2><p>${u.faction} · ${u.tags.join(' · ')}</p>
      ${groups.length?`<small class="onBoard">On board &nbsp; ${groups.join(' &nbsp; / &nbsp; ')}</small>`:''}</div>
      <div class="baseStats">${['power','life','damage'].map(k=>`<span>${k}<b>${fmt(u[k])}</b></span>`).join('')}</div></div>
      <div class="defences">${line('Weak to',u.vulnerabilities,'weakness')}${line('Resists',u.resistances,'resists')}</div>
      <div class="unitDescription">${u.description}</div>
      ${u.traits.map(t=>`<div class="ability"><b>${t.name}</b> · ${t.text}</div>`).join('')||'<div class="ability">No named traits listed</div>'}
      <details class="sources"><summary>${u.conflicts.length?'<span class="warn">Check source differences · </span>':''}Ranks &amp; sources</summary>
        <p>${['Regular',...u.ranks].join(' · ')}. Comparisons use regular base values. Veteran and Elite Power ×1.5 and ×2. Combat stats use regular estimates. Enemy Vampiric is inactive.</p>
        ${u.conflicts.length?`<p class="warning">Reviewed against PoE2DB. Other listings differ.<br>${u.conflicts.join('<br>')}</p>`:''}
        <div class="actions">${link(u.preference.source,'Vaal Tools')}${link(db.sources[1],'PoE2DB')}${link(u.guide,'TH.GL')}</div>
      </details>
    </div>
    <div class="panel matches"><div class="matchTitle"><h2>Troop matchups</h2><span>${rows.length} troop types compared</span></div>
      ${btn('owned',ownedOnly?'Show all troops':'Owned troops only')}
      ${ownedOnly?'<p>'+(rows.length?'Best available substitute · '+units[rows[0].id].name+' × '+rows[0].count:'No eligible stacks. Check exclusions or add reserves.')+'</p>':''}
      <p>Deal and Take show damage multipliers if both groups hit each other. Red highlights a disadvantage.</p>
      ${counterGroup('Direct counters',good.filter(r=>r.kind==='direct'),true)}
      ${counterGroup('Tactical options',good.filter(r=>r.kind==='tactical'),true)}
      ${counterGroup('Risky trades',trades,good.length<4)}
      ${counterGroup('Neutral matchups',neutral,!good.length&&!trades.length)}
      ${counterGroup('Disadvantaged',weak,false)}
      <details class="sources"><summary>How to read these comparisons</summary>
      <p>Direct counters gain damage or reduce incoming damage without a net penalty in either direction. Tactical options need conditions such as proximity or support. Risky trades have a benefit and a net penalty. Neutral troops can still be effective in large numbers.</p>
      <p>Within each group, higher Deal ÷ Take ranks first. Ties favour the larger geometric mean of one stack’s effective damage and life after incoming modifiers, using owned, usable counts when filtered and one troop otherwise. Multiple hits affect the tie-break only. The columns show matchup effects per hit, excluding formation buffs, number of hits and movement. Untyped damage is assumed physical. Daze and shield breaking depend on placement.</p>
      <p>Click any troop for its detailed stats and sources. Check conflicting data in game before relying on the comparison.</p></details>
    </div></section></div>`
}
const friendlyPos=i=>pos(i^4)
const label=c=>c?units[c.id].name+' · '+rankOf(c)+' × '+fmt(c.count):'Empty'
function planningBar(r){
  return `<div class="tools">${btn('manual','Adjust formation','edit')}${btn('compare','Compare strategies','grid')}${r?btn('compact','Tray view')+btn('simulate','Simulate'):''}${!demo?btn('demo','Try demo'):''}
    ${state.planUndo?btn('undoPlan','Undo edit'):''}${state.pins?.some(Boolean)?btn('unpin','Release pins'):''}
    ${state.strategy==='flank'?btn('switchFlank','Switch to '+(state.flank==='left'?'right':'left')):''}</div>
    ${state.strategy==='flank'&&r?'<div class="warning">Player assistance needed in lanes '+(r.lanes.filter(l=>l.uncovered).map(l=>l.col+1).join(', ')||'with heavy pressure')+'. Movement across lanes is unmodeled.</div>':''}`
}
function popup(title,body){
  cancel('ocr')
  mode='tools';importVersion++
  modal.innerHTML=`<div class="top"><h2>${esc(title)}</h2>${btn('cancel','','close','plain')}</div><div class="body">${body}</div><div class="bottom"><span class="warn" id="notice" role="alert"></span>${btn('cancel','Close')}</div>`
  if(!modal.open)modal.showModal()
}
function manualDialog(){
  const army=output.results?.[rank]?.army||state.pins||[]
  const positions=Array.from({length:8},(_,i)=>[i,friendlyPos(i)]).filter(([i])=>!state.siege||i!==SIEGE_SLOT)
  const options=state.reserves.map((c,i)=>[i,label(c)])
  popup('Adjust formation',`<p>Pin a stack to keep its position and count during optimization. Swapping pins both occupied positions.</p>
    <div class="options"><label>Global cap ${num('limit',state.limit,1,'None')}</label><label><input name="split" type="checkbox" ${state.split?'checked':''}>Allow splits if available in game</label></div>
    ${positions.map(([i,p])=>`<div class="entry"><b>${p} ${state.pins?.[i]?'◆':''}</b>
    <div>${select('manual'+i,options,state.reserves.findIndex(c=>army[i]&&identity(c)===identity(army[i])))}</div>
    ${num('qty'+i,army[i]?.count||1,1)}${btn('pin-'+i,'Pin')}${btn('release-'+i,'Release')}
    ${select('swap'+i,positions,i)}${btn('swap-'+i,'Swap')}</div>`).join('')}
    <details open><summary>Roster limits</summary>${state.reserves.map((c,i)=>`<div class="options">
    <label><input type="checkbox" name="exclude${i}" ${c.excluded?'checked':''}>Exclude ${label(c)}</label>
    <label>Keep ${num('keep'+i,c.keep||0)}</label><label>Cap ${num('cap'+i,c.cap,1,'None')}</label></div>`).join('')}</details>
    ${btn('limits','Apply roster limits',null,'primary')}`)
}
const input=name=>modal.querySelector('[name="'+name+'"]')
const numberField=name=>Number(input(name)?.value)||null
function planningAction(a,n){
  if(a==='demo'){
    importVersion++;cancel('ocr')
    demo=!demo
    state=demo?{...sample(),reserves:structuredClone(example.reserves)}:structuredClone(profiles[active])
    compute();render();return true
  }
  if(a==='compact'){
    const r=output.results[rank]
    popup('Deployment tray',`<div class="mini">${r.army.map((c,i)=>`<div><small>${friendlyPos(i)}</small><h2>${c?fmt(c.count):state.siege&&i===6?'Siege':'—'}</h2>${c?rankOf(c)+' '+units[c.id].name:''}<br>${r.slots[i]?.risky?'At risk ':''}${r.slots[i]?.fragile?'Fragile':''}</div>`).join('')}</div>${btn('share','Copy deployment')}`)
    return true
  }
  if(a==='simulate'){
    const r=output.results[rank]
    popup('Attrition estimate','Calculating exchanges…')
    const token=importVersion
    task('simulate',r.army).then(s=>{
      if(token!==importVersion||!modal.open)return
      popup('Attrition estimate',`<p>Opening model · ${r.lanes.map(l=>'Lane '+(l.col+1)+' '+(isFinite(l.load)?pressureText(l.load):'open')).join(' / ')}</p>
      <p>Projected survivors · friendly ${fmt(s.friendly.reduce((a,b)=>a+b,0))} · enemy ${fmt(s.enemy.reduce((a,b)=>a+b,0))}</p>
      <p>${timingNote}</p>
      <p>Surviving troops deal proportionally less damage as a stack shrinks. A defeated stack loses its buffs. Troops retarget the nearest lane, allowing another ${approach} cycles for melee to switch lanes. Excludes player actions and unquantified effects. No roster changes.</p>
      ${s.events.map(e=>'<div>Cycle '+e.cycles.toFixed(2)+' · removed '+e.removed.join(', ')+'</div>').join('')}`)
    }).catch(e=>{if(e.name!=='AbortError')alertDraft(e.message)})
    return true
  }
  if(a==='manual'){if(!state.reserves.length)open('reserves');else manualDialog();return true}
  if(a==='compare'){compareDialog();return true}
  if(a==='chooseMode'){
    if(n==='left'||n==='right'){state.flank=n;state.strategy='flank'}else state.strategy=n
    save();compute();render();modal.close();return true
  }
  if(a==='undoPlan'){if(!state.planUndo)return true;Object.assign(state,state.planUndo);delete state.planUndo;save();compute();render();return true}
  if(!['pin','release','swap','limits','unpin','switchFlank'].includes(a))return false
  const before={reserves:state.reserves,pins:state.pins||[],split:state.split,limit:state.limit,flank:state.flank}
  const next=structuredClone(before)
  if(a==='unpin')next.pins=[]
  else if(a==='switchFlank')next.flank=state.flank==='left'?'right':'left'
  else{
    next.limit=numberField('limit')
    next.split=input('split').checked
    for(const [i,c] of next.reserves.entries()){
      c.excluded=input('exclude'+i).checked;c.keep=numberField('keep'+i)||0;c.cap=numberField('cap'+i)
      if(!Number.isSafeInteger(c.keep)||c.keep<0||c.keep>c.count||c.cap!=null&&(!Number.isSafeInteger(c.cap)||c.cap<1)){
        alertDraft('Check limits for '+label(c));return true
      }
    }
    if(a!=='limits')try{
      next.pins=manualEdit(output.results?.[rank]?.army||state.pins||[],next.reserves,next.pins,a,+n,
        +input((a==='swap'?'swap':'manual')+n).value,numberField('qty'+n))
    }catch(e){alertDraft(e.message);return true}
  }
  Object.assign(state,next,{planUndo:before})
  modal.close();save();compute();render();return true
}
async function compareDialog(){
  const current=output.results?.[rank]?.army||[]
  popup('Compare strategies','Ranking six deployments…')
  const token=importVersion
  let rows
  try{rows=await task('compare')}catch(e){if(e.name!=='AbortError')alertDraft(e.message);return}
  if(token!==importVersion||!modal.open)return
  popup('Compare strategies',`<p>Highlighted cells show different troop types, ranks or counts from your displayed deployment. Pressure is estimated.</p>
    <div class="compare">${rows.map(({mode,best:r,error,weakest,remaining})=>`<section class="wrapCard"><b>${mode.toUpperCase()}</b>
    ${r?`<h3>${fmt(r.power)} Power</h3><p>${r.exposed} exposed · ${r.effective} effective counters<br>Weakest lane ${weakest==null?'—':weakest+1} · Siege ${r.solo?r.solo.holds?'holds':'at risk':'—'}<br>${fmt(remaining)} troops left</p>
    ${r.army.map((c,i)=>'<div class="'+(changed(c,current[i])?'difference':'')+'">'+friendlyPos(i)+' '+label(c)+'</div>').join('')}${btn('chooseMode-'+mode,'Use plan')}`:esc(error)}</section>`).join('')}</div>`)
}
function advice(r){
  if(!r)return ''
  const {priority:p}=tactics(r,state,units)
  const extra=output.results[1]?.improvement?output.results[1]:null
  const warning=['safe','fit'].includes(state.strategy)&&r.lanes.some(l=>survivalLoad(l)>=1)
  return `<section class="brief"><div><strong>First target · ${pos(p.slot)} ${p.name}</strong> — ${p.reason}.</div>
    <div class="choiceLine">${r.lanes.map(l=>'<span class="'+(survivalLoad(l)>=1?'warn':'gain')+'">Lane ' +(l.col+1)+' · '+(l.uncovered?'open':isFinite(l.load)?pressureText(l.load)+' pressure':'cannot clear')+(l.opening>=1?' · lethal opening hit':'')+'</span>').join('')}</div>
    ${warning?'<strong class="warn">This formation needs help in the highlighted lanes. Reinforce them or plan to intervene.</strong>':''}
    ${!warning&&r.projectedClear===false?'<strong class="warn">The attrition simulation predicts your troops may fail to clear the board. Plan to help or reinforce them.</strong>':''}
    ${extra&&(rank===0||r===extra)?'<div>Estimated troop losses · '+fmt(output.results[0].projectedLosses)+' at closest fit · '+fmt(extra.projectedLosses)+' with reinforcements</div>':''}
    ${extra&&rank===0?btn('rank-1','Preview +'+fmt(extra.power-r.power)+' Power · '+weakestLabel(extra)):''}
    ${r===extra?btn('rank-0','Back to closest fit · '+fmt(output.results[0].power)+' Power'):''}
    <small class="quiet">Estimated Life needed to clear each lane without player help. Select a stack for details.</small>
    <div id="focusNotes" aria-live="polite"></div></section>`
}
function explain(i,preview=false){
  const r=output.results?.[rank]
  if(!r?.army[i])return
  const {link,attack,matchup,target,alternate}=tactics(r,state,units).details[i]
  const notes=[r.reasons[i],...link.notes].filter(Boolean).join(' · ')
  const summary=attack?'First target '+target+' · Deal ×'+matchup.out+' · Take ×'+matchup.incoming+
    ' · '+Math.round(attack.share*100)+'% of lane damage · '+fmt(Math.round(attack.life))+' Life'+(attack.screened?' · One exposed return hit could remove this stack':''):'Open lane'
  if(preview){
    for(const el of document.querySelectorAll('[data-slot]'))el.classList.toggle('linked',link.friends.has(+el.dataset.slot))
    for(const el of document.querySelectorAll('[data-enemy]'))el.classList.toggle('targeted',link.targets.has((+el.dataset.enemy^4)^(state.reverse?3:0)))
    $('#focusNotes').textContent=summary+' · '+notes+(alternate?' · '+alternate:'')
    return
  }
  const candidate=state.reserves.find(c=>usable(c)>0&&!r.army.some(x=>x&&identity(c)===identity(x)))
  let testSwap=''
  if(candidate){
    const next=r.army.slice()
    next[i]={...card(candidate),count:Math.min(usable(candidate),candidate.cap||Infinity,state.limit||Infinity)}
    const power=total(next,units)
    const test=evaluate(next,state.board,units,state)
    const compare=result=>result.lanes.find(l=>l.col===i%4)?.load
    const pressure=value=>Number.isFinite(value)?pressureText(value):'uncovered'
    const reason=state.pins?.[i]?'Pinned slot':power<output.target?'Below target':
      state.strategy==='fit'&&power!==r.power?'Changes fitted Power':compare(test)>compare(r)?'Higher estimated pressure':
      'Whole-plan ranking considers counter coverage and risk. Search is approximate.'
    testSwap='<h3>What if you swap?</h3><p>'+label(next[i])+' · '+fmt(power)+' Power · lane pressure '+pressure(compare(r))+' → '+pressure(compare(test))+'. '+reason+'</p>'
  }
  popup(label(r.army[i]),`<p>${summary}</p><p>${notes}</p>
    <div class="mini">${r.army.map((c,j)=>'<div class="'+(link.friends.has(j)?'linked':i===j?'targeted':'')+'">'+friendlyPos(j)+' '+(i===j?'Selected':link.friends.has(j)?'Buffed':'')+'</div>').join('')}</div>
    <p>${alternate}</p>${testSwap}<p class="quiet">Multipliers compare individual hits before allied support. Pressure is an opening estimate.</p>${btn('unit-'+r.army[i].id,'Troop details')}`)
}
for(const event of ['focusin','pointerover'])document.addEventListener(event,e=>{
  const el=e.target.closest('[data-slot]')
  if(el&&!el.contains(e.relatedTarget))explain(+el.dataset.slot,true)
})
function journalPage(){
  const log=state.log||[],pairs=trends(log)
  return hero('Battle journal',btn('csv','Export CSV'))+`<section class="wrapCard"><h3>Ordinary Atlas encounters</h3>
    <p class="quiet">Previous deployment → next enemy Power. Observations only. The 1,800 enemy floor is an endgame rule, not an entry requirement.</p>
    ${pairs.slice(-8).map(p=>'<span class="trend">'+fmt(p.from)+' → '+fmt(p.enemy)+' ('+(p.delta>0?'+':'')+fmt(p.delta)+')</span>').join('')||'Record two completed Atlas encounters to see changes.'}</section>
    ${log.length?'':'<p>Track a deployment on Formation and enter the outcome after battle.</p>'}
    ${log.slice().reverse().map(t=>`<details class="wrapCard"><summary>${esc(t.name)} · ${esc(t.outcome)} · ${fmt(t.lost)} lost</summary>
    <p>${esc(t.date)} · ${esc(t.patch)} · ${esc(t.model)} · ${esc(t.type)} · Tier ${fmt(t.tier)} · ${esc(t.player)} · ${esc(t.strategy)}</p>
    <p>${fmt(t.power)} deployed vs ${fmt(t.enemy)} enemy · ${fmt(t.remaining)} Power remaining</p>
    ${t.army.map((c,i)=>c?'<div>'+friendlyPos(i)+' '+label(c)+' · '+fmt(t.losses[i])+' lost</div>':'').join('')}
    <p>${fmt(t.supplies)} Supplies · ${fmt(t.cost)} replacement Gold · ${fmt(t.net)} net Gold spent ${t.missing?' · missing prices for '+fmt(t.missing)+' troops':''}</p>
    <h3>Enemy roster</h3>${(t.board||[]).map((c,i)=>c?'<div>'+pos(i)+' '+label(c)+'</div>':'').join('')}</details>`).join('')}`
}
function download(name,text){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));a.download=name
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const deploymentText=army=>army.map((c,i)=>friendlyPos(i)+' · '+(state.siege&&i===6?'Siege':label(c))).join('\n')
function profilePage(){
  return hero('Profiles',btn('backup','Download backup'))+`<section class="wrapCard">
    <p>Profiles, formations and battle history live in this browser. Save a JSON backup before clearing site data. Backups exclude temple sessions and screenshots.</p>
    ${profiles.map((s,i)=>`<div class="tools">${btn('profile-'+i,(i===active&&!demo?'✓ ':'')+esc(s.character||'Main'))} ${esc(s.league)} · ${esc(s.faction)} · ${s.reserves.length} stacks</div>`).join('')}
    <div class="options"><label>Character <input id="character" maxlength="60" value="${esc(state.character)}"></label><label>League <input id="league" maxlength="60" value="${esc(state.league||'Conquerors')}"></label>
    ${select('faction',['Unaffiliated','Karui','Ezomyte','Maraketh'].map(t=>[t,t]),state.faction)}
    ${btn('create','New profile')}${btn('rename','Update profile')}</div>
    <label>Import backup as additional profiles <input id="backupFile" type="file" accept=".json"></label></section>
    <section class="wrapCard"><h3>Named formations</h3><p>Load as pins against your current opponent. Roster limits still apply.</p>
    <div id="planStatus" role="status">${esc(output.error||'Ready to save')}</div>
    <div class="tools"><input id="formationName" placeholder="Formation name" maxlength="60">${(btn('keepPlan','Save displayed plan')+btn('share','Copy deployment')).replaceAll('<button ',output.results?.length?'<button ':'<button disabled ')}</div>
    ${(state.saved||[]).map((f,i)=>`<div class="tools">${btn('restorePlan-'+i,esc(f.name))} ${fmt(total(f.army,units))} Power ${btn('removePlan-'+i,'Remove',null,'plain')}</div>`).join('')}</section>`
}
document.addEventListener('change',async e=>{
  if(e.target.id!=='backupFile'||!e.target.files.length)return
  if(demo)return tell('Exit the demo to import a backup.')
  try{
    const file=e.target.files[0]
    if(file.size>5000000)throw Error('Backup exceeds 5 MB')
    const imported=restore(JSON.parse(await file.text()),units)
    profiles.push(...imported.profiles)
    if(!save())profiles.splice(-imported.profiles.length)
    else tell('Profiles imported. Existing profiles retained.')
    render()
  }catch(err){tell(err.message)}
})
function journalAction(a,n){
  if(a==='patch'){
    popup('Patch history',`<h3>${db.version} · ${db.date}</h3><p>Friendly-only Vampiric, separate Veteran and Elite Power, permanent loss review, Wardrum inspiration and updated stats. Fractional rounding and rank combat stats need confirmation.</p>
    <p>${link(db.sources[1],'PoE2DB')} · ${link('https://poe2db.tw/us/Version_1.0.0C','Patch notes')}</p>
    <a href="changes.json" target="_blank">Inspect stat, trait and source changes</a>`)
    return true
  }
  if(a==='csv'){ download('battles.csv',csv(state.log||[]));return true}
  if(a==='backup'){download('poe2bp.json',JSON.stringify(clean({profiles,active,version})));return true}
  if(a==='share'){
    const army=output.results?.[rank]?.army
    if(!army)tell('Choose a valid deployment first.')
    else navigator.clipboard.writeText(deploymentText(army)).then(()=>tell('Copied deployment'),()=>popup('Deployment','<pre>'+esc(deploymentText(army))+'</pre>'))
    return true
  }
  if(a==='retry'||a==='abandon'){
    ;(state.log??=[]).push(record(state,state.reserves,units,a==='retry'?'Retry':'Abandoned'))
    delete state.tracked
  }else if(a==='create'||a==='rename'){
    importVersion++;cancel('ocr')
    const character=$('#character').value.trim(),league=$('#league').value.trim(),faction=$('[name=faction]').value
    if(!character||/[<>]/.test(league)){tell('Enter a character and valid league.');return true}
    if(a==='create'){state=sample();active=profiles.length;demo=false}
    Object.assign(state,{character,league,faction})
  }else if(a==='profile'){
    importVersion++;cancel('ocr');active=+n;demo=false;state=structuredClone(profiles[active])
  }else if(a==='keepPlan'){
    const army=output.results?.[rank]?.army,name=$('#formationName').value.trim()
    if(!name||!army){tell('Enter a name and choose a valid deployment.');return true}
    ;(state.saved??=[]).push({name,army,siege:state.siege,split:state.split})
  }else if(a==='restorePlan'){
    const f=state.saved[n]
    state.pins=f.army;state.split=f.split;state.siege=f.siege;state.strategy='safe';delete state.planUndo
    location.hash='formation'
  }else if(a==='removePlan')state.saved.splice(+n,1)
  else return false
  save();compute();render();return true
}
function capacitySummary(){
  const r=output.results?.[rank],s=siegeCapacity(state,r?.army||[],units)
  return `<h3>Seven troop slots + siege equipment</h3>
    <div class="stats"><div>Castle maximum<strong>${fmt(s.max)}</strong></div><div>Set aside<strong>${fmt(s.kept)}</strong></div><div>After full loss<strong>${fmt(s.after)}</strong></div></div>
    <p>Your displayed plan commits ${fmt(r?.power)} Power. Losing those troops could reduce siege capacity by ${fmt(s.max-s.after)}. Set Keep quantities under Reserve troops to protect them.</p>
    <p>Complete connected battle nodes. Confirm enemy Power, siege equipment and your seven strongest usable stacks. Check the defender in front of the weapon.</p>
    <h3>Upgrade shortlist · regular Power gain</h3>
    ${s.targets.slice(0,5).map(t=>'<p>'+t.from+' → '+t.to+' · +'+fmt(t.gain)+'</p>').join('')||'Recruit basic troops that your faction buildings can upgrade.'}
    <p>Recruitment candidates · ${Object.values(units).filter(t=>upgrades[t.id]&&t.cost.Atlas!=null&&(state.faction==='Unaffiliated'||!state.faction||t.faction===state.faction)).sort((a,b)=>b.power-a.power).slice(0,5).map(t=>t.name).join(', ')}</p>`
}
function economyPage(){
  return hero('Castle readiness',btn('manual','Reserve troops','shield'))+`<section class="wrapCard" id="capacity">${capacitySummary()}</section>
    <section class="wrapCard"><h3>Replacement Gold · ${db.version}</h3>
    <p>Use your in-game prices to override reference costs. Rank prices default to the base troop. Blank overrides use your selected market. Completed battles retain their original costs.</p>
    <div class="tools">${select('market',[['Atlas','Atlas outpost'],['Bastion','Bastion']],state.market||'Atlas')}${btn('savePrices','Save prices',null,'primary')}</div>
    ${state.reserves.map((c,i)=>{const u=units[c.id];return `<div class="entry"><div><b>${label(c)}</b>
      <p>Atlas ${fmt(u.cost.Atlas)} · Bastion ${fmt(u.cost.Bastion)} · ${(upgrades[c.id]||[]).map(id=>units[id].name).join(' / ')||'No listed upgrade'}</p></div>
      <label>Gold ${num('price'+i,state.prices?.[db.version+'|'+identity(c)],0,fmt(price(c,state,db)))}</label></div>`}).join('')}</section>`
}

window.onhashchange=()=>{render();window.scrollTo(0,0)}
try{
  db=patchData(...await Promise.all(['data.json','patch.json'].map(async url=>(await fetch(url)).json())))
  units=structuredClone(db.troops)
  const [samples,art]=await Promise.all(['example','portraits'].map(async name=>(await fetch(name+'.json')).json()))
  example=samples.demo
  ref={portraits:{...art,...samples.portraits}}
  try{
    const raw=localStorage.getItem(key)
    if(raw)({profiles,active}=restore(JSON.parse(raw),units))
    else{
      const legacy=JSON.parse(localStorage.getItem('quarry-v1.2'))
      if(legacy)profiles=restore({version,active:0,profiles:[{...sample(),...legacy,reserves:uniqueReserves(legacy.reserves||[])}]},units).profiles
    }
  }catch{
    try{const original=localStorage.getItem(key);if(original)localStorage.setItem(key+'-recovery-'+Date.now(),original)}catch{}
    tell('Could not read saved profiles. Check your backup.')
  }
  state=structuredClone(profiles[active]||sample())
  profiles[active]=clean(state)
  compute();render();performance.measure('planner:startup',{start:0})
}catch(error){$('#main').textContent='Could not load local samples. '+error.message}

