import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {patchData,mergeReadings,suggestRank} from '../public/rules.mjs'
import {total,plan,evaluate} from '../public/planner.mjs'
import {applyLosses} from '../public/roster.mjs'
const load=file=>JSON.parse(readFileSync(new URL('../public/'+file+'.json',import.meta.url)))
const db=patchData(load('data'),load('patch')),u=db.troops
const c=(id,count=10,rank)=>({id,count,...rank&&{rank}})
const board=[null,null,null,null,c(69),c(74),null,null]
const army=[c(69),c(74),...Array(6).fill(null)]
const args={board,reserves:[c(9,100),c(8,200),c(13,200),c(6,100)],required:100}
test('reviewed data and side-specific Vampiric including siege',()=>{
  assert.equal(u[65].traits[0].effect.moreDamage,.5)
  assert.equal(u[53].targetsRear,false)
  assert.equal(u[69].damage,280)
  assert.equal(u[14].life,9000)
  assert.match(evaluate(army,board,u).reasons[0],/Vampiric/)
  const noBuff=structuredClone(u)
  for(const id of [69,74])noBuff[id].traits=[]
  const friendly=[c(9),c(8),...Array(6).fill(null)]
  assert.equal(evaluate(friendly,board,u).score,evaluate(friendly,board,noBuff).score)
  const siege={...args,board:[null,null,c(69),null,null,null,c(74),null],siege:true}
  assert.deepEqual(plan(siege,u).results[0].solo,plan(siege,noBuff).results[0].solo)
})
test('rank identity, conflict review and exact half Power',()=>{
  const a=c(69,1,'Veteran'),b=c(69,1,'Elite')
  const rows=mergeReadings([a],[b,a,{...a,count:5}])
  assert.equal(rows.length,2)
  assert.equal(rows[0].readings.length,2)
  assert.equal(total([a,b],u),45.5)
  assert.equal(plan({...args,required:19,strategy:'fit',reserves:[a,b]},u).results[0].power,19.5)
  assert.equal(suggestRank({...a,signature:'000f'},{69:{Veteran:'000f',Elite:'ffff'}}),'Veteran')
})
test('special losses and overrides respect split rank',()=>{
  const rows=[...army.slice(0,2),c(69,4,'Elite')]
  const s=army.map(()=>({count:0}))
  assert.deepEqual(applyLosses(rows,army,s).reserves.map(c=>c.count),[0,10,4])
  s[0].debit=2
  assert.equal(applyLosses(rows,army,s).lost,2)
})
test('custom targets, minimum stacks, ceilings and lane strength',()=>{
  const opts={...args,strategy:'fit',minStack:12,targetMode:'enemy',enemyPower:500,targetValue:80,surplus:200}
  const out=plan(opts,u)
  assert.equal(out.target,400)
  for(const r of out.results){
    assert.ok(r.power>=400&&r.power<=600)
    assert.ok(r.army.every(c=>!c||c.count>=12))
    assert.ok(r.effective<=r.countered)
  }
  assert.match(plan({...opts,ceiling:350},u).error,/ceiling/)
  assert.equal(plan({...opts,targetMode:'absolute',targetValue:30},u).target,100)
  assert.ok(plan({...args,strategy:'preserve'},u).results[0].lanes.length)
  assert.match(plan({...args,required:50000},u).error,/Recruit/)
})
import {manualEdit,compareRows} from '../public/manual.mjs'
test('pinned counts, reserves, flanks and side by side comparison',()=>{
  const pins=manualEdit([],args.reserves,[],'pin',2,1,14)
  for(const strategy of ['fit','safe','aggressive','preserve']){
    const r=plan({...args,pins,strategy},u).results[0]
    assert.deepEqual(r.army[2],c(8,14))
    assert.equal(r.army.filter(c=>c?.id===8).length,1)
    assert.ok(r.power>=100)
  }
  assert.ok(plan({...args,pins,siege:true,strategy:'fit'},u).results[0].army[2])
  assert.ok(plan({...args,pins,reserves:args.reserves.map(c=>({...c,excluded:true}))},u).error)
  const rows=compareRows(args,plan,u)
  assert.equal(rows.length,6)
  assert.ok(rows[4].best.army.every((c,i)=>!c||i%4<2))
  assert.ok(rows[5].best.army.every((c,i)=>!c||i%4>=2))
})
import {tactics} from '../public/tactics.mjs'
import {compareSafe,weakestLane} from '../public/strategy.mjs'
test('Safe fixes the 787% Watchtower lane without transferring the danger to another lane',()=>{
  const board=[c(63,31),c(63,21),c(49,26),c(49,29),c(64,41),c(62,24),c(62,43),c(64,33)]
  const reserves=[c(36,70),c(28,54),c(16,11),c(9,215),c(18,21),c(8,288),c(26,9),c(27,12)]
  const scenario={board,reserves,required:932}
  const original=evaluate(reserves,board,u)
  // The old 787% estimate kept defeated enemies attacking through the whole fight.
  assert.ok(original.lanes[2].load>7)
  for(const reverse of [false,true]){
    const result=plan({...scenario,reverse},u)
    assert.equal(result.minRisks,0)
    const best=result.results[0]
    assert.equal(best.power,3393)
    assert.equal(best.covered,4)
    assert.ok(best.risks>result.minRisks)
    assert.ok(best.lanes.every(l=>l.load<.3&&l.opening<.3))
    assert.deepEqual(best.pressures,best.lanes.map(l=>Math.max(l.opening,l.load)).sort((a,b)=>b-a))
    assert.ok(result.results.every(r=>r.pressures[0]>=best.pressures[0]))
  }
  const pinned=plan({...scenario,pins:reserves},u).results[0]
  assert.deepEqual(pinned.army,reserves)
  assert.equal(weakestLane(pinned.lanes).col,2)
  assert.equal(tactics(pinned,scenario,u).priority.i%4,2)
})
test('Safe accounts for a lethal opening volley even on a very fast clear',()=>{
  const units=structuredClone(u)
  for(const [id,life,damage] of [[9,10,1000],[8,100,1],[36,100,2],[49,10,20]]){
    Object.assign(units[id],{life,damage})
  }
  units[9].tags=['Ranged'] // Both alternatives start at the same time.
  const board=[null,null,null,null,c(49,1),null,null,null]
  const pins=[null,null,null,null,c(36,1)]
  const reserves=[c(9,1),c(8,1),pins[4]]
  const fast=evaluate([reserves[0],null,null,null,pins[4],null,null,null],board,units,{traits:false})
  const best=plan({board,reserves,pins,required:1,traits:false},units).results[0]
  assert.ok(fast.lanes[0].load<best.lanes[0].load)
  assert.equal(fast.lanes[0].opening,2)
  assert.equal(best.army[0].id,8)
  assert.ok(best.pressures[0]<1)
})
test('Safe prioritizes coverage and improves the next weakest lane when the worst is fixed',()=>{
  const row=(...pressures)=>({covered:pressures.length,pressures})
  assert.ok(compareSafe(row(2,.2),row(.1))<0)
  assert.ok(compareSafe(row(.9,.9),row(1,.1))<0)
  assert.ok(compareSafe(row(Infinity,21),row(Infinity,22))<0)
  assert.ok(compareSafe(row(2,.8,.6),row(2,.9,.1))<0)
})
test('supports and first targets honor mirrored positions',()=>{
  const state={...args,board:[null,null,null,null,c(65),c(8),null,null]}
  const r=plan(state,u).results[0]
  const advice=tactics(r,state,u)
  assert.equal(advice.priority.slot,4)
  assert.ok(advice.details.some(d=>d?.attack))
  const mirror={...state,reverse:true}
  assert.equal(tactics(plan(mirror,u).results[0],mirror,u).priority.slot,4)
})
import {snapshot,record,restore,trends,csv} from '../public/journal.mjs'
test('journal protects snapshots, segregates Atlas observations and validates backups',()=>{
  const s={...args,board:args.board.map(c=>c||{id:null,count:0}),name:'=Test',prefs:{},strategy:'safe',enemyPower:2000}
  s.tracked=snapshot(s,army,db,{type:'Atlas',tier:10})
  const t=record(s,s.reserves,u,'Win')
  assert.equal(t.lost,0)
  assert.equal(t.patch,db.version)
  assert.match(csv([t]),/'=Test/)
  assert.deepEqual(trends([t,{...t,type:'Campaign'},{...t,outcome:'Retry'},{...t,enemy:2300}]),[{from:t.power,enemy:2300,delta:300}])
  const save={version:2,profiles:[{...s,log:[t]}],active:0}
  assert.equal(restore(save,u).profiles.length,1)
  s.reserves[0].count=-1
  assert.throws(()=>restore(save,u))
})
import {budget,siegeCapacity,upgrades,mission} from '../public/economy.mjs'
test('castle reserves, prices by patch, upgrade paths and map owner rewards',()=>{
  const state={reserves:[{...c(8),keep:5}],prices:{[db.version+'|8:Regular']:20}}
  const s=siegeCapacity(state,[c(8,4)],u)
  assert.equal(s.max,40);assert.equal(s.kept,20);assert.equal(s.after,24)
  assert.equal(s.targets[0].gain,50)
  assert.ok(Object.values(upgrades).flat().every(id=>u[id]))
  const t={army:[c(8)],losses:[3],cache:80,reward:5}
  assert.equal(budget(t,state,db).net,55)
  assert.equal(budget({...t,owner:true},state,db).net,-25)
  assert.match(mission('Fortified Gate',true),/siege icon/)
})
import {simulate} from '../public/planner.mjs'
function timingFixture(){
  const units=structuredClone(u)
  for(const id of [8,9,36,49]){
    Object.assign(units[id],{traits:[],life:100,damage:20,power:4,targetsRear:false})
  }
  const lane=(front,rear)=>[front||null,null,null,null,rear||null,null,null,null]
  const enemy=(front,rear)=>lane(rear,front)
  return {units,lane,enemy}
}
test('identical ranged troops fire before melee on either side and can clear before contact',()=>{
  const {units,lane,enemy}=timingFixture()
  const ranged=lane(c(8,10)),melee=lane(c(9,10))
  const threat=enemy(c(36,10)),archers=enemy(c(49,10))
  const measure=(a,b)=>evaluate(a,b,units).lanes[0]
  assert.equal(measure(ranged,threat).attacks[0].start,0)
  assert.equal(measure(melee,threat).attacks[0].start,.5)
  assert.equal(measure(melee,threat).time,5.5)
  assert.equal(measure(melee,threat).load,1)
  assert.equal(measure(ranged,threat).load,.9)
  assert.equal(measure(melee,archers).load,1.1)
  assert.equal(measure(melee,enemy(null,c(49,10))).time,5.75)
  assert.equal(measure(lane(null,c(9,10)),enemy(null,c(49,10))).time,6)
  const fast=lane(c(8,200))
  assert.equal(measure(fast,threat).opening,0)
  assert.equal(simulate(fast,threat,units).friendly[0],200)
  assert.equal(simulate(melee,enemy(c(49,200)),units).enemy[0],200)
})
test('both survival modes pair a pinned front with immediate ranged fire over equal rear melee',()=>{
  const {units,lane,enemy}=timingFixture()
  const front=c(36,10),ranged=c(8,10),melee=c(9,10)
  const board=enemy(c(49,20))
  const rear=evaluate(lane(front,ranged),board,units).lanes[0]
  assert.equal(rear.attacks[1].start,0)
  assert.equal(rear.attacks[1].incoming,0)
  assert.ok(rear.attacks[1].share>.5)
  assert.ok(rear.load<evaluate(lane(front,melee),board,units).lanes[0].load)
  for(const strategy of ['safe','fit']){
    const r=plan({board,reserves:[front,melee,ranged],required:80,pins:[front],strategy},units).results[0]
    assert.equal(r.army[4].id,8)
    assert.equal(r.power,strategy==='fit'?80:120)
  }
})
test('rear ranged stacks stay protected until the front falls, even against distant targeting',()=>{
  const {units,lane,enemy}=timingFixture()
  units[49].targetsRear=true
  const army=lane(c(9,1),c(8,10)),board=enemy(c(49,20))
  const r=evaluate(army,board,units).lanes[0]
  assert.equal(r.attacks[0].incoming,400)
  assert.equal(r.attacks[1].incoming,0)
  assert.ok(r.attacks[1].protectedRear)
  const sim=simulate(army,board,units)
  assert.deepEqual(sim.events[0].removed,['Friendly '+units[9].name])
  assert.equal(sim.events[0].cycles,.25)
  assert.equal(sim.friendly[4],0)
  assert.equal(evaluate(lane(null,c(8,10)),board,units).lanes[0].attacks[0].incoming,400)
  const reversed=evaluate(lane(c(49,20)),enemy(c(9,1),c(8,10)),units).lanes[0]
  assert.equal(reversed.attacks[0].target,0)
  assert.equal(reversed.time,2.75)
})
test('melee advances again to engage a newly exposed rear, ranged retargets immediately',()=>{
  const {units,lane,enemy}=timingFixture()
  const board=enemy(c(36,1),c(49,1))
  const result=id=>evaluate(lane(c(id,5)),board,units).lanes[0]
  assert.equal(result(9).time,2.75)
  assert.equal(result(8).time,2)
  assert.equal(result(9).load,(20+2.75*20)/500)
})
test('attrition changes targets without mutating troops',()=>{
  const a=[c(9,10000),...Array(7).fill(null)]
  const b=[null,null,null,c(65),c(8),null,null,c(8)]
  const result=simulate(a,b,u)
  assert.equal(result.enemy.reduce((n,c)=>n+c,0),0)
  assert.ok(result.events.length>=2)
  assert.equal(a[0].count,10000)
})
import {powerSeeds} from '../public/power-fit.mjs'
test('minimum stack fit agrees with bounded brute force including half ticks',()=>{
  for(const min of [1,3,6]){
    const choices=[3,4.5,7,11].map((power,i)=>({u:{power},count:i+7,min}))
    const totals=new Set()
    function walk(i,p){
      if(i===choices.length){if(p)totals.add(p);return}
      walk(i+1,p)
      const c=choices[i]
      for(let n=min;n<=c.count;n++)walk(i+1,p+n*c.u.power)
    }
    walk(0,0)
    const sorted=[...totals].sort((a,b)=>a-b)
    for(let target=1;target<=sorted.at(-1);target+=1.5){
      const {seeds}=powerSeeds(choices,[0,1,2,3],target,false)
      assert.ok(seeds.length)
      for(const a of seeds){
        assert.equal(a.reduce((n,c)=>n+(c?c.count*c.u.power:0),0),sorted.find(n=>n>=target))
        assert.ok(a.every(c=>!c||c.count>=min))
      }
    }
  }
})
test('Power Fit protects the weakest Quarry lane at entry and previews a small optional rescue',()=>{
  const {demo}=load('example')
  const scenario={...demo,strategy:'fit'}
  const original=[c(27,12),c(16,11),c(50,89),c(9,96),c(26,3),null,null,c(18,1)]
  const old=plan({...scenario,pins:original},u).results[0]
  assert.ok(old.slots[7].fragile&&old.slots[7].screened)
  assert.ok(old.effective<old.countered)
  assert.ok(old.pressures[0]>13)
  const {results}=plan(scenario,u)
  const best=results[0]
  assert.ok(results.every(r=>r.power===789))
  assert.equal(best.covered,4)
  assert.ok(best.pressures[0]<1&&best.countered<old.countered)
  assert.ok(best.projectedClear)
  const {preview}=plan({...scenario,required:710},u)
  assert.ok(preview.power>710&&preview.power<=710*1.1)
  assert.ok(preview.lanes.every(l=>l.load<1&&l.opening<1))
  assert.equal(total(preview.army,u),preview.power)
  assert.equal(plan({...scenario,required:710,ceiling:710},u).preview,undefined)
})
test('Power Fit rebalances Watchtower at exactly 932 and respects the surplus ceiling',()=>{
  const board=[c(63,31),c(63,21),c(49,26),c(49,29),c(64,41),c(62,24),c(62,43),c(64,33)]
  const reserves=load('example').demo.reserves.map(r=>({...r,count:({36:70,9:215,8:288})[r.id]??r.count}))
  const scenario={board,reserves,required:932,strategy:'fit',surplus:90,ceiling:960}
  const {results}=plan(scenario,u)
  const [best,alternative]=results
  assert.equal(best.power,932)
  assert.equal(best.covered,4)
  assert.ok(best.pressures[0]<1.1)
  assert.ok(alternative.power>932&&alternative.power<=960)
  assert.ok(alternative.pressures[0]<1)
  assert.match(alternative.improvement,/reinforced/)
  for(const r of results){
    assert.ok(r.power>=932&&r.power<=960)
    assert.equal(total(r.army,u),r.power)
    assert.ok(r.army.every(c=>!c||c.count>0&&c.count<=reserves.find(x=>x.id===c.id).count))
    const {lanes}=evaluate(r.army,board,u)
    assert.deepEqual(r.pressures,lanes.filter(l=>!l.uncovered).map(l=>Math.max(l.opening,l.load)).sort((a,b)=>b-a))
  }
})
test('Power Fit checks for losses after the opening volley before offering a Watchtower preview',()=>{
  const board=[c(63,31),c(63,21),c(49,26),c(49,29),c(64,41),c(62,24),c(62,43),c(64,33)]
  const rows=load('example').demo.reserves.map(r=>({...r,count:({36:70,9:215,8:288,50:62})[r.id]??r.count}))
  const reserves=[...rows.slice(16),...rows.slice(0,16)]
  const {results}=plan({board,reserves,required:932,strategy:'fit'},u)
  assert.equal(results[0].power,932)
  assert.ok(results[0].pressures[0]<1&&results[0].projectedClear)
  const {preview,results:[base]}=plan({board,reserves,required:885,strategy:'fit'},u)
  assert.ok(preview.power<=885*1.1&&preview.pressures[0]<1)
  const sim=simulate(preview.army,board,u)
  assert.ok(sim.friendly.some(Boolean)&&!sim.enemy.some(Boolean))
  assert.equal(preview.projectedLosses,preview.army.reduce((n,c,i)=>n+(c?.count||0)-sim.friendly[i],0))
  assert.ok(preview.projectedLosses<base.projectedLosses)
})
test('Power Fit leaves a lethal opening hit out of an equal-Power plan',()=>{
  const units=structuredClone(u)
  Object.assign(units[9],{power:4,life:10,damage:1000})
  Object.assign(units[8],{power:4,life:100,damage:4})
  Object.assign(units[49],{life:10,damage:20})
  const board=[null,null,null,null,c(49,1),null,null,null]
  const best=plan({board,reserves:[c(9,1),c(8,1)],strategy:'fit',traits:false,required:4},units).results[0]
  assert.equal(best.power,4)
  assert.equal(best.army.find(Boolean).id,8)
  assert.ok(best.pressures[0]<1)
})
test('complete pinned plans can be reopened and repriced',()=>{
  const {demo}=load('example')
  const pins=plan(demo,u).results[0].army
  for(const strategy of ['safe','fit','aggressive']){
    const r=plan({...demo,strategy,pins},u)
    assert.deepEqual(r.results[0].army,pins)
  }
})
import {readReserve} from '../public/reader.mjs'
import {decodePng} from '../research/png.mjs'
test('rank suggestions learn distinct border examples on the same portrait',()=>{
  const ref=load('calibration')
  const sample=decodePng(readFileSync(new URL('../public/samples/a47d0d15.png',import.meta.url)))
  const [base]=readReserve(sample,ref)
  const marked=structuredClone(sample)
  for(let y=base.y-85;y<base.y-20;y++)for(let x=base.x-54;x<base.x-36;x++){
    const i=4*(y*sample.width+x)
    marked.data[i]=240;marked.data[i+1]=220;marked.data[i+2]=0
  }
  const [testCard]=readReserve(marked,ref)
  assert.equal(testCard.id,base.id)
  assert.notEqual(testCard.signature,base.signature)
  const examples={[base.id]:{Regular:base.signature,Elite:testCard.signature}}
  assert.equal(suggestRank(base,examples),'Regular')
  assert.equal(suggestRank(testCard,examples),'Elite')
})
test('mixed ranks and pins enforce available counts across all variants',()=>{
  const reserves=[c(69,3,'Veteran'),c(69,4,'Elite')]
  const pins=[c(69,1,'Veteran')]
  const out=plan({...args,pins,reserves,required:45,strategy:'fit'},u)
  assert.equal(out.results[0].power,45.5)
  assert.equal(out.results[0].army.filter(Boolean).length,2)
})
