import {SOLO_SLOT} from './strategy.mjs'

function gcd(a,b){
  while(b)[a,b]=[b,a%b]
  return a
}

// Find a count for each of exactly k different reserve stacks. Bound the
// remaining Power by the cheapest k troops and the largest k full stacks.
// An optional first stack must defend the siege lane at its holding count.
function search(stacks,size,defender=null,preferred=null){
  // Work in half-Power ticks. No assumption about game UI rounding.
  const scale=stacks.some(c=>!Number.isInteger(c.u.power))?2:1
  const n=stacks.length,minimum=Math.max(...stacks.map(c=>c.min||1))
  const low=[],high=[],divisor=[]
  const largest=Math.max(...stacks.map(c=>c.u.power*scale))
  for(let i=n;i>=0;i--){
    low[i]=[0];high[i]=[0]
    divisor[i]=i===n?0:gcd(stacks[i].u.power*scale,divisor[i+1])
    for(let k=1;k<=size;k++){
      if(k>n-i){low[i][k]=Infinity;high[i][k]=-Infinity;continue}
      const {count,u}=stacks[i],weight=u.power*scale
      low[i][k]=Math.min(low[i+1][k],weight*(stacks[i].min||1)+low[i+1][k-1])
      high[i][k]=Math.max(high[i+1][k],count*weight+high[i+1][k-1])
    }
  }
  const failed=new Set()
  function find(i,k,p){
    if(!k)return p===0?[]:null
    if(p<low[i][k]||p>high[i][k]||p%divisor[i])return null
    const key=i+','+k+','+p
    if(failed.has(key))return null
    const stack=stacks[i],w=stack.u.power*scale
    const mandatory=stack===defender
    const min=Math.max(stack.min||1,mandatory?stack.holdCount:1,Math.ceil((p-high[i+1][k-1])/w))
    const max=Math.min(stack.count,Math.floor((p-low[i+1][k-1])/w))
    // With huge reserves we need only the top counts. If w spare troops
    // remain elsewhere, two prefix sums agree modulo w, so we can move
    // their difference here (at most 'largest' troops) at equal Power.
    const floor=Math.max(min,Math.min(max-largest+1,Math.ceil((p-(w-1+(k-1)*minimum)*largest)/w)))
    // Try an even share of the remaining Power before the exact search.
    const balanced=Math.max(min,Math.min(max,Math.round(preferred?.[i]??p/k/w)))
    if(min<=max){
      const rest=find(i+1,k-1,p-balanced*w)
      if(rest)return [{...stack,stack,count:balanced},...rest]
    }
    for(let count=max;count>=floor;count--){
      if(count===balanced)continue
      const rest=find(i+1,k-1,p-count*w)
      if(rest)return [{...stack,stack,count},...rest]
    }
    if(!mandatory){
      const rest=find(i+1,k,p)
      if(rest)return rest
    }
    failed.add(key)
    return null
  }
  return (k,p)=>find(0,k,p*scale)
}

