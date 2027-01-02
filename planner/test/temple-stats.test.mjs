import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newSession,newRun,startRun,finishRun,running,estimateTiming} from '../public/temple-store.mjs'
import {statistics,inPeriod,infusers} from '../public/temple-stats.mjs'

const minute=60000
const orb=count=>({name:'Divine Orb',count})
function complete(s,start,end,loot){
  const run=startRun(s,start*minute)
  run.loot=loot
  finishRun(s,run,end*minute)
  return run
}

test('only starting a run starts timing and finishing it does not end the session',()=>{
  const s=newSession('Timing')
  assert.equal(s.runs.length,0)
  const one=startRun(s,100)
  assert.equal(startRun(s,200),null)
  finishRun(s,s.start,210)
  finishRun(s,s.snapshot,220)
  assert.equal(running(s),one)
  finishRun(s,one,500)
  const two=startRun(s,650)
  finishRun(s,one,800)
  assert.equal(one.endedAt,500)
  assert.equal(running(s),two)
  finishRun(s,two,850)
  assert.equal(s.endedAt,null)
  s.endedAt=900
  assert.equal(startRun(s,1000),null)
})

test('session rates use completed runs and cumulative gains, records distinguish elapsed from active time',()=>{
  const s=newSession('A')
  s.created=0
  s.start.loot=[orb(1)]
  complete(s,2,12,[orb(5)])
  complete(s,17,37,[orb(12)])
  s.endedAt=40*minute
  const t=newSession('B')
  t.created=60*minute
  complete(t,60,72,[orb(8)])
  t.endedAt=80*minute
  const u=newSession('Open')
  u.created=100*minute
  complete(u,100,105,[orb(1)])
  startRun(u,106*minute).loot=[orb(200)]
  const data=statistics([s,t,u],110*minute)
  assert.deepEqual(data.runs.map(r=>r.value),[4,7,8,1])
  assert.equal(data.value,20)
  assert.equal(data.list[0].hourly,22)
  assert.equal(data.list[0].idle,10*minute)
  assert.equal(data.list[2].idle,minute)
  assert.equal(data.duration,47*minute)
  assert.equal(data.elapsed,70*minute)
  assert.equal(data.hourly,20*60/47)
  assert.equal(data.elapsedHourly,20*60/70)
  assert.equal(data.meanRunTime,47*minute/4)
  assert.equal(data.meanRunValue,5)
  assert.equal(data.meanSessionTime,30*minute)
  assert.equal(data.meanSessionValue,9.5)
  assert.equal(data.richestRun.session,t)
  assert.equal(data.richestSession.session,s)
  assert.equal(data.fastestRun.session,u)
  assert.equal(data.fastestSession.session,t)
  assert.equal(data.bestRate.session,t)
  assert.equal(data.currencies[0].hits,4)
})

test('Infuser odds use valid increases, with nine singles plus observed doubles',()=>{
  const s=newSession('Drops')
  const bag=(...counts)=>counts.map((count,i)=>({name:infusers[i],count}))
  s.start.loot=bag(1,0,0,0)
  s.rates.set(infusers[0].toLowerCase(),{units:2,divines:1})
  complete(s,1,2,bag(5,2,3,0))
  complete(s,2,3,bag(9,4,8,1))
  complete(s,3,4,bag(9,5,8,1))
  // Eighteen units must all be pairs, so this distribution is impossible.
  complete(s,4,5,bag(14,10,12,5))
  const data=statistics([s])
  const f=data.infusers
  assert.equal(f.total,40)
  assert.equal(f.valid,2)
  assert.equal(f.opportunities,18)
  assert.equal(f.observed,21)
  assert.equal(f.doubleRate,3/18)
  assert.equal(f.expected,41.4)
  assert.deepEqual(f.types.map(t=>t.chance),[8/21,4/21,8/21,1/21])
  assert.deepEqual(f.types.map(t=>t.hits),[2,2,2,1])
  assert.equal(f.types[0].value,6.5)
  assert.equal(data.missing,true)
  assert.equal(statistics([]).infusers.doubleRate,null)
})

test('legacy timing uses first inventory, next run or final inventory and leaves unsupported times unknown',()=>{
  const s=newSession('Legacy')
  delete s.endedAt
  s.created=100
  s.runs=[100,400,800].map((t,i)=>({...newRun(i+1,t),loot:[orb(i+1)]}))
  s.runs[0].shots=[{type:'temple',created:140},{type:'inventory',created:280},{type:'inventory',created:300}]
  s.snapshot.shots=[{type:'inventory',created:1100}]
  const unknown=structuredClone(s)
  unknown.snapshot.shots=[]
  estimateTiming(s)
  assert.deepEqual(s.runs.map(r=>r.endedAt),[280,800,1100])
  assert.equal(s.endedAt,1100)
  assert.equal(statistics([s]).estimated,true)
  assert.equal(statistics([s]).duration,880)
  estimateTiming(unknown)
  const data=statistics([unknown])
  assert.equal(running(unknown),undefined)
  assert.equal(data.untimed,1)
  assert.equal(data.value,3)
  assert.equal(data.fastestSession,null)
  assert.equal(data.elapsedHourly,null)
  assert.equal(data.hourly,2*3600000/580)
})

test('date windows follow local midnight and custom dates include the entire final day',()=>{
  const now=new Date(2026,2,10,12)
  const testDate=(day,range)=>inPeriod(+new Date(2026,2,day,23,59,59,999),{range},now)
  assert.equal(testDate(10,'today'),true)
  assert.equal(testDate(9,'yesterday'),true)
  assert.equal(testDate(10,'yesterday'),false)
  assert.equal(testDate(4,'7'),true)
  assert.equal(testDate(3,'7'),false)
  assert.equal(testDate(2,'30'),true)
  const custom={range:'custom',from:'2026-03-01',to:'2026-03-05'}
  assert.equal(inPeriod(+new Date(2026,2,5,23,59,59,999),custom,now),true)
  assert.equal(inPeriod(+new Date(2026,2,6),custom,now),false)
})
