import {SOLO_SLOT} from './strategy.mjs'

function gcd(a,b){
  while(b)[a,b]=[b,a%b]
  return a
}

// Find a count for each of exactly k different reserve stacks. Bound the
// remaining Power by the cheapest k troops and the largest k full stacks.
// An optional first stack must defend the siege lane at its holding count.
function search(stacks,size,defender=null){
  const n=stacks.length
  const low=[],high=[],divisor=[]
  const largest=Math.max(...stacks.map(c=>c.u.power))
  for(let i=n;i>=0;i--){
    low[i]=[0];high[i]=[0]
    divisor[i]=i===n?0:gcd(stacks[i].u.power,divisor[i+1])
    for(let k=1;k<=size;k++){
      if(k>n-i){low[i][k]=Infinity;high[i][k]=-Infinity;continue}
      const {count,u}=stacks[i]
      low[i][k]=Math.min(low[i+1][k],u.power+low[i+1][k-1])
      high[i][k]=Math.max(high[i+1][k],count*u.power+high[i+1][k-1])
    }
  }
  const failed=new Set()
  function find(i,k,p){
    if(!k)return p===0?[]:null
    if(p<low[i][k]||p>high[i][k]||p%divisor[i])return null
    const key=i+','+k+','+p
    if(failed.has(key))return null
    const stack=stacks[i],w=stack.u.power
    const mandatory=stack===defender
    const min=Math.max(mandatory?stack.holdCount:1,Math.ceil((p-high[i+1][k-1])/w))
    const max=Math.min(stack.count,Math.floor((p-low[i+1][k-1])/w))
    // With huge reserves we need only the top counts. If w spare troops
    // remain elsewhere, two prefix sums agree modulo w, so we can move
    // their difference here (at most 'largest' troops) at equal Power.
    const floor=Math.max(min,Math.min(max-largest+1,Math.ceil((p-(w+k-2)*largest)/w)))
    // Try an even share of the remaining Power before the exact search.
    const balanced=Math.max(min,Math.min(max,Math.round(p/k/w)))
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
  return (k,p)=>find(0,k,p)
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
  let target=Math.max(1,required)
  const end=target+Math.max(...choices.map(c=>c.u.power))
  // Adding troops one at a time crosses the requirement by less than
  // one troop's Power, even when only the largest stacks can qualify.
  for(;target<end;target++){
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
  const dx=b.u.power/divisor,dy=a.u.power/divisor
  const left=Math.min(Math.floor((a.count-1)/dx),Math.floor((b.stack.count-b.count)/dy))
  const right=Math.min(Math.floor((b.count-1)/dy),Math.floor((a.stack.count-a.count)/dx))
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
