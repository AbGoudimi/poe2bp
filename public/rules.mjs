export function suggestRank(c,examples={}){
  if(!c.signature)return
  const scores=Object.entries(examples[c.id]??{}).map(([rank,s])=>{
    const diff=[...s].reduce((v,x,i)=>v+Math.abs(parseInt(x,16)-parseInt(c.signature[i],16)),0)
    return [rank,diff/s.length]
  }).sort((a,b)=>a[1]-b[1])
  return scores[0]?.[1]<.6&&(!scores[1]||scores[1][1]-scores[0][1]>.2)?scores[0][0]:undefined
}
export const ranks=['Regular','Veteran','Elite']
export const rankOf=c=>c?.rank||'Regular'
export const identity=c=>c.id+':'+rankOf(c)
export const powerOf=(c,u)=>u.power*({Regular:1,Veteran:1.5,Elite:2}[rankOf(c)]??NaN)
export const card=c=>({id:c.id,count:c.count,...(c.rank?{rank:c.rank}:{})})
export const usable=c=>c.excluded?0:Math.max(0,c.count-(c.keep||0))

export function patchData(base,patch){
  const db=structuredClone(base)
  db.version=patch.version
  db.date=patch.date
  for(const t of Object.values(db.troops)){
    const s=patch.stats[t.name]
    if(!s||![s.Life,s.Damage,s.power].every(v=>Number.isSafeInteger(v)&&v>0))throw Error('Review stats for '+t.name)
    t.cost={Atlas:s['Atlas Cost'],Bastion:s['Bastion Cost']}
    if(s.Life!==t.life||s.Damage!==t.damage)
      t.conflicts.push('Prior snapshot · '+t.life+' Life, '+t.damage+' Damage')
    if(t.power!==s.power)t.conflicts.push('Prior snapshot · '+t.power+' Power')
    t.power=s.power
    t.life=s.Life
    t.damage=s.Damage
    if(t.id===65)t.traits=[{name:'Inspiring',text:'Aligned allies are Inspired (PoE2DB and TH.GL)',effect:{aligned:'inspired',moreDamage:.5}}]
    if(t.id===14)t.traits=[{name:'Enduring',text:'Adjacent allies have Endurance (PoE2DB)',effect:{adjacentLife:.5}}]
    if(t.id===53){
      t.conflicts.push('Rear targeting appears only in the description. Excluded until confirmed.')
      t.targetsRear=false
    }
    if(s.traits)t.traits=structuredClone(s.traits)
    if(s.targetsRear!=null)t.targetsRear=s.targetsRear
    t.confidence=s.confidence||(t.conflicts.length?'Review':'Base stats cross-checked')
  }
  return db
}

// Require explicit resolution of changes. Keep several different readings for review.
export function mergeReadings(saved,incoming){
  const rows=structuredClone(saved)
  for(const c of incoming){
    const old=rows.find(x=>identity(x)===identity(c))
    if(!old){rows.push({...c});continue}
    const differentBadge=c.signature&&old.signature&&c.signature!==old.signature&&c.review
    if(!differentBadge&&(c.count===old.count||old.readings?.some(x=>x.count===c.count)))continue
    old.readings??=[{count:old.count,scan:old.scan,signature:old.signature}]
    old.readings.push({count:c.count,scan:c.scan,signature:c.signature})
    old.review=true
    old.issue=differentBadge?'Check badges and counts':'Counts disagree'
  }
  return rows
}
