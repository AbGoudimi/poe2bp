import test from 'node:test'
import assert from 'node:assert/strict'
import {saleSearches,defaultCuts,saleReason,validCuts,resaleStats} from '../app/lib/resale.mjs'
import {matches,inspectBatch} from '../app/lib/finder.mjs'
import {crystalExample,parse} from '../app/lib/engine.mjs'
import {plans} from '../app/lib/strategy.mjs'

const headers=['Item Rarity','Monster Effectiveness','Monster Pack Size','Waystone Drop Chance']
const stone=(lines,b=2)=>crystalExample(b).replace('--------',lines+'\n--------')
const allCuts=resaleStats.reduce((sets,stat)=>sets.flatMap(list=>stat.options.map(cut=>[...list,cut])),[[]])
test('Every resale setting fits the stash field and agrees with the copied-item check',()=>{
 assert.equal(allCuts.length,256)
 for(const cuts of allCuts){
  assert.ok(validCuts(cuts))
  const [high,mixed]=saleSearches(cuts)
  assert.ok(high.ok&&mixed.ok)
  const check=(lines,h,m,b=2)=>{
   const item=stone(lines,b).replaceAll('\n','\r\n')
   assert.equal(matches(high.query,item),h,lines)
   assert.equal(matches(mixed.query,item),m,lines)
   assert.equal(Boolean(saleReason(item,cuts)),h||m)
  }
  for(const [i,n] of cuts.entries()){
   check(headers[i]+': +'+n+'%',true,false)
   check(headers[i]+': +'+(n-1)+'%',false,false)
   check(headers[i]+': 201%',true,false,1)
  }
  const pair=(r,e)=>'Monster Rarity: +'+r+'%\nMonster Effectiveness: +'+e+'%'
  check(pair(cuts[0]-20,cuts[1]-20),false,true)
  check(pair(cuts[0]-21,cuts[1]-20),false,false)
  check(pair(cuts[0]-20,cuts[1]-21),false,false)
  check(pair(cuts[0],cuts[1]),true,true)
 }
})
test('Only identified rare corrupted T15 and T16 Waystones trigger resale',()=>{
 const good=stone('Item Rarity: +61%\nMonster Effectiveness: +55%')
 const invalid=[good.replace('Corrupted',''),good.replace('Rare','Magic'),good+'\nUnidentified',
  good.replace('Tier 16','Tier 14'),good.replace('Waystone (Tier 16)','Temple Tablet'),
  stone('Quantity of Items found in Area: +90%\nMonster Rarity: +5%\nPack Size: -50%')]
 for(const text of invalid){
  assert.equal(saleReason(text),'')
  for(const row of saleSearches())assert.ok(!matches(row.query,text))
 }
 for(const text of ['Monster Rarity: +60%','Rarity of Items found in Area: +60%','Waystone Chance: +120%','Pack Size: +40%']){
  assert.ok(saleReason(stone(text)))
  assert.ok(matches(saleSearches()[0].query,stone(text)))
 }
 assert.ok(!validCuts([50,40,30,900]))
 assert.ok(!validCuts('tampered'))
})
test('Review for trade before personal-use rankings, including a build conflict',()=>{
 const s={budget:2,build:'General',avoid:[],saleCuts:defaultCuts}
 const good=stone('Item Rarity: +61%')
 const risky=good.replace('Area has patches of Chilled Ground','-8% maximum Player Resistances')
 for(const input of [good,risky,stone('Item Rarity: +42%\nMonster Effectiveness: +33%',1)]){
  assert.equal(parse(input,plans[0],s).action,'Check for resale')
  for(const override of [0,2])assert.equal(inspectBatch(input,plans[0],s,true,override)[0],'Check for resale')
  assert.notEqual(parse(input,plans[1],s).action,'Check for resale')
 }
 assert.match(inspectBatch(risky,plans[0],s,true)[1],/conflicts/)
 assert.equal(inspectBatch(good,plans[0],{...s,saleCuts:[70,50,40,120]},true)[0],'Keep · S+')
 assert.equal(inspectBatch(good+'\nUnrecognized',plans[0],s,true)[0],'Manual review')
 assert.equal(inspectBatch(crystalExample(2),plans[0],s,true)[0],'Keep · S+')
})
