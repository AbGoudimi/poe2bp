export function applyLosses(reserves,army,survivors){
  const roster=new Map(reserves.map(c=>[c.id,c.count]))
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
    deployed.set(stack.id,(deployed.get(stack.id)??0)+stack.count)
    losses.set(stack.id,(losses.get(stack.id)??0)+stack.count-count)
  }
  for(const [id,count] of deployed){
    if(!Number.isSafeInteger(roster.get(id))||roster.get(id)<count)
      return {error:'The roster has fewer troops than the tracked deployment. Check your roster totals before applying losses.'}
  }
  return {
    reserves:reserves.map(c=>losses.has(c.id)?{...c,count:c.count-losses.get(c.id)}:c),
    lost:[...losses.values()].reduce((sum,n)=>sum+n,0)
  }
}