// Start from one defender per lane. A solo stack's opening damage scales
// with count, so pressure falls with count squared and hit loss linearly.
// Estimate its cost to hold and favor units that can reach that size.
export function laneSeeds(choices,cols,budget,measure){
  if(!cols.length||choices.length<cols.length)return []
  const costs=cols.map(col=>choices.map(stack=>{
    const {load,opening}=measure(stack,col)
    const need=stack.count*Math.max(Math.sqrt(load),opening)
    return {stack,need,cost:(need+Math.max(0,need-stack.count))*stack.u.power}
  }).sort((a,b)=>a.cost-b.cost))
  const seeds=[]
  // Reserve the cheapest aligned buff at minimum size in each possible
  // support position. The remaining stacks share its row or its column.
  const support=choices.filter(c=>c.effects.some(e=>e.aligned==='inspired')).sort((a,b)=>a.u.power-b.u.power)[0]
  for(const anchor of support?[-1,...cols]:[-1]){
    const used=new Set(anchor<0?[]:[support])
    const picks=costs.map(options=>{
      const pick=options.find(o=>!used.has(o.stack))
      if(pick)used.add(pick.stack)
      return pick
    })
    if(picks.some(p=>!p||!Number.isFinite(p.cost)))continue
    const remaining=budget-(anchor<0?0:support.min*support.u.power)
    const cost=picks.reduce((s,p)=>s+p.need*p.stack.u.power,0)
    if(remaining<=0||!cost)continue
    const scale=remaining/cost
    const fit=search(picks.map(p=>p.stack),cols.length,null,picks.map(p=>p.need*scale))(cols.length,remaining)
    if(!fit)continue
    const seed=Array(8).fill(null)
    if(anchor>=0)seed[anchor+4]={...support,stack:support,count:support.min}
    cols.forEach((col,i)=>{seed[anchor<0||col===anchor?col:col+4]=fit[i]})
    seeds.push(seed)
  }
  return seeds
}

export function powerSeeds(choices,slots,required,solo){
  const size=Math.min(slots.length,choices.length)
  const find=search(choices,size)
  const order=solo?[SOLO_SLOT,...slots.filter(i=>i!==SOLO_SLOT)]:slots
  const seeds=new Map()
  function addSeeds(solve,target,bySize){
    for(let k=size;k>=1;k--){
      if(bySize.has(k))continue
      const fit=solve(k,target)
      if(!fit)continue
      const army=Array(8).fill(null)
      fit.forEach((c,i)=>{army[order[i]]=c})
      bySize.set(k,army)
    }
  }
  // A deployment needs at least one troop. The caller has verified that
  // the largest available formation can meet the requirement.
  let target=Math.max(required,Math.min(...choices.map(c=>c.u.power*(c.min||1))))
  const end=target+Math.max(...choices.map(c=>c.u.power*(c.min||1)))
  // Adding troops one at a time crosses the requirement by less than
  // one troop's Power, even when only the largest stacks can qualify.
  const step=(!Number.isInteger(required)||choices.some(c=>!Number.isInteger(c.u.power))) ? 0.5 : 1
  for(;target<end;target+=step){
    addSeeds(find,target,seeds)
    if(seeds.size)break
  }
  if(solo){
    const holding=new Map()
    for(const c of choices){
      if(!c.holdCount||c.holdCount*c.u.power>target)continue
      const lead=[c,...choices.filter(other=>other!==c)]
      addSeeds(search(lead,size,c),target,holding)
      if(holding.size===seeds.size)break
    }
    if(holding.size)return {seeds:[...holding.values()],hold:true}
  }
  return {seeds:[...seeds.values()],hold:false}
}

// After changing a troop type, rebalance all counts without changing Power.
export function refit(army,target,hold){
  const defender=hold?army[SOLO_SLOT]?.stack:null
  if(hold&&!defender?.holdCount)return null
  const slots=army.flatMap((c,i)=>c?[i]:[])
  if(hold)slots.sort((a,b)=>Number(b===SOLO_SLOT)-Number(a===SOLO_SLOT))
  const stacks=slots.map(i=>army[i].stack)
  const fit=search(stacks,slots.length,defender)(slots.length,target)
  if(!fit)return null
  const next=army.slice()
  slots.forEach((slot,i)=>{next[slot]=fit[i]})
  return next
}

// Trade whole troops between two stacks at a fixed Power total. Check a
// small step, half the available range and the endpoint in each direction.
export function rebalance(army,i,j,consider){
  const a=army[i],b=army[j]
  if(!a||!b)return
  const divisor=gcd(a.u.power,b.u.power)
  const dx=b.u.power/divisor,dy=a.u.power/divisor // exact for half ticks
  const left=Math.min(Math.floor((a.count-(a.min||1))/dx),Math.floor((b.stack.count-b.count)/dy))
  const right=Math.min(Math.floor((b.count-(b.min||1))/dy),Math.floor((a.stack.count-a.count)/dx))
  for(const end of [-left,right]){
    if(!end)continue
    for(const step of new Set([Math.sign(end),Math.round(end/2),end])){
      if(!step)continue
      const next=army.slice()
      next[i]={...a,count:a.count+step*dx}
      next[j]={...b,count:b.count-step*dy}
      consider(next)
    }
  }
}

