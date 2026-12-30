
// A quoted group is an AND term. Keep lookarounds and other client-specific
// features out of the generated subset. Never advertise a match as a legal craft.
export const stages=['Alchemy','Regal','Exalted','Selling']
// Screening is deliberately broader than spending advice. Never reroll a
// Crystal just because the selected Finder preset prefers a higher percentage.
export function crystalSteps(s){
 const base='\\btemple (precursor )?tablet\\b',crystal='additional crystal'
 const clean=['!^(corrupted|mirrored|unidentified|unmodifiable|split)$','!^0 uses? remaining|^(uses remaining|tablet uses): 0$']
 const both=s.divine&&s.exceptional?'':'Select both Divine Power and Environment of the Exceptional for this four-modifier route.'
 const either=s.divine||s.exceptional?'':'Regal needs Divine Power or Environment of the Exceptional.'
 function row(title,rarity,condition,note,blocked='',done=false,changed=false){
  const terms=[changed?'tablet\\b':base,'rarity: '+rarity+'$',...(done?['^corrupted$','!^unidentified$']:clean)]
  if(condition)terms.push(condition)
  const query=terms.map(t=>'"'+t+'"').join(' ')
  const matches=text=>terms.every(t=>new RegExp(t.replace(/^!/,''),'im').test(text)!==t.startsWith('!'))
  return {title,query,note,blocked,matches,ok:!blocked&&query.length<=250}
 }
 return [
  row('Transmute','normal','','Use an Orb of Transmutation on each normal Temple Tablet.'),
  row('Augment','magic','','Shows all magic Tablets. Augment only those with one modifier. Skip pairs.'),
  row('Separate Crystal rolls','magic',crystal,'Move every additional Crystal roll to a keeper tab, even 5%. Leave the misses behind.'),
  row('Alchemy · misses','magic','!'+crystal,'Only reroll two-modifier magic misses. Alchemy replaces both rolls. Check the new rares for Crystals.',both),
  row('Regal · keepers','magic',crystal,'Return to the keeper tab. A magic pair is usable. Optionally Regal a strong pair to preserve its rolls and add a third.',either),
  row('Exalt · keepers','rare',crystal,'Only Exalt three-modifier keepers with a free slot. Skip full rares. The extra modifier does not improve the Crystal percentage.',both),
  row('Reforge review','rare','!'+crystal,'Check other uses or resale first. If eligible, reforge three unwanted Temple Tablets together. Inspect the result.'),
  row('Corrupt · optional','(magic|rare)',crystal,'Only risk a replaceable spare with an Ancient Infuser after ordinary crafting.'),
  row('Discard review · no Crystal','(magic|rare)','!'+crystal,'Corrupted without an additional Crystal. Check for another use before discarding.','',true),
  row('Changed base review','(magic|rare)','!'+base,'Use only in the batch tab. Other corrupted Tablet types also match.','',true,true)
 ]
}
export function search(p,budget,way,stage,s={divine:true,exceptional:true}){
 if(!way&&crystalFarm(p)&&stage<3)return crystalSteps(s)[stage+3]
 if(way&&crystalFarm(p)){
  const tier=stage===3?crystalTargets[budget].tier:15
  const quality=['normal','magic','rare','rare'][stage]
  const terms=['waystone \\(tier '+tier+'\\)','rarity: '+quality+'$']
  if(stage===2)terms.push('revives available: [1-5]')
  const query=terms.map(x=>'"'+x+'"').join(' ')+(stage===3?'':' "!^(corrupted|mirrored|unidentified|unmodifiable|split)$"')
  const matches=t=>terms.every(x=>new RegExp(x,'im').test(t))&&(stage===3||!/^(corrupted|mirrored|unidentified|unmodifiable|split)$/im.test(t))
  const yes='Rarity: '+quality+'\nWaystone (Tier '+tier+')'+(stage===2?'\nRevives Available: 1':'')
  return {query,matches,ok:matches(yes)&&!matches(yes.replace('Waystone','Ring'))&&!matches(yes.replace(quality,'Unique')),
   note:stage===3?'Compare '+crystalTargets[budget].label+' candidates. Count modifiers manually.':'T15 crafting bases. Check open slots and build risks before spending.'}
 }
 const base=way?'Waystone (Tier':p.base+' Tablet'
 const rarity=['Normal','Magic','Rare','(Magic|Rare)'][stage]
 const terms=[escapeRE(base.toLowerCase())+'\\b','rarity: '+rarity.toLowerCase()+'\\b']
 if(way&&stage===2)terms.push('revives available: [1-5]')
 if(stage){
  const m=byId[way?p.way:p.first]
  let values=[]
  for(const [a,b] of m.bands)for(let n=way?a:Math.max(a,limit(m,budget));n<=b;n++)values.push(n)
  // Compress adjacent digits per decade to stay inside the stash field.
  const groups=new Map()
  for(const v of values){
   const key=String(v).slice(0,-1)
   groups.set(key,(groups.get(key)||'')+String(v).slice(-1))
  }
  const alternatives=[...groups].map(([key,d])=>key+(d.length===1?d:'['+d+']'))
  const expr=escapeRE(m.t.toLowerCase()).replace('#','\\b('+alternatives.join('|')+')')
  terms.push(expr)
  if(stage===3&&!way&&p.prefix!==p.first)terms.push(escapeRE(byId[companion(p)].t.toLowerCase()).replace('#','[0-9]+'))
  if(stage===3&&way)terms.push('area has patches of chilled ground')
 }
 const clean=way&&stage===2
 const query=terms.map(x=>'"'+x+'"').join(' ')+(clean?' "!^(corrupted|mirrored|unidentified|unmodifiable|split)$"':'')
 const matches=text=>terms.every(x=>new RegExp(x,'i').test(text))&&(!clean||!/^(corrupted|mirrored|unidentified|unmodifiable|split)$/im.test(text))
 const yes=stage?sample(p,way).replace('Magic',stage===2?'Rare':'Magic'):'Rarity: Normal\n'+(way?'Waystone (Tier 15)':base)
 const ok=query.length<=250&&matches(yes)&&!matches(yes.replaceAll(base,'Jewellery'))&&!matches(yes.replace(/Rarity: .+/,'Rarity: Unique'))
 return {query,ok,matches}
}
export function totals(records){
 const spent=records.reduce((n,r)=>n+r.baseCost+r.currencyCost,0)
 const revenue=records.reduce((n,r)=>n+r.sales,0)
 const minutes=records.reduce((n,r)=>n+r.minutes,0)
 const profit=revenue-spent
 return {spent,revenue,profit,roi:spent?profit/spent*100:null,hour:minutes?profit*60/minutes:null}
}
export function exchange(data,league){
 const ex='Metadata/Items/Currency/CurrencyAddModToRare'
 if(!Array.isArray(data?.markets)||!Number.isSafeInteger(data.next_change_id)||data.next_change_id<=3600||data.next_change_id>Date.now()/1000+3600)throw Error('Invalid exchange digest.')
 const rates={}
 for(const row of data.markets){
  if(row.league!==league||!row.market_pair?.includes(ex))continue
  const key=row.market_pair.find(k=>k!==ex)
  const a=row.volume_traded?.[ex],b=row.volume_traded?.[key]
  if(key?.startsWith('Metadata/Items/Currency/')&&Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>0)rates[key.split('/').pop()]=a/b
 }
 if(!Object.keys(rates).length)throw Error('No direct Exalted pairs for this league. Check the league name and hour.')
 return {league,rates,end:data.next_change_id}
}
import {saleReason} from './resale.mjs'
import {rows} from './rows.mjs'
import {bases,builds,crystalFarm,crystalTargets,crystalFit} from './strategy.mjs'
export const escapeRE=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
const rx=t=>new RegExp('^'+escapeRE(t).replace('#','(-?\\d+)')+'$','i')
export const mods=rows.map(([id,kind,t,bands,bonus=[]])=>({id,kind,t,bands,bonus,way:id>1000,rx:rx(t),min:bands[0]?.[0],max:bands.at(-1)?.[1]}))
export const byId=Object.fromEntries(mods.map(m=>[m.id,m]))
export const phrase=(m,n)=>m.t.replace('#',String(n??m.min))
export const limit=(m,b)=>m.bands.length?[m.min,Math.ceil((m.max+m.min)/2),m.id===195?9:m.max][b]:undefined
export function target(m,b){
 if(!m.bands.length)return m.t
 if(m.way)return phrase(m,'('+m.bands.map(x=>x.join('–')).join(' / ')+')')
 const n=limit(m,b)
 return phrase(m,n<m.max?n+'–'+m.max:n)
}
export function grade(id,p,s,n){
 if(builds[s.build].includes(id)||s.avoid.includes(id))return 'D'
 const m=byId[id]
 if(m.way&&crystalFarm(p))return 'C'
 if(m.way)return id===p.way?'S+':[2751,2763,2810,2993,2845].includes(id)?'A':'C'
 const rank=id===p.first?0:id===p.second?1:id===p.prefix?2:[161,171,173,169,166].includes(id)?3:4
 return ['S+','S','A','B','C'][Math.min(4,rank+Number(n!=null&&n<limit(m,s.budget)))]
}
const implicit=['Adds Vaal Beacons to a Map','Adds Abysses to a Map','Adds an Otherworldy Breach to a Map','Adds a Mirror of Delirium to a Map','Adds Ritual Altars to a Map','Adds a Kalguuran Expedition to a Map','Empowers the Map Boss of a Map','Adds Irradiated to a Map']
const companion=p=>byId[p.first].kind==='Prefix'?231:p.prefix
export const sample=(p,way=false)=>way?
'Item Class: Waystones\nRarity: Magic\nWaystone (Tier 15)\n--------\nWaystone Tier: 15\nRevives Available: 4\n--------\n'+phrase(byId[p.way??2763],{2751:16,2763:16,2810:21}[p.way??2763])+'\nArea has patches of Chilled Ground':
'Item Class: Tablets\nRarity: Magic\n'+p.base+' Tablet\n--------\n'+implicit[bases.indexOf(p.base)]+'\n10 uses remaining\n--------\n'+phrase(byId[companion(p)],limit(byId[companion(p)],1))+'\n'+phrase(byId[p.first],byId[p.first].max)

