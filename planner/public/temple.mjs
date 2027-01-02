import {esc,fmt,icon,tell} from './ui.mjs'
import {run as recognize} from './work.mjs'
import {newSession,startRun,finishRun,running,progress,removeShot,loadSessions,loadImage,saveSession,currencyKey,divineValue,valuation} from './temple-store.mjs'
import {dashboard,duration} from './temple-dashboard.mjs'
import {currencyNames} from './currency.mjs'
import {leagues,loadMarket,effectiveRates} from './temple-prices.mjs'

const root=document.querySelector('#temple')
let sessions,session,current,category='inventory',busy=false
let view='home'
const filters={range:'all',from:'',to:'',metric:'value',sort:'value'}
let writes=Promise.resolve(),pending=0
const urls=new Map()
const date=t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
const button=(action,text,symbol,cls='')=>`<button type="button" class="${cls}" data-temple="${action}">${symbol?icon(symbol):''}${text}</button>`
const title=run=>run.number<0?'Starting inventory':run.number?'Run '+run.number:'Full session'
const photos=()=>current.shots.filter(s=>s.type===category)

function release(){
  for(const url of urls.values())URL.revokeObjectURL(url)
  urls.clear()
}
function select(s,r=s?.runs.at(-1)||s?.start){
  session=s
  current=r
  category='inventory'
  release()
}
function navigate(page,s=session,r,replace=false){
  view=page
  select(s,r)
  const hash=page==='home'?'#home':'#'+page+'/'+s.id
  if(location.hash!==hash)history[replace?'replaceState':'pushState'](null,'',hash)
  draw()
  window.scrollTo(0,0)
}
function route(){
  const [page,id]=location.hash.slice(1).split('/')
  const s=sessions.find(s=>s.id===id)
  view=s&&['stats','session'].includes(page)?page:'home'
  select(s||sessions[0])
}
async function reload(){
  sessions=await loadSessions()
  const selected=sessions.find(s=>s.id===session?.id)||sessions[0]
  select(selected,selected?.runs.find(r=>r.number===current?.number))
  if(!session)view='home'
}
async function mount(){
  root.onclick=click
  root.onchange=change
  root.onsubmit=submit
  root.innerHTML='<p class="wrapCard">Loading temple sessions…</p>'
  try{
    await reload()
    route()
    draw()
  }catch{
    root.innerHTML='<p class="wrapCard">Temple storage is unavailable. Enable site storage and reload to save sessions.</p>'
  }
}

function storageStatus(){
  const note=root.querySelector('.storage-note')
  if(note)note.textContent=busy?'Saving screenshots…':pending?'Saving changes…':'Saved in this browser · Shared across profiles · Excluded from profile backups'
}
window.addEventListener('beforeunload',event=>{
  if(!pending&&!busy)return
  event.preventDefault()
  event.returnValue=true
})
function persist(options){
  const target=session
  pending++
  storageStatus()
  // Keep successive text edits ordered, even when a field loses focus to a button.
  writes=writes.then(()=>saveSession(target,options)).then(()=>true).catch(async error=>{
    tell(error.name==='QuotaExceededError'?'Storage full. The last change was not saved.':'Could not save. '+error.message)
    await reload()
    draw()
    return false
  }).finally(()=>{
    pending--
    storageStatus()
  })
  return writes
}

