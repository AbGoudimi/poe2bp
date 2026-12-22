import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {decodePng} from '../research/png.mjs'
import {readReserve,readEnemy,readArmy,calibrate,enemyTitleImage,registerPortrait} from '../public/reader.mjs'
import {createBattleTitleReader} from '../public/title-ocr.mjs'
import {total,plan,evaluate,adjacent,aligned,opponent} from '../public/planner.mjs'
import {applyLosses} from '../public/roster.mjs'
import {counters,uniqueReserves} from '../public/matchups.mjs'
const db=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)))
const u=db.troops

const pics=['a47d0d15','986d8dcc','2fb9eac1','776f2327','watchtower','lost-men-brute']
  .map(name=>decodePng(readFileSync(new URL('../public/samples/'+name+'.png',import.meta.url))))
const ref=calibrate(pics,db.sample)
const compact=decodePng(readFileSync(new URL('fixtures/imperilled-encampment.png',import.meta.url)))
const battle=readEnemy(pics[2],ref)
const reserves=pics.slice(0,2).flatMap(p=>readReserve(p,ref))
const args={...battle,reserves}
const c=(id,count)=>({id,count})
// PNG copies of bundled WebP references at the browser's matching dimensions.
function withReservePortraits(base=ref){
  const atlas=decodePng(readFileSync(new URL('fixtures/compact-reserve-reference-portraits.png',import.meta.url)))
  const ids=[6,51,54]
  const width=atlas.width,height=atlas.height/ids.length,bytes=width*height*4
  const matchingRef={...base,portraits:{...base.portraits}}
  for(const [i,id] of ids.entries()){
    registerPortrait(matchingRef,id,{width,height,data:atlas.data.subarray(i*bytes,(i+1)*bytes)},'')
  }
  return matchingRef
}
test('Watchtower · Officers and Priests, counts and independent Power values',()=>{
  const {board,required,enemyPower,siege,review}=readEnemy(pics[4],ref)
  assert.deepEqual(board.map(x=>x.count),[31,21,26,29,41,24,43,33])
  assert.deepEqual(board.map(x=>x.id),[63,63,49,49,64,62,62,64])
  assert.equal(required,932)
  assert.equal(enemyPower,1839)
  assert.equal(siege,false)
  assert.equal(total(board,u),enemyPower)
  assert.ok(!review&&board.every(x=>!x.review))
})
test('Quarry · row II then row I, gap and two independent power fields',()=>{
  assert.deepEqual(battle.board.map(x=>x.count),[39,16,35,47,23,23,0,23])
  assert.deepEqual(battle.board.map(x=>u[x.id]?.name??null),['Faithful Archer','Faithful Archer','Righteous Axewielder','Twilight Order Soldier','Righteous Axewielder','Twilight Order Soldier',null,'Faithful Archer'])
  assert.equal(battle.required,789)
  assert.equal(battle.enemyPower,1644)
  assert.equal(battle.siege,false)
  assert.equal(total(battle.board,u),1644)
  assert.equal(battle.review,false)
  assert.ok(!battle.board.some(c=>c.review))
})
test('Estate · Siege Weapon and Required Power below the grid',()=>{
  const pic=decodePng(readFileSync(new URL('fixtures/garrisoned-estate.png',import.meta.url)))
  const {board,required,enemyPower,siege,review}=readEnemy(pic,ref)
  assert.deepEqual(board.map(c=>c.count),[39,16,21,0,0,33,23,33])
  assert.equal(required,873)
  assert.equal(enemyPower,1663)
  assert.equal(siege,true)
  assert.equal(review,false)
})
test('Imperilled Encampment · compact plaques and touching digits',()=>{
  const {board,required,enemyPower,siege}=readEnemy(compact,ref)
  assert.deepEqual(board.map(({id,count})=>c(id,count)),[
    c(null,0),c(55,21),c(43,18),c(43,14),
    c(45,34),c(45,18),c(45,10),c(55,23)
  ])
  assert.equal(required,340)
  assert.equal(enemyPower,718)
  assert.equal(siege,false)
  assert.equal(total(board,u),enemyPower)
})
test('Noble Necropolis · compact bottom row and centered Required Power',()=>{
  const pic=decodePng(readFileSync(new URL('fixtures/noble-necropolis.png',import.meta.url)))
  const matchingRef=withReservePortraits()
  const necromancer=decodePng(readFileSync(new URL('fixtures/spined-necromancer-reference.png',import.meta.url)))
  registerPortrait(matchingRef,60,necromancer,'')
  const {board,required,enemyPower,siege}=readEnemy(pic,matchingRef)
  assert.deepEqual(board.map(({id,count})=>c(id,count)),[
    c(51,76),c(51,74),c(60,189),c(22,173),
    c(54,109),c(54,141),c(51,66),c(51,75)
  ])
  assert.equal(required,3884)
  assert.equal(enemyPower,5827)
  assert.equal(siege,false)
  assert.equal(total(board,u),enemyPower)
})
test('reads the title from complete and scaled banners and skips a missing banner',async()=>{
  const asset=file=>readFileSync(new URL('../public/vendor/ocr/'+file,import.meta.url))
  const readTitle=await createBattleTitleReader(asset('tesseract-core-fallback.wasm'),asset('eng.traineddata'))
  const estate=decodePng(readFileSync(new URL('fixtures/garrisoned-estate.png',import.meta.url)))
  const fixtures=[
    [compact,'Imperilled Encampment'],
    [pics[2],'Enslavement Quarry'],
    [pics[4],'Twilight Watchtower'],
    [estate,'Garrisoned Estate']
  ]
  for(const [pic,expected] of fixtures){
    const {board}=readEnemy(pic,ref)
    assert.equal(readTitle(enemyTitleImage(pic,ref,board)),expected)
  }
  const cropped={...compact,height:compact.height-40,data:compact.data.subarray(40*compact.width*4)}
  const {board}=readEnemy(cropped,ref)
  assert.equal(enemyTitleImage(cropped,ref,board),null)
})
test('Officer and Axewielder in adjacent slots with identical counts',()=>{
  const src=pics[2],data=Buffer.from(src.data)
  for(let dy=0;dy<70;dy++){
    const start=((488+dy)*pics[4].width+354)*4
    pics[4].data.copy(data,((468+dy)*src.width+190)*4,start,start+122*4)
  }
  const {board}=readEnemy({...src,data},ref)
  assert.deepEqual(board.slice(4,6).map(x=>[x.id,x.count,x.review]),[[57,23,false],[62,23,false]])
})
test('different crop and changed first card are read from pixels',()=>{
  const src=pics[2],w=src.width
  const data=Buffer.from(src.data.subarray(51*w*4))
  for(let y=347;y<459;y++){
    const offset=((y-51)*w+52)*4
    data.copy(data,offset,offset+270*4,offset+397*4)
  }
  const changed=readEnemy({width:w,height:src.height-51,data},ref)
  assert.equal(changed.board[0].id,57)
  assert.equal(changed.board[0].count,35)
  assert.equal(changed.required,789)
})
test('two scrolling pages · no clipped rows, no phantom enemy panels',()=>{
  for(const pic of [pics[0],pics[1],pics[3]])assert.throws(()=>readEnemy(pic,ref))
  assert.deepEqual(reserves.map(x=>x.count),[1,11,89,4,8,42,4,49,93,89,12,137,212,3,48,8,56,47,7,21,9,21,9,12,11,7,76,38,30,54,23])
  assert.deepEqual(reserves.map(x=>x.id),[45,42,43,48,56,55,47,65,58,50,61,9,8,10,1,12,15,3,24,22,21,18,26,27,16,40,36,30,31,28,76])
  assert.ok(!reserves.some(c=>c.review))
  assert.match(plan({...args,reserves:[{...reserves[0],review:true}]},u).error,/flagged/)
})
test('scrolling behind the reserve header leaves visible counts but no extra troops',()=>{
  const src=pics[0],rowBytes=src.width*4
  const full=readReserve(src,ref)
  // Slide the first row under the fixed header, leaving all four counts
  // and enough space above them to pass the old image-height check.
  for(const shift of [36,56]){
    const data=Buffer.from(src.data.subarray(shift*rowBytes))
    src.data.copy(data,0,0,52*rowBytes)
    const partial=readReserve({...src,height:src.height-shift,data},ref)
    assert.deepEqual(partial.map(({id,count})=>c(id,count)),full.slice(4).map(({id,count})=>c(id,count)))
    for(const cards of [[...partial,...full],[...full,...partial]]){
      assert.deepEqual(uniqueReserves(cards).map(x=>x.id).sort(),full.map(x=>x.id).sort())
    }
  }
})
test('a zoomed-out reference portrait matches its center and still requires review',()=>{
  const src=pics[0],data=Buffer.from(src.data)
  const atlas=decodePng(readFileSync(new URL('fixtures/compact-reserve-reference-portraits.png',import.meta.url)))
  const matchingRef=withReservePortraits()
  // Place a reduced Gargoyle Demon on the second card, with the original
  // card visible around it. A full-width comparison favors the original.
  const {x,y}=reserves[1]
  for(let j=0;j<66;j++)for(let i=0;i<81;i++){
    const from=4*((atlas.height/3+23+Math.round(j*1.38))*atlas.width+4+Math.round(i*1.38))
    atlas.data.copy(data,4*((y-82+j)*src.width+x-41+i),from,from+4)
  }
  const cards=readReserve({...src,data},matchingRef)
  assert.equal(cards[1].id,51)
  assert.equal(cards[1].issue,'Portrait')
  assert.equal(uniqueReserves(cards).length,cards.length)
})
test('reads every reserve stack and separates touching counts in a compact grid',()=>{
  const pic=decodePng(readFileSync(new URL('fixtures/compact-reserves.png',import.meta.url)))
  const cards=readReserve(pic,ref)
  assert.deepEqual(cards.map(c=>c.count),[
    33,33,62,8,
    23,30,38,31,
    9,14,26,21,
    7,13,33,17
  ])
})
test('keeps the Brute and Zealot as distinct stacks in a compact reserve import',()=>{
  const pic=decodePng(readFileSync(new URL('fixtures/compact-reserves-brute.png',import.meta.url)))
  const matchingRef=withReservePortraits()
  const cards=uniqueReserves(readReserve(pic,matchingRef))
  assert.deepEqual(cards.map(({id,count})=>c(id,count)),[
    c(43,19),c(56,13),c(54,17),c(55,16),
    c(47,8),c(51,14),c(9,6),c(8,43),
    c(10,33),c(1,33),c(6,62),c(12,8),
    c(15,23),c(3,30),c(24,38),c(22,31)
  ])
  assert.equal(cards[2].review,false)
  assert.equal(cards[3].review,false)
  assert.equal(cards[5].issue,'Portrait')

  // The reference-only match still asks for review when the in-game sample is unavailable.
  const referenceOnly=withReservePortraits(calibrate(pics.slice(0,5),db.sample))
  const brute=readReserve(pic,referenceOnly)[2]
  assert.equal(brute.id,54)
  assert.equal(brute.issue,'Portrait')
})
test('overlapping reserve screenshots keep the earliest count for each troop type',()=>{
  const overlap=readReserve(pics[3],ref).map(c=>({...c,count:c.count+100,review:true}))
  assert.deepEqual(plan({...args,reserves:[...reserves,...overlap]},u),plan(args,u))
})
test('independent battlefield tray and lane order',()=>{
  const tray=readReserve(pics[3],ref)
  assert.deepEqual(tray.map(x=>x.id),[24,3,21,15,26,8,10,50])
  assert.deepEqual(tray.map(x=>x.count),[7,47,9,56,9,212,3,89])
  assert.equal(total(tray,u),1865)
  assert.deepEqual(opponent(battle.board).map(x=>x.count),[23,23,0,23,39,16,35,47])
  assert.equal(opponent(battle.board,true)[4].count,47)
})
test('post-fight tray reads the full scaled deployment in row I then row II order',()=>{
  const tray=decodePng(readFileSync(new URL('fixtures/post-fight-army.png',import.meta.url)))
  const counts=pic=>readArmy(pic,ref).map(card=>card.count)
  assert.deepEqual(counts(tray),[96,11,90,601,11,22,293,11])
  assert.deepEqual(counts(pics[3]),[7,47,9,56,9,212,3,89])
  assert.throws(()=>readArmy(pics[2],ref),/whole army tray/)
  const data=Buffer.from(tray.data)
  for(let y=66;y<147;y++)data.fill(0,(y*tray.width+100)*4,(y*tray.width+494)*4)
  assert.deepEqual(counts({...tray,data}),[0,0,0,0,11,22,293,11])
  for(let y=154;y<235;y++)data.fill(0,(y*tray.width+100)*4,(y*tray.width+494)*4)
  assert.deepEqual(counts({...tray,data}),Array(8).fill(0))
})
test('losses debit only the tracked stacks, combining split stacks of the same troop',()=>{
  const reserves=[c(8,100),c(9,60),c(10,10)]
  const army=[c(8,30),c(9,20),null,null,c(8,10),null,null,null]
  const survivors=[20,0,0,0,5,0,0,0].map(count=>({count}))
  assert.deepEqual(applyLosses(reserves,army,survivors),{reserves:[c(8,85),c(9,40),c(10,10)],lost:35})
  assert.equal(reserves[0].count,100)
  assert.match(applyLosses(reserves,army,[{count:31},...survivors.slice(1)]).error,/exceed/)
  assert.match(applyLosses(reserves,army,[{count:null},...survivors.slice(1)]).error,/Enter/)
  assert.match(applyLosses(reserves,army,survivors.map((row,i)=>i===2?{count:1}:row)).error,/No troop/)
  assert.match(applyLosses([c(8,39),c(9,60)],army,survivors).error,/fewer troops/)
})
test('every ranked placement is legal, explained, and within reserves',()=>{
  for(const opts of [{},{limit:40,split:true},{limit:45,split:false}]){
    const {results}=plan({...args,...opts},u)
    assert.ok(results.length)
    for(const r of results){
      assert.equal(r.army.length,8)
      assert.equal(total(r.army,u),r.power)
      assert.ok(r.power>=789)
      const used={}
      r.army.forEach((s,i)=>{
        if(!s)return
        assert.ok(r.reasons[i])
        assert.ok(s.count>0&&s.count<=(opts.limit??Infinity))
        used[s.id]=(used[s.id]||0)+s.count
        assert.ok(used[s.id]<=reserves.find(a=>a.id===s.id).count)
      })
    }
  }
})
test('Required Power alone gates entry, including equality and impossibility',()=>{
  const only={...args,reserves:[c(8,200)]}
  assert.equal(plan(only,u).results[0].power,800)
  assert.equal(plan({...only,required:800},u).results[0].power,800)
  assert.match(plan({...only,required:801,enemyPower:10},u).error,/Short by 1 Power/)
  assert.match(plan({...only,required:null},u).error,/Required Power/)
  assert.equal(plan({...only,limit:60},u).max,240)
  assert.equal(plan({...only,limit:60,split:true},u).max,800)
  assert.match(plan({...only,board:battle.board.slice(1)},u).error,/two-row/)
})
test('Blocks Ranged Attacks decides placement when both lanes can hold',()=>{
  const scenario={board:[null,null,null,null,c(49,22),c(57,6),null,null],reserves:[c(9,30),c(36,20)],required:1}
  const off=structuredClone(u)
  off[9].traits=[]
  const on=plan(scenario,u).results[0]
  assert.equal(on.army[0].id,9)
  assert.match(on.reasons[0],/75%/)
  assert.equal(plan(scenario,off).results[0].army[1].id,9)
  // With a much larger second wave, swapping would increase the worst load.
  scenario.board[5]=c(57,30)
  const weak=plan(scenario,off).results[0]
  const swapped=[weak.army[1],weak.army[0],...weak.army.slice(2)]
  assert.ok(weak.pressures[0]>1)
  assert.ok(weak.pressures[0]<Math.max(...evaluate(swapped,scenario.board,off).lanes.map(l=>l.load)))
})
test('aligned, adjacent and ranged block interactions are distinct',()=>{
  assert.ok(aligned(0,3)&&!adjacent(0,3)&&adjacent(3,7)&&!adjacent(3,4)&&!aligned(3,4))
  const ally=[c(31,5),c(30,5),null,c(36,5),c(8,20),c(43,4),null,null]
  const r=evaluate(ally,battle.board,u)
  assert.match(r.reasons[3],/Inspired/)
  assert.match(r.reasons[5],/Empowers/)
  assert.doesNotMatch(r.reasons[4],/Inspired/)
  const block=[null,c(31,15),null,null,null,c(8,50),null,null]
  assert.match(evaluate(block,battle.board,u).reasons[1],/Breaks block/)
  block[1]=c(36,15)
  assert.match(evaluate(block,battle.board,u).reasons[5],/75% ranged block/)
})

