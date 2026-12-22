import {upgrades} from './economy.mjs'
import {identity,card,powerOf,usable,ranks,rankOf} from './rules.mjs'
export const total=(army,units)=>army.reduce((p,c)=>p+(c?.id?powerOf(c,units[c.id])*c.count:0),0)
export const adjacent=(i,j)=>Math.abs(i%4-j%4)+Math.abs((i>>2)-(j>>2))===1
export const aligned=(i,j)=>i!==j&&(i%4===j%4||i>>2===j>>2)
// Internal positions on both sides are front 0..3, rear 4..7,
// indexed by physical lane, independent of the order of UI rows.
export function opponent(board,reverse=false) {
  return Array.from({length:8},(_,i)=>board[(i^4)^(reverse?3:0)])
}
import {prepare,hit,combatLog,uniqueReserves,targetSlot} from './matchups.mjs'
import {powerSeeds,refit,rebalance,localFit,laneSeeds,reinforce} from './power-fit.mjs'
import {legalSlots,coverage,safestSeed,prepareLanes,comparePlans,compareSafe,comparePressure,compareSolo,survivalLoad,SIEGE_SLOT,SOLO_SLOT} from './strategy.mjs'
function formation(army,opposing,details,player=true){
  const notes=army.map(()=>[])
  let qualitative=0
  const buffs=army.map((a,i)=>{
    if(!a)return null
    const row=i<4?'front':'rear'
    if(a.u.preference.row===row)qualitative++
    let inspire=0,vamp=0,endurance=0,spirit=0,invigorated=0,siphon=0,isolated=0
    if(!army.some((b,j)=>b&&adjacent(i,j)))
      isolated=a.effects.find(e=>e.isolatedBonus)?.isolatedBonus??0
    for(const j of [i%4,i%4+4]){
      const effect=opposing[j]?.effects.find(e=>e.alignedEnemyLifeLoss)
      if(effect)siphon=Math.max(siphon,effect.alignedEnemyLifeLoss)
    }
    if(details&&siphon)notes[i].push('Siphoned · half life')
    if(details&&isolated)notes[i].push('Isolated · double life and damage')
    for(let j=0;j<8;j++){
      const b=army[j]
      if(!b||j===i)continue
      for(const e of b.effects){
        if(e.aligned==='inspired'&&aligned(i,j)){
          inspire=Math.max(inspire,e.moreDamage)
          if(details){notes[i].push('Inspired · +50% damage');notes[j].push('Inspires aligned allies (+50%)')}
        }
        if(e.adjacentLife&&adjacent(i,j)){
          endurance=Math.max(endurance,e.adjacentLife)
          if(details)notes[j].push('Adjacent allies gain 50% life')
        }
        if(j===i+4){
          if(e.frontDamage){
            invigorated=Math.max(invigorated,e.frontDamage)
            if(details)notes[j].push('Doubles damage directly ahead')
          }
          if(e.frontPhysicalReduction){
            spirit=Math.max(spirit,e.frontPhysicalReduction)
            if(details)notes[j].push('Protects the ally ahead from physical hits')
          }
        }
        if(e.adjacent&&adjacent(i,j)&&(e.adjacent!=='melee'||a.melee)){
          qualitative++
          if(details)notes[j].push(e.imbue?'Empowers adjacent melee with '+e.imbue:
            e.adjacent==='rebirth'?'May revive adjacent allies':'Heals adjacent allies')
        }
        if(player&&e.morePerOtherVampiric&&a.effects.some(k=>k.morePerOtherVampiric))vamp+=e.morePerOtherVampiric
      }
    }
    if(details&&vamp)notes[i].push('Vampiric · +'+Math.round(100*vamp)+'% life & damage')
    return {damage:a.count*a.u.damage*(1+vamp)*(1+inspire)*(1+invigorated)*(1+isolated),
      life:a.count*a.u.life*(1+vamp)*(1+endurance)*(1-siphon)*(1+isolated),spirit}
  })
  return {army,buffs,notes,qualitative}
}
function strike(from,i,to,j,details,contact=true){
  const a=from.army[i],b=to.army[j]
  let dmg=from.buffs[i].damage
  const log=details?combatLog():null
  const breakBlock=contact&&j<4&&from.army[j%4]?.breaker
  dmg*=hit(a,b,breakBlock,to.buffs[j].spirit,log)
  if(details){
    from.notes[i].push(...log.attack)
    to.notes[j].push(...log.defence)
    if(log.broken)from.notes[j%4].push('Breaks block for ranged allies')
    for(const msg of log.defence)from.notes[i].push(msg.startsWith('Blocks')?'Faces 75% ranged block':'Target · '+msg)
  }
  for(const e of a.effects){
    if(e.hits){dmg*=e.hits;if(details)from.notes[i].push('Hits twice')}
    if(e.daze&&!b.immune&&((e.daze==='near'&&j<4)||(e.daze==='far'&&j>=4))){
      from.qualitative++
      if(details)from.notes[i].push('Can daze '+e.daze+' targets')
    }
  }
  return dmg
}
function lane(side,lane){
  if(side.army[lane])return lane
  if(side.army[lane+4])return lane+4
  return -1
}
// Estimated attack cycles, not measured movement speeds. Ranged attackers
// can fire from either row. Melee closes the gap once, then advances again
// only if a newly exposed target is deeper or in a different lane.
export const approach=.5,rankGap=.25
function startTime(unit,i,j,time=0,previous=-1,ready=0){
  if(unit.ranged)return 0
  if(previous===j)return ready
  if(previous<0)return time+approach+rankGap*(Number(i>=4)+Number(j>=4))
  const distance=previous%4!==j%4?approach:previous<4&&j>=4?rankGap:0
  return Math.max(time,ready)+distance
}