const divFormat=new Intl.NumberFormat('en-US',{maximumFractionDigits:4})
const divText=value=>(value>0&&value<.0001?'&lt;0.0001':divFormat.format(value))+' div'
function price(items,rates){
  const {value,missing}=valuation(items,rates)
  const amount=missing&&missing===items.length?'Unpriced':divText(value)
  return `<b>${amount}</b>${missing?`<small class="warn">${missing} missing rate${missing===1?'':'s'}</small>`:''}`
}
function summary(items,rates,observed=false){
  if(!items.length)return `<p class="quiet">${observed?'No new currency this run.':'No currency recorded yet.'}</p>`
  return items.map(({name,count,before})=>{
    const value=divineValue({name,count},rates)
    return `<div><span>${esc(name)}${before===undefined?'':` <small>${fmt(before)} → ${fmt(before+count)}</small>`}</span>
      <span class="stack-value"><strong>${before===undefined?'':'+'}${fmt(count)}</strong>
      ${value===null?`<button class="plain" data-temple="rates" data-rate="${esc(name)}" aria-label="Set rate for ${esc(name)}">Set rate</button>`:'<small>'+divText(value)+'</small>'}</span></div>`
  }).join('')
}
function refreshTotals(){
  const {earned,selected,observed,lower,byRun}=progress(session,current)
  const rates=effectiveRates(session)
  root.querySelector('#session-value').innerHTML=price(earned,rates)
  root.querySelector('#run-value').innerHTML=price(selected,rates)
  root.querySelector('#market-info').textContent=marketInfo(session.market)
  for(const el of root.querySelectorAll('[data-run-price]')){
    el.innerHTML=price(byRun.get(+el.dataset.runPrice),rates)
  }
  root.querySelector('#session-sum').innerHTML=summary(earned,rates)
  root.querySelector('#run-sum').innerHTML=summary(selected,rates,observed)+(lower.length?
    `<p class="quiet warn">Lower than an earlier count for ${esc(lower.join(', '))}. Check the stacks. The higher count is retained.</p>`:'')
}
function marketInfo(market){
  if(!market)return 'Manual rates only'
  const stale=Date.now()-Date.parse(market.updatedAt)>(market.league==='Standard'||market.league==='Hardcore'?36:3)*3600000
  return market.league+' · '+new Date(market.updatedAt).toLocaleString()+(stale?' · Older prices':'')
}
function leagueField(selected){
  return `<label>Price source<select name="priceLeague">${[...leagues,''].map(league=>
    `<option value="${league}" ${selected===league?'selected':''}>${league||'Manual only'}</option>`).join('')}</select></label>`
}
function sessionForm(rename=false){
  const suggested=rename?session.name:'Temple · '+date(Date.now())
  return `<form id="session-form">
    <label>Session name<input required name="sessionName" maxlength="80" value="${esc(suggested)}"></label>
    ${rename?'':leagueField(session?session.market?.league||'':leagues[0])}
    <button class="primary">${rename?'Save name':'Start session'}</button></form>`
}

function sidebar(){
  const live=running(session)
  return `<aside class="panel temple-side">
    <div class="temple-line"><label for="session-choice">Session</label>${button('rename','Rename','edit','plain')}</div>
    <select id="session-choice">${sessions.map(s=>`<option value="${s.id}" ${session===s?'selected':''}>${esc(s.name)}</option>`).join('')}</select>
    <button class="full-session" data-temple="select" data-number="-1" aria-pressed="${current===session.start}">${icon('grid')}Starting inventory</button>
    <div class="temple-line"><h3>Runs · ${session.runs.length}</h3>${session.endedAt?'':live?`<button data-temple="select" data-number="${live.number}" class="live-time" data-timer="${live.created}"></button>`:button('run','Start run','play','primary')}</div>
    <div class="run-list">${session.runs.slice().reverse().map(r=>`<button data-temple="select" data-number="${r.number}" aria-pressed="${r===current}"><span><b>${title(r)}</b><small>${r===live?'Running':(r.estimated?'≈ ':'')+duration(r.endedAt?r.endedAt-r.created:null)}</small></span><span data-run-price="${r.number}"></span></button>`).join('')}</div>
    <button class="full-session" data-temple="select" data-number="0" aria-pressed="${current===session.snapshot}">${icon('grid')}Full session</button>
    <h3>Session totals</h3><p class="quiet">Gained since the starting inventory</p>
    <div class="currency-sum" id="session-sum"></div>
    ${button('delete-session','Delete session',null,'plain danger')}
  </aside>`
}

function gallery(){
  const list=photos()
  const inventory=category==='inventory'
  return `<div class="temple-tabs">${['inventory','temple'].map(type=>`
    <button data-temple="${type}" aria-pressed="${category===type}">${icon(type==='inventory'?'grid':'temple')}${type==='inventory'?'Inventory':'Temple'} · ${current.shots.filter(s=>s.type===type).length}</button>`).join('')}</div>
    <button data-temple="choose" class="shot-drop" ${busy?'disabled':''}>${icon('upload')}
      <b>${busy?'Saving screenshots…':'Add '+category+' screenshots'}</b>
      <span>Choose files, drop here or paste with Ctrl+V</span>
    </button>
    <input type="file" id="temple-files" accept="image/png,image/jpeg,image/webp" multiple hidden>
    <p class="quiet">${inventory?'Crop to the full 12 × 5 bag. Multiple images use the highest total seen for each currency.':'Save the temple layout for reference. Temple images never change currency totals.'}</p>
    ${list.map((shot,i)=>`<div class="shot">
      <button data-temple="view" data-id="${shot.id}" aria-label="Enlarge ${category} ${i+1}"><img data-shot="${shot.id}" alt="${category} screenshot ${i+1}"></button>
      <div class="temple-line"><small>${inventory?'Inventory':'Temple'} ${i+1} · ${date(shot.created)}</small><button class="plain" data-temple="remove" data-id="${shot.id}">Remove</button></div>
      ${shot.warning?'<p class="warn">'+esc(shot.warning)+'</p>':''}</div>`).join('')}`
}

