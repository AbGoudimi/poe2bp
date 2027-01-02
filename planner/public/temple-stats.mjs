import {progress,divineValue,currencyKey,running} from './temple-store.mjs'
import {effectiveRates} from './temple-prices.mjs'

export const infusers=["Vaal Arcanist's Infuser","Vaal Armourer's Infuser","Vaal Blacksmith's Infuser","Vaal Catalysing Infuser"]
const infuserKeys=infusers.map(currencyKey)
const sum=(list,field)=>list.reduce((total,x)=>total+(x[field]??0),0)
const average=(list,field)=>list.length?sum(list,field)/list.length:null
const perHour=(amount,time)=>time>0?amount*3600000/time:null

export function inPeriod(created,period,now=new Date()){
  const {range,from,to}=period
  if(range==='all')return true
  if(range==='custom'){
    const start=from?new Date(from+'T00:00:00').getTime():-Infinity
    const end=to?new Date(to+'T23:59:59.999').getTime():Infinity
    return created>=start&&created<=end
  }
  const day=offset=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset).getTime()
  if(range==='yesterday')return created>=day(-1)&&created<day(0)
  const days=range==='today'?1:Number(range)
  return created>=day(1-days)&&created<day(1)
}

function sessionStats(s,now){
  const {byRun}=progress(s,s.start)
  const rates=effectiveRates(s)
  const active=running(s)
  const runs=[]
  for(const r of s.runs){
    if(r===active||(r.estimated&&!r.loot.length&&!r.shots.length))continue
    const loot=byRun.get(r.number).map(item=>({...item,value:divineValue(item,rates)}))
    const value=sum(loot,'value')
    const duration=r.endedAt>r.created?r.endedAt-r.created:null
    const drops=infusers.map(()=>0)
    for(const item of loot){
      const i=infuserKeys.indexOf(currencyKey(item.name))
      if(i>=0)drops[i]+=item.count
    }
    const count=drops.reduce((a,b)=>a+b,0)
    // Each double contributes two units of the same type.
    const minOpportunities=drops.reduce((total,n)=>total+Math.ceil(n/2),0)
    runs.push({session:s,number:r.number,created:r.created,duration,estimated:r.estimated,loot,value,
      missing:loot.some(i=>i.value===null),hourly:perHour(value,duration),drops,count,valid:count>=9&&minOpportunities<=9})
  }
  const timed=runs.filter(r=>r.duration)
  const duration=sum(timed,'duration'),value=sum(runs,'value')
  const elapsed=s.estimated&&!runs.at(-1)?.duration?null:Math.max(0,(s.endedAt??now)-s.created)
  const idle=elapsed==null||timed.length!==runs.length?null:Math.max(0,elapsed-duration-(active?now-active.created:0))
  return {session:s,created:s.created,runs,active,duration,elapsed,idle,value,
    closed:!!s.endedAt,missing:runs.some(r=>r.missing),hourly:perHour(sum(timed,'value'),duration)}
}

function lootStats(runs){
  const items=new Map()
  for(const run of runs)for(const item of run.loot){
    const id=currencyKey(item.name)
    if(!items.has(id))items.set(id,{name:item.name,value:0,count:0,hits:0,missing:false})
    const row=items.get(id)
    row.value+=item.value??0
    row.count+=item.count
    row.hits++
    row.missing||=item.value===null
  }
  return items
}

function infuserStats(runs,items){
  // Each opportunity awards one type, sometimes twice. Inventory captures
  // reveal the total doubles, but cannot identify which type doubled.
  const valid=runs.filter(r=>r.valid)
  const opportunities=valid.length*9
  const observed=sum(valid,'count')
  const types=infusers.map((name,i)=>{
    const units=valid.reduce((total,r)=>total+r.drops[i],0)
    const item=items.get(currencyKey(name))
    return {name,count:item?.count??0,value:item?.value??0,missing:item?.missing,
      chance:observed?units/observed:null,hits:valid.filter(r=>r.drops[i]>0).length}
  })
  return {types,valid:valid.length,observed,opportunities,expected:runs.length*9*1.15,
    total:sum(runs,'count'),doubleRate:opportunities?(observed-opportunities)/opportunities:null}
}

function record(rows,field,smallest=false){
  return rows.reduce((best,r)=>{
    if(r[field]==null)return best
    if(!best||(smallest?r[field]<best[field]:r[field]>best[field]))return r
    return best
  },null)
}

export function statistics(sessions,now=Date.now()){
  const list=sessions.map(s=>sessionStats(s,now))
  const closed=list.filter(s=>s.closed&&s.runs.length)
  const timedSessions=closed.filter(s=>s.elapsed>0)
  const runs=list.flatMap(s=>s.runs)
  const timed=runs.filter(r=>r.duration)
  const items=lootStats(runs)
  const value=sum(runs,'value'),duration=sum(timed,'duration')
  const measured=list.filter(s=>s.elapsed>0)
  const elapsed=measured.length?sum(measured,'elapsed'):list.length?null:0
  return {list,runs,value,duration,elapsed,closed:list.filter(s=>s.closed).length,
    hourly:perHour(sum(timed,'value'),duration),elapsedHourly:perHour(sum(measured,'value'),elapsed),
    meanRunTime:average(timed,'duration'),meanRunValue:average(runs,'value'),
    meanSessionTime:average(timedSessions,'elapsed'),meanSessionValue:average(closed,'value'),
    fastestRun:record(timed,'duration',true),fastestSession:record(timedSessions,'elapsed',true),
    richestRun:record(runs,'value'),richestSession:record(closed,'value'),bestRate:record(closed,'hourly'),
    missing:runs.some(r=>r.missing),estimated:runs.some(r=>r.estimated),untimed:runs.length-timed.length,
    currencies:[...items.values()],infusers:infuserStats(runs,items)}
}