export function crystalExample(budget){
 const {tier,count}=crystalTargets[budget]
 const rolls=[2751,2763,2810,2838,2842,2993,2739,2845].slice(0,count)
 return ['Item Class: Waystones','Rarity: Rare','Lost Path','Waystone (Tier '+tier+')','--------','Waystone Tier: '+tier,'--------',
  ...rolls.map(id=>phrase(byId[id],byId[id].max)),...(budget?['--------','Corrupted']:[])].join('\n')
}

export function exclusive(m){
 if(m.way||m.id<=178)return null
 for(const [b,re] of Object.entries({Temple:/Vaal Beacon/,Abyss:/Abyss|closed Pit/,Ritual:/Ritual|Favours/,Delirium:/Delirium|Simulacrum/,Breach:/Breach|Wombgift|Hiveblood/,Expedition:/Expedition|Verisium|Runic/,Overseer:/Map Boss/}))if(re.test(m.t))return b
}
export function parse(text,p,s,countOnly=false){
 const lines=text.replace(/\r/g,'').split('\n').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean)
 const idx=lines.findIndex(x=>/^Rarity: /i.test(x)), rarity=lines[idx]?.split(' ')[1]
 const names=lines.slice(idx+1,idx+3)
 const base=bases.find(b=>names.some(x=>new RegExp('\\b'+b+' (?:Precursor )?Tablet\\b','i').test(x)))
 const way=names.some(x=>/Waystone \(Tier \d+\)/i.test(x))
 const tier=Number(text.match(/Waystone \(Tier (\d+)\)/i)?.[1])
 const bad=[],matched=[],unread=[],bonus=[]
 const cls=lines.find(x=>/^Item Class:/i.test(x))
 if(!!base===way||!['Normal','Magic','Rare','Unique'].includes(rarity)||cls&&!(way?/^Item Class: Waystones?$/i:/^Item Class: (?:Precursor )?Tablets?$/i).test(cls))bad.push('Expected one English Tablet or Waystone with a rarity header.')
 if(lines.filter(x=>/^Rarity: /i.test(x)).length!==1)bad.push('Paste one item at a time.')
 if(way&&(tier<1||tier>16||lines.some(x=>/^Waystone Tier: /i.test(x)&&Number(x.split(':')[1])!==tier)))bad.push('Check Waystone tier.')
 const crystal=way&&crystalFarm(p)
 const readOnly=(crystal||countOnly&&way)&&rarity==='Rare'&&lines.some(x=>/^Corrupted$/i.test(x))
 const cap=way?(readOnly?8:6):2+Number(s.divine)+Number(s.exceptional)
 const lock=lines.find(x=>/^(Corrupted|Mirrored|Unidentified|Unmodifiable|Split)$/i.test(x))
 if((lock&&!readOnly)||rarity==='Unique')bad.push((lock||'Unique')+' item. Standard crafting advice is disabled.')
 if(readOnly&&lines.some(x=>/^(Mirrored|Unidentified|Unmodifiable|Split)$/i.test(x)))bad.push('Check item restrictions.')
 if(base&&base!==p.base)bad.push('Choose a matching strategy for this '+base+' Tablet.')
 let start=lines.findIndex((x,i)=>i>idx&&(/Waystone \(Tier \d+\)/i.test(x)||base&&x.includes(base)&&/Tablet/i.test(x)))+1
 for(let line of lines.slice(start)){
  if(/^(-{3,}|Item Level: \d+|Waystone Tier: \d+|Area Level: \d+|\d+ uses? remaining|(?:Uses Remaining|Tablet Uses): \d+|(?:Item Rarity|Item Quantity|Monster Rarity|Monster Effectiveness|Revives|(?:Number of )?(?:Rare|Magic) Monsters|Monster Pack Size|Monster Level|Waystone Drop Chance|Waystone Chance|Rarity of Items found in Area|Pack Size|Waystones found|Revives Available|Revival Availability): [+\d% -]+|Corrupted|Unidentified|Mirrored|Unmodifiable)$/i.test(line))continue
  if(implicit[bases.indexOf(base)]===line.replace(/ \(implicit\)$/i,'').replace('Otherworldly','Otherworldy'))continue
  if(/^(?:Right click|Shift click|Can be used|Travel to|Place (?:this|in)|Insert (?:this|into)|Open a Map|\{ (Prefix|Suffix) Modifier)/i.test(line))continue
  line=line.replace(/(-?\d+)\(-?\d+[-–—]-?\d+\)/g,'$1')
  const hits=mods.filter(m=>m.way===way&&m.rx.test(line))
  if(!hits.length){
   if(way&&mods.some(m=>m.bonus.some(b=>rx(b).test(line))))bonus.push(line)
   else unread.push(line)
   continue
  }
  if(hits.length>1){bad.push('Ambiguous affix side. Verify '+line);continue}
  const m=hits[0],n=m.bands.length?Number(m.rx.exec(line)[1]):null
  if(n!==null&&!m.bands.some(([lo,hi])=>n>=lo&&n<=hi))bad.push('Roll outside the indexed bands. Check '+line)
  if(exclusive(m)&&exclusive(m)!==base)bad.push('Unverified modifier for this base. Check '+line)
  if(matched.some(x=>x.id===m.id||[2952,2955].includes(m.id)&&[2952,2955].includes(x.id)))bad.push('Repeated modifier. Check the family in game.')
  matched.push({...m,n,line,rank:grade(m.id,p,s,n)})
 }
 for(const t of bonus)if(!matched.some(m=>m.bonus.includes(t)))unread.push(t)
 if(unread.length)bad.push('Review unrecognized text. '+unread.join(' · '))
 if(rarity!=='Normal'&&!matched.length)bad.push('No explicit modifiers recognized.')
 if(rarity==='Normal'&&matched.length)bad.push('A normal base cannot have explicit modifiers.')
 const count=matched.length,pre=matched.filter(m=>m.kind==='Prefix').length,suf=count-pre
 if(count>cap||(!readOnly&&Math.max(pre,suf)>(rarity==='Magic'?1:way?3:2))||(!way&&rarity==='Rare'&&cap===2))bad.push('Check rarity, affix count and Atlas unlocks.')
 if(lines.some(x=>/^0 uses remaining|^(Uses Remaining|Tablet Uses): 0$/i.test(x)))bad.push('No uses left.')
 if(way){
  const revives=lines.find(x=>/^Revives Available: /i.test(x))
  if(revives&&Number(revives.split(':')[1])===0&&count<6)bad.push('Zero revives but fewer than six modifiers recognized. Check the full item text.')
  if(revives&&Number(revives.split(':')[1])>0&&count>=6)bad.push('Revives and modifier count disagree. Check the full item text.')
 }
 const danger=matched.some(m=>m.rank==='D')
 const good=matched.some(m=>['S+','S','A'].includes(m.rank))
 const fit=crystal?crystalFit(tier,count):-1
 const main=crystal?fit>=s.budget:matched.some(m=>m.id===(way?p.way:p.first)&&(!m.bands.length||way||m.n>=limit(m,s.budget)))
 const sale=readOnly&&tier>=15&&!bad.length?saleReason(text,s.saleCuts):''
 let action,why
 if(countOnly)return {way,tier,rarity,matched,bad,danger,readOnly,sale}
 if(bad.length){action='Review item';why=bad.join(' ')}
 else if(sale){
  action='Check for resale'
  why=sale+'. Set this Waystone aside before farming. Compare corrupted T'+tier+' listings with similar totals.'+(danger?' It also conflicts with your build.':'')
 }
 else if(danger){action='Set aside';why='A flagged modifier conflicts with your build. Avoid further spending for personal use.'}
 else if(crystal&&tier<15){action='Set aside';why='Below T15. Save this Waystone for another farm.'}
 else if(s.resale&&main){action='Price check first';why='Compare rolls, uses and base on trade. Only invest if comparable sales support the cost.'}
 else if(crystal&&(readOnly||fit>=0)){
  if(fit>=0){
   const target=crystalTargets[fit]
   action='Keep · '+target.rank
   why='T'+tier+' with '+count+' modifiers. '+(fit===2?'Preferred for Temple refills. No need to chase eight modifiers.':fit===1?'Strong eight-modifier alternative to T16.':'Budget refill. '+(readOnly?'Corrupted. No further crafting.':'For an upgrade, risk a spare with a Vaal Orb.'))
  }else{action='Review item';why='Corrupted and below the six-modifier target. Check other uses.'}
 }
 else if(!way&&crystalFarm(p)){
  const roll=matched.find(m=>m.id===195)
  if(rarity==='Normal'){
   action='Orb of Transmutation';why='Start with one magic roll. Augment before deciding which Tablets to reroll.'
  }else if(rarity==='Magic'&&count===1){
   action='Orb of Augmentation';why='Fill the second slot without replacing the first roll. Then check for an additional Crystal.'
  }else if(!roll&&rarity==='Magic'){
   action=cap===4?'Orb of Alchemy':'Set aside'
   why=cap===4?'Neither roll grants an additional Crystal. Alchemy replaces the pair. Check the rare again.':'No additional Crystal. Save this pair until both rare Tablet passives are selected for the four-modifier Alchemy route.'
  }else if(!roll){
   action='Reforge review';why='No additional Crystal. Check other uses or resale before combining three eligible unwanted Temple Tablets.'
  }else if(rarity==='Rare'&&count<3){
   action='Review item';why='Check the full rare Tablet text before adding a modifier.'
  }else if(count===cap||roll.n<8||s.budget===0){
   action=rarity==='Magic'?'Keep as magic':'Keep for farming'
   why=roll.n+'% additional Crystal is usable. Skip Alchemy. '+(count===cap?'At your selected affix limit.':'Save currency and use this roll as is.')
  }else{
   action=rarity==='Magic'?'Regal Orb':'Exalted Orb'
   why='Optional upgrade. Keep the '+roll.n+'% Crystal roll and add one modifier. '+(rarity==='Magic'?'Recheck the rare before using an Exalted Orb.':'Stop at four modifiers.')
  }
 }
 else if(rarity==='Normal'){
  action=cap>=4?'Orb of Alchemy':'Orb of Transmutation'
  why=cap>=4?'Roll four random modifiers on this blank base. Review the result before spending more.':'Start with one magic modifier. Check its value before augmenting.'
 }else if(rarity==='Magic'&&count===1){action='Orb of Augmentation';why='Fill the second magic slot, then recheck both modifiers.'}
 else if(crystal&&rarity==='Magic'){action='Regal Orb';why='Upgrade the pair, then check the new modifier for build risks.'}
 else if(crystal){action='Exalted Orb';why='Fill one open slot at a time to reach six modifiers. Recheck risks after each roll.'}
 else if(!good){action='Stop investing';why='No priority roll for this strategy. Compare replacement cost before rerolling.'}
 else if(!way&&cap===2){action='Keep as magic';why='Rare crafting needs Divine Power or Environment of the Exceptional. Preserve these rolls until then.'}
 else if(rarity==='Magic'){action='Regal Orb';why='Keep both rolls and add a random modifier. Recheck the rare before spending more.'}
 else if(count<cap&&s.budget>0){action='Exalted Orb';why='A slot appears open. Check eligible families in game before adding a random modifier.'}
 else {action=s.resale?'Compare listings':'Keep for farming';why=count>=cap?'The current affix limit is reached.':'Save currency at this budget.'}
 return {base,way,tier,rarity,matched,cap,pre,suf,bad,danger,action,why,main,fit,readOnly,sale}
}
export function batchCost(rows){
 let total=0
 for(const {units,rate} of rows){
  if(!Number.isSafeInteger(units)||units<0)throw Error('Use whole currency counts.')
  if(units&&(!Number.isFinite(rate)||rate<=0))throw Error('Enter a rate for each currency used.')
  if(units)total+=units*rate
 }
 return Math.round(total*1e6)/1e6
}