function row(item,index){
  const n=current.shots.filter(s=>s.type==='inventory').findIndex(s=>s.id===item.source)
  const label=n<0?'Manual':'#'+(n+1)+' · '+String.fromCharCode(65+Math.floor(item.slot/12))+(item.slot%12+1)
  return `<div class="loot-row" data-entry="${index}">
    <small class="${item.uncertain?'warn':''}" title="Screenshot number · row and column">${label}${item.crop?'<span class="stack-preview"></span>':''}</small>
    <input type="text" aria-label="Currency ${index+1}" placeholder="Identify item" maxlength="80" value="${esc(item.name)}">
    <input type="number" min="1" max="9999999" step="1" aria-label="Quantity ${index+1}" value="${item.count}">
    <button class="plain" aria-label="Remove currency ${index+1}" data-temple="remove-item">${icon('close')}</button>
  </div>`
}

function workspace(){
  const snapshot=current===session.snapshot,starting=current===session.start
  const active=running(session)===current
  const hint=starting?'Optional. Record your bag before Run 1 or leave it empty. Click Start run when you enter the temple.':
    snapshot?'Add a final inventory for comparison. These counts stay separate from run totals.':
    active?'An inventory screenshot ends this run. Temple screenshots keep the timer running.':
    date(current.created)+' · '+(current.estimated?'Estimated duration ':'Duration ')+duration(current.endedAt?current.endedAt-current.created:null)
  return `<section class="panel temple-run">
    <div class="temple-line run-head">
      <div><h2>${title(current)} ${active?`<span class="live-time" data-timer="${current.created}"></span>`:''}</h2><p class="quiet">${hint}</p></div>
      ${active?button('finish','Finish manually','check'):''}
      ${current.number>0?button('delete-run','Delete run',null,'plain danger'):''}
    </div>
    <div class="temple-values">
      <div><small>${starting?'Starting value':snapshot?'Snapshot value':'Gained this run'}</small><div id="run-value"></div></div>
      <div><small>Session earnings</small><div id="session-value"></div></div>
      ${button('rates','Exchange rates','edit')}
    </div>
    <div class="market-strip quiet"><span id="market-info"></span><a href="https://poe2economy.com/" target="_blank" rel="noopener">Price data from POE 2 Economy</a></div>
    <div class="run-body">
      <div class="run-images">${gallery()}
        <h3>${starting?'Starting amounts':snapshot?'Full-session inventory':'Gained this run'}</h3>
        <div class="currency-sum" id="run-sum"></div>
      </div>
      <div class="run-loot">
        <div class="temple-line"><h2>Currency</h2>${button('add','Add currency','plus')}</div>
        <p class="quiet">Enter the full stack counts visible in your bag. Gold labels need review. Unnamed items are excluded from totals.</p>
        ${current.loot.length?`<div class="loot-row loot-labels"><small>Source</small><small>Currency</small><small>Count</small></div>
        ${current.loot.map(row).join('')}`:'<div class="empty-loot">'+icon('grid')+'<p>Inventory stacks will appear here.</p></div>'}
      </div>
    </div>
  </section>`
}
function tick(){
  for(const el of root.querySelectorAll('[data-timer]')){
    const seconds=Math.floor(Math.max(0,Date.now()-Number(el.dataset.timer))/1000)
    el.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  }
}
function editor(){
  const active=running(session)
  return `<div class="temple-line editor-links">${button('home','All sessions','back','plain')}${button('stats','Session stats','chart')}</div>
    <section class="hero"><div><div class="league"><i></i>${session.endedAt?'Ended':'Open session'} · ${date(session.created)}</div><h1>${esc(session.name)}</h1></div>
    <div class="actions">${button('new','New session','plus')}${session.endedAt?'':button('end-session','End session','check')}</div></section>
    ${active&&active!==current?`<button class="running-notice" data-temple="select" data-number="${active.number}">Return to active ${title(active)} · <span data-timer="${active.created}"></span></button>`:''}
    <div class="temple-layout">${sidebar()}${workspace()}</div>`
}
function draw(){
  const editing=view==='session'&&session
  root.innerHTML=`${editing?editor():dashboard(sessions,view==='stats'?session:null,filters)}
    <p class="quiet storage-note" role="status"></p>
    <dialog id="temple-dialog"></dialog>`
  storageStatus()
  if(!editing)return
  tick()
  refreshTotals()
  if(busy)root.querySelectorAll('#session-choice,.loot-row input').forEach(field=>field.disabled=true)
  for(const img of root.querySelectorAll('[data-shot]'))showImage(img)
}