test('description duplicates do not stack, elemental modifiers apply exactly once',()=>{
  const army=[c(8,30),null,null,null,null,null,null,null]
  const board=[null,null,null,null,c(45,3),null,null,null]
  const score=units=>evaluate(army,board,units).score
  const expected=factor=>Math.round(10*(Math.log1p(300*factor/(3*336))+Math.log1p(4800/(3*27))))/10
  assert.equal(score(u),expected(2))
  const custom=structuredClone(u)
  custom[8].description+=' Fires burning arrows. Deals 100% more damage.'
  assert.equal(score(custom),score(u))
  custom[45].vulnerabilities=[]
  assert.equal(score(custom),expected(1))
  custom[45].resistances=['fire']
  assert.equal(score(custom),expected(.5))
})
test('changing the requirement image does not change Enemy Power',()=>{
  const p=pics[2],data=Buffer.from(p.data)
  for(let y=239;y<264;y++){
    const start=(y*p.width+290)*4
    p.data.copy(data,start+688,start,start+46*4)
  }
  const battle=readEnemy({...p,data},ref)
  assert.equal(battle.required,500)
  assert.equal(battle.enemyPower,1644)
})
test('unknown portrait is flagged even if its count is readable',()=>{
  const p=pics[0],data=Buffer.from(p.data)
  for(let y=55;y<129;y++)data.fill(238,(y*p.width+24)*4,(y*p.width+146)*4)
  const first=readReserve({...p,data},ref)[0]
  assert.equal(first.review,true)
  assert.match(first.issue,/Portrait/)
})