// Estimate the cost to clear the lane while friendly stacks remain at full
// strength. Enemy stacks stop firing on defeat. The simulator additionally
// handles friendly deaths, changing buffs and proportional damage losses.
function exchange(team,foe,col,details){
  const ranks=[col,col+4]
  const enemyLife=ranks.map(i=>foe.buffs[i]?.life||0)
  function shots(side,other){
    const list=[]
    for(const i of ranks){
      const unit=side.army[i]
      if(!unit)continue
      const target=targetSlot(unit,other.army,col)
      const start=startTime(unit,i,target)
      const damage=strike(side,i,other,target,details)
      const blocked=target<4&&unit.ranged&&side.army[col]?.breaker&&other.army[target].effects.some(e=>e.lessFromRanged)
      const early=blocked?strike(side,i,other,target,false,false):damage
      if(details&&side===team){
        side.notes[i].push(unit.ranged?'Fires immediately':'Melee contact after ~'+start+' cycles')
        if(blocked)side.notes[i].push('Shield blocks opening fire until melee contact')
      }
      list.push({i,target,start,damage,early,hit:0})
    }
    return list
  }
  const allies=shots(team,foe),enemies=shots(foe,team)
  const loss=[0,0],peak=[0,0]
  let time=0,first=Infinity
  while(enemyLife[0]>0||enemyLife[1]>0){
    let next=Infinity
    const dealt=[0,0],taken=[0,0]
    for(const shot of allies){
      if(shot.start>time){next=Math.min(next,shot.start);continue}
      const rate=time<approach?shot.early:shot.damage
      dealt[shot.target>>2]+=rate
    }
    for(const shot of enemies){
      if(!enemyLife[shot.i>>2])continue
      if(shot.start>time){next=Math.min(next,shot.start);continue}
      taken[shot.target>>2]+=time<approach?shot.early:shot.damage
    }
    for(let k=0;k<2;k++)if(dealt[k])next=Math.min(next,time+enemyLife[k]/dealt[k])
    if(!Number.isFinite(next))return {load:Infinity,opening:Math.max(...peak),time:Infinity,first,allies,peak}
    const dt=next-time
    if(details)for(const shot of allies)if(shot.start<=time)shot.hit+=dt*(time<approach?shot.early:shot.damage)
    for(let k=0;k<2;k++){
      if(taken[k]){
        const rate=taken[k]/team.buffs[ranks[k]].life
        loss[k]+=dt*rate
        peak[k]=Math.max(peak[k],rate)
      }
      if(!dealt[k])continue
      if(time+enemyLife[k]/dealt[k]<=next){
        first=Math.min(first,next)
        enemyLife[k]=0
      }else enemyLife[k]-=dt*dealt[k]
    }
    time=next
    if(!enemyLife[0]&&!enemyLife[1])break
    for(const shot of allies)if(!enemyLife[shot.target>>2]){
      const j=shot.target^4
      shot.start=startTime(team.army[shot.i],shot.i,j,time,shot.target,shot.start)
      shot.target=j
      shot.damage=shot.early=strike(team,shot.i,foe,j,false)
    }
  }
  return {load:loss[0]+loss[1],opening:Math.max(...peak),time,first,allies,peak}
}
function soloTrial(unit,enemies){
  const army=Array(8).fill(null)
  army[SOLO_SLOT]={...unit,effects:unit.effects.filter(e=>!e.isolatedBonus)}
  const team=formation(army,enemies,false),foe=formation(enemies,army,false,false)
  const {load:loss,first,opening}=exchange(team,foe,SOLO_SLOT,false)
  const target=targetSlot(unit,enemies,SOLO_SLOT)
  return {loss,first,holds:Math.max(loss,opening)<1,firstTarget:enemies[target].u.name}
}
function score(army,enemies,details=false,aggressive=false,safe=false){
  const team=formation(army,enemies,details),foe=formation(enemies,army,details,false)
  let value=0,weakness=0
  const lanes=[]
  const loads=safe?[]:null
  for(let c=0;c<4;c++){
    const a=lane(team,c),b=lane(foe,c)
    if(a<0){
      if(b>=0&&details)lanes.push({col:c,uncovered:true,load:Infinity})
      continue
    }
    if(b<0){
      if(details)team.notes[a].push('Open lane')
      continue
    }
    const {load,opening,time,allies,peak}=exchange(team,foe,c,details)
    if(loads)loads.push(survivalLoad({load,opening}))
    weakness+=Math.min(20,load)
    if(details){
      const combined=allies.reduce((n,s)=>n+s.hit,0)
      const attacks=allies.map(({i,hit})=>{
        const target=targetSlot(army[i],enemies,c)
        const damage=strike(team,i,foe,target,false)
        const life=team.buffs[i].life
        const incoming=peak[i>>2]*life
        const exposedHit=strike(foe,target,team,i,false)
        const protectedRear=i>=4&&!!army[c]&&!peak[1]
        const screened=protectedRear&&exposedHit>=life
        const share=combined?hit/combined:0
        return {i,target,damage,incoming,life,screened,protectedRear,exposedHit,share,start:startTime(army[i],i,target),
          fragile:screened||load>=1||incoming>=life||share<.05}
      })
      lanes.push({col:c,load,opening,time,attacks})
    }
    value+=(aggressive?2:1)*Math.log1p(1/time)+Math.log1p(1/Math.max(1/team.buffs[a].life,opening))
  }
  // Qualitative evidence breaks ties within a displayed tenth of a point.
  const result={score:Math.round(value*10)/10,fit:team.qualitative,weakness,...(details&&{lanes})}
  if(loads)result.pressures=loads.sort((a,b)=>b-a)
  if(details)result.reasons=army.map((a,i)=>{
    if(!a)return ''
    const notes=[...new Set(team.notes[i])]
    if(!notes.length){
      if(i<4)notes.push(a.u.life.toLocaleString('en-US')+' life per troop up front')
      else if(a.ranged&&army[i-4])notes.push('Ranged behind '+army[i-4].u.name)
      else notes.push(a.u.damage+' damage per troop')
    }
    return notes.join(' · ')
  })
  return result
}
export function evaluate(friendly,board,units,{reverse=false,traits=true,strategy='safe',siege=false}={}){
  if(siege&&friendly[SIEGE_SLOT]?.id)throw Error('Siege occupies friendly II · 3.')
  return score(friendly.map(c=>prepare(c,units,traits)),opponent(board,reverse).map(c=>prepare(c,units,traits)),true,strategy==='aggressive')
}
export function powerFitTarget(required,extraPower=0){
  return required==null?null:required+Math.ceil(required*extraPower/100)
}
export function targetFor({required,enemyPower,extraPower=0,targetMode,targetValue}){
  if(required==null)return null
  if(targetMode==='absolute')return Math.max(required,targetValue||0)
  if(targetMode==='enemy')return enemyPower==null?null:Math.max(required,Math.ceil(enemyPower*targetValue/100))
  return powerFitTarget(required,extraPower)
}
export function plan({board,reserves:rows,required,reverse=false,limit=null,split=false,traits=true,strategy='safe',extraPower=0,siege=false,enemyPower,targetMode,targetValue,minStack=1,ceiling=null,surplus=0,pins=[],flank='left'},units){
  const reserves=uniqueReserves(rows)
  const active=legalSlots(siege).filter(i=>strategy!=='flank'||i===SOLO_SLOT&&siege||(flank==='left'?i%4<2:i%4>=2))
  const slots=active.filter(i=>!pins[i]),aggressive=strategy==='aggressive',fit=strategy==='fit'
  if(!Number.isSafeInteger(required)||required<0)return {error:'Enter a non-negative Required Power.'}
  if(fit&&(!Number.isInteger(extraPower)||extraPower<0||extraPower>100))return {error:'Choose 0% to 100% extra Power.'}
  const target=fit?targetFor({required,enemyPower,targetMode,targetValue,extraPower}):required
  if(target==null||!Number.isSafeInteger(target)||target>1e10)return {error:'Enter Enemy Power and a valid Power target.'}
  if(!Number.isSafeInteger(minStack)||minStack<1||minStack>9999999||!Number.isSafeInteger(surplus)||surplus<0)return {error:'Check minimum stack and surplus.'}
  if(!fit)ceiling=null
  if(ceiling!=null&&(!Number.isSafeInteger(ceiling)||ceiling<target))return {error:'Power ceiling is below target or invalid.',max:ceiling}
  if(limit!==null&&(!Number.isSafeInteger(limit)||limit<1))return {error:'Enter a positive stack limit, or leave it blank.'}
  if(board.length!==8||!board.some(c=>c?.id))return {error:'Add an enemy to the two-row board.'}
  if([...board,...reserves].some(c=>c?.review||c?.id&&(!units[c.id]||!ranks.includes(rankOf(c))||!Number.isSafeInteger(c.count)||c.count<0)))
    return {error:'Resolve flagged portraits and counts before ranking.'}
  if(board.some(c=>c?.id&&!c.count))return {error:'Enter a positive count or mark the enemy slot empty.'}
  const locked=Array(8).fill(null),spent=new Map()
  for(const [i,c] of pins.entries()){
    if(!c)continue
    const row=reserves.find(r=>identity(c)===identity(r))
    if(!active.includes(i)||!row||!Number.isSafeInteger(c.count)||c.count<1||c.count>Math.min(row.cap??Infinity,limit??Infinity,units[c.id].stackLimit??Infinity))
      return {error:'Pinned slot '+(i+1)+' is unavailable. Check stack limits, flank and siege settings.'}
    const id=identity(c),prior=spent.get(id)||0
    if(prior&&!split||c.count+prior>usable(row))return {error:'Pinned stacks exceed usable roster or need split mode.'}
    spent.set(id,c.count+prior)
    locked[i]=prepare(card(c),units,traits)
  }
  const pinned=total(locked,units)
  const freeTarget=Math.max(0,target-pinned)
  const choices=[]
  for(const c of reserves){
    if(!c?.id||!c.count)continue
    const cap=Math.min(limit??Infinity,units[c.id].stackLimit??Infinity,c.cap??Infinity)
    if(!(cap>0&&Number.isInteger(cap))&&cap!==Infinity)return {error:'Check stack limits.'}
    const used=spent.get(identity(c))||0
    if(used&&!split)continue
    let left=usable(c)-used
    for(let k=0;k<slots.length&&left>0;k++){
      const count=Math.min(left,cap)
      if(count<(fit?minStack:1))break
      choices.push(prepare({...card(c),count,min:fit?minStack:1},units,traits))
      left-=count
      if(!split)break
    }
  }
  const power=c=>c.u.power*c.count
  choices.sort((a,b)=>power(b)-power(a))
  const max=pinned+total(choices.slice(0,slots.length),units)
  const room=pinned||strategy==='flank'?slots.length+' free slots':siege?'seven troop slots. Siege occupies II · 3':'eight slots'
  if(!max||max<target||siege&&!locked[SOLO_SLOT]&&!choices.length&&(board[(reverse?1:2)]?.id||board[(reverse?5:6)]?.id)){
    if(max>=target&&max)return {error:'Free a stack to defend the siege lane or pin a defender in I · 3.',max}
    const shortfall=max?'Short by '+(target-max).toLocaleString('en-US')+' Power.':'Add confirmed reserves.'
    const advice=fit&&required>0&&max>=required&&!['absolute','enemy'].includes(targetMode)?'Lower Extra Power to '+Math.floor((max-required)*100/required)+'% or less.':'Check availability and stack limits.'
    const open=slots.length-Math.min(choices.length,slots.length)
    const fixes=Object.values(units).flatMap(u=>{
      const owned=reserves.find(c=>c.id===u.id)
      if(owned?.excluded)return []
      const existing=choices.slice(0,slots.length).find(c=>c.id===u.id)
      if(!slots.length||owned&&spent.has(identity(owned))&&!split)return []
      const displaced=existing||open?0:power(choices[slots.length-1])
      const n=Math.max(existing?1:minStack,Math.ceil((target-max+displaced)/powerOf(existing||{},u)))
      if(n+(existing?.count||0)>Math.min(limit??Infinity,owned?.cap??Infinity,u.stackLimit??Infinity))return []
      return [{name:u.name,n,rank:rankOf(existing)}]
    }).sort((a,b)=>a.n-b.n)
    const help=fixes.slice(0,3).map(x=>x.n+' '+x.rank+' '+x.name).join(' or ')
    const upgradesThatFit=choices.slice(0,slots.length).flatMap(c=>{
      if(rankOf(c)!=='Regular')return []
      return (upgrades[c.id]||[]).flatMap(id=>{
        const gain=units[id].power-c.u.power
        if(gain<=0||reserves.some(r=>r.id===id))return []
        const n=Math.max(fit?minStack:1,Math.ceil((target-max)/gain))
        if(n>c.count)return []
        const need=open&&c.count-n>=(fit?minStack:1)?n:Math.ceil((target-max+power(c))/units[id].power)
        return need>c.count?[]:[{n:Math.max(n,need),name:c.u.name+' → '+units[id].name}]
      })
    }).sort((a,b)=>a.n-b.n)
    const best=upgradesThatFit[0]
    return {error:'At most '+max.toLocaleString('en-US')+' Power fits in '+room+'. '+shortfall+' '+advice+' '+open+' open slots. '+(help?'Recruit '+help+'.':'')+(best?' Or train '+best.n+' '+best.name+' if unlocked.':''),max}
  }
  const enemies=opponent(board,reverse).map(c=>prepare(c,units,traits))
  prepareLanes([...choices,...locked.filter(Boolean)],enemies,reserves,units,limit,traits)
  const hasSiegeLane=!!(siege&&(enemies[SOLO_SLOT]||enemies[SIEGE_SLOT]))
  const solo=hasSiegeLane&&!locked[SOLO_SLOT]
  let soloWarning=hasSiegeLane&&!solo&&!soloTrial(locked[SOLO_SLOT],enemies).holds?'Pinned defender may fall.':''
  if(solo){
    for(const unit of choices){
      const others=choices.filter(c=>c!==unit).slice(0,slots.length-1)
      unit.solo={...soloTrial(unit,enemies),fits:power(unit)+total(others,units)>=freeTarget}
      if(fit&&unit.solo.holds){
        let lo=1,hi=unit.count
        while(lo<hi){
          const count=Math.floor((lo+hi)/2)
          if(soloTrial({...unit,count},enemies).holds)hi=count
          else lo=count+1
        }
        unit.holdCount=lo
      }
    }
    const viable=choices.some(c=>c.solo.fits&&c.solo.holds)
    if(!viable)soloWarning=choices.some(c=>c.solo.holds)?
      'No solo defender fits a formation that meets the Power target.':
      'No available stack is projected to hold I · 3 alone.'
    for(const {solo:s} of choices)s.eligible=s.fits&&(!viable||s.holds)
  }
  const fitted=fit?(pinned&&freeTarget===0&&!solo?{seeds:[Array(8).fill(null)],hold:false}:
    powerSeeds(choices,slots,freeTarget,solo)):null
  if(fit&&solo&&!fitted.hold&&!soloWarning)
    soloWarning='A projected solo hold requires more Power. Try Safe.'
  const {seed:safe,min:minRisks}=fit?{}:safestSeed(choices,slots,enemies,freeTarget,solo)
  const ranked=new Map()
  let checked=0
  const survival=strategy==='safe'||fit
  function compare(a,b){
    if(fit&&a.power!==b.power)return a.power-b.power
    if(survival)return compareSafe(a,b)
    if(strategy==='preserve')return b.covered-a.covered||a.weakness-b.weakness||a.risks-b.risks||b.score-a.score
    return comparePlans(a,b,aggressive)
  }
  function assess(army){
    army=army.map((a,i)=>locked[i]||a)
    const defender=army[SOLO_SLOT]
    if(solo&&!defender)return null
    const trial=solo?(fit?soloTrial(defender,enemies):defender.solo):hasSiegeLane?soloTrial(defender,enemies):null
    if(solo&&(fit?fitted.hold&&!trial.holds:!trial.eligible))return null
    const p=total(army,units)
    if(p<target||ceiling!=null&&p>ceiling)return null
    checked++
    return {army,power:p,solo:trial,...coverage(army,enemies),...score(army,enemies,false,aggressive,survival)}
  }
  // Safe and Aggressive start from full stacks. Power Fit starts once per
  // feasible number of groups at the closest qualifying total.
  const byDamage=[...choices].sort((a,b)=>b.count*b.u.damage-a.count*a.u.damage)
  const seeds=fit?fitted.seeds:[safe]
  if(fit&&slots.length===8&&seeds.length){
    const cols=[0,1,2,3].filter(i=>enemies[i]||enemies[i+4])
    seeds.push(...laneSeeds(choices,cols,total(seeds[0],units),(stack,col)=>{
      const army=Array(8).fill(null)
      army[col]=stack
      return score(army,enemies,true).lanes.find(l=>l.col===col)
    }))
  }
  if(!fit&&solo){
    const candidates=choices.filter(c=>c.solo.eligible)
    candidates.sort((a,b)=>compareSolo(a.solo,b.solo,aggressive))
    const lead=candidates[0],others=choices.filter(c=>c!==lead)
    const seed=Array(8).fill(null)
    for(const i of slots)seed[i]=i===SOLO_SLOT?lead:others.shift()??null
    seeds.push(seed)
  }
  for(let start=0;!fit&&start<slots.length;start++){
    const seed=Array(8).fill(null)
    const order=start<4?choices:byDamage
    slots.forEach((slot,k)=>{seed[slot]=order[(k+start)%slots.length]??null})
    if(total(seed,units)>=target)seeds.push(seed)
  }
  function improve(best,local=false){
    for(let step=0;step<(local?8:16);step++){
      const prev=best,army=prev.army
      const consider=(next,resize=false)=>{
        if(fit&&resize){
          next=refit(next.map((a,i)=>locked[i]?null:a),prev.power-pinned,fitted.hold)
          if(!next)return
        }
        const r=assess(next)
        if(r&&compare(r,best)<0)best=r
      }
      const used=new Set(army.map(c=>fit?c?.stack:c))
      for(const i of slots){
        for(const j of slots){
          if(j>=i)break
          const next=army.slice()
          ;[next[i],next[j]]=[next[j],next[i]]
          consider(next,solo&&(i===SOLO_SLOT||j===SOLO_SLOT))
          // Move a front and its support together when splitting the pair
          // would make either lane worse. All four slots must be editable.
          if(survival&&i<4&&slots.includes(i+4)&&slots.includes(j+4)){
            const pair=next.slice()
            ;[pair[i+4],pair[j+4]]=[pair[j+4],pair[i+4]]
            consider(pair)
          }
          if(fit)rebalance(army,i,j,consider)
        }
        if(!army[i])continue
        for(const candidate of choices)if(!used.has(candidate)){
          const next=army.slice()
          next[i]=fit?{stack:candidate}:candidate
          consider(next,true)
        }
      }
      if(local&&best===prev)localFit(army,slots,choices,fitted.hold,consider)
      if(best===prev)break
    }
    return best
  }
  const finalists=seeds.map(assess).filter(Boolean).map(r=>improve(r))
  if(fit&&finalists.length){
    finalists.sort(compare)
    const lean=finalists.find(r=>r.covered===finalists[0].covered&&r.army.filter(Boolean).length===r.covered)
    for(const r of new Set([finalists[0],lean??finalists[0]]))finalists.push(improve(r,true))
  }
  function describe(best){
    const lineup=best.army.map(c=>c?card(c):null)
    const r={...best,army:lineup,...coverage(best.army,enemies,true),
      ...score(best.army,enemies,true,aggressive)}
    const meaningful=new Set()
    for(const lane of r.lanes)for(const a of lane.attacks||[]){
      const slot=r.slots[a.i]
      slot.fragile=a.fragile
      slot.screened=a.screened
      if(!a.fragile)for(const p of slot.pairs)if(p.counter)meaningful.add(p.index)
    }
    r.effective=meaningful.size
    return r
  }
  for(const best of finalists){
    const r=describe(best)
    ranked.set(JSON.stringify(r.army),r)
  }
  const results=[...ranked.values()].sort(compare)
  if(!results.length)return {error:'No qualifying formation found. Check Power ceiling, minimum stacks or use Power Fit.',max}
  function project(r){
    if(r.projectedClear!=null)return r.projectedClear
    const sim=simulate(r.army,board,units,reverse,traits)
    r.projectedLosses=r.army.reduce((sum,c,i)=>sum+(c?.count||0)-sim.friendly[i],0)
    r.projectedClear=sim.friendly.some(Boolean)&&!sim.enemy.some(Boolean)
    return r.projectedClear
  }
  const holds=r=>!r.solo||r.solo.holds
  const protectedAll=r=>holds(r)&&r.lanes.every(l=>survivalLoad(l)<1)
  // Opening pressure assumes full damage until defeat. Among formations
  // that cover and hold every lane, avoid a simulated wipe at equal budget.
  if(survival){
    for(const r of results)project(r)
    results.sort((a,b)=>{
      if((!fit||a.power===b.power)&&protectedAll(a)&&protectedAll(b)&&a.projectedClear!==b.projectedClear)
        return a.projectedClear?-1:1
      return compare(a,b)
    })
  }
  const out={results,checked,max,minRisks:pinned?results[0].risks:minRisks,strategy,siege,soloWarning,target}
  if(fit){
    const base=results[0],end=Math.min(max,target+(surplus||Math.floor(target*.1)),ceiling??Infinity)
    let better=null
    function offer(r){
      if(!holds(r)||comparePressure(r,base)>=0)return false
      if(!project(r)||r.projectedLosses>base.projectedLosses)return false
      // Prefer the cheapest rescue found. If the base already holds, the
      // user-requested surplus should buy lower pressure and fewer losses.
      if(!better)better=r
      else if(protectedAll(r)!==protectedAll(better)){
        if(protectedAll(r))better=r
      }else if(protectedAll(r)&&!protectedAll(base)){
        if(r.power<better.power||r.power===better.power&&
          (r.projectedLosses-better.projectedLosses||compareSafe(r,better))<0)better=r
      }else if(comparePressure(r,better)<0)better=r
      return true
    }
    if(end>base.power&&base.pressures[0]>=1&&!base.lanes.some(l=>l.uncovered)){
      for(const r of finalists){
        if(r.covered!==base.covered)continue
        const next=reinforce(r.army,slots,end-r.power,(army,col)=>{
          const lane=score(army,enemies,true).lanes.find(l=>l.col===col)
          return lane?survivalLoad(lane):0
        })
        if(!next)continue
        const trial=assess(next)
        if(!trial||offer(describe(trial)))continue
        // A narrow opening hold can still fail as casualties reduce damage.
        // Try a few more troops in just one stack before suggesting a top-up.
        for(const i of slots){
          const c=next[i]
          if(!c)continue
          for(let n=1;n<=3&&c.count+n<=c.stack.count;n++){
            if(trial.power+n*c.u.power>Math.min(end,better?.power??Infinity))break
            const extra=next.slice()
            extra[i]={...c,count:c.count+n}
            const candidate=assess(extra)
            if(candidate&&offer(describe(candidate)))break
          }
        }
      }
    }
    if(surplus)for(const t of new Set([Math.floor((base.power+end)/2),Math.floor(end)])){
      if(t<=base.power)continue
      const option=plan({board,pins,reserves,required,reverse,limit,split,traits,strategy,siege,minStack,
        targetMode:'absolute',targetValue:t,ceiling:end},units)
      for(const r of option.results||[])offer(r)
    }
    if(better){
      const improved=better.lanes.filter(l=>survivalLoad(l)<survivalLoad(base.lanes.find(x=>x.col===l.col))).map(l=>l.col+1)
      better.improvement='+'+(better.power-base.power)+' Power · reinforced lane'+(improved.length>1?'s ':' ')+improved.join(', ')
      if(surplus)results.splice(1,0,better)
      else out.preview=better
    }
    out.checked=checked
  }
  return out
}
// Event-driven approximation. Survivors contribute a proportional fraction
// of their initial damage. Resolve simultaneous hits before removing stacks.
export function simulate(army,board,units,reverse=false,traits=true){
  let a=army.map(c=>prepare(c,units,traits)),b=opponent(board,reverse).map(c=>prepare(c,units,traits))
  let cycles=0
  const events=[]
  const timers=()=>Array.from({length:8},()=>({target:-1,ready:0}))
  const friendly=timers(),enemy=timers()
  let arrival=Infinity
  function attacks(side,other,clocks){
    const damage=Array(8).fill(0)
    side.army.forEach((unit,i)=>{
      if(!unit)return
      const col=i%4,clock=clocks[i]
      let j=targetSlot(unit,other.army,col)
      for(let d=1;j<0&&d<4;d++){
        if(col>=d)j=targetSlot(unit,other.army,col-d)
        if(j<0&&col+d<4)j=targetSlot(unit,other.army,col+d)
      }
      if(j<0)return
      clock.ready=startTime(unit,i,j,cycles,clock.target,clock.ready)
      clock.target=j
      if(clock.ready>cycles){
        arrival=Math.min(arrival,clock.ready)
        return
      }
      const breaker=clocks[j%4]
      damage[j]+=strike(side,i,other,j,false,breaker.target===j&&breaker.ready<=cycles)
    })
    return damage
  }
  while(a.some(Boolean)&&b.some(Boolean)&&events.length<16){
    const team=formation(a,b,false),foe=formation(b,a,false,false)
    const losses=(side,damage)=>damage.map((d,i)=>d?d/side.buffs[i].life:0)
    arrival=Infinity
    const left=losses(team,attacks(foe,team,enemy)),right=losses(foe,attacks(team,foe,friendly))
    const worst=Math.max(...left,...right)
    const next=Math.min(arrival,cycles+1/worst)
    if(!Number.isFinite(next))break
    const elapsed=next-cycles
    const removed=[]
    function advance(list,pressure,side){
      return list.map((c,i)=>{
        if(!c)return null
        const fraction=1-pressure[i]*elapsed
        if(fraction<1e-8){removed.push(side+' '+c.u.name);return null}
        return {...c,count:c.count*fraction}
      })
    }
    a=advance(a,left,'Friendly')
    b=advance(b,right,'Enemy')
    cycles=next
    if(removed.length)events.push({cycles,removed})
  }
  const counts=list=>list.map(c=>Math.round(c?.count||0))
  return {events,friendly:counts(a),enemy:counts(b)}
}
