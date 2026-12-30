import test from 'node:test'
import assert from 'node:assert/strict'
import {finder,pipeline,goal,inspectBatch,matches,eightSearch,countWaystones} from '../app/lib/finder.mjs'
import {byId,mods,phrase,limit,sample,crystalExample,parse,grade} from '../app/lib/engine.mjs'
import {builds,plans} from '../app/lib/strategy.mjs'
const settings={build:'General',avoid:[],divine:true,exceptional:true,budget:1}
function check(row,yes,no){
 assert.ok(row.ok&&row.query.length<=250,row.query)
 assert.equal(row.query.match(/"[^"]+"/g).join(' '),row.query)
 for(const t of yes)assert.ok(matches(row.query,t),row.title+' should match '+t+' '+row.query)
 for(const t of no)assert.ok(!matches(row.query,t),row.title+' should reject '+t+' '+row.query)
}
test('Every farm, preset, metric, build and crafting stage has positive and negative examples',()=>{
 for(const p of plans)for(let budget=0;budget<3;budget++)for(const way of [false,true]){
  for(const build of way?Object.keys(builds):['General'])for(const override of way?[0,1,2,3,4]:[0]){
   const s={...settings,build,budget}
   if(way&&p.name==='Crystal farming'&&!override){
    const good=crystalExample(budget),wrong=good.replace(/Tier 1[56]/,'Tier 14')
    const hazard='\n'+phrase(byId[builds[build][0]])
    check(finder(p,s,true,budget),[good],[wrong,good+hazard,good.replace('Rare','Magic'),good+'\nUnidentified'])
    const [alchemy,exalt,corrupt,lower,unsafe]=pipeline(p,s,true)
    const base15=crystalExample(0),blank='Rarity: Normal\nWaystone (Tier 15)'
    check(alchemy,[blank],[blank+'\nCorrupted',base15,blank.replace('15','14')])
    const full=base15+'\nRevives Available: 0'
    const open=base15.replace('Monsters are Armoured','Revives Available: 1')
    check(exalt,[open],[blank,open+hazard,open+'\nCorrupted',full,crystalExample(2)])
    check(corrupt,[full],[blank,full+hazard,full+'\nCorrupted',open,crystalExample(2)])
    const low=base15.replace('Tier 15','Tier 14')+'\nCorrupted'
    check(lower,[low],[base15+'\nCorrupted',crystalExample(1),crystalExample(2),low.replace('Corrupted','')])
    check(unsafe,[crystalExample(2)+hazard],[crystalExample(2),base15+hazard])
    continue
   }
   const base=way?'Waystone (Tier 15)':p.base+' Tablet'
   const head='Item Class: '+(way?'Waystones':'Tablets')+'\r\nRarity: Rare\r\nLost Path\r\n'+base+'\r\n--------\r\n'
   const corrupt='\r\n--------\r\nCorrupted'
   const [label,,cuts]=goal(way?p:plans[2],override)
   const stat=byId[p.first]
   const primary=b=>way?label+': +'+cuts[b]+'%':phrase(stat,limit(stat,b))
   const below=way?label+': +'+(cuts[budget]-1)+'%':phrase(stat,limit(stat,budget)-1)
   const support=way?'':phrase(byId[stat.kind==='Prefix'?231:p.prefix],byId[stat.kind==='Prefix'?231:p.prefix].max)+'\n'
   const good=head+support+primary(budget),bad=head+support+below,other=good.replace(base,'Gold Ring')
   const blocked=way?'\n'+phrase(byId[builds[build][0]]):'\nMirrored'
   check(finder(p,s,way,budget,override),[good,good+corrupt,good.replace('Rare','Magic')],[bad,other,good.replace('Rare','Unique'),good+'\nUnidentified',...(way?[good+blocked]:[])])
   if(!way&&p.name==='Crystal farming'){
    check(finder(p,s,false,budget),[head+primary(budget)],[head+below])
    continue // This branching workflow is covered separately below.
   }
   const [alchemy,exalt,corruptRow,fail,...rest]=pipeline(p,s,way,override)
   const blank=head.replace('Rare','Normal')
   check(alchemy,[blank],[blank+corrupt,blank+'\nSplit',blank+'\nMirrored',head,blank.replace(base,'Bow')])
   const open=way?'\nRevives Available: 2':'',full=way?'\nRevives Available: 0':''
   check(exalt,[head+primary(Math.max(0,budget-1))+open,good+open],[good+open+blocked,other+open,good+open+corrupt,head+open,good.replace('Rare','Magic')+open,...(way?[good+full]:[])])
   check(corruptRow,[good+full],[bad+full,good+full+blocked,good+full+corrupt,other+full,good+full+'\nUnmodifiable',...(way?[good+open]:[])])
   check(fail,[bad+corrupt],[good+corrupt,bad,other+corrupt,bad+corrupt+'\nUnidentified'])
   if(way){
    check(rest[0],[good+corrupt+blocked],[good+corrupt,good+blocked])
   }else{
    if(budget===2){
     check(rest.shift(),[head+primary(budget)+corrupt],[good+corrupt,head+primary(budget)])
     assert.ok(!matches(corruptRow.query,head+primary(budget)))
    }
    check(rest[0],[good.replace(base,p.base==='Temple'?'Abyss Tablet':'Temple Tablet')+corrupt],[good+corrupt,other+corrupt])
   }
  }
 }
})
test('Waystone cutoffs accept only the intended reward and values up through 3 digits',()=>{
 for(let i=1;i<=4;i++)for(let b=0;b<3;b++){
  const p=plans[0],[label,,cuts]=goal(p,i),q=finder(p,settings,true,b,i).query
  const base='Rarity: Rare\nWaystone (Tier 15)\n'
  for(let n=0;n<=160;n++)assert.equal(matches(q,base+label+': '+n+'%'),n>=cuts[b])
  assert.equal(matches(q,base+'Monster Rarity: +100%'),false)
 }
})
test('Each custom risk finds its own indexed modifier and no other primary line',()=>{
 const p=plans[0],base='Rarity: Rare\nWaystone (Tier 15)\nPack Size: +20%\n'
 for(const m of mods.filter(x=>x.way)){
  const s={...settings,avoid:[m.id]},q=pipeline(p,s,true).at(-1).query
  for(const alt of mods.filter(x=>x.way))assert.equal(matches(q,base+phrase(alt)+'\nCorrupted'),alt===m||builds.General.includes(alt.id),m.id+' vs '+alt.id)
 }
 assert.equal(finder(p,{...settings,avoid:mods.filter(m=>m.way).map(m=>m.id)},true,2).ok,false)
})
test('Atlas limits, full Waystones, mismatched items and corruption decisions',()=>{
 const p=plans[0],s={...settings,divine:false,exceptional:false}
 const tablet='Rarity: Normal\nTemple Tablet'
 assert.ok(pipeline(p,s,false)[3].blocked&&pipeline(p,s,false)[4].blocked)
 assert.equal(inspectBatch(tablet,p,s,false)[0],'Orb of Transmutation')
 assert.equal(inspectBatch(tablet,p,settings,false)[0],'Orb of Transmutation')
 assert.equal(inspectBatch(tablet,p,settings,true)[0],'Check item type')
 const screen=text=>inspectBatch(text,p,s,true,1)
 const stone=sample(p,true).replace('Magic','Rare')+'\nMonster Pack Size: +18%'
 assert.equal(screen(stone)[0],'Exalted Orb')
 const full=stone.replace('Available: 4','Available: 0')+'\n'+[2751,2810,2838,2842].map(id=>phrase(byId[id])).join('\n')
 assert.equal(screen(full)[0],'Keep or risk corruption')
 assert.equal(screen(full+'\nCorrupted')[0],'Keep candidate')
 assert.equal(screen(stone+'\nUnidentified\nCorrupted')[0],'Manual review')
 assert.equal(screen(stone+'\nCorrupted\nUnknown roll')[0],'Manual review')
 assert.equal(screen(stone.replace('18%','8%')+'\nCorrupted')[0],'Set aside for review')
})

test('Temple Crystal ratings count actual rolls independently of reward totals',()=>{
 const p=plans[0]
 for(const budget of [0,1,2]){
  const s={...settings,budget}
  for(const [i,rank] of ['Budget','S','S+'].entries()){
   const stone=crystalExample(i)
   const parsed=parse(stone,p,s)
   assert.deepEqual(parsed.bad,[])
   assert.equal(parsed.matched.length,[6,8,6][i])
   assert.equal(parsed.action,'Keep · '+rank)
   assert.equal(inspectBatch(stone,p,s,true)[0],parsed.action)
   assert.equal(inspectBatch(stone+'\nMonster Pack Size: +1%',p,s,true)[0],parsed.action)
   assert.equal(inspectBatch(stone+'\nMirrored',p,s,true)[0],'Manual review')
   assert.equal(inspectBatch(stone+'\nUnknown affix',p,s,true)[0],'Manual review')
  }
  assert.equal(grade(2763,p,s),'C')
  const t16=crystalExample(2)
  assert.equal(inspectBatch(t16.replace('Area has patches of Chilled Ground','-8% maximum Player Resistances'),p,s,true)[0],'Set aside')
  assert.equal(inspectBatch(t16.replace('Monsters are Armoured',''),p,s,true)[0],'Review item')
  assert.equal(inspectBatch(t16.replaceAll('16','14'),p,s,true)[0],'Set aside')
  assert.equal(inspectBatch(crystalExample(0).replace('Monsters are Armoured',''),p,s,true)[0],'Exalted Orb')
  assert.equal(inspectBatch(crystalExample(1).replace('Corrupted',''),p,s,true)[0],'Manual review')
 }
})

test('Zero revives finds full T15/T16 candidates, pasted batches isolate eight actual mods',()=>{
 const eight=crystalExample(1)+'\nRevives Available: 0'
 const six=crystalExample(2)+'\nRevives Available: 0'
 const seven=eight.replace('Monsters are Armoured\n','')
 // A synthetic T16 exercises the parser only, without implying this corruption outcome.
 const otherTier=eight.replace('Tier 15','Tier 16').replace('Tier: 15','Tier: 16')
 const wrong=eight.replace('Tier 15','Tier 14').replace('Tier: 15','Tier: 14')
 const partial=eight.replace('Available: 0','Available: 1')
 const unknown=eight+'\nUnsupported extra modifier'
 check(eightSearch(),[six,seven,eight,otherTier],[partial,wrong,eight.replace('Corrupted',''),eight.replace('Rare','Unique'),eight+'\nUnidentified'])
 const batch=[six,seven,eight,otherTier,wrong,partial,unknown,eight.replace('Corrupted','')].join('\n\n').replaceAll('\n','\r\n')
 for(const p of plans){
  const results=countWaystones(batch,p,settings)
  assert.deepEqual(results.map(r=>r.eight),[false,false,true,true,false,false,false,false])
  assert.equal(results[0].status,'T16 · 6 mods')
  assert.equal(results[1].status,'T15 · 7 mods')
 }
 assert.equal(countWaystones(six+eight,plans[0],settings).filter(r=>r.eight).length,1)
 const sale=countWaystones(eight+'\nItem Rarity: +75%',plans[0],settings)[0]
 assert.equal(sale.flag,'Check for resale')
 assert.equal(sale.eight,true)
})

test('Crystal Tablet batch screens protect every Crystal roll on every preset',()=>{
 const p=plans[0],blank='Rarity: Normal\nTemple Tablet'
 const one=sample(p).split('\n').slice(0,-1).join('\n')
 const miss=one+'\n'+phrase(byId[194],20),rareMiss=miss.replace('Magic','Rare')+'\n'+phrase(byId[161])
 const corrupt='\nCorrupted',other=miss.replace('Temple','Abyss')
 for(const budget of [0,1,2]){
  const s={...settings,budget}
  const [trans,aug,separate,alch,regal,exalt,reforge,risk,discard,changed]=pipeline(p,s,false)
  check(trans,[blank],[blank+corrupt,one,blank.replace('Temple','Breach')])
  check(aug,[one],[blank,one+corrupt,rareMiss,other])
  check(alch,[miss,miss.replace('Temple Tablet','Temple Precursor Tablet')],[blank,other,rareMiss,miss+corrupt,miss.replace('10 uses','0 uses')])
  check(reforge,[rareMiss],[miss,rareMiss+corrupt])
  check(discard,[rareMiss+corrupt],[rareMiss,other+corrupt])
  check(changed,[other+corrupt],[other,miss+corrupt])
  const action=t=>inspectBatch(t,p,s,false)[0]
  assert.equal(action(one),'Orb of Augmentation')
  assert.equal(action(miss),'Orb of Alchemy')
  assert.equal(action(rareMiss),'Reforge review')
  assert.equal(action(miss+'\nUnknown modifier'),'Manual review')
  for(let n=5;n<=10;n++){
   const hit=one+'\n'+phrase(byId[195],n),rare=hit.replace('Magic','Rare')+'\n'+phrase(byId[161])
   const full=rare+'\n'+phrase(byId[194])
   const single='Rarity: Magic\nTemple Tablet\n'+phrase(byId[195],n)
   for(const row of [separate,regal])check(row,[hit,single],[rare,miss,hit+corrupt])
   check(exalt,[rare],[hit,rareMiss,rare+corrupt])
   check(risk,[hit,rare],[miss,hit+corrupt])
   assert.ok(!matches(alch.query,hit)&&!matches(alch.query,single))
   assert.ok(!matches(reforge.query,rare)&&!matches(discard.query,rare+corrupt))
   assert.equal(action(single),'Orb of Augmentation')
   assert.equal(action(hit),budget&&n>=8?'Regal Orb':'Keep as magic')
   assert.equal(action(rare),budget&&n>=8?'Exalted Orb':'Keep for farming')
   assert.equal(action(full),'Keep for farming')
   assert.equal(action(rare+corrupt),'Keep candidate')
   for(const lock of ['Mirrored','Unidentified','Split','Unmodifiable']){
    assert.ok(!matches(alch.query,miss+'\n'+lock))
    assert.ok(!matches(regal.query,hit+'\n'+lock))
   }
  }
 }
 for(const divine of [false,true])for(const exceptional of [false,true]){
  const s={...settings,divine,exceptional},steps=pipeline(p,s,false)
  assert.equal(steps[3].ok,divine&&exceptional)
  assert.equal(steps[4].ok,divine||exceptional)
  assert.equal(steps[5].ok,divine&&exceptional)
  assert.equal(parse(miss,p,s).action,divine&&exceptional?'Orb of Alchemy':'Set aside')
  assert.equal(parse(sample(p),p,s).action,divine||exceptional?'Regal Orb':'Keep as magic')
 }
})
