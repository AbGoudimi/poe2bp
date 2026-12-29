// Editorial priorities, not measured yields. Numeric keys reference rows.mjs.
export const plans = [
 ['Temple','Crystal farming',195,194,173,null,'Patrolling Legions|Military Reinforcements','Prioritize runnable Waystones by tier and modifier count. Set aside strong corrupted Waystones for a price check. Use ordinary runnable rolls for refills and prioritize the extra Crystal roll on Temple Tablets.'],
 ['Temple','Quest progression',194,195,170,2810,'Patrolling Legions|Military Reinforcements','Prioritize Beacon encounters. Use the lowest area that advances your current quest. Keep a revival while learning the fights.'],
 ['Temple','Snake construction',195,194,173,2810,'Expanded Designs|Stolen Authority|Royal Prerogative','Maintain a single connected chain. Collect Medallions and protect the tail before extending it. Royal Prerogative requires an Architect kill.'],
 ['Temple','Finished Snake',195,196,171,2751,'Stolen Authority|Royal Prerogative|Riches of the Empire','Separate refill time from Temple time. Protect important rooms and compare completed cycles, including maps spent refilling. Riches requires Atziri.'],
 ['Temple','Atziri rush',195,194,170,2810,'Stolen Authority|Training and Preparation','Minimize time between attempts. Extra Temple level is optional if you can handle it. Do not assume map rarity scales the vault.'],
 ['Temple','Tablet resale',195,194,161,2751,'Mutating Monsters|Mountain Mastery','Sort Crystal and Beacon rolls for manual trade checks. For base acquisition choose the Tablet quantity option on Mountain maps. Same-mechanic drop eligibility is unresolved.'],
 ['Abyss','Depths access',205,202,173,2810,'Dark Depths|Close to the Surface','Prefer a direct Depths roll. Close to the Surface carries Waystone risks into Depths. Check defenses before allocating.'],
 ['Abyss','Desecrated currency',200,209,171,2751,'Sprawling Rupture|Unholy Influence','Prioritize currency chance and monster count. Unholy Influence needs the Northern Wounds closed.'],
 ['Abyss','Pit density',209,208,173,2763,'Dark Depths|Sprawling Rupture','More pits and spawns suit builds that clear successive waves without losing speed.'],
 ['Breach','Hiveblood',219,213,173,2763,'Hiveblood Quantity|Swelling Hives','Prioritize direct Hiveblood quantity, then more waves after revealing a Stronghold.'],
 ['Breach','Wombgifts',218,217,171,2810,'Wombgift Quantity|Growing Wealth','Separate number of gifts from level upgrades. Growing Wealth supports Currency Womb investment.'],
 ['Breach','Rare monsters',214,213,171,2810,'Swelling Hives|Provoke the Swarm','Use extra waves only if your clear keeps up. Both priorities require a revealed Stronghold.'],
 ['Delirium','Splinter farming',236,189,173,2763,'The mirrors... the mirrors!|Grand Mirror Chance','Stack size is direct. Compare timed full clears with faster exits before adding more difficulty.'],
 ['Delirium','Fog sustain',235,191,171,2810,'The mirrors... the mirrors!|Grand Mirror Chance','Extend fog duration and target rare kills to pause the timer. Avoid long dead ends.'],
 ['Delirium','Mirror density',184,189,173,2763,'The mirrors... the mirrors!|Grand Mirror Chance','Target additional mirrors and shards. Count completed events rather than visible spawns.'],
 ['Ritual','Favour rerolls',183,187,171,2810,'Tempting Offers|Magnanimous Offerings','Extra rerolls need sufficient Tribute. Add free rolls after defeating the Ritual Pinnacle Boss.'],
 ['Ritual','Omen hunting',179,183,173,2763,'Tempting Offers|Increased Tribute','Target Omen chance, then more opportunities to see Favours. Reserve Tribute for deferral.'],
 ['Ritual','Tribute farming',188,180,171,2810,'Increased Tribute|From the Mists','Increase Tribute per sacrifice and compare final spendable Tribute per map.'],
 ['Expedition','Logbooks',250,238,171,2810,'Logbook Chance|Sown Seeds','Prioritize logbook quantity and Runic monsters. Inspect Runic modifiers before detonating.'],
 ['Expedition','Runic density',248,249,173,2763,'Expanding Territory|Gaining Traction','Cover Runic markers first. Compare the fourth Tablet on eligible City maps against the reduction applied to all Tablets.'],
 ['Expedition','Verisium',247,239,171,2751,'Gaining Traction|Expanding Territory','Take the extra Remnant option when targeting Verisium. Check immunity effects.'],
 ['Overseer','Boss loot',210,211,161,2751,'Eons of Domination|Adaptive Biology','Prioritize boss item quantity. Check boss kill time and revival risk before scaling difficulty.'],
 ['Overseer','Boss experience',203,210,170,2810,'Eons of Domination|Adaptive Biology','Measure experience per hour after death penalties. Avoid added boss danger if it raises deaths.'],
 ['Irradiated','Rare hunting',171,169,161,2810,'Eons of Contamination|Mutating Monsters','Focus on rare counts and monster rarity. Do not assume every extra level stacks.'],
 ['Irradiated','Map sustain',231,173,171,2751,'Eons of Contamination|Adaptive Biology','Track usable Waystones per map. The Tablet quantity roll does not scale the five fragments listed in the 1.0 notes.'],
 ['Irradiated','Gold farming',168,173,171,2763,'Eons of Contamination|Mutating Monsters','Compare gold per minute over similar layouts. Faster maps may outperform denser ones.']
].map(([base,name,first,second,prefix,way,tree,why],id)=>({id,base,name,first,second,prefix,way,tree:tree.split('|'),why}))
export const bases=[...new Set(plans.map(p=>p.base))]
export const builds={
 'General':[3053,3041,2794,2955],
 'Life / ES recovery':[3074,3041,3053,2969],
 'Armour':[2888,2775,2794,3053],
 'Evasion':[2904,2952,2955,3053],
 'Elemental damage':[2826,2966,3053,3041],
 'Critical strikes':[3092,2794,3053],
 'Curse reliant':[3104,2963,3053],
 'Cooldown / traps':[3083,2963,2791,3053],
 'Flask reliant':[3065,3053,2848,2860],
 'Ailments':[2872,2960,3053]
}
export const levels=['Budget','Medium','High']
export const refill=p=>p.base==='Temple'&&p.first===195&&p.name!=='Tablet resale'
export function loadout(p,s) {
 const slots=Math.min(s.slots+(s.city?1:0),[1,2,4][s.budget])
 if(refill(p))return Array.from({length:slots},()=>({base:'Temple',stat:195,extra:p.prefix}))
 // Ordered trials, not a claim that the same base stacks in every league.
 const support=p.base==='Irradiated'?'Overseer':'Irradiated'
 const types=p.base==='Irradiated'||p.base==='Overseer'?[p.base,support,'Breach','Delirium']:[p.base,p.base,support,'Overseer']
 return types.slice(0,slots).map((base,i)=>{
  const q=base===p.base?p:plans.find(x=>x.base===base)
  return {base,stat:i===1&&base===p.base?q.second:q.first,extra:q.prefix}
 })
}

// Whole-item farming preferences. Counts are verified on item text, never inferred from drop chance.
export const crystalFarm=p=>p.base==='Temple'&&p.name==='Crystal farming'
export const crystalTargets=[
 {tier:15,count:6,rank:'Budget',label:'T15 · 6 modifiers'},
 {tier:15,count:8,rank:'S',label:'T15 · 8 modifiers'},
 {tier:16,count:6,rank:'S+',label:'T16 · 6 modifiers'}
]
export const crystalCaveat='Six modifiers on T16 are the preferred target. The exact Crystal cap is unverified. No Pack Size or Item Rarity minimum.'
export const crystalFit=(tier,count)=>crystalTargets.findLastIndex(x=>x.tier===tier&&count>=x.count)