test('enemy codex covers all 77 base troops plus 60 grouped rank listings',()=>{
  const art=JSON.parse(readFileSync(new URL('../public/portraits.json',import.meta.url)))
  const troops=Object.values(u)
  assert.equal(new Set(troops.map(x=>x.name)).size,77)
  assert.equal(troops.flatMap(t=>t.ranks).length,60)
  assert.equal(Object.keys(art).length,43)
  for(const unit of troops){
    assert.ok(unit.id>0&&unit.power>0&&unit.damage>0&&unit.life>0)
    assert.ok(unit.tags.includes('Ranged')||unit.tags.includes('Melee'))
    assert.ok(ref.portraits[unit.id]||art[unit.id]?.src.startsWith('data:image/webp;base64,'))
    assert.ok(unit.preference.source.startsWith('https://vaal.tools/'))
    const rows=counters(unit.id,reserves,u)
    assert.equal(rows.length,31)
    assert.ok(rows.some(x=>x.kind==='direct'||x.kind==='tactical'),unit.name)
    for(const row of rows){
      assert.ok(row.count<=reserves.find(r=>r.id===row.id).count)
      assert.ok(Number.isFinite(row.out)&&Number.isFinite(row.incoming))
      if(row.kind==='direct'||row.kind==='tactical')assert.ok(row.out>=1&&row.incoming<=1)
    }
  }
})
test('Axewielder and Sharpshooter have reciprocal fire risk',()=>{
  const rows=counters(57,reserves,u)
  const sharpshooter=rows.find(r=>r.id===8)
  assert.equal(sharpshooter.kind,'trade')
  assert.equal(sharpshooter.out,2)
  assert.equal(sharpshooter.incoming,2)
  assert.match(sharpshooter.risks.join(' '),/fire/)
  assert.deepEqual(rows.filter(r=>r.kind==='tactical').map(r=>r.id).sort(),[16,27])
  const pyro=counters(57,[c(11,4)],u)[0]
  assert.equal(pyro.kind,'direct')
  assert.equal(pyro.incoming,.5)
  assert.equal(pyro.out,2)
})
test('counters keep the first reserve total and respect exclusions and caps',()=>{
  assert.deepEqual(counters(49,[],u),[])
  const partial=[c(9,32),c(36,0),c(8,78),c(8,4),{...c(18,7),review:true}]
  const rows=new Map(counters(49,partial,u,15).map(row=>[row.id,row]))
  assert.deepEqual([...rows.keys()].sort((a,b)=>a-b),[8,9])
  assert.equal(rows.get(8).available,78)
  assert.equal(rows.get(9).available,32)
  assert.equal(rows.get(9).count,15)
  assert.equal(rows.get(9).incoming,.5)
  assert.equal(rows.get(9).kind,'direct')
  assert.equal(counters(49,[c(9,0),c(9,10)],u).length,0)
})
test('specific counters include block, types, immunity and resistance',()=>{
  const match=(enemy,ally)=>counters(enemy,[c(ally,2)],u)[0]
  assert.equal(match(64,18).out,2)
  assert.equal(match(64,8).out,.5)
  assert.match(match(64,31).tactics[0],/Breaks block/)
  assert.equal(match(76,10).out,2)
  assert.equal(match(48,44).out,2)
  assert.equal(match(48,1).incoming,2)
  assert.equal(match(11,8).out,.5)
  assert.equal(match(35,58).out,.5)
  assert.equal(match(51,9).out,.5)
  assert.equal(match(51,8).out,.25)
  assert.equal(match(26,13).incoming,0)
  assert.ok(!match(37,27).tactics.some(t=>t.includes('daze')))
})
test('a rear targeting trait cannot bypass the living front to hit a ranged reserve',()=>{
  const army=[c(36,10),null,null,null,c(8,1),null,null,null]
  const board=[null,null,null,null,c(53,20),null,null,null]
  const normal=structuredClone(u)
  const withSniper=evaluate(army,board,u)
  // Substitute a ranged opponent with the same base stats but no rear targeting.
  normal[49]={...normal[53],id:49,targetsRear:false}
  board[4].id=49
  assert.equal(withSniper.score,evaluate(army,board,normal).score)
  assert.equal(withSniper.lanes[0].attacks[1].incoming,0)
  assert.ok(withSniper.lanes[0].attacks[1].protectedRear)
  board[4].id=53
  army[0]=null
  assert.ok(evaluate(army,board,u).lanes[0].attacks[0].incoming>0)
})