async function showImage(img){
  const id=img.dataset.shot
  if(!urls.has(id)){
    const blob=await loadImage(id).catch(()=>null)
    if(!img.isConnected)return
    if(!blob){img.alt='Image unavailable';return}
    urls.set(id,URL.createObjectURL(blob))
  }
  img.src=urls.get(id)
  for(const [i,item] of current.loot.entries()){
    if(item.source!==id||!item.crop)continue
    const {x,y,size,width,height}=item.crop
    const preview=root.querySelector(`[data-entry="${i}"] .stack-preview`)
    preview.style.backgroundImage='url('+img.src+')'
    preview.style.backgroundSize=`${100*width/size}% ${100*height/size}%`
    preview.style.backgroundPosition=`${100*x/(width-size)}% ${100*y/(height-size)}%`
  }
}

function dialog(content){
  const el=root.querySelector('dialog')
  el.className=''
  delete el.dataset.rename
  el.innerHTML=`<div class="top"><h2>${content.title}</h2>${button('close','Close','close','plain')}</div>${content.body}`
  el.showModal()
  return el
}

let catalog
async function loadCatalog(){
  catalog??=currencyNames(await (await fetch(new URL('./currency.json',import.meta.url))).json())
  return catalog
}
function showQuotes(form,market){
  form.quote=market
  form.querySelector('[role=status]').textContent=marketInfo(market)
  for(const row of form.querySelectorAll('[data-currency]')){
    const quote=market?.rates.get(currencyKey(row.dataset.currency))
    const label=row.querySelector('small')
    label.textContent=quote?quote.divines+' div each'+(quote.thin?' · Thin market':''):(market?'No quote':'')
    label.classList.toggle('warn',!!quote?.thin)
  }
}
async function refreshQuotes(form){
  const league=form.priceLeague.value
  const status=form.querySelector('[role=status]')
  status.textContent='Checking market prices…'
  form.querySelectorAll('select,button').forEach(field=>field.disabled=true)
  const market=await loadMarket(league,catalog||[],session.market)
  if(!form.isConnected)return
  form.querySelectorAll('select,button').forEach(field=>field.disabled=false)
  if(league&&!market){
    form.priceLeague.value=form.quote?.league||''
    status.textContent='No prices available for '+league+'. Kept '+marketInfo(form.quote)+'.'
    return
  }
  showQuotes(form,market)
}
async function editRates(focusName){
  const el=dialog({title:'Exchange rates',body:'<p class="body">Loading currencies…</p>'})
  const loading=el.querySelector('.body')
  try{
    await loadCatalog()
  }catch{tell('Catalog unavailable. Showing saved currencies only.')}
  if(!el.open||!loading.isConnected)return
  const names=new Map()
  function include(name){
    const key=currencyKey(name)
    if(key&&key!=='divine orb'&&!names.has(key))names.set(key,name.trim())
  }
  for(const r of [...session.runs,session.start,session.snapshot])for(const item of r.loot)include(item.name)
  for(const rate of session.rates.values())include(rate.name)
  const used=new Set(names.keys())
  for(const name of catalog||[])include(name)
  const rows=[...names].sort(([a,x],[b,y])=>Number(used.has(b))-Number(used.has(a))||x.localeCompare(y))
  loading.outerHTML=`<form id="rates-form">
    <div class="temple-line">${leagueField(session.market?.league||'')}${button('refresh-prices','Refresh prices')}</div>
    <p role="status" class="quiet"></p>
    <p class="quiet">Leave units blank to use market estimates. Enter a ratio to override a quote, such as 200 units for 1 Divine. Saving revalues this session.</p>
    <div class="rate-row"><span>Currency</span><span>Units</span><span>Divines</span></div>
    <div class="rates-list">
      <div class="rate-row"><span>Divine Orb</span><span>1</span><span>1</span></div>
      ${rows.map(([key,name])=>{
        const rate=session.rates.get(key)
        return `<div class="rate-row" data-currency="${esc(name)}"><span>${esc(name)}<small></small></span>
          <input type="number" min="0.00000001" step="any" aria-label="${esc(name)} units" placeholder="—" value="${rate?.units??''}">
          <input type="number" min="0.00000001" step="any" aria-label="${esc(name)} divines" placeholder="1" value="${rate?.divines??1}"></div>`
      }).join('')}
    </div>
    <div class="temple-line">${button('close','Cancel',null,'plain')}<button class="primary">Save rates</button></div>
  </form>`
  showQuotes(el.querySelector('form'),session.market)
  if(focusName){
    const row=[...el.querySelectorAll('[data-currency]')].find(row=>currencyKey(row.dataset.currency)===currencyKey(focusName))
    row?.querySelector('input').focus()
  }
}
async function submit(e){
  e.preventDefault()
  if(busy)return
  if(e.target.id==='rates-form'){
    const rates=new Map()
    for(const row of e.target.querySelectorAll('[data-currency]')){
      const name=row.dataset.currency
      const [units,divines]=[...row.querySelectorAll('input')].map(input=>input.valueAsNumber)
      if(units>0)rates.set(currencyKey(name),{name,units,divines:divines||1})
    }
    session.rates=rates
    session.market=e.target.quote
    e.target.closest('dialog').close()
    refreshTotals()
    await persist()
    return
  }
  const name=e.target.sessionName.value.trim()
  if(!name)return e.target.sessionName.select()
  const rename=e.target.closest('dialog')?.dataset.rename
  if(rename)session.name=name
  else{
    const league=e.target.priceLeague.value
    const next=newSession(name,session?.rates)
    if(league){
      const form=e.target
      form.querySelectorAll('input,select,button').forEach(field=>field.disabled=true)
      form.querySelector('button').textContent='Loading prices…'
      const market=await loadMarket(league,await loadCatalog().catch(()=>[]),session?.market)
      if(!form.isConnected||form.closest('dialog:not([open])'))return
      if(!market){
        form.querySelectorAll('input,select,button').forEach(field=>field.disabled=false)
        form.querySelector('button').textContent='Start session'
        let note=form.querySelector('[role=status]')
        if(!note){note=document.createElement('p');note.role='status';note.className='warn';form.append(note)}
        note.textContent='No quotes available for '+league+'. Choose another league or Manual only.'
        return
      }
      next.market=market
    }
    sessions.unshift(next)
    navigate('session',next)
    return persist()
  }
  draw()
  await persist()
}
function change(e){
  const field=e.target
  if(field.dataset.filter){
    filters[field.dataset.filter]=field.value
    draw()
    return
  }
  if(field.name==='priceLeague'&&field.form.id==='rates-form')return refreshQuotes(field.form)
  if(field.id==='temple-files'){
    const files=[...field.files]
    field.value=''
    return importImages(files)
  }
  if(field.id==='session-choice'){
    return navigate('session',sessions.find(s=>s.id===field.value),undefined,true)
  }
  const row=field.closest('[data-entry]')
  if(!row)return
  const entry=current.loot[row.dataset.entry]
  if(field.type==='number'){
    if(!field.value||!field.validity.valid){
      field.value=entry.count
      return tell('Use a whole count between 1 and 9,999,999.')
    }
    entry.count=field.valueAsNumber
  }else entry.name=field.value=field.value.trim()
  entry.uncertain=!entry.name
  row.querySelector('small').classList.toggle('warn',entry.uncertain)
  refreshTotals()
  persist()
}
async function click(e){
  const b=e.target.closest('[data-temple]')
  if(!b)return
  const {temple:action,id,number}=b.dataset
  if(action==='close')return root.querySelector('dialog').close()
  if(busy)return tell('Wait for the screenshots to finish saving.')
  if(action==='home')return navigate('home')
  if(action==='clear-filter'){
    filters.range='all'
    return draw()
  }
  if(['stats','resume','open-run'].includes(action)){
    const target=id?sessions.find(s=>s.id===id):session
    return navigate(action==='stats'?'stats':'session',target,target.runs.find(r=>r.number===+number))
  }
  if(action==='rates')return editRates(b.dataset.rate)
  if(action==='refresh-prices'){
    if(!b.form.priceLeague.value)b.form.priceLeague.value=leagues[0]
    return refreshQuotes(b.form)
  }
  if(action==='new'||action==='rename'){
    const rename=action==='rename'
    const el=dialog({title:rename?'Rename session':'New session',body:sessionForm(rename)})
    if(rename)el.dataset.rename='true'
    el.querySelector('input').select()
    return
  }
  if(action==='choose')return root.querySelector('#temple-files').click()
  if(action==='view'){
    if(!urls.has(id))return
    const el=dialog({title:title(current)+' · '+category,body:`<div class="body"><img src="${urls.get(id)}" alt="Saved ${category}"></div>`})
    el.classList.add('picture')
    return
  }
  if(action==='inventory'||action==='temple'){
    category=action
    draw()
    return
  }
  if(action==='select'){
    select(session,number==='-1'?session.start:number==='0'?session.snapshot:session.runs.find(r=>r.number===+number))
    draw()
    return
  }
  let options={}
  if(action==='run'){
    const r=startRun(session)
    if(!r)return
    select(session,r)
  }else if(action==='finish'){
    finishRun(session,current)
  }else if(action==='end-session'){
    if(running(session))return tell('Finish the active run with an inventory screenshot or click Finish manually first.')
    session.endedAt=Date.now()
    navigate('stats',session)
    return persist()
  }else if(action==='add'){
    current.loot.push({name:'',count:1})
  }else if(action==='remove-item'){
    current.loot.splice(+b.closest('[data-entry]').dataset.entry,1)
  }else if(action==='remove'){
    if(!confirm('Remove this screenshot and its currency entries?'))return
    removeShot(current,id)
    options.remove=[id]
    release()
  }else if(action==='delete-run'){
    if(!confirm('Delete '+title(current)+' and all its screenshots and currency?'))return
    options.remove=current.shots.map(s=>s.id)
    session.runs.splice(session.runs.indexOf(current),1)
    select(session)
  }else if(action==='delete-session'){
    if(!confirm('Delete “'+session.name+'” and all its runs and screenshots?'))return
    options.remove=[session.start,session.snapshot,...session.runs].flatMap(r=>r.shots.map(s=>s.id))
    options.erase=true
    const saved=persist(options)
    sessions.splice(sessions.indexOf(session),1)
    navigate('home',sessions[0]||null)
    await saved
    return
  }else return
  draw()
  if(action==='add')root.querySelector('.loot-row:last-child input').focus()
  await persist(options)
}

