import {identity,card,usable} from './rules.mjs'
import {weakestLane} from './strategy.mjs'
export function manualEdit(army,rows,pins,action,i,j,count){
  const result=Array.from({length:8},(_,k)=>pins?.[k]||null)
  if(action==='swap'){
    result[i]=army[j]||null
    result[j]=army[i]||null
  }else if(action==='pin'){
    if(!rows[j]||!Number.isSafeInteger(count)||count<1||count>usable(rows[j]))throw Error('Choose an available stack and a valid count.')
    const next={...card(rows[j]),count}
    result[i]=next
  }else result[i]=null
  return result
}
export function compareRows(state,plan,units){
  return ['safe','aggressive','fit','preserve','left','right'].map(mode=>{
    const flank=['left','right'].includes(mode)
    const result=plan({...state,strategy:flank?'flank':mode,flank:flank?mode:state.flank},units)
    const best=result.results?.[0]
    const weakest=best&&weakestLane(best.lanes)
    return {mode,best,error:result.error,weakest:weakest?.col,remaining:best&&
      state.reserves.reduce((sum,c)=>sum+c.count,0)-best.army.reduce((n,c)=>n+(c?.count||0),0)}
  })
}
export const changed=(a,b)=>!a!==!b||a&&b&&(identity(a)!==identity(b)||a.count!==b.count)
