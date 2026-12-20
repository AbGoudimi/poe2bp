import {SIEGE_SLOT,SOLO_SLOT} from './strategy.mjs'
import {counters,uniqueReserves} from './matchups.mjs'
import {calibrate,enemyTitleImage,readArmy,readEnemy,readReserve,registerPortrait} from './reader.mjs'
import {plan,powerFitTarget,total} from './planner.mjs'
import {applyLosses} from './roster.mjs'
const $=s=>document.querySelector(s)
const icons={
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
const btn=(action,label,k,cls='')=>`<button class="${cls}" data-action="${action}" ${!label?'aria-label="'+(action==='cancel'?'Close':'Remove entry')+'"':''}>${k?icon(k):''}${label}</button>`
const select=(name,items,value)=>`<select aria-label="${name}" name="${name}">${items.map(([k,v])=>`<option value="${k}" ${k==value?'selected':''}>${v}</option>`).join('')}</select>`
const num=(name,v,min=0,placeholder='')=>`<input aria-label="${name}" name="${name}" type="number" min="${min}" max="9999999" value="${v??''}" placeholder="${placeholder}">`
const link=(url,t)=>`<a target="_blank" rel="noopener" href="${url}">${t} ↗</a>`
const pos=i=>(i<4?'II':'I')+' · '+(i%4+1)
const modal=$('#modal')
let db,units,ref,pics,state,draft,mode,page,rank=0,choice=9,output,query='',notice='',timer
let enemyChoice=null,enemyQuery='',enemyFilter='all'
const key='quarry-v1.2'
function tell(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,4400)}
async function pixels(source){
  const bmp=await createImageBitmap(typeof source==='string'?await (await fetch(source)).blob():source)
  const canvas=document.createElement('canvas')
  canvas.width=bmp.width;canvas.height=bmp.height
  const ctx=canvas.getContext('2d')
  ctx.drawImage(bmp,0,0);bmp.close()
  return {canvas,pic:ctx.getImageData(0,0,canvas.width,canvas.height)}
}
function crop(source,{x,y,s=1},full=false) {
  const c=document.createElement('canvas')
  c.width=122;c.height=full?104:75
  c.getContext('2d').drawImage(source.canvas,x-61*s,y-87*s,c.width*s,c.height*s,0,0,c.width,c.height)
  return c.toDataURL(full?'image/jpeg':'image/png',.89)
}
function read(src,enemy){
  const result=enemy?readEnemy(src.pic,ref):readReserve(src.pic,ref)
  for(const card of enemy?result.board:result)card.scan=crop(src,card,true)
  return result
}
function clearBattle(){
  return {...state,board:Array.from({length:8},()=>({id:null,count:0})),name:'New battle',required:null,enemyPower:null,review:false,siege:false}
}
function sample(){
  return {...read(pics[2],true),reserves:[],name:'Enslavement Quarry',prefs:{},strategy:'safe',limit:null,split:false,reverse:false,verified:false}
}
function save(){
  const reserves=state.reserves.map(({id,count,cap})=>({id,count,cap}))
  try{
    localStorage.setItem(key,JSON.stringify({...state,reserves}))
    return true
  }catch{tell('Storage unavailable. Changes will last until you reload.');return false}
}
function compute(){
  state.strategy??='safe'
  state.extraPower??=0
  state.siege??=false
  for(const u of Object.values(units))u.preference.row=state.prefs[u.id]||db.troops[u.id].preference.row
  output=plan(state,units)
  rank=0
}
function render(){
  page=location.hash.slice(1)||'formation'
  $('#nav').innerHTML=[['formation','Formation','grid'],['codex','Troop codex','book'],['enemies','Enemy forces','swords']].map(([p,t,k])=>
    `<a href="#${p}" class="${page===p?'active':''}">${icon(k)}${t}</a>`).join('')
  $('#main').innerHTML=(page==='enemies'?enemyCodex():page==='codex'?codex():formation())+
    `<footer>Path of Exile 2 · v${db.version}<span>Runs in your browser · ${db.date}</span>${btn('reset','Restore sample',null,'plain')}</footer>`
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
function strategyControls(result){
  const aggressive=state.strategy==='aggressive',fit=state.strategy==='fit'
  const toggle=(value,title,k)=>`<button data-action="strategy-${value}" aria-pressed="${state.strategy===value}">${icon(k)}${title}</button>`
  const blurb=aggressive?'Prioritizes counters and damage. Accepts risky trades.':'Avoids risky trades first, then prioritizes counters.'
  return `<div class="tactics">
    <div class="approach" role="group" aria-label="Formation strategy">
      ${toggle('safe','Safe','shield')}${toggle('aggressive','Aggressive','swords')}${toggle('fit','Power Fit','power')}
    </div>
    <div class="tradeSummary">
      ${fit?fitSlider():`<span>${blurb}</span>`}
      ${result?`<div class="tradeStats" aria-live="polite"><b>${result.countered} of ${state.board.filter(c=>c?.id).length} enemies countered</b>
      ${fit?`<span class="gain">${result.power===state.required?'Exact Power match':'+'+fmt(result.power-state.required)+' Power over required'}</span>`:''}
      <span class="${result.risks?'warn':'gain'}">${result.risks} ${result.risks===1?'group':'groups'} at risk</span>
      ${aggressive&&result.risks>output.minRisks?`<small>Safe can reach ${output.minRisks}</small>`:''}</div>`:''}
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
    'Estimated life needed to clear the lane · '+Math.ceil(loss*100)+'% of this stack':
    'This stack cannot damage one of the opposing groups.'
  const pace=Number.isFinite(first)?' · '+firstTarget+' first in ~'+Math.max(.01,first).toFixed(2)+' attack cycles':''
  return `<aside class="soloReport ${holds?'':'danger'}" role="${holds?'status':'alert'}">
    <b>Solo · I · 3 &nbsp; ${esc(name)}</b> <strong>${esc(margin)}</strong>
    <div>${estimate}${esc(pace)}</div>
    <small>Equal attack rates, full stacks, no allied support. See How scoring works for assumptions.</small></aside>`
}
function formation(){
  const r=output.results?.[rank]
  const enemy=state.board
  const actual=total(enemy,units)
  const mismatch=state.enemyPower!=null&&state.enemyPower!==actual
  const hasBattle=state.board.some(c=>c.id)||state.required!=null||state.enemyPower!=null||state.siege||state.name!=='New battle'
  const clearBattleButton=hasBattle?btn('clearBattle','Clear battle',null,'plain'):''
  const clearRosterButton=state.reserves.length||state.tracked?btn('clearRoster','Clear saved troops',null,'plain'):''
  return hero(state.name,clearBattleButton+clearRosterButton+btn('import','Import screenshots','upload','primary'))+
  strategyControls(r)+soloReport(r)+`<div class="boards">
    ${panel(enemy,false,state.enemyPower,'Enemy lineup',mismatch?'Calculated '+fmt(actual)+' · check counts':(state.enemyPower==null?'Calculated '+fmt(actual):'Power matches the lineup'))}
    ${panel(r?.army,true,r?.power,'Your deployment',r?'Meets required power':'Check requirements',r?.reasons,r?.slots)}
  </div>
  <div class="strip"><span>${icon('map')} <b>${state.verified?'Mapping confirmed':'Provisional mapping'}</b> · I front, II rear · ${state.reverse?'Reversed columns':'Matching columns'}</span></div>
  ${state.tracked||r?`<div class="tracking">
    ${state.tracked?`<span>Tracking deployment for <b>${esc(state.tracked.name)}</b></span>${btn('survivors','Update after fight','upload','primary')}`:
    `<span>Record the displayed formation before you fight.</span>${btn('track','Track this deployment','check','primary')}`}
  </div>`:''}
  ${r?`<div class="ranking"><div><b>Ranked formations</b><span>${fmt(output.checked)} formations scored</span></div><div class="ranks">${output.results.slice(0,3).map((a,i)=>btn('rank-'+i,'#'+(i+1)+' &nbsp; '+a.score.toFixed(1)+' pts · '+a.risks+' at risk',null,i===rank?'selected':'')).join('')}</div>${btn('model','How scoring works','info','plain')}</div>`:''}`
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
    </div>`:`<div class="fail">${icon('info')}<h2>${hasTroops?'No valid formation':'Add troops to your roster'}</h2><p>${esc(hasTroops?output.error:'Import troop screenshots or enter counts below. Your roster is saved in this browser.')}</p></div>`}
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
  return `<button class="slot" data-action="${friendly?'unit-'+c.id:'foe-'+c.id}" title="${u.name} × ${c.count} · ${esc(reason||u.description)}">
    <div class="art">${portrait(c.id,c.count)}</div>
    <div class="caption"><b class="${u.name.includes('Sharpshooter')?'wide':''}">${u.name}</b>${friendly?`${tag}<span>${reason.replace('Inspired · +50% damage · ','').replace(' · Inspired · +50% damage','')}</span>${risk}`:`<span class="role">Counters ${icon('arrow')}</span>`}</div></button>`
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
  ${u.conflicts.length?`<div class="warning"><b>Source differences · check in game</b><p>${u.conflicts.join('<br>')}</p>Using Vaal Tools base values. ${u.id===65?'The disputed buff is excluded.':''}</div>`:''}
  <h3>Sources · PoE 2 ${db.version} · ${db.date}</h3><p>Regular base values. Veteran and Elite rank bonuses are unknown. Vaal Tools supplies base values, descriptions, traits and defences. Cross-checked with PoE2DB and TH.GL.</p>
  <div class="actions">${db.sources.map((s,i)=>link(s,['Vaal Tools','PoE2DB','TH.GL'][i])).join('')}${link(u.guide,'TH.GL troop')}</div></section></div>`
}

function fields(enemy){
  const cards=enemy?draft.board:draft.reserves
  const items=sorted().map(u=>[u.id,u.name])
  if(enemy)items.unshift([0,'Empty'])
  return `<div class="editor">${cards.map((c,i)=>{
    const warning=c.review?(c.issue||'Review match'):''
    return `<div class="entry ${warning?'flag':''}">
      ${enemy?select('slot-'+i,cards.map((_,j)=>[j,pos(j)]),i):''}
      ${c.scan?'<img class="scan" src="'+c.scan+'" alt="Original screenshot card">':portrait(c.id)}
      <div>${select('id-'+(enemy?'board':'reserves')+'-'+i,items,c.id||0)}${warning?'<small class="warn">'+warning+'</small>':''}</div>
      ${num('count-'+(enemy?'board':'reserves')+'-'+i,c.count)}${enemy?'':btn('delete-'+i,'','close','plain remove')}
    </div>`
  }).join('')}</div>`
}
function editor(enemy){
  const mismatch=draft.enemyPower!=null&&draft.enemyPower!==total(draft.board,units)
  return (enemy?`<div class="fields"><label>Battle name<input name="name" maxlength="60" value="${esc(draft.name)}"></label>
    <label>Required Power${num('required',draft.required)}</label><label>Enemy Power${num('enemyPower',draft.enemyPower)}</label></div>
    <label class="siegeReview"><input type="checkbox" name="siege" ${draft.siege?'checked':''}> Siege required · reserve friendly II · 3</label>
    <p>Change a position to swap cards. Row II is on top. Check each crop against the selected troop.</p>
    ${draft.review?'<p class="warning">Check the Power readings and siege setting.</p>':''}
    ${mismatch?'<p class="warning">The lineup totals '+fmt(total(draft.board,units))+' Power. Check the troops and Enemy Power reading.</p>':''}`:
    `<p>Enter your total owned troops. Overlapping screenshots keep the first count for each troop type. Your roster carries over to the next battle.</p>
    <div class="actions">${btn('browse','Add screenshots','plus')}${btn('add','Add troop','plus')}${btn('clear','Clear draft',null,'plain')}</div>`)+fields(enemy)
}
function survivorsEditor(){
  const tools=`<div class="actions">${btn('browse',draft.survivors?'Choose another screenshot':'Choose army screenshot','upload','primary')}
    ${draft.survivors?'':btn('manualSurvivors','Enter counts manually','edit','plain')}
    ${btn('discard','Discard tracking',null,'plain')}</div>`
  if(!draft.survivors)return `<p>Paste, drop, or choose the full army tray after the fight. Include rows I and II and their labels on the right.</p>${tools}`
  return `<p>Check the survivors against the tracked deployment. Enter 0 for a stack that was wiped out.</p>${tools}
    <div class="editor">${draft.tracked.army.map((stack,i)=>{
      const row=draft.survivors[i]
      const position=(i<4?'I':'II')+' · '+(i%4+1)
      return `<div class="entry survivorEntry ${row.issue?'flag':''}">
        ${row.scan?`<img class="scan" src="${row.scan}" alt="Army screenshot, ${position}">`:(stack?portrait(stack.id):'')}
        <div><b>${position} · ${stack?esc(units[stack.id].name):'No troop deployed'}</b>
          ${stack?`<small>${fmt(stack.count)} deployed</small>`:''}
          ${row.issue?`<small class="warn">${esc(row.issue)}</small>`:''}</div>
        <label>Survived <input name="survivor-${i}" type="number" min="0" max="${stack?.count??0}" value="${row.count??''}" aria-label="Survivors in ${position}"></label>
      </div>`
    }).join('')}</div>`
}
function model(){
  return `<h3>Entry and siege</h3><p>Only Required Power gates entry. Each troop contributes its count × Power. Siege locks friendly row II, column 3. Its Power is unknown, so the planner checks the requirement using the seven troop slots alone.</p>
  <h3>Solo defender · I · 3</h3><p>When siege leaves a stack alone against enemies, Safe and Aggressive require a projected hold if one fits. Safe minimizes matchup risks among those formations, then favors the largest survival margin. Aggressive favors the fastest first kill among stacks that can hold. Power Fit requires a hold if one fits at the closest qualifying Power. If none can hold, the planner warns you and ranks fallback options.</p>
  <p>For each target, divide its life by the defender’s damage per attack. Multiply by the combined damage of enemies still fighting and add the stages. A hold requires less than the defender’s full life. Rear-targeting units attack the rear first. This estimate keeps starting enemy buffs and assumes equal attack rates, constant stack damage and immediate retargeting. It excludes allied support, isolation bonuses and unquantified healing. A projected hold can still involve a risky matchup.</p>
  <h3>Enemy Forces counters</h3><p>All strategies favor covering occupied enemy columns. Each friendly group is checked against both enemies in its column, even if a front group could screen it. A risky trade or a disadvantage marks that friendly group at risk once. Each enemy group counts once toward counter coverage, even if two allies counter it.</p>
  <p><b>Safe</b> finds the fewest at-risk groups while filling available slots and meeting Required Power. It prefers to keep remaining risks out of the line of fire. It then favors direct counters, overall counter coverage and combat score.</p>
  <p><b>Aggressive</b> prioritizes direct counters, then total counter coverage, then the combat score with twice the weight on offense. Fewer risks break score ties. It can select risky trades even when Safe could avoid them.</p>
  <p><b>Power Fit</b> targets Required Power plus the Extra Power percentage, rounded up. At +100% the target is double the requirement. The planner adjusts stack counts and can leave slots empty to reach the lowest possible Power at or above the target with at least one troop. At that total it favors covering more enemy columns, direct counters, then total counters. Fewer risks and a higher combat score break ties. Small stacks may struggle to survive even with a favorable matchup.</p>
  <p>Counter coverage includes tactical options when positioning allows them. Shield breaking needs opposite front groups and a friendly ranged group behind the breaker. Close and distant dazes count against the enemy front and rear respectively. A counter in one matchup can be vulnerable to the other group in that column.</p>
  <p>Safe and Aggressive start with a minimum-risk assignment and rotations of high-power and high-damage stacks. Power Fit tries different group counts at the closest total. All strategies swap and replace groups. The combat search is approximate. Scores are only comparable within one mode. Ranking priorities can place a lower raw score first.</p>
  <h3>Lane assumptions</h3><p>Both ranks attack the first occupied opposing rank in their column, including rear melee. Ezomyte Longbowman and Gemling Sniper aim at the rear if present. Front life screens the rear. Empty lanes get no points. Movement, retargeting, player actions and casualties are unknown.</p>
  <p>Each contested lane scores log(1 + adjusted damage / opposing lane life) + log(1 + exposed stack life / incoming damage). Higher is better. The score compares formations. It does not predict win probability.</p>
  <h3>Effects</h3><p>Named traits apply once. Descriptions never add a multiplier. Verified elemental, tag, hit, ranged block, physical reduction and Vampiric bonuses apply on both sides. Untyped attacks count as physical unless marked unholy. Shield breaking assumes opposing front cards touch. A unit in front means the ally directly ahead. Siphoning affects the opposing column. Identical buffs apply once.</p>
  <p>${link(db.glossary.Adjacent,'Adjacent')} means direct horizontal or vertical neighbours. ${link(db.glossary.Aligned,'Aligned')} includes the entire row and column. ${link(db.glossary.Inspired,'Inspired')} grants 50% more damage once per recipient.</p>
  <p>${link(db.glossary.Endurance,'Endurance')} adds 50% life. ${link(db.glossary.Invigorated,'Invigorated')} doubles damage. ${link(db.glossary.Siphoned,'Siphoned')} halves life. If the rear is targeted, incoming pressure is the sum of damage divided by each target’s life.</p>
  <p>At equal scores rounded to a tenth, preferred rows, adjacent healing, melee empowerment and plausible daze targets break ties. Higher Power breaks remaining ties. No numerical bonus for corpses, disputed Wardrum effects, regeneration, leech, or unverified interactions. Review source differences in the troop codex.</p>`
}
function open(next,keep=false){
  if(!keep){importVersion++;draft=structuredClone(state);notice=''}
  mode=next
  const scroll=keep&&modal.open?modal.querySelector('.body')?.scrollTop:0
  const body=next==='import'?`<div class="drop">${icon('upload')}<h2>Paste or drop screenshots</h2><p>Use Ctrl + V anywhere, or browse for images. Include the full panel at native resolution.</p>${btn('browse','Choose screenshots','upload','primary')}</div>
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
  modal.innerHTML=`<div class="top"><h2>${title}</h2>${btn('cancel','','close','plain')}</div><div class="body">${body}</div>
  <div class="bottom"><span id="notice" class="warn">${esc(notice)}</span>${btn('cancel',canSave?'Cancel':'Close',null,'plain')}${canSave?btn('save',saveLabel,'check','primary'):''}</div>`
  if(!modal.open)modal.showModal()
  modal.querySelector('.body').scrollTop=scroll||0
}
function alertDraft(t){notice=t;if(modal.open)$('#notice').textContent=t;else tell(t)}
function commit(){
  if(mode==='clearBattle'||mode==='reset'){
    state=mode==='clearBattle'?clearBattle():{...sample(),reserves:state.reserves,tracked:state.tracked}
    finishBattleEdit()
    return
  }
  if(mode==='clearRoster'){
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
    state.reserves=result.reserves
    delete state.tracked
    finishBattleEdit(result.lost?`Roster updated · ${fmt(result.lost)} troops lost`:'Roster updated · no troops lost')
    return
  }
  draft.reserves=uniqueReserves(draft.reserves)
  if(draft.reserves.some(c=>!units[c.id]||!Number.isSafeInteger(c.count)||c.count<0))
    return alertDraft('Enter a valid owned troop count for each roster entry.')
  if(mode!=='reserves'){
    if(draft.enemyPower!==null&&(!Number.isSafeInteger(draft.enemyPower)||draft.enemyPower<0))return alertDraft('Enter a valid Enemy Power or leave it blank.')
    if(draft.board.some(c=>!c.id&&c.count))return alertDraft('Choose a troop for the nonzero count in the empty slot.')
    const validate=plan({...draft,board:draft.board.map(c=>({...c,review:false})),reserves:draft.reserves.map(c=>({...c,review:false}))},units)
    if(validate.error&&validate.max===undefined)return alertDraft(validate.error)
    for(const c of draft.board)c.review=false
    draft.review=false
  }
  for(const c of draft.reserves)c.review=false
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
  if(!files.length)return
  const version=++importVersion
  const continuing=modal.open&&['reserves','both','enemy'].includes(mode)
  const reviewingReserves=continuing&&mode==='reserves'
  try{
    if(modal.open&&mode==='survivors'){
      if(files.length!==1)throw Error('Choose one post-fight army screenshot.')
      const src=await pixels(files[0])
      if(version!==importVersion||!modal.open)return
      draft.survivors=readArmy(src.pic,ref).map((card,i)=>{
        const stack=draft.tracked.army[i]
        const mismatch=card.id&&card.id!==stack?.id
        const issue=mismatch?'Check troop against the tracked slot':card.review?'Check the screenshot and count':''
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
      let enemy
      try{enemy=read(src,true)}catch{}
      if(enemy){
        if(hasEnemy)throw Error('Import just one enemy panel at a time.')
        const titleImage=enemyTitleImage(src.pic,ref,enemy.board)
        const name=titleImage?await import('./title-ocr.mjs')
          .then(({readBattleTitle})=>readBattleTitle(titleImage)).catch(()=>null):null
        if(version!==importVersion)return
        Object.assign(tmp,enemy,{name:name??'New battle'})
        hasEnemy=true
      }else{
        const rows=read(src,false)
        newTroops.push(...rows);hasReserve=true
      }
    }
    tmp.reserves=uniqueReserves([...tmp.reserves,...newTroops])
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
modal.addEventListener('cancel',()=>{importVersion++})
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
    if(t.name.startsWith('survivor-')){
      draft.survivors[+t.name.split('-')[1]].count=value
    }else if(t.name.startsWith('count-')){
      const [_,which,i]=t.name.split('-')
      draft[which][i].count=value
    }else draft[t.name]=value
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
  }else if(kind==='id'){
    const c=draft[which][index]
    c.id=+t.value||null
    c.count=c.id?c.count||1:0
    c.review=false
  }else if(t.type==='checkbox'){draft[t.name]=t.checked;return}
  else return
  notice=''
  open(mode,true)
})
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-action]')
  if(!b)return
  const [a,n]=b.dataset.action.split('-')
  if(a==='cancel'){importVersion++;modal.close()}
  else if(a==='save')commit()
  else if(a==='track'){
    const army=output.results?.[rank]?.army
    if(!army||state.tracked)return
    state.tracked={name:state.name,army}
    save();render()
    document.querySelector('[data-action="survivors"]')?.focus()
  }
  else if(a==='manualSurvivors'){
    importVersion++
    draft.survivors=draft.tracked.army.map(stack=>({count:stack?null:0}))
    open('survivors',true)
  }
  else if(a==='strategy'||a==='siege'){
    if(a==='strategy')state.strategy=n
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
    if(a==='add')draft.reserves.unshift({id:sorted().find(u=>!draft.reserves.some(c=>c.id===u.id))?.id||1,count:1})
    notice='';open(mode,true)
    if(a==='add')modal.querySelector('.entry:has([name^="id-reserves"])')?.scrollIntoView()
  }else open(a)
})
window.onhashchange=()=>{render();window.scrollTo(0,0)}
try{
  db=await (await fetch('data.json')).json()
  units=structuredClone(db.troops)
  pics=await Promise.all(['a47d0d15','986d8dcc','2fb9eac1','776f2327','watchtower','lost-men-brute'].map(f=>pixels('samples/'+f+'.png')))
  ref=calibrate(pics.map(p=>p.pic),db.sample)
  for(const t of Object.values(ref.portraits))t.src=crop(pics[t.i],t)
  const art=await (await fetch('portraits.json')).json()
  await Promise.all(Object.entries(art).map(async ([id,{src}])=>{
    const img=new Image()
    img.src=src
    await img.decode()
    const surface=document.createElement('canvas')
    surface.width=133;surface.height=173
    const ctx=surface.getContext('2d')
    ctx.drawImage(img,0,0,133,173)
    registerPortrait(ref,id,ctx.getImageData(0,0,133,173),src)
  }))
  try{state=JSON.parse(localStorage.getItem(key))}catch{}
  state=state?{prefs:{},...state,reserves:uniqueReserves(state.reserves??[])}:sample()
  compute();render()
}catch(error){$('#main').textContent='Could not load local samples. '+error.message}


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
  const rows=counters(u.id,sorted().filter(t=>t.id!==u.id).map(t=>({id:t.id,count:1})),units)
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
        <p>${['Regular',...u.ranks].join(' · ')}. Comparisons use regular base values. Rank bonuses are unverified.</p>
        ${u.conflicts.length?`<p class="warning">Using Vaal Tools. Other listings differ.<br>${u.conflicts.join('<br>')}</p>`:''}
        <div class="actions">${link(u.preference.source,'Vaal Tools')}${link(db.sources[1],'PoE2DB')}${link(u.guide,'TH.GL')}</div>
      </details>
    </div>
    <div class="panel matches"><div class="matchTitle"><h2>Troop matchups</h2><span>${rows.length} troop types compared</span></div>
      <p>Deal and Take show damage multipliers if both groups hit each other. Red highlights a disadvantage.</p>
      ${counterGroup('Direct counters',good.filter(r=>r.kind==='direct'),true)}
      ${counterGroup('Tactical options',good.filter(r=>r.kind==='tactical'),true)}
      ${counterGroup('Risky trades',trades,good.length<4)}
      ${counterGroup('Neutral matchups',neutral,!good.length&&!trades.length)}
      ${counterGroup('Disadvantaged',weak,false)}
      <details class="sources"><summary>How to read these comparisons</summary>
      <p>Direct counters gain damage or reduce incoming damage without a net penalty in either direction. Tactical options need conditions such as proximity or support. Risky trades have a benefit and a net penalty. Neutral troops can still be effective in large numbers.</p>
      <p>Within each group, higher Deal ÷ Take ranks first. Ties favour the larger geometric mean of one stack’s effective damage and life after incoming modifiers, using one troop of each type. Multiple hits affect the tie-break only. The columns show matchup effects per hit, excluding formation buffs, number of hits and movement. Untyped damage is assumed physical. Daze and shield breaking depend on placement.</p>
      <p>Click any troop for its detailed stats and sources. Check conflicting data in game before relying on the comparison.</p></details>
    </div></section></div>`
}

