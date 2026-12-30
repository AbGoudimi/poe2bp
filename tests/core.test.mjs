import assert from 'node:assert/strict'
import test from 'node:test'
import {parse,search,sample,mods,byId,phrase,limit,totals,exchange} from '../app/lib/engine.mjs'
import {plans,bases,loadout} from '../app/lib/strategy.mjs'
const s={budget:1,build:'General',avoid:[],divine:true,exceptional:true,city:false,slots:3}
const p=plans[0],item=sample(p)
test('all 624 outputs include the right class, rarity and priority roll',()=>{
 let count=0
 for(const plan of plans)for(const w of [false,true])for(let b=0;b<3;b++)for(let stage=0;stage<4;stage++){
  const q=search(plan,b,w,stage),base=w?'Waystone (Tier 15)':plan.base+' Tablet'
  if(!w&&plan.name==='Crystal farming'&&stage<3){
   const hit=stage===2?item.replace('Magic','Rare'):item
   const miss=hit.replace(phrase(byId[195],10),phrase(byId[194],15))
   assert.ok(q.ok&&q.matches(stage?hit:miss))
   assert.ok(!q.matches(stage?miss:hit))
   assert.ok(!q.matches((stage?hit:miss)+'\nCorrupted'))
   count++;continue
  }
  if(w&&plan.name==='Crystal farming'){
   const tier=stage===3&&b===2?16:15
   const text='Rarity: '+['Normal','Magic','Rare','Rare'][stage]+'\nWaystone (Tier '+tier+')'+(stage===2?'\nRevives Available: 1':'')
   if(stage===2)assert.ok(!q.matches(text.replace('Available: 1','Available: 0')))
   assert.ok(q.ok&&q.matches(text),q.query)
   assert.ok(!q.matches(text.replace('Waystone','Jewellery')))
   assert.ok(!q.matches(text.replace('Tier '+tier,'Tier 14')))
   assert.ok(!q.matches(text.replace(/Rarity:.+/,'Rarity: Unique')))
   assert.equal(q.matches(text+'\nCorrupted'),stage===3)
   count++;continue
  }
  const fixture=stage?sample(plan,w).replace('Magic',stage===2?'Rare':'Magic'):'Rarity: Normal\n'+base
  const m=byId[w?plan.way:plan.first]
  assert.ok(q.ok&&q.matches(fixture),q.query)
  assert.ok(!q.matches(fixture.replace(base,'Gloves')),q.query)
  assert.ok(!q.matches(fixture.replace(/Rarity:.+/,'Rarity: Normalish').replace('Normalish','Unique')))
  if(stage){
   const parts=fixture.split('\n')
   const idx=parts.findIndex(t=>m.rx.test(t))
   assert.ok(idx>=0)
   const replace=n=>q.matches(fixture.replace(parts[idx],phrase(m,n)))
   const low=w?m.min:limit(m,b)
   assert.ok(replace(low)&&replace(m.max),q.query)
   assert.ok(!replace(low-1)&&!replace(m.max+1)&&!replace(1000+m.max),q.query)
   assert.ok(!q.matches(fixture.replace(parts[idx],'unrelated modifier')))
   if(!w&&stage===3)assert.ok(!q.matches(fixture.replace(parts[idx-1],'missing support')))
  }
  count++
 }
 assert.equal(count,624)
})
test('all strategy examples, budgets and base types',()=>{
 assert.equal(bases.length,8)
 for(const q of plans)for(const way of [true,false]){
  const e=parse(sample(q,way),q,s)
  assert.deepEqual(e.bad,[],q.name)
  assert.equal(e.matched.length,2)
  for(let budget=0;budget<3;budget++){
   const list=loadout(q,{...s,budget,city:true})
   assert.equal(list.length,[1,2,4][budget])
   for(const x of list)assert.ok(byId[x.stat]&&byId[x.extra])
  }
 }
 assert.equal(loadout(p,{...s,budget:2}).length,3)
})
test('bands, holes and restrictions',()=>{
 assert.equal(mods.length,125)
 for(const m of mods)for(const [a,b] of m.bands)for(const n of [a,b])assert.ok(m.rx.test(phrase(m,n)))
 for(const text of [item+'\nCorrupted',item+'\nUnknown text',item+'\n'+item,item.replace('10%','11%'),item.replace('Temple Tablet','Abyss Tablet'),item.replace('Magic','Unique'),item.replace('10 uses','0 uses'),item.replace('Magic','Rare')+'\n10% chance to gain an additional Crystal from Vaal Beacons in Map','<b>Test</b>'])assert.equal(parse(text,p,s).action,'Review item',text)
 assert.ok(parse(sample(p,true).replace('Monsters deal 16% of Damage as Extra Lightning','Monsters have 130% increased Critical Hit Chance'),p,s).bad.length)
 assert.ok(parse(sample(p,true).replace('Area has patches of Chilled Ground','-8% maximum Player Resistances'),p,s).danger)
})
test('currency actions and passive changes',()=>{
 assert.equal(parse(item,p,s).action,'Regal Orb')
 assert.equal(parse(item,p,{...s,resale:true}).action,'Price check first')
 assert.equal(parse(item,p,{...s,divine:false,exceptional:false}).action,'Keep as magic')
 const rare=item.replace('Magic','Rare')+'\n12% increased Rarity of Items found in Map'
 assert.equal(parse(rare,p,s).action,'Exalted Orb')
 assert.equal(parse(rare,p,{...s,divine:false}).action,'Keep for farming')
 assert.equal(parse('Rarity: Normal\nTemple Tablet',p,s).action,'Orb of Transmutation')
})
test('cash basis and missing denominators',()=>{
 assert.equal(totals([]).roi,null)
 assert.equal(totals([]).hour,null)
 assert.deepEqual(totals([{baseCost:5,currencyCost:3,sales:12,minutes:30}]),{spent:8,revenue:12,profit:4,hour:8,roi:50})
})
test('league isolation, amount direction and invalid data',()=>{
 const ex='Metadata/Items/Currency/CurrencyAddModToRare',key='Metadata/Items/Currency/CurrencyUpgradeToRare'
 const data={next_change_id:7200,markets:[{league:'Test',market_pair:[key,ex],volume_traded:{[ex]:2,[key]:5}}]}
 assert.equal(exchange(data,'Test').rates.CurrencyUpgradeToRare,.4)
 assert.throws(()=>exchange(data,'Other'))
 assert.throws(()=>exchange({},'Test'))
})
import {batchCost} from '../app/lib/engine.mjs'
test('currency calculator does not silently assume zero costs',()=>{
 assert.equal(batchCost([{units:0},{units:2,rate:.1},{units:1,rate:.2}]),.4)
 for(const row of [{units:1},{units:1,rate:0},{units:0.25,rate:3}])assert.throws(()=>batchCost([row]))
})
test('Waystone tier mismatch and alternate separators',()=>{
 assert.ok(parse(sample(p,true).replace('Tier: 15','Tier: 9'),p,s).bad.length)
 assert.equal(parse(item.replaceAll('\n','\r\n'),p,s).matched.length,2)
})
test('Temple refill uses additional Crystal in every available slot, with City gate',()=>{
 const high={...s,budget:2}
 for(const plan of plans.filter(v=>['Crystal farming','Snake construction','Finished Snake','Atziri rush'].includes(v.name))){
  assert.equal(loadout(plan,high).length,3)
  const four=loadout(plan,{...high,city:true})
  assert.equal(four.length,4)
  assert.ok(four.every(q=>q.base==='Temple'&&q.stat===195))
  assert.equal(limit(byId[195],2),9)
  assert.equal(limit(byId[195],0),5)
 }
})
