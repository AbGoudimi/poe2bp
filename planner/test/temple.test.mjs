import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inventoryGrid,readInventory} from '../public/currency.mjs'
import {newSession,newRun,startRun,removeShot,progress,valuation} from '../public/temple-store.mjs'
import {snapshot,latest,effectiveRates} from '../public/temple-prices.mjs'

const json=name=>JSON.parse(readFileSync(new URL('../public/'+name+'.json',import.meta.url)))
const catalog=json('currency'),{digits}=json('calibration')

test('price snapshots filter invalid, unknown and cross-league prices and retain newer observations',()=>{
  const names=['Exalted Orb','Divine Orb','Chaos Orb','Greater Exalted Orb','Chance Shard']
  const league='Standard'
  const feed={league,updatedAt:'2025-01-01T00:00:00Z',items:[
    {name:'Exalted Orb',divine:.005},{name:'Divine Orb',divine:500},
    {name:'Unknown',divine:1},{name:'Chance Shard',divine:-1},
    {name:'Chaos Orb',divine:'0.01'},{name:'Greater Exalted Orb',divine:.12,thinMarket:true}
  ]}
  const market=snapshot(feed,league,names)
  assert.equal(market.rates.size,2)
  assert.equal(market.rates.get('greater exalted orb').thin,true)
  assert.equal(snapshot(feed,'Hardcore',names),null)
  assert.equal(snapshot({...feed,updatedAt:null},league,names),null)
  const stale=snapshot({...feed,updatedAt:'2024-12-31T00:00:00Z'},league,names)
  assert.equal(latest(league,stale,null,market),market)
  assert.equal(latest('Hardcore',market),null)
  const session=newSession('Prices')
  session.market=market
  const items=[{name:'Exalted Orb',count:100},{name:'Divine Orb',count:2}]
  assert.equal(valuation(items,effectiveRates(session)).value,2.5)
  session.rates.set('exalted orb',{units:100,divines:1})
  assert.equal(valuation(items,effectiveRates(session)).value,3)
  assert.equal(market.rates.get('exalted orb').divines,.005)
})

test('session gains use cumulative bags, grouping stacks by image, name and tier',()=>{
  const session=newSession('Morning')
  const first=startRun(session),second=newRun(2)
  session.runs.push(second)
  first.shots.push({id:'a'},{id:'b'})
  first.loot.push({name:'Exalted Orb',count:17,source:'a'},{name:'Exalted Orb',count:20,source:'a'},
    {name:'Exalted Orb',count:20,source:'b'},{name:'',count:2})
  second.loot.push({name:' exalted orb ',count:40,source:'c'},{name:'Exalted Orb',count:1},{name:'Greater Exalted Orb',count:1})
  session.snapshot.loot.push({name:'Exalted Orb',count:90})
  assert.deepEqual(progress(session,first).selected,[{name:'Exalted Orb',count:37,before:0}])
  assert.deepEqual(progress(session,second).selected.map(i=>i.count),[4,1])
  assert.deepEqual(progress(session,second).earned.map(i=>i.count),[41,1])
  assert.deepEqual(progress(session,session.snapshot).selected,[{name:'Exalted Orb',count:90}])
  removeShot(first,'a')
  assert.deepEqual(first.shots,[{id:'b'}])
  assert.equal(progress(session,second).selected[0].count,21)
  assert.equal(progress(session,second).earned[0].count,41)
})

test('starting inventory, missing screenshots and dips never create repeat gains',()=>{
  const session=newSession('Evening')
  const orb=count=>({name:'Divine Orb',count})
  session.start.loot=[orb(3)]
  session.runs=[6,6,0,4,8].map((n,i)=>({...newRun(i+1),loot:n?[orb(n)]:[]}))
  const results=()=>session.runs.map(r=>progress(session,r).selected[0]?.count||0)
  assert.deepEqual(results(),[3,0,0,0,2])
  assert.equal(progress(session,session.runs[1]).observed,true)
  assert.equal(progress(session,session.runs[2]).observed,false)
  assert.deepEqual(progress(session,session.runs[3]).lower,['Divine Orb'])
  assert.equal(progress(session,session.start).earned[0].count,5)
  session.runs[0].loot[0].count=5
  assert.deepEqual(results(),[2,1,0,0,2])
  session.start.loot=[]
  assert.deepEqual(results(),[5,1,0,0,2])
})

