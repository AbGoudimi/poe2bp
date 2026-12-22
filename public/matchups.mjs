import {identity,powerOf,usable} from './rules.mjs'
// Base pair interactions shared by the planner and enemy codex. Separate
// attacker and defender effects so a vulnerability never hides a counter-risk.
export function prepare(c,units,traits=true) {
  if(!c?.id||!c.count)return null
  const base=units[c.id],u=c.rank?{...base,power:powerOf(c,base)}:base
  const effects=traits?u.traits.map(t=>t.effect).filter(Boolean):[]
  const element=effects.find(e=>e.element)
  const unholy=traits&&u.traits.some(t=>t.name==='Unholy Magic')
  return {...c,u,effects,element,unholy,physical:!element&&!unholy,
    ranged:u.tags.includes('Ranged'),melee:u.tags.includes('Melee'),
    breaker:effects.some(e=>e.nearEnemy==='disableBlock'),
    immune:effects.some(e=>e.dazeImmune),
    backLine:traits&&(effects.some(e=>e.backLine)||u.targetsRear)}
}

// A ranged stack behind a living front is screened even from distant
// targeting. Keep explicit rear targeting for an exposed melee rear.
export function targetSlot(attacker,army,col){
  const rear=army[col+4]
  if(army[col]&&!(attacker.backLine&&rear&&!rear.ranged))return col
  return rear?col+4:-1
}

export function hit(a,b,breakBlock=false,spirit=0,log=null){
  let mult=1
  for(const e of a.effects){
    if(e.against&&b.u.tags.includes(e.against)){
      mult*=1+e.moreDamage
      log?.attack.push('×2 vs '+e.against)
    }
    if(e.element){
      if(b.u.vulnerabilities.includes(e.element)){
        mult*=e.vulnerable
        log?.attack.push('×2 '+e.element+' vs '+b.u.name)
      }else if(b.u.resistances.includes(e.element)){
        mult*=e.resistant
        log?.defence.push('Resists '+e.element+' (−50%)')
      }
    }
  }
  let physical=spirit
  for(const e of b.effects){
    if(e.lessFromRanged&&a.ranged){
      if(breakBlock){
        if(log)log.broken=true
      }else{
        mult*=1-e.lessFromRanged
        log?.defence.push('Blocks 75% of ranged damage')
      }
    }
    if(e.lessFromPhysical)physical=Math.max(physical,e.lessFromPhysical)
    // Lost Men Zealot also has a separate lightning trait. We cannot
    // establish that all of its damage is unholy.
    if(e.unholyImmune&&a.unholy&&!a.element){
      mult=0
      log?.defence.push('Immune to unholy magic')
    }
  }
  if(physical&&a.physical){
    mult*=1-physical
    log?.defence.push(Math.round(physical*100)+'% less physical damage (assumed physical)')
  }
  return mult
}
export const combatLog=()=>({attack:[],defence:[],broken:false})

function tactical(a,b) {
  // A tactical option may be conditional on the actual formation. Expose
  // those conditions to the planner alongside the codex's explanation.
  const options=[]
  const add=(reason,condition='any')=>options.push({reason,condition})
  if(a.breaker&&b.effects.some(e=>e.lessFromRanged))add('Breaks block for allied ranged attacks if adjacent','breaker')
  if(!a.physical&&b.effects.some(e=>e.lessFromPhysical))add('Bypasses physical reduction')
  if(a.immune&&b.effects.some(e=>e.daze))add('Cannot be dazed')
  if(a.u.traits.some(t=>t.name==='Consecrates Corpses')&&b.u.traits.some(t=>['Summons from Corpses','Explodes Corpses'].includes(t.name)))
    add('Denies usable corpses on kills')
  if(a.effects.some(e=>e.daze==='far')&&b.ranged&&!b.immune)add('Can daze a distant group','far')
  if(a.effects.some(e=>e.daze==='near')&&b.melee&&!b.immune)add('Can daze a nearby group','near')
  return options
}

export function uniqueReserves(reserves){
  const seen=new Set()
  return reserves.filter(c=>{
    if(!c?.id)return true
    if(seen.has(identity(c)))return false
    seen.add(identity(c))
    return true
  })
}

export function counters(enemyId,reserves,units,limit=null){
  const enemy=prepare({id:enemyId,count:1},units)
  const rows=[]
  for(const c of uniqueReserves(reserves)){
    if(!c||c.review||!units[c.id]||!Number.isSafeInteger(c.count)||usable(c)<=0)continue
    const ally=prepare(c,units),attack=combatLog(),defend=combatLog()
    const out=hit(ally,enemy,false,0,attack)
    const incoming=hit(enemy,ally,false,0,defend)
    const benefits=[...attack.attack,...defend.defence]
    const risks=[...defend.attack,...attack.defence]
    const options=tactical(ally,enemy)
    const tactics=options.map(t=>t.reason)
    if(ally.unholy&&ally.element&&enemy.effects.some(e=>e.unholyImmune))risks.push('Unholy immunity may affect part of this attack')
    const count=Math.min(usable(c),c.cap??Infinity,limit??Infinity,ally.u.stackLimit??Infinity)
    const hits=ally.effects.find(e=>e.hits)?.hits??1
    const damage=count*ally.u.damage*hits*out
    const life=count*ally.u.life
    const advantage=incoming===0?(out===0?1:Infinity):out/incoming
    const risky=incoming>1||out<1
    const bypass=ally.melee&&enemy.effects.some(e=>e.lessFromRanged)&&!ally.breaker
    const kind=risky?(benefits.length||tactics.length?'trade':'weak'):
      benefits.length?'direct':tactics.length?'tactical':'neutral'
    if(bypass)tactics.push('Melee bypasses ranged block')
    rows.push({id:c.id,rank:c.rank,count,available:c.count,kind,out,incoming,benefits,risks,tactics,options,
      advantage,damage,life,strength:Math.sqrt(damage*life)/Math.sqrt(incoming||1)})
  }
  const order={direct:0,tactical:1,trade:2,neutral:3,weak:4}
  return rows.sort((a,b)=>order[a.kind]-order[b.kind]||b.advantage-a.advantage||
    b.strength-a.strength||a.id-b.id)
}
