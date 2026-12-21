import {identity} from './rules.mjs'
export function permanent(stack,row){
  if(!stack)return 0
  if(row?.debit!=null)return row.debit
  if(stack.id===74)return 0
  if(stack.id===69)return stack.count
  return stack.count-row.count
}
export function applyLosses(reserves,army,survivors){
  const roster=new Map(reserves.map(c=>[identity(c),c.count]))
  const deployed=new Map(),losses=new Map()
  for(const [slot,stack] of army.entries()){
    const count=survivors[slot]?.count
    const position=(slot<4?'I':'II')+' · '+(slot%4+1)
    if(!Number.isSafeInteger(count)||count<0)return {error:'Enter a survivor count for '+position+'.'}
    if(!stack){
      if(count)return {error:'No troop was tracked in '+position+'. Check the screenshot and count.'}
      continue
    }
    if(count>stack.count)return {error:'Survivors in '+position+' exceed the tracked deployment.'}
    const id=identity(stack),lost=permanent(stack,survivors[slot])
    if(!Number.isSafeInteger(lost)||lost<0||lost>stack.count)return {error:'Check permanent losses for '+position+'.'}
    deployed.set(id,(deployed.get(id)??0)+stack.count)
    losses.set(id,(losses.get(id)??0)+lost)
  }
  for(const [id,count] of deployed){
    if(!Number.isSafeInteger(roster.get(id))||roster.get(id)<count)
      return {error:'The roster has fewer troops than the tracked deployment. Check your roster totals before applying losses.'}
  }
  return {
    reserves:reserves.map(c=>losses.has(identity(c))?{...c,count:c.count-losses.get(identity(c))}:c),
    lost:[...losses.values()].reduce((sum,n)=>sum+n,0)
  }
}