test('Safe protects the Quarry lanes while reporting unfavorable matchups against both rows',()=>{
  const safe=plan(args,u)
  assert.equal(safe.strategy,'safe')
  assert.equal(safe.minRisks,0)
  assert.ok(safe.results[0].pressures[0]<.5)
  for(const r of safe.results){
    assert.equal(r.covered,4)
    assert.equal(r.risks,r.slots.filter(s=>s?.risky).length)
    assert.ok(r.countered>=r.direct)
    const enemies=opponent(args.board)
    const matched=new Set()
    for(const [i,a] of r.army.entries()){
      assert.ok(a)
      let risky=false
      for(const j of [i%4,i%4+4]){
        const target=enemies[j]
        if(!target?.id)continue
        const pair=counters(target.id,[a],u)[0]
        risky ||= ['trade','weak'].includes(pair.kind)
        const used=r.slots[i].pairs.find(p=>p.index===j)
        assert.equal(used.kind,pair.kind)
        if(used.counter)matched.add(j)
      }
      assert.equal(r.slots[i].risky,risky)
    }
    assert.equal(r.countered,matched.size)
  }
})
test('Aggressive can trade safety for additional counters, with visible risks',()=>{
  const safe=plan(args,u).results[0]
  const result=plan({...args,strategy:'aggressive'},u)
  const aggressive=result.results[0]
  assert.equal(result.minRisks,0)
  assert.ok(Math.max(...aggressive.lanes.map(l=>l.load))>safe.pressures[0])
  assert.ok(aggressive.countered>safe.countered)
  assert.ok(aggressive.direct>=safe.direct)
  assert.ok(aggressive.risks>0)
  assert.equal(aggressive.risks,aggressive.slots.filter(s=>s?.risky).length)
  assert.equal(aggressive.score,evaluate(aggressive.army,args.board,u,{strategy:'aggressive'}).score)
  assert.ok(aggressive.power>=789)
})
test('Power Fit trims the Quarry roster to the entry threshold and still counters both rows',()=>{
  const before=structuredClone(reserves)
  const {results,strategy}=plan({...args,strategy:'fit'},u)
  assert.equal(strategy,'fit')
  assert.ok(results[0].countered>0)
  assert.equal(results[0].covered,4)
  for(const r of results){
    assert.equal(r.power,789)
    assert.equal(total(r.army,u),789)
    assert.equal(r.score,evaluate(r.army,args.board,u,{strategy}).score)
    assert.ok(r.army.every(a=>!a||a.count>0&&a.count<=reserves.find(c=>c.id===a.id).count))
    assert.equal(new Set(r.army.filter(Boolean).map(c=>c.id)).size,r.army.filter(Boolean).length)
  }
  assert.deepEqual(reserves,before)
})
test('Power Fit applies extra Power to the original requirement and rounds up before fitting troops',()=>{
  const base={...args,strategy:'fit',required:101,reserves:[c(9,100)]}
  for(const [extraPower,expected] of [[0,104],[3,108],[50,152],[100,204]]){
    const {results}=plan({...base,extraPower},u)
    assert.equal(results[0].power,expected)
    assert.ok(results.every(r=>total(r.army,u)===expected))
  }
  for(const extraPower of [-1,101,1.5])assert.match(plan({...base,extraPower},u).error,/extra Power/)
  assert.equal(base.required,101)
})
test('Extra Power respects siege and stack limits and only affects Power Fit',()=>{
  const base={...args,required:200,reserves:[c(9,100)],siege:true,limit:60,extraPower:25}
  const shortage=plan({...base,strategy:'fit'},u)
  assert.equal(shortage.max,240)
  assert.match(shortage.error,/Short by 10 Power.*Lower Extra Power to 20%/)
  const split=plan({...base,strategy:'fit',split:true},u)
  assert.equal(split.results[0].power,252)
  assert.ok(split.results.every(r=>r.army[6]===null&&r.army.every(a=>!a||a.count<=60)))
  for(const strategy of ['safe','aggressive']){
    assert.equal(plan({...base,strategy},u).results[0].power,240)
  }
})
test('Power Fit minimizes surplus before counters and favors a direct counter at equal Power',()=>{
  const board=Array(8).fill(null)
  board[5]=c(49,22)
  const base={board,strategy:'fit',required:6,reserves:[c(9,100),c(36,20)]}
  const exact=plan(base,u).results[0]
  assert.equal(exact.power,6)
  assert.deepEqual(exact.army.filter(Boolean),[c(36,1)])
  const tied=plan({...base,required:3,reserves:[c(8,200),c(9,100)]},u).results[0]
  assert.equal(tied.power,4)
  assert.equal(tied.direct,1)
  assert.equal(tied.army.findIndex(Boolean)%4,1)
  assert.deepEqual(tied.army.filter(Boolean),[c(9,1)])
  assert.equal(plan({...base,required:0},u).results[0].power,4)
})
test('Power Fit matches exhaustive totals for bounded mixed stacks, including gaps',()=>{
  const rows=[c(11,3),{...c(10,50),cap:2},c(36,3)]
  const totals=[]
  for(let a=0;a<=3;a++)for(let b=0;b<=2;b++)for(let d=0;d<=3;d++)
    totals.push(a*13+b*8+d*6)
  for(let required=1;required<=73;required++){
    const result=plan({...args,reserves:rows,required,strategy:'fit'},u)
    const want=Math.min(...totals.filter(p=>p>=required))
    assert.equal(result.results[0].power,want)
    assert.ok(result.results.every(r=>total(r.army,u)===want&&r.army.every(a=>a?.id!==10||a.count<=2)))
  }
  assert.match(plan({...args,reserves:rows,required:74,strategy:'fit'},u).error,/Short by 1 Power/)
})
test('Power Fit respects splits and recomputes solo survival for the displayed counts',()=>{
  const board=Array(8).fill(null)
  board[5]=c(49,22)
  const base={board,strategy:'fit',siege:true,reverse:true,required:261,reserves:[c(9,100)],limit:60}
  assert.equal(plan(base,u).max,240)
  const fit=plan({...base,split:true},u)
  for(const r of fit.results){
    assert.equal(r.power,264)
    assert.equal(r.army[6],null)
    assert.ok(r.army[2]&&r.army.every(a=>!a||a.count<=60))
    assert.equal(r.army.filter(Boolean).reduce((n,a)=>n+a.count,0),66)
    const full=plan({...base,required:1,reserves:[r.army[2]],strategy:'safe'},u)
    assert.equal(r.solo.loss,full.results[0].solo.loss)
    assert.ok(r.solo.holds)
  }
  const weak=plan({...base,required:1},u)
  assert.equal(weak.results[0].power,4)
  assert.equal(weak.results[0].solo.holds,false)
  assert.match(weak.soloWarning,/more Power/)
})
test('Safe weighs Sharpshooter stack strength against fire vulnerability and honors entry',()=>{
  const scenario={board:Array.from({length:8},()=>c(57,10)),required:100,
    reserves:[c(8,212),c(11,20),c(16,10),c(27,12),c(50,89),c(48,4),c(61,12),c(47,4),c(56,8)]}
  const safe=plan(scenario,u)
  assert.ok(safe.results[0].army.some(a=>a?.id===11))
  assert.ok(safe.results[0].army.some(a=>a?.id===8))
  assert.equal(safe.results[0].risks,1)
  const smaller=plan({...scenario,reserves:[c(8,12),...scenario.reserves.slice(1)]},u).results[0]
  assert.ok(!smaller.army.some(a=>a?.id===8))
  assert.equal(smaller.risks,0)
  assert.ok(safe.results[0].pressures[0]<smaller.pressures[0])
  const forced=plan({...scenario,required:safe.max},u)
  assert.equal(forced.minRisks,1)
  assert.ok(forced.results.every(r=>r.power===safe.max&&r.risks===1&&r.army.some(a=>a?.id===8)))
})
test('Siege occupies friendly II · 3 even with mirrored mapping, splits and alternative ranks',()=>{
  for(const strategy of ['safe','aggressive'])for(const reverse of [false,true]){
    const result=plan({...args,strategy,reverse,siege:true,limit:55,split:true},u)
    assert.ok(result.results.length>0)
    for(const r of result.results){
      assert.equal(r.army.length,8)
      assert.equal(r.army.filter(Boolean).length,7)
      assert.equal(r.army[6],null)
      assert.equal(r.slots[6],null)
      assert.equal(r.power,total(r.army,u))
      assert.ok(r.power>=789)
      const used={}
      for(const a of r.army.filter(Boolean)){
        assert.ok(a.count<=55)
        used[a.id]=(used[a.id]||0)+a.count
        assert.ok(used[a.id]<=reserves.find(c=>c.id===a.id).count)
      }
    }
  }
})
test('Siege recomputes maximum power using seven usable slots and reports the shortfall',()=>{
  const normal=plan(args,u)
  const siege=plan({...args,siege:true},u)
  assert.equal(normal.max,4149)
  assert.equal(siege.max,3813)
  assert.equal(plan({...args,siege:true,required:3813},u).results[0].power,3813)
  const impossible=plan({...args,siege:true,required:3814},u)
  assert.match(impossible.error,/seven troop slots.*II · 3.*Short by 1 Power/)
  assert.equal(impossible.results,undefined)
  assert.ok(plan({...args,required:3814},u).results[0].power>=3814)
  assert.throws(()=>evaluate(normal.results[0].army,args.board,u,{siege:true}),/Siege/)
})