// Fund a replacement or a new support stack from one other slot. A global
// refit can undo the balance of the other lanes. Work in half-Power ticks
// and sample only counts that leave a whole number of troops in both slots.
export function localFit(army,slots,choices,hold,consider){
  const used=new Set(army.map(c=>c?.stack))
  const available=choices.filter(c=>!used.has(c))
  const minimum=(stack,i)=>hold&&i===SOLO_SLOT?Math.max(stack.min,stack.holdCount??Infinity):stack.min
  for(const j of slots){
    const donor=army[j]
    if(!donor)continue
    const w=donor.u.power*2
    for(const i of slots){
      if(i===j)continue
      const old=army[i],spent=old?old.count*old.u.power*2:0
      const budget=spent+donor.count*w
      if(old&&budget%w===0&&budget/w<=donor.stack.count){
        const next=army.slice()
        next[i]=null
        next[j]={...donor,count:budget/w}
        consider(next)
      }
      for(const stack of available){
        const v=stack.u.power*2,d=gcd(w,v)
        if(budget%d)continue
        const step=w/d
        let lo=Math.max(minimum(stack,i),Math.ceil((budget-donor.stack.count*w)/v))
        const hi=Math.min(stack.count,Math.floor((budget-minimum(donor,j)*w)/v))
        while(lo<=hi&&(budget-lo*v)%w)lo++
        if(lo>hi)continue
        const last=Math.floor((hi-lo)/step)
        const near=Math.max(0,Math.min(last,Math.round((spent/v-lo)/step)))
        for(const k of new Set([near,0,last,Math.round(last/2)])){
          const count=lo+k*step
          const next=army.slice()
          next[i]={...stack,stack,count}
          next[j]={...donor,count:(budget-count*v)/w}
          consider(next)
          // An aligned support can benefit lone stacks in the other lanes.
          // Move them with the support so neither move needs to win alone.
          if(stack.effects.some(e=>e.aligned==='inspired')){
            const aligned=next.slice()
            for(const k of slots){
              if((k<4)===(i<4)&&!aligned[k]&&aligned[k^4]&&slots.includes(k^4)){
                aligned[k]=aligned[k^4]
                aligned[k^4]=null
              }
            }
            consider(aligned)
          }
        }
      }
    }
  }
}

// Top up one stack per threatened lane. With troop types and positions
// fixed, adding troops changes only that lane and cannot weaken it.
export function reinforce(army,slots,room,pressure){
  const next=army.slice()
  let spent=0
  for(let col=0;col<4;col++){
    if(pressure(next,col)<1)continue
    let best=null
    for(const i of [col,col+4]){
      if(!slots.includes(i)||!next[i])continue
      const unit=next[i],price=unit.u.power
      let lo=1,hi=Math.min(unit.stack.count-unit.count,Math.floor((room-spent)/price))
      const holds=n=>{
        next[i]={...unit,count:unit.count+n}
        const ok=pressure(next,col)<1
        next[i]=unit
        return ok
      }
      if(hi<1||!holds(hi))continue
      while(lo<hi){
        const mid=Math.floor((lo+hi)/2)
        if(holds(mid))hi=mid
        else lo=mid+1
      }
      if(!best||lo*price<best.cost)best={i,cost:lo*price,count:unit.count+lo}
    }
    if(!best)return null
    next[best.i]={...next[best.i],count:best.count}
    spent+=best.cost
  }
  return spent?next:null
}
