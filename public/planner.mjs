export const total=(army,units)=>army.reduce((p,c)=>p+(c?.id?units[c.id].power*c.count:0),0)
export const adjacent=(i,j)=>Math.abs(i%4-j%4)+Math.abs((i>>2)-(j>>2))===1
export const aligned=(i,j)=>i!==j&&(i%4===j%4||i>>2===j>>2)
// Internal positions on both sides are front 0..3, rear 4..7,
// indexed by physical lane, independent of the order of UI rows.
export function opponent(board,reverse=false) {
  return Array.from({length:8},(_,i)=>board[(i^4)^(reverse?3:0)])
}
import {prepare,hit,combatLog,uniqueReserves} from './matchups.mjs'
import {powerSeeds,refit,rebalance} from './power-fit.mjs'
import {legalSlots,coverage,safestSeed,prepareLanes,comparePlans,compareSolo,SIEGE_SLOT,SOLO_SLOT} from './strategy.mjs'
function formation(army,opposing,details){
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
        if(e.morePerOtherVampiric&&a.effects.some(k=>k.morePerOtherVampiric))vamp+=e.morePerOtherVampiric
      }
    }
    if(details&&vamp)notes[i].push('Vampiric · +'+Math.round(100*vamp)+'% life & damage')
    return {damage:a.count*a.u.damage*(1+vamp)*(1+inspire)*(1+invigorated)*(1+isolated),
      life:a.count*a.u.life*(1+vamp)*(1+endurance)*(1-siphon)*(1+isolated),spirit}
  })
  return {army,buffs,notes,qualitative}
}
function strike(from,i,to,j,details){
  const a=from.army[i],b=to.army[j]
  let dmg=from.buffs[i].damage
  const log=details?combatLog():null
  const breakBlock=j<4&&from.army[j%4]?.breaker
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
function pressure(side,other,col,target,details,relative=false) {
  let damage=0
  for(const i of [col,col+4])if(side.army[i]){
    const back=side.army[i].backLine&&other.army[col+4]
    const j=back?col+4:target
    if(details&&back)side.notes[i].push('Targets rear rank')
    const dealt=strike(side,i,other,j,details)
    damage+=relative?dealt/other.buffs[j].life:dealt
  }
  return damage
}
// Compare full-strength exchanges at equal attack rates. Test the reserve
// stack independently of optional neighbours and any contribution from siege.
function soloTrial(unit,enemies){
  const army=Array(8).fill(null)
  army[SOLO_SLOT]={...unit,effects:unit.effects.filter(e=>!e.isolatedBonus)}
  const team=formation(army,enemies,false),foe=formation(enemies,army,false)
  const order=[SOLO_SLOT,SIEGE_SLOT].filter(i=>enemies[i])
  if(unit.backLine)order.reverse()
  const incoming=order.map(i=>strike(foe,i,team,SOLO_SLOT,false))
  let loss=0,first=0
  for(const [k,i] of order.entries()){
    const dealt=strike(team,SOLO_SLOT,foe,i,false)
    const time=dealt?foe.buffs[i].life/dealt:Infinity
    if(!k)first=time
    loss+=dealt?time*incoming.slice(k).reduce((a,b)=>a+b,0)/team.buffs[SOLO_SLOT].life:Infinity
  }
  return {loss,first,holds:loss<1,firstTarget:enemies[order[0]].u.name}
}
function score(army,enemies,details=false,aggressive=false){
  const team=formation(army,enemies,details),foe=formation(enemies,army,details)
  let value=0
  for(let c=0;c<4;c++){
    const a=lane(team,c),b=lane(foe,c)
    if(a<0)continue
    if(b<0){
      // Empty opposing lanes provide no immediate matchups.
      if(details)team.notes[a].push('Open lane')
      continue
    }
    const dealt=pressure(team,foe,c,b,details)
    const exposure=pressure(foe,team,c,a,details,true)
    const life=(foe.buffs[c]?.life||0)+(foe.buffs[c+4]?.life||0)
    value+=(aggressive?2:1)*Math.log1p(dealt/life)+Math.log1p(1/Math.max(1/team.buffs[a].life,exposure))
  }
  // Qualitative evidence breaks ties within a displayed tenth of a point.
  const result={score:Math.round(value*10)/10,fit:team.qualitative}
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
export function plan({board,reserves:rows,required,reverse=false,limit=null,split=false,traits=true,strategy='safe',extraPower=0,siege=false},units){
  const reserves=uniqueReserves(rows)
  const slots=legalSlots(siege),aggressive=strategy==='aggressive',fit=strategy==='fit'
  if(!Number.isSafeInteger(required)||required<0)return {error:'Enter a non-negative Required Power.'}
  if(fit&&(!Number.isInteger(extraPower)||extraPower<0||extraPower>100))return {error:'Choose 0% to 100% extra Power.'}
  const target=fit?powerFitTarget(required,extraPower):required
  if(limit!==null&&(!Number.isSafeInteger(limit)||limit<1))return {error:'Enter a positive stack limit, or leave it blank.'}
  if(board.length!==8||!board.some(c=>c?.id))return {error:'Add an enemy to the two-row board.'}
  if([...board,...reserves].some(c=>c?.review||c?.id&&(!units[c.id]||!Number.isSafeInteger(c.count)||c.count<0)))
    return {error:'Resolve flagged portraits and counts before ranking.'}
  if(board.some(c=>c?.id&&!c.count))return {error:'Enter a positive count or mark the enemy slot empty.'}
  const choices=[]
  for(const c of reserves){
    if(!c?.id||!c.count)continue
    const cap=Math.min(limit??Infinity,units[c.id].stackLimit??Infinity,c.cap??Infinity)
    if(!(cap>0&&Number.isInteger(cap))&&cap!==Infinity)return {error:'Check stack limits.'}
    let left=c.count
    for(let k=0;k<slots.length&&left>0;k++){
      const count=Math.min(left,cap)
      choices.push(prepare({id:c.id,count},units,traits))
      left-=count
      if(!split)break
    }
  }
  const power=c=>c.u.power*c.count
  choices.sort((a,b)=>power(b)-power(a))
  const max=total(choices.slice(0,slots.length),units)
  const room=siege?'seven troop slots. Siege occupies II · 3':'eight slots'
  if(!max||max<target){
    const shortfall=max?'Short by '+(target-max).toLocaleString('en-US')+' Power.':'Add confirmed reserves.'
    const advice=max&&max>=required?'Lower Extra Power to '+Math.floor((max-required)*100/required)+'% or less.':'Check availability and stack limits.'
    return {error:'At most '+max.toLocaleString('en-US')+' Power fits in '+room+'. '+shortfall+' '+advice,max}
  }
  const enemies=opponent(board,reverse).map(c=>prepare(c,units,traits))
  prepareLanes(choices,enemies,reserves,units,limit,traits)
  const solo=!!(siege&&(enemies[SOLO_SLOT]||enemies[SIEGE_SLOT]))
  let soloWarning=''
  if(solo){
    for(const unit of choices){
      const others=choices.filter(c=>c!==unit).slice(0,slots.length-1)
      unit.solo={...soloTrial(unit,enemies),fits:power(unit)+total(others,units)>=target}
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
  const fitted=fit?powerSeeds(choices,slots,target,solo):null
  if(fit&&solo&&!fitted.hold&&!soloWarning)
    soloWarning='A projected solo hold requires more Power. Try Safe.'
  const {seed:safe,min:minRisks}=fit?{}:safestSeed(choices,slots,enemies,target,solo)
  const ranked=new Map()
  let checked=0
  const compare=(a,b)=>comparePlans(a,b,aggressive,fit)
  function assess(army){
    const defender=army[SOLO_SLOT]
    if(solo&&!defender)return null
    const trial=solo?(fit?soloTrial(defender,enemies):defender.solo):null
    if(solo&&(fit?fitted.hold&&!trial.holds:!trial.eligible))return null
    const p=total(army,units)
    if(p<target)return null
    checked++
    return {army,power:p,solo:trial,...coverage(army,enemies),...score(army,enemies,false,aggressive)}
  }
  // Safe and Aggressive start from full stacks. Power Fit starts once per
  // feasible number of groups at the closest qualifying total.
  const byDamage=[...choices].sort((a,b)=>b.count*b.u.damage-a.count*a.u.damage)
  const seeds=fit?fitted.seeds:[safe]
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
  for(const seed of seeds){
    let best=assess(seed)
    if(!best)continue
    for(let step=0;step<16;step++){
      const prev=best,army=prev.army
      const consider=(next,resize=false)=>{
        if(fit&&resize){
          next=refit(next,prev.power,fitted.hold)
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
          if(fit)rebalance(army,i,j,consider)
        }
        if(!army[i])continue
        for(const candidate of choices)if(!used.has(candidate)){
          const next=army.slice()
          next[i]=fit?{stack:candidate}:candidate
          consider(next,true)
        }
      }
      if(best===prev)break
    }
    const lineup=best.army.map(c=>c?{id:c.id,count:c.count}:null)
    ranked.set(JSON.stringify(lineup),{...best,army:lineup,...coverage(best.army,enemies,true),
      ...score(best.army,enemies,true,aggressive)})
  }
  const results=[...ranked.values()].filter(r=>fit||aggressive||r.risks===minRisks)
    .sort(compare)
  return {results,checked,max,minRisks,strategy,siege,soloWarning}
}
