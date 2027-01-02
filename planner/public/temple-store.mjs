export function newRun(number){
  return {number,created:Date.now(),shots:[],loot:[]}
}

export function newSession(name,rates){
  return {id:crypto.randomUUID(),name,created:Date.now(),runs:[newRun(1)],snapshot:newRun(0),start:newRun(-1),rates:new Map(rates)}
}

export const currencyKey=name=>name.trim().toLowerCase()
export function divineValue({name,count},rates){
  const key=currencyKey(name)
  if(key==='divine orb')return count
  const rate=rates?.get(key)
  if(!rate||!(rate.units>0&&rate.divines>0))return null
  const value=count*rate.divines/rate.units
  return Number.isFinite(value)?value:null
}

export function valuation(items,rates){
  let value=0,missing=0
  for(const item of items){
    const amount=divineValue(item,rates)
    if(amount===null)missing++
    else value+=amount
  }
  return {value,missing}
}

// Stacks in one screenshot add up. Further screenshots show the same bag.
function inventory(run){
  const result=new Map(),images=new Map()
  for(const {name,count,source} of run.loot){
    if(!name.trim()||!Number.isSafeInteger(count)||count<=0)continue
    const key=currencyKey(name)
    if(!result.has(key))result.set(key,{name:name.trim(),count:0})
    if(!images.has(source))images.set(source,new Map())
    const stacks=images.get(source)
    stacks.set(key,(stacks.get(key)||0)+count)
  }
  for(const [id,stacks] of images){
    if(!id)continue
    for(const [key,count] of stacks){
      const item=result.get(key)
      item.count=Math.max(item.count,count)
    }
  }
  // Manual rows fill in stacks missed by the reader.
  for(const [key,count] of images.get(undefined)||[])result.get(key).count+=count
  return result
}

// Recompute from the raw observations so earlier edits also fix later gains.
export function progress(session,current){
  const start=inventory(session.start)
  const highest=new Map(start)
  const byRun=new Map(),lower=[]
  let observed=false
  for(const run of session.runs){
    const gains=[]
    byRun.set(run.number,gains)
    const bag=inventory(run)
    if(run===current)observed=bag.size>0
    for(const [key,item] of bag){
      const before=highest.get(key)?.count||0
      if(item.count>before){
        highest.set(key,item)
        gains.push({name:item.name,count:item.count-before,before})
      }else if(run===current&&item.count<before)lower.push(item.name)
    }
  }
  const earned=[]
  for(const [key,item] of highest){
    const count=item.count-(start.get(key)?.count||0)
    if(count>0)earned.push({name:item.name,count})
  }
  const sorted=items=>items.sort((a,b)=>a.name.localeCompare(b.name))
  const selected=current.number>0?byRun.get(current.number):[...inventory(current).values()]
  return {earned:sorted(earned),selected:sorted(selected),observed,lower,byRun}
}

export function removeShot(run,id){
  run.shots=run.shots.filter(shot=>shot.id!==id)
  run.loot=run.loot.filter(entry=>entry.source!==id)
}

let connection
function open(){
  return connection??=new Promise((resolve,reject)=>{
    const request=indexedDB.open('poe2bp-temple',1)
    request.onupgradeneeded=()=>{
      request.result.createObjectStore('sessions',{keyPath:'id'})
      request.result.createObjectStore('images')
    }
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(request.error)
  }).catch(error=>{connection=null;throw error})
}

async function read(store,id){
  const db=await open()
  return new Promise((resolve,reject)=>{
    const source=db.transaction(store).objectStore(store)
    const req=id?source.get(id):source.getAll()
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
}

export async function loadSessions(){
  const sessions=await read('sessions')
  for(const session of sessions){
    session.start??=newRun(-1)
    session.rates??=new Map()
  }
  return sessions.sort((a,b)=>b.created-a.created)
}
export const loadImage=id=>read('images',id)

// Commit metadata and its image changes together so failed writes never orphan a photo.
export async function saveSession(session,{add,remove=[],erase=false}={}){
  const db=await open()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['sessions','images'],'readwrite')
    const sessions=tx.objectStore('sessions'),images=tx.objectStore('images')
    const current=sessions.get(session.id)
    tx.oncomplete=resolve
    tx.onabort=()=>reject(tx.error||Error('Session changed in another tab.'))
    current.onsuccess=()=>{
      if(current.result?.revision!==session.revision)return tx.abort()
      if(erase)sessions.delete(session.id)
      else{
        session.revision=(session.revision||0)+1
        sessions.put(session)
      }
      if(add)images.add(add.file,add.id)
      for(const id of remove)images.delete(id)
    }
  })
}
