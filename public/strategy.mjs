import {counters} from './matchups.mjs'

// Friendly tray order is I 1–4 then II 1–4. Reversing the opponent's
// columns never changes which tray slot the siege occupies.
export const SIEGE_SLOT=6
export const SOLO_SLOT=SIEGE_SLOT-4
export function legalSlots(siege){
  return [0,1,2,3,4,5,6,7].filter(i=>!siege||i!==SIEGE_SLOT)
}

const bits=Array.from({length:256},(_,i)=>i.toString(2).split('1').length-1)
const power=c=>c.count*c.u.power

// Build once per search. The codex provides the pair classifications.
// These are ranking preferences, never additional combat multipliers.
export function prepareLanes(choices,enemies,reserves,units,limit,traits){
  const byId=new Map()
  if(traits)for(const enemy of enemies){
    if(!enemy||byId.has(enemy.id))continue
    const rows=counters(enemy.id,reserves,units,limit)
    byId.set(enemy.id,new Map(rows.map(r=>[r.id,r])))
  }
  for(const ally of choices){
    ally.lanes=Array.from({length:4},(_,col)=>{
      let direct=0,tactical=0,breaker=0,risky=false
      const pairs=[]
      for(const j of [col,col+4]){
        const enemy=enemies[j]
        const row=byId.get(enemy?.id)?.get(ally.id)
        if(!row)continue
        const {kind,incoming,out}=row
        const bit=1<<j
        const risk=kind==='trade'||kind==='weak'
        risky ||= risk
        if(kind==='direct')direct|=bit
        if(kind==='tactical'){
          for(const {condition} of row.options){
            if(condition==='breaker'&&j<4)breaker|=bit
            if(condition==='any'||(condition==='near'&&j<4)||(condition==='far'&&j>=4))tactical|=bit
          }
        }
        pairs.push({enemy:enemy.u.name,index:j,kind,incoming,out,element:enemy.element?.element})
      }
      return {direct,tactical,breaker,risky,pairs}
    })
  }
}

export function coverage(army,enemies,details=false){
  let direct=0,matched=0,risks=0,exposed=0,lanes=0
  const slots=details?Array(8).fill(null):null
  for(let i=0;i<8;i++){
    const ally=army[i]
    if(!ally)continue
    const col=i%4
    const info=ally.lanes[col]
    const support=i<4&&army[i+4]?.ranged?info.breaker:0
    const useful=info.direct|info.tactical|support
    direct|=info.direct
    matched|=useful
    if(enemies[col]||enemies[col+4])lanes|=1<<col
    if(info.risky){
      risks++
      if(info.pairs.some(p=>{
        if(p.kind!=='trade'&&p.kind!=='weak')return false
        const rear=enemies[p.index].backLine&&army[col+4]
        return i===(rear||!army[col]?col+4:col)
      }))exposed++
    }
    if(details){
      slots[i]={risky:info.risky,pairs:info.pairs.map(p=>({...p,counter:!!(useful&(1<<p.index))}))}
    }
  }
  return {covered:bits[lanes],direct:bits[direct],countered:bits[matched],risks,exposed,slots}
}

// Exact minimum-risk seed for a full set of available stacks. For a given
// occupied-slot mask and risk count, only the highest reachable power is
// needed. Descending masks ensure each physical reserve stack is used once.
export function safestSeed(choices,slots,enemies,required,solo=false){
  const size=Math.min(slots.length,choices.length)
  const dp=Array.from({length:256},()=>[])
  dp[0][0]={power:0}
  let lanes=0
  enemies.forEach((c,i)=>{if(c&&slots.some(s=>s%4===i%4))lanes|=1<<(i%4)})
  for(const unit of choices){
    for(let mask=255;mask>=0;mask--){
      if(!dp[mask].length||bits[mask]>=size)continue
      for(const i of slots){
        if(mask&(1<<i))continue
        if(solo&&i===SOLO_SLOT&&!unit.solo.eligible)continue
        const target=dp[mask|(1<<i)]
        for(let n=0;n<dp[mask].length;n++){
          const prev=dp[mask][n]
          if(!prev)continue
          const risk=n+Number(unit.lanes[i%4].risky)
          const p=prev.power+power(unit)
          if(!target[risk]||target[risk].power<p)target[risk]={power:p,prev,unit,i}
        }
      }
    }
  }
  let best=null,min=Infinity
  for(let mask=0;mask<256;mask++){
    if(solo&&!(mask&(1<<SOLO_SLOT)))continue
    if(bits[mask]!==size||bits[(mask|(mask>>4))&lanes]!==Math.min(size,bits[lanes]))continue
    for(let n=0;n<dp[mask].length;n++){
      const item=dp[mask][n]
      if(item?.power>=required&&(n<min||n===min&&item.power>best.power)){
        best=item
        min=n
      }
    }
  }
  const seed=Array(8).fill(null)
  for(let p=best;p?.unit;p=p.prev)seed[p.i]=p.unit
  return {seed,min}
}

export function compareSolo(a,b,aggressive){
  const endurance=a.loss-b.loss,speed=a.first-b.first
  return aggressive&&a.holds?speed||endurance:endurance||speed
}
export const survivalLoad=lane=>Math.max(lane.load,lane.opening??0)
export function weakestLane(lanes){
  return lanes.reduce((worst,lane)=>!worst||survivalLoad(lane)>survivalLoad(worst)?lane:worst,null)
}
// Compare contested lanes from worst to best. A strong lane cannot offset
// a collapsing one. Equal (even infinite) loads let the next lane decide.
export function comparePressure(a,b){
  if(a.covered!==b.covered)return b.covered-a.covered
  for(let i=0;i<a.pressures.length;i++){
    const x=a.pressures[i],y=b.pressures[i]
    if(x!==y)return x<y?-1:1
  }
  return 0
}
export const compareSafe=(a,b)=>comparePressure(a,b)||comparePlans(a,b,false)
export function comparePlans(a,b,aggressive){
  if(a.covered!==b.covered)return b.covered-a.covered
  const safety=a.risks-b.risks||a.exposed-b.exposed
  const direct=b.direct-a.direct,all=b.countered-a.countered
  if(a.solo&&b.solo){
    const priority=(!aggressive&&safety)||compareSolo(a.solo,b.solo,aggressive)
    if(priority)return priority
  }
  return (aggressive?direct||all||b.score-a.score||safety:safety||direct||all||b.score-a.score)||
    b.fit-a.fit||b.power-a.power
}