test('exchange ratios value gains per run, preserve fractions and flag missing tiers',()=>{
  const s=newSession('Rates')
  s.rates.set('exalted orb',{units:200,divines:1})
  s.rates.set('rare drop',{units:1,divines:2.5})
  const orb=count=>({name:'Exalted Orb',count})
  s.start.loot=[orb(20)]
  startRun(s).loot=[orb(70),{name:'Divine Orb',count:1}]
  s.runs.push({...newRun(2),loot:[orb(95),{name:'Rare drop',count:2},{name:'Greater Exalted Orb',count:4}]})
  const {selected,earned,byRun}=progress(s,s.runs[1])
  assert.deepEqual(valuation(byRun.get(1),s.rates),{value:1.25,missing:0})
  assert.deepEqual(valuation(selected,s.rates),{value:5.125,missing:1})
  assert.deepEqual(valuation(earned,s.rates),{value:6.375,missing:1})
  const next=newSession('Later',s.rates)
  next.rates.set('exalted orb',{units:100,divines:1})
  assert.equal(valuation(earned,next.rates).value,6.75)
  assert.equal(valuation(earned,s.rates).value,6.375)
})

// Build a cropped bag from local icon features and glyphs without needing a player screenshot.
function bag(){
  const width=886,height=390,data=new Uint8ClampedArray(width*height*4)
  function pixel(x,y,color){data.set(color,4*((y+13)*width+x+11))}
  for(let y=0;y<360;y++)for(let x=0;x<864;x++){
    if(x%72===0||y%72===0)pixel(x,y,[75,75,75])
  }
  function stack(slot,name,count,tier=0){
    const left=slot%12*72,top=Math.floor(slot/12)*72
    const rgb=Buffer.from(catalog[name].rgb,'base64')
    for(let y=1;y<72;y++)for(let x=1;x<72;x++){
      const k=3*(Math.floor(y/6)*12+Math.floor(x/6))
      pixel(left+x,top+y,y<26&&x<36?[0,0,0]:rgb.subarray(k,k+3))
    }
    let offset=8
    for(const label of String(count)){
      const {mask,ratio}=digits.find(g=>g.label===label)
      const w=Math.round(16*ratio)
      for(let y=0;y<16;y++)for(let x=0;x<w;x++){
        if(mask[Math.floor(y*18/16)*12+Math.floor(x*12/w)])pixel(left+offset+x,top+8+y,[255,255,255])
      }
      offset+=w+2
    }
    for(let i=0;i<tier;i++)for(let y=44;y<60;y++)pixel(left+60-i*7,top+y,[255,255,255])
  }
  stack(0,'Exalted Orb',17)
  stack(6,'Divine Orb',2)
  stack(24,'Orb of Augmentation',1,3)
  stack(49,'Exalted Orb',20)
  stack(59,'Regal Orb',1,2)
  return {width,height,data}
}

test('inventory locates the grid and reads counts and tier badges across rows',()=>{
  const pic=bag()
  assert.equal(inventoryGrid(pic).size,72)
  const items=readInventory(pic,catalog,digits)
  assert.deepEqual(items.map(i=>[i.slot,i.name,i.count]),[
    [0,'Exalted Orb',17],[6,'Divine Orb',2],[24,'Perfect Orb of Augmentation',1],
    [49,'Exalted Orb',20],[59,'Greater Regal Orb',1]
  ])
  pic.data.fill(0)
  assert.deepEqual(readInventory(pic,catalog,digits),[])
})
