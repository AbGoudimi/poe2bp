// Editorial review thresholds for English Waystone headers. Each option is a multiple of ten.
// The stash and the pasted-item checker use the exact same search terms.
export const resaleStats=[
 {name:'Item or monster rarity',header:'([mr] rarity|rarity of items found in area)',options:[50,60,70,80]},
 {name:'Monster effectiveness',header:'iveness',options:[40,50,60,70]},
 {name:'Pack size',header:'pack size',options:[30,40,50,60]},
 {name:'Waystone drop chance',header:'one( drop)? chance',options:[120,130,140,150]}
]
export const defaultCuts=[60,50,40,120]
export const validCuts=cuts=>Array.isArray(cuts)&&cuts.length===4&&resaleStats.every((stat,i)=>stat.options.includes(cuts[i]))
const scope=['waystone \\(tier 1[56]\\)','^rarity: rare$','^corrupted$','!unidentified']
function statTerm(i,min){
 const value=min>=100?'(1['+(min-100)/10+'-9]\\d|[2-9]\\d\\d)':'(['+min/10+'-9]\\d|\\d{3,})'
 return resaleStats[i].header+': *\\+?'+value
}
export function saleSearches(cuts=defaultCuts){
 const [rarity,effect,pack,drop]=cuts
 const terms=cuts.map((min,i)=>statTerm(i,min))
 const row=(title,filters,note)=>{
  const query=[...scope,...filters].map(part=>'"'+part+'"').join(' ')
  return {title,query,note,ok:query.length<=250}
 }
 return [
  row('High rolls',['('+terms.join('|')+')%'],
   'Any one total qualifies. Item or monster rarity ≥ '+rarity+'%, effectiveness ≥ '+effect+'%, pack size ≥ '+pack+'% or Waystone drop chance ≥ '+drop+'%.'),
  row('Mixed rolls',[statTerm(0,rarity-20)+'%',statTerm(1,effect-20)+'%'],
   'Item or monster rarity ≥ '+(rarity-20)+'% together with monster effectiveness ≥ '+(effect-20)+'%.')
 ]
}
export function saleReason(text,cuts=defaultCuts){
 const lines=text.replace(/\r/g,'').split('\n').map(x=>x.trim())
 if(!scope.every(part=>{
  const negate=part.startsWith('!'),pattern=new RegExp(negate?part.slice(1):part,'i')
  return lines.some(line=>pattern.test(line))!==negate
 }))return ''
 const hit=(i,min)=>{
  const re=new RegExp(statTerm(i,min)+'%','i')
  return lines.filter(line=>re.test(line))
 }
 const strong=cuts.flatMap((min,i)=>hit(i,min))
 if(strong.length)return strong.slice(0,5).join(' · ')
 const rarity=hit(0,cuts[0]-20),effect=hit(1,cuts[1]-20)
 return rarity.length&&effect.length?[...rarity,...effect].join(' · '):''
}
