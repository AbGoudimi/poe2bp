import {byId,crystalSteps,escapeRE,limit,parse,phrase} from './engine.mjs'
import {builds,crystalFarm,crystalTargets} from './strategy.mjs'

export const presets=['Budget','Medium','Best']
export const metrics=[
 ['Pack size','pack size',[6,12,18]],
 ['Item rarity','(item rarity|rarity of items found in area)',[15,30,50]],
 ['Rare monsters','(number of )?rare monsters',[15,30,45]],
 ['Waystone drop chance','waystone (drop )?chance',[30,60,90]]
]
export function goal(plan,override=0){
 if(crystalFarm(plan)&&!override)return ['Tier and modifier count']
 return metrics[override?override-1:plan.first===231?3:({2763:0,2751:1,2810:2})[plan.way]]
}
// Distinct substrings of the indexed English modifiers. Short enough to combine
// with the reward, rarity and corruption terms on the same stash search.
const risks={
 2739:'as extra fire',2751:'as extra cold',2763:'as extra lightning',2775:'sed monster dam',
 2791:'attack, cast',2794:'critical hit ch',2810:'more monster life',2826:'ter elemental res',
 2838:'are armoured',2842:'are evasive',2845:'extra maximum energy',2848:'poison on',
 2860:'bleeding on',2872:'ailment threshold',2888:'break armour',2904:'accuracy rating',
 2916:'as extra chaos',2928:'stun buildup',2940:'ailment application',2952:'fire 2 add',
 2955:'fire 3 add',2958:'increased area of effect',2960:'with enfeeble',2963:'with temporal chains',
 2966:'elemental weak',2969:'ignited gr',2993:'chilled ground',3017:'shocked ground',
 3041:'age penetrates',3053:'maximum player',3065:'duced flask',3074:'less recovery',
 3083:'less cooldown',3092:'from critical',3104:'less effect of curses'
}
export const riskIds=s=>[...new Set([...builds[s.build],...s.avoid])]
const lock='!^(corrup|mirror|unident|unmodif|split)'
const base=(plan,way)=>way?'waystone \\(tier ':'\\b'+plan.base.toLowerCase()+' (precursor )?tablet\\b'
const rarity=r=>'rarity: '+r+'$'
const corrupted='^corrupted$'
const openSlots='revives available: [1-5]'
const fullStone='revives available: 0'
export function eightSearch(){
 return pack('8-mod candidates · T15 + T16',['waystone \\(tier 1[56]\\)',rarity('rare'),corrupted,fullStone,'!^unidentified$'],
  'Shows all corrupted rare T15 and T16 Waystones with zero revives, including six and seven mods. Paste below to isolate eight. No build or reward filters.')
}
export function countWaystones(raw,p,s){
 const text=raw.replace(/\r/g,'').replace(/([^\n])(?=Item Class: Waystones?\b)/gi,'$1\n').trim()
 if(!text)return []
 const chunks=text.split(/^Item Class:/im.test(text)?/(?=^Item Class:)/im:/(?=^Rarity: )/im)
 return chunks.map((chunk,i)=>{
  const item=parse(chunk,p,s,true)
  const title=chunk.match(/^Rarity: Rare\n([^\n]+)/im)?.[1].trim().slice(0,80)
  const name='#'+(i+1)+' · '+(title||'Unknown item')
  const count=item.matched.length
  const reason=item.bad.length?'Check item text':!item.readOnly||![15,16].includes(item.tier)?'Outside search':count<6?'Check modifier count':''
  const status=reason||('T'+item.tier+' · '+count+' mods')
  return {name,status,eight:!reason&&count===8,flag:reason?'':item.sale?'Check for resale':item.danger?'Build risk':''}
 })
}
function digits(min,max){
 const sets=[]
 for(let n=min;n<=max;){
  if(n%10===0&&n>0&&max%10===9&&n+10<=max){sets.push('['+n/10+'-'+Math.floor(max/10)+'][0-9]');break}
  const tens=Math.floor(n/10),last=Math.min(max,tens*10+9)
  sets.push((tens||'')+(last===n?String(n%10):'['+n%10+'-'+last%10+']'))
  n=last+1
 }
 return sets.length===1?sets[0]:'('+sets.join('|')+')'
}
function roll(id,b){
 const m=byId[id],min=limit(m,b)
 const text=m.t.toLowerCase().replace('additional times','additional time').replace(' dropped by runic monsters in map','')
 return {term:escapeRE(text).replace('#','\\b'+digits(min,m.max)),label:phrase(m,min===m.max?min:min+'–'+m.max)}
}
function targets(plan,way,b,override){
 if(way){
  const [name,header,cuts]=goal(plan,override),cut=cuts[b]
  return [{term:header+': *\\+?('+digits(cut,99).replaceAll('[0-9]','\\d')+'|\\d{3,})%',label:name+' ≥ '+cut+'%'}]
 }
 const list=[roll(plan.first,b)]
 if(b===2&&!crystalFarm(plan))list.push(roll(byId[plan.first].kind==='Prefix'?231:plan.prefix,1))
 return list
}
// Execute the same serialized groups exposed by the copy buttons.
export function matches(query,text){
 const lines=text.replace(/\r/g,'').split('\n').map(s=>s.trim())
 return [...query.matchAll(/"([^"]+)"/g)].every(([,part])=>{
  const neg=part.startsWith('!'),re=new RegExp(neg?part.slice(1):part,'i')
  return lines.some(line=>re.test(line))!==neg
 })
}
function pack(title,terms,note,blocked=''){
 const query=terms.map(t=>'"'+t+'"').join(' ')
 return {title,query,note,blocked,ok:!blocked&&query.length<=250}
}
export function finder(plan,s,way,b,override=0){
 if(way&&crystalFarm(plan)&&!override){
  const target=crystalTargets[b]
  const terms=['waystone \\(tier '+target.tier+'\\)',rarity('rare'),'!^unidentified$']
  if(b===1)terms.push(corrupted)
  terms.push('!'+riskIds(s).map(id=>risks[id]).join('|'))
  return pack(presets[b]+(b?' · '+target.rank:''),terms,target.label+'. '+(b===1?'Corrupted T15 candidates. Paste to confirm eight.':'Paste to confirm six.'))
 }
 const wants=targets(plan,way,b,override)
 const terms=[base(plan,way),rarity('(magic|rare)'),'!^unidentified$',...wants.map(x=>x.term)]
 if(way)terms.push('!'+riskIds(s).map(id=>risks[id]).join('|'))
 return pack(presets[b],terms,wants.map(x=>x.label).join(' + '))
}
export function pipeline(plan,s,way,override=0){
 if(!way&&crystalFarm(plan))return crystalSteps(s)
 const b=s.budget,root=base(plan,way),rare=rarity('rare')
 const avoid=way?riskIds(s).map(id=>risks[id]).join('|'):''
 const safe=avoid?['!'+avoid]:[]
 if(way&&crystalFarm(plan)&&!override){
  const t15='waystone \\(tier 15\\)'
  return [
   pack('Alchemy',[t15,rarity('normal'),lock],'Start with a normal T15. Check the four rolls after Alchemy.'),
   pack('Exalt',[t15,rare,lock,openSlots,...safe],'One or more revives. Add one modifier at a time and stop at six.'),
   pack('Corrupt',[t15,rare,lock,fullStone,...safe],'Confirm six modifiers first. Keep a budget T15 or risk a spare with a Vaal Orb for T16 or an eight-mod T15.'),
   pack('Discard review · tier',[root,rare,corrupted,'!waystone \\(tier 1[56]\\)'],'Below T15. Consider other farms or resale. Price-check strong T15 and T16 rolls before using the rest.'),
   pack('Discard review · build',[root,rare,corrupted,avoid],'A risky map can still sell. Check flagged modifiers before deciding.')
  ]
 }
 const wants=targets(plan,way,b,override),early=targets(plan,way,Math.max(0,b-1),override)[0]
 const full=way||s.divine&&s.exceptional
 const gate=full?'':'Both rare Tablet passives are required for this four-modifier Alchemy route. Check Atlas setup.'
 const exalt=way||s.divine||s.exceptional?'':'Enable a rare Tablet passive in Atlas setup first.'
 const rows=[
  pack('Alchemy',[root,rarity('normal'),lock],'Start with a normal, uncorrupted base. Roll once, then inspect the result.',gate),
  pack('Exalt',[root,rare,lock,...(way?[openSlots]:[]),early.term,...safe],early.label+'. Check for an open affix before each Exalted Orb.',exalt),
  pack('Corrupt',[root,way?rare:rarity('(magic|rare)'),lock,...(way?[fullStone]:[]),...wants.map(w=>w.term),...safe],
   'Optional · '+(way?'Vaal Orb':'Ancient Infuser')+'. Finish ordinary crafting first. Only risk a replaceable item.'),
  ...wants.map((want,i)=>pack(i?'Discard review · support':'Discard review · target',
    [root,rarity('(magic|rare)'),corrupted,'!^unidentified$','!'+want.term],'Corrupted and missing '+want.label+'. Check for another use or a sale.'))
 ]
 if(way)rows.push(pack('Discard review · build',[root,corrupted,rarity('(magic|rare)'),avoid],'Corrupted with a flagged modifier. Check your build before running.'))
 else rows.push(pack('Changed base review',['tablet\\b',corrupted,rarity('(magic|rare)'),'!'+root],'Use only in the batch tab. Other Tablet types also match, regardless of their origin.'))
 return rows
}