async function attach(file,created){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPEG or WebP screenshot.')
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))).join('-')
  if(photos().some(s=>s.hash===hash))throw Error('This screenshot is already saved here.')
  const shot={id:crypto.randomUUID(),type:category,created,hash}
  const image=await createImageBitmap(file)
  let loot=[]
  try{
    if(image.width*image.height>25000000)throw Error('Crop the image to under 25 megapixels.')
    if(category==='inventory'){
      const c=document.createElement('canvas')
      c.width=image.width;c.height=image.height
      const ctx=c.getContext('2d')
      ctx.drawImage(image,0,0)
      const pic=ctx.getImageData(0,0,c.width,c.height)
      try{
        loot=await recognize('temple',{kind:'currency',pic})
        if(!loot.some(item=>item.name))shot.warning='No currency matched. Try a closer crop or add currency manually.'
      }catch{
        shot.warning='Reader unavailable. Add currency manually.'
      }
    }
  }finally{image.close()}
  current.shots.push(shot)
  if(shot.type==='inventory')finishRun(session,current,created)
  current.loot.push(...loot.map(item=>({...item,source:shot.id})))
  return persist({add:{id:shot.id,file}})
}

async function importImages(files){
  if(root.querySelector('dialog[open]'))return
  if(view!=='session'||!current)return tell('Open a session before adding screenshots.')
  if(busy)return tell('Wait for the screenshots to finish saving.')
  const captured=Date.now()
  busy=true
  draw()
  try{
    for(const file of files){
      try{if(!await attach(file,captured))break}
      catch(error){tell(error.message)}
    }
  }finally{
    busy=false
    if(queuedRoute){route();queuedRoute=false}
    draw()
  }
}

let queuedRoute=false
window.addEventListener('hashchange',()=>{
  if(!sessions||location.hash==='#temple-sources')return
  if(busy){queuedRoute=true;return}
  route()
  draw()
})
setInterval(tick,1000)
document.addEventListener('paste',e=>{
  if(e.clipboardData.files.length){e.preventDefault();importImages([...e.clipboardData.files])}
})
document.addEventListener('dragover',e=>e.preventDefault())
document.addEventListener('drop',e=>{e.preventDefault();importImages([...e.dataTransfer.files])})
mount()
