import {adjacent,aligned,opponent} from './planner.mjs'
import {prepare,counters,targetSlot} from './matchups.mjs'
import {identity} from './rules.mjs'
import {weakestLane,survivalLoad} from './strategy.mjs'

export function links(army,foes,i){
  const a=army[i],friends=new Set(),targets=new Set(),notes=[]
  if(!a)return {friends,targets,notes}
  const col=i%4,first=targetSlot(a,foes,col)
  if(foes[first])targets.add(first)
  for(const e of a.effects){
    const support=e.aligned||e.adjacent||e.adjacentLife||e.frontDamage||e.frontPhysicalReduction
    if(support){
      const kind=e.aligned?'Aligned':e.frontDamage||e.frontPhysicalReduction?'Ahead':'Adjacent'
      const affected=army.flatMap((b,j)=>b&&(kind==='Aligned'?aligned(i,j):kind==='Ahead'?i===j+4:
        adjacent(i,j)&&(e.adjacent!=='melee'||b.melee))?[j]:[])
      affected.forEach(j=>friends.add(j))
      notes.push(kind+' · '+(affected.length?affected.length+' allies':'inactive'))
      if(affected.some(j=>army.some((b,k)=>b&&k!==i&&b.effects.some(o=>
        e.aligned&&o.aligned&&aligned(k,j)||e.adjacentLife&&o.adjacentLife&&adjacent(k,j)))))notes.push('Duplicate bonus · counted once')
    }
    if(e.isolatedBonus)notes.push(army.some((b,j)=>b&&adjacent(i,j))?'Isolation inactive':'Isolated · double Life and Damage')
    if(e.daze)notes.push(!foes[first]||foes[first].immune||(e.daze==='near')!==(first<4)?'Daze ineffective on first target':'Daze available')
    if(e.nearEnemy)notes.push(i<4&&foes[i]?.effects.some(t=>t.lessFromRanged)?'Breaks opposing shield':'No adjacent shield')
  }
  if(a.backLine&&first>=4&&foes[first])notes.push('Targets rear')
  if(a.ranged&&i>=4&&army[col])notes.push('Protected until '+army[col].u.name+' falls')
  return {friends,targets,notes}
}
export function tactics(r,state,units){
  const allies=r.army.map(c=>prepare(c,units)),foes=opponent(state.board,state.reverse).map(c=>prepare(c,units))
  const attacks=r.lanes.flatMap(l=>l.attacks||[])
  const weakest=weakestLane(r.lanes)
  const help=weakest&&survivalLoad(weakest)>=1?weakest.col:null
  const priority=foes.flatMap((f,i)=>{
    if(!f)return []
    const buffs=links(foes,allies,i).friends.size
    const urgent=r.solo&&!r.solo.holds&&i%4===2
    const threat=f.u.damage*f.count
    return [{i,name:f.u.name,slot:(i^4)^(state.reverse?3:0),priority:urgent?2:i%4===help?1:0,
      score:(buffs*3+Number(f.ranged)*2)*1e8+threat,
      reason:urgent?'Help your exposed siege defender':i%4===help?'Help lane '+(help+1)+' first':buffs?'Disrupt support for '+buffs+' groups':f.ranged?'Reduce incoming ranged pressure':'Remove a high-damage stack'}]
  }).sort((a,b)=>b.priority-a.priority||b.score-a.score)[0]
  const details=allies.map((a,i)=>{
    if(!a)return null
    const link=links(allies,foes,i)
    const attack=attacks.find(x=>x.i===i)
    const target=foes[attack?.target]
    const rows=target?counters(target.id,state.reserves,units,state.limit):[]
    const alt=rows.find(row=>identity(a)!==identity(row))
    const matchup=attack&&r.slots[i].pairs.find(p=>p.index===attack.target)
    const used=alt&&allies.some(b=>b&&identity(b)===identity(alt))
    const explanation=!alt?'':used?'already committed elsewhere':alt.count*alt.out*units[alt.id].damage<attack.damage?'lower opening damage':
      alt.incoming>matchup.incoming?'higher incoming multiplier':'a local alternative. Whole-formation ranking also weighs other lanes and Power limits'
    return {link,attack,matchup,target:target?.u.name,alternate:alt?units[alt.id].name+' · '+explanation:''}
  })
  return {priority,details}
}