test('Solo siege prioritizes survival in Safe and first kill speed in Aggressive',()=>{
  const board=Array(8).fill(null)
  board[6]=c(62,30)
  board[2]=c(49,40)
  const scenario={board,reserves:[c(9,100),c(10,56)],required:1,siege:true}
  const safe=plan(scenario,u),fast=plan({...scenario,strategy:'aggressive'},u)
  const a=safe.results[0],b=fast.results[0]
  assert.equal(a.army[2].id,9)
  assert.equal(b.army[2].id,10)
  assert.ok(a.solo.holds&&b.solo.holds&&a.solo.loss<b.solo.loss&&a.solo.first>b.solo.first)
  assert.equal(safe.soloWarning,'')
  assert.equal(plan({...scenario,siege:false},u).results[0].solo,null)
  assert.equal(plan({...scenario,reverse:true},u).results[0].solo,null)
  const onlyFront=plan({...scenario,board:board.map((v,i)=>i===2?null:v)},u)
  assert.ok(onlyFront.results[0].solo.loss<a.solo.loss)
})
test('Both modes warn on inadequate solo reserves and respect caps and mirrored lanes',()=>{
  const board=Array(8).fill(null)
  board[1]=c(49,80)
  board[5]=c(62,40)
  for(const strategy of ['safe','aggressive']){
    const base={board,reserves:[c(9,150),c(10,2)],required:1,siege:true,reverse:true,strategy}
    const weak=plan({...base,limit:3},u)
    assert.match(weak.soloWarning,/No available stack/)
    assert.ok(weak.results.every(r=>r.army[2]&&!r.solo.holds&&r.army[6]===null))
    const strong=plan(base,u)
    assert.equal(strong.soloWarning,'')
    assert.ok(strong.results.every(r=>r.army[2].id===9&&r.solo.holds))
  }
})
