import {SIEGE_SLOT,SOLO_SLOT} from './strategy.mjs'
import {counters} from './matchups.mjs'
import {calibrate,readEnemy,registerPortrait} from './reader.mjs'
import {total} from './planner.mjs'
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
let db,units,ref,pics,state,draft,mode,page,choice=9,query='',notice='',timer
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
  c.width=122;c.height=full?104:70
  c.getContext('2d').drawImage(source.canvas,x-61*s,y-87*s,c.width*s,c.height*s,0,0,c.width,c.height)
  return c.toDataURL(full?'image/jpeg':'image/png',.89)
}
function read(src){
  const result=readEnemy(src.pic,ref)
  for(const card of result.board)card.scan=crop(src,card,true)
  return result
}
function emptyBattle(){
  return {board:Array.from({length:8},()=>({id:null,count:0})),name:'New battle',
    required:null,enemyPower:null,review:false,siege:false}
}
function sample(){
  return {...emptyBattle(),...read(pics[2]),name:'Enslavement Quarry'}
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}catch{tell('Storage unavailable. Changes will last until you reload.')}
}
function render(){
  const route=location.hash.slice(1)
  page=['formation','codex','enemies'].includes(route)?route:'formation'
  $('#nav').innerHTML=[['formation','Formation','grid'],['codex','Troop codex','book'],['enemies','Enemy forces','swords']].map(([p,t,k])=>
    `<a href="#${p}" class="${page===p?'active':''}">${icon(k)}${t}</a>`).join('')
  $('#main').innerHTML=(page==='enemies'?enemyCodex():page==='codex'?codex():formation())+
    `<footer>Path of Exile 2 · v${db.version}<span>Runs in your browser · ${db.date}</span>${btn('reset','Restore sample',null,'plain')}</footer>`
}
function portrait(id){
  const u=units[id],ranged=u.tags.includes('Ranged')
  const type=ranged?'Ranged':'Melee'
  const family=u.tags.find(t=>['Human','Beast','Undead'].includes(t))||u.tags.find(t=>t==='Lightweight')
  return `<span class="thumb" title="${u.tags.join(' · ')}"><img class="portrait" src="${ref.portraits[id].src}" alt="">
  <span class="type-chip ${ranged?'ranged':'melee'}">${icon(ranged?'bow':'swords')}<small class="${family==='Lightweight'?'longTag':''}">${family?family+' · ':''}</small>${type}</span></span>`
}
function hero(title,actions){
  return `<section class="hero"><div><div class="league"><i></i>Conquerors of Wraeclast</div><h1>${esc(title)}</h1></div><div class="actions">${actions}</div></section>`
}
function formation(){
  const occupied=state.board.filter(c=>c.id)
  const power=total(state.board,units)
  const hasBattle=occupied.length>0||state.required!==null||state.enemyPower!==null||state.siege||state.name!=='New battle'
  const mismatch=state.enemyPower!==null&&state.enemyPower!==power
  const clear=hasBattle?btn('clearBattle','Clear battle',null,'plain'):''
  return hero(state.name,clear+btn('import','Import screenshot','upload','primary'))+
    `<section class="panel enemy">
      <div class="heading"><div class="crest">${icon('swords')}</div>
        <div><h2>Enemy lineup</h2><div class="small">${occupied.length} groups · ${fmt(occupied.reduce((n,c)=>n+c.count,0))} troops</div></div>
        <div class="metric"><strong>${icon('power')}${fmt(state.enemyPower??(occupied.length?power:null))}</strong>Enemy Power</div>
      </div>
      <div class="board"><div></div>${[1,2,3,4].map(c=>'<div class="col">'+c+'</div>').join('')}
        ${state.board.map((card,i)=>`${i%4===0?'<div class="row">'+(i<4?'II':'I')+'</div>':''}${enemySlot(card)}`).join('')}
      </div>
      <div class="end">
        <span><b>Required Power</b> ${fmt(state.required)}${state.siege?' · Siege required':''}</span>
        ${btn('enemy','Edit lineup','edit','plain')}
      </div>
      ${mismatch?'<p class="warning">Calculated Enemy Power is '+fmt(power)+'. Check the lineup and counts.</p>':''}
      ${!hasBattle?'<div class="end">Import an enemy screenshot or edit the lineup to start a battle.</div>':''}
    </section>`
}
function enemySlot(card){
  if(!card.id)return '<button class="slot empty" data-action="enemy"><i></i>Empty</button>'
  const unit=units[card.id]
  return `<button class="slot" data-action="foe-${card.id}" title="${esc(unit.description)}">
    <div class="art">${portrait(card.id)}<strong>${fmt(card.count)}</strong></div>
    <div class="caption"><b>${unit.name}</b><span class="role">Counters ${icon('arrow')}</span></div>
  </button>`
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
  <h3>Traits</h3>${u.traits.map(t=>`<p><b>${t.name}</b> · ${t.text} ${!t.effect?'<span class="warn">Unscored</span>':''}</p>`).join('')||'<p>None listed</p>'}
  <p>Resistances · ${u.resistances.join(', ')||'None listed'}<br>Vulnerabilities · ${u.vulnerabilities.join(', ')||'None listed'}<br>Stack limit · ${u.stackLimit??'Unknown'}</p>
  ${u.conflicts.length?`<div class="warning"><b>Source differences · check in game</b><p>${u.conflicts.join('<br>')}</p>Using Vaal Tools base values. ${u.id===65?'The disputed buff is excluded.':''}</div>`:''}
  <h3>Sources · PoE 2 ${db.version} · ${db.date}</h3><p>Regular base values. Veteran and Elite rank bonuses are unknown. Vaal Tools supplies base values, descriptions, traits and defences. Cross-checked with PoE2DB and TH.GL.</p>
  <div class="actions">${db.sources.map((s,i)=>link(s,['Vaal Tools','PoE2DB','TH.GL'][i])).join('')}${link(u.guide,'TH.GL troop')}</div></section></div>`
}

function editor(){
  const cards=draft.board
  const items=[[0,'Empty'],...sorted().map(u=>[u.id,u.name])]
  const mismatch=draft.enemyPower!==null&&draft.enemyPower!==total(cards,units)
  return `<div class="fields"><label>Battle name<input name="name" maxlength="60" value="${esc(draft.name)}"></label>
    <label>Required Power${num('required',draft.required)}</label><label>Enemy Power${num('enemyPower',draft.enemyPower)}</label></div>
    <label class="siegeReview"><input type="checkbox" name="siege" ${draft.siege?'checked':''}> Siege required</label>
    <p>Change a position to swap cards. Row II is on top. Check each crop against the selected troop.</p>
    ${draft.review||mismatch?'<p class="warning">Check the Power readings. The board totals '+fmt(total(cards,units))+' Power.</p>':''}
    <div class="editor">${cards.map((card,i)=>`<div class="entry ${card.review?'flag':''}">
      ${select('slot-'+i,cards.map((_,j)=>[j,pos(j)]),i)}
      ${card.scan?'<img class="scan" src="'+card.scan+'" alt="Original screenshot card">':card.id?portrait(card.id):''}
      <div>${select('id-board-'+i,items,card.id||0)}${card.review?'<small class="warn">'+esc(card.issue||'Review match')+'</small>':''}</div>
      ${num('count-board-'+i,card.count)}
    </div>`).join('')}</div>`
}
function open(next,keep=false){
  if(!keep){draft=structuredClone(state);notice=''}
  mode=next
  const scroll=keep&&modal.open?modal.querySelector('.body')?.scrollTop:0
  const body=next==='import'?`<div class="drop">${icon('upload')}<h2>Paste or drop an enemy screenshot</h2>
    <p>Include the full enemy panel with both Power values and row labels.</p>${btn('browse','Choose screenshot','upload','primary')}</div>`:
    next==='reset'?'<p>Replace your battle with the supplied example?</p>':
    next==='clearBattle'?'<p>Clear the saved enemy lineup, Power readings and siege flag?</p>':editor()
  const title={import:'Import screenshot',enemy:'Review enemy lineup',reset:'Restore sample',clearBattle:'Clear battle'}[next]
  modal.innerHTML=`<div class="top"><h2>${title}</h2>${btn('cancel','','close','plain')}</div><div class="body">${body}</div>
  <div class="bottom"><span id="notice" class="warn">${esc(notice)}</span>${btn('cancel',next==='import'?'Close':'Cancel',null,'plain')}${next==='import'?'':btn('save',title==='Review enemy lineup'?'Save lineup':title,'check','primary')}</div>`
  if(!modal.open)modal.showModal()
  modal.querySelector('.body').scrollTop=scroll||0
}
function alertDraft(t){notice=t;if(modal.open)$('#notice').textContent=t;else tell(t)}
let importVersion=0
function commit(){
  if(mode==='reset')draft=sample()
  if(mode==='clearBattle')draft=emptyBattle()
  for(const [field,label] of [['enemyPower','Enemy Power'],['required','Required Power']]){
    const value=draft[field]
    if(value!==null&&(!Number.isSafeInteger(value)||value<0)){
      return alertDraft('Enter a valid '+label+' or leave it blank.')
    }
  }
  if(draft.board.some(c=>!c.id&&c.count))return alertDraft('Choose a troop for the nonzero count in the empty slot.')
  if(draft.board.some(c=>c.id&&(!Number.isSafeInteger(c.count)||c.count<1))){
    return alertDraft('Enter a positive count for each occupied slot.')
  }
  for(const card of draft.board)card.review=false
  draft.review=false
  state=draft
  importVersion++
  enemyChoice=null
  save()
  modal.close()
  location.hash='formation'
  render()
}
async function importImages(files){
  if(!files.length)return
  if(files.length!==1)return alertDraft('Import one enemy screenshot at a time.')
  const version=++importVersion
  try{
    const src=await pixels(files[0])
    if(version!==importVersion)return
    draft={...emptyBattle(),...read(src)}
    notice=''
    open('enemy',true)
  }catch(err){
    if(version===importVersion)alertDraft('Could not read the enemy panel. '+err.message)
  }
}
document.addEventListener('paste',e=>{
  if(e.clipboardData.files.length){e.preventDefault();importImages([...e.clipboardData.files])}
})
document.addEventListener('dragover',e=>e.preventDefault())
document.addEventListener('drop',e=>{e.preventDefault();importImages([...e.dataTransfer.files])})
$('#files').onchange=e=>{importImages([...e.target.files]);e.target.value=''}
document.addEventListener('input',e=>{
  const t=e.target
  if(t.id==='enemySearch'){enemyQuery=t.value;refreshEnemyList();return}
  if(t.id==='search'){query=t.value;$('#list').innerHTML=list();return}
  if(!modal.contains(t))return
  if(t.name==='name')draft.name=t.value.trim()||'New battle'
  if(t.type==='number'){
    const value=t.value===''?null:Number(t.value)
    if(t.name.startsWith('count-')){
      const [_,which,i]=t.name.split('-')
      draft[which][i].count=value
    }else draft[t.name]=value
  }
})
document.addEventListener('change',e=>{
  const t=e.target
  if(t.name==='enemyFilter'){enemyFilter=t.value;refreshEnemyList();return}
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
  if(a==='cancel')modal.close()
  else if(a==='save')commit()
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
  else open(a)
})
window.onhashchange=()=>{render();window.scrollTo(0,0)}
try{
  db=await (await fetch('data.json')).json()
  units=structuredClone(db.troops)
  pics=await Promise.all(['a47d0d15','986d8dcc','2fb9eac1','776f2327','watchtower'].map(f=>pixels('samples/'+f+'.png')))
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
  if(state){
    const saved=state
    state=emptyBattle()
    for(const field of Object.keys(state)){
      if(Object.hasOwn(saved,field))state[field]=saved[field]
    }
    if(Object.hasOwn(saved,'reserves'))save()
  }else state=sample()
  render()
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