export function inspectBatch(text,plan,s,way,override=0){
 const item=parse(text,plan,{...s,resale:false})
 const done=/^Corrupted\s*$/im.test(text)
 const hit=matches(finder(plan,s,way,s.budget,override).query,text)
 const problems=item.bad.filter(x=>!(done&&x.startsWith('Corrupted item.')))
 const locked=/^(Mirrored|Unidentified|Split|Unmodifiable)\s*$/im.test(text)
 const details=item.matched.length+' recognized modifiers · '+item.pre+' prefix · '+item.suf+' suffix'
 if(way!==item.way||(!way&&item.base!==plan.base))return ['Check item type','Paste a '+(way?'Waystone':plan.base+' Tablet')+' for this batch.']
 if(locked||problems.length)return ['Manual review',problems.join(' ')||'This item has a crafting restriction.',details]
 if(!way&&crystalFarm(plan)){
  if(!done)return [item.action,item.why,details]
  const keep=item.matched.some(m=>m.id===195)&&!item.danger
  return [keep?'Keep candidate':'Set aside for review',keep?'Additional Crystal preserved. No further crafting.':'Check for another use or resale.',details]
 }
 if(item.sale||way&&crystalFarm(plan)&&!override)return [item.action,item.why,details]
 if(done)return [hit?'Keep candidate':'Set aside for review',hit?'Meets this preset. Check remaining risks before use.':item.danger?'Flagged for this build.':'Misses the selected search. Check other strategies before selling.',details]
 if(item.danger)return ['Set aside',item.why,details]
 if((item.action==='Exalted Orb'||way&&crystalFarm(plan)&&override&&item.rarity==='Rare'&&item.matched.length<item.cap)&&!matches(pipeline(plan,s,way,override)[1].query.replace('"'+openSlots+'"',''),text))
  return ['Hold currency','Below the Exalt screening target. Compare replacement cost.',details]
 if(item.rarity==='Rare'&&hit&&item.matched.length===item.cap)
  return ['Keep or risk corruption','Full and on target. Keep for farming, or risk a spare with '+(way?'a Vaal Orb.':'an Ancient Infuser.'),details]
 if(way&&crystalFarm(plan)&&override&&item.fit>=0)return ['Review custom target','Below your selected reward target. '+item.why,details]
 return [item.action,item.why,details]
}
