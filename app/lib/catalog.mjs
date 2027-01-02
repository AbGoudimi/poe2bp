// One registry for the hub, cross-page navigation and old Battle Planner URLs.
export const catalog=[
 ['craft','Crafting workbench','Check a Tablet or Waystone, rank its rolls and choose the next craft.','hammer','Crafting','modifiers item evaluation regex atlas farming tier tablet waystone'],
 ['formation','Battle planner','Import an enemy lineup and plan a formation with your own troops.','swords','Battles','deployment battle power fit screenshot army roster'],
 ['temple','Temple farming','Track inventory screenshots, currency gains and Divine Orb earnings by run and session.','temple','Temple','loot exchange rates Atziri temple layouts'],
 ['finder','Tablet Finder','Find Tablets and Waystones by farm, build and budget. Copy stash regex for each preset.','finder','Crafting','search filter best medium'],
 ['waystones','Waystone crafting','Check Waystone rolls and sort batches before and after corruption.','stone','Crafting','alchemy exalt vaal regex discard'],
 ['tablets','Tablet crafting','Find bases, protect Crystal rolls and check upgrades before corruption.','hammer','Crafting','regex discard corruption'],
 ['guide','Farming strategies','Compare Tablet setups, Atlas priorities and build risks.','map','Crafting','waystones passives master strategies'],
 ['codex','Troop codex','Find troop stats, counters and resistances.','book','Battles','units allies codex ranks'],
 ['ledger','Profit tracker','Log crafting sessions, sales and returns per hour.','chart','Economy','roi net profit history'],
 ['enemies','Enemy forces','Review enemy troops and their weaknesses.','shield','Battles','matchup enemies'],
 ['market','Market prices','Check exchange rates and estimate resale margins.','coin','Economy','currency budget market'],
 ['economy','Castle','Plan upgrades, siege capacity and mission costs.','castle','Battles','economy castle'],
 ['journal','Battle journal','Review previous deployments, losses and trends.','journal','Battles','history results csv'],
 ['profiles','Army profiles','Switch rosters and manage your planner backups.','people','Battles','save restore import export']
].map(([id,title,description,symbol,group,keywords])=>({id,title,description,symbol,group,keywords}))
export const battleIds=catalog.filter(x=>x.group==='Battles').map(x=>x.id)
export function linkTo(id,from='tools'){
 const inBattle=battleIds.includes(from)
 const root=inBattle||from==='temple'?'../':'./'
 if(id==='temple')return from==='temple'?'./':root+'temple/'
 if(battleIds.includes(id))return (inBattle?'':root+'battles/')+'#'+id
 return (root==='./'?'':root)+'#'+id
}
const glyphs={
 temple:'M2 21h20M3 18h18L19 12h-3V8h-1V3H9v5H8v4H5zM8 8h8M8 12h8M10 18l1-6h2l1 6',
 finder:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 stone:'M12 2l9 10-9 10L3 12zM12 6l5 6-5 6-5-6z',
 tools:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 hammer:'M3 20l10-10 2 2L5 22zM9 6l5-4 8 8-4 5z',
 swords:'M3 3l5 1 12 14-2 2L4 8zM14 18l5-5M18 18l4 4M10 15l-5 5-2-2 5-5M4 13l6 6M14 7l3-3 4-1-1 5-4 3',
 chart:'M3 3v18h18M7 15l5-6 4 3 5-7M16 5h5v5',
 map:'M2 5l6-2 8 3 6-2v15l-6 2-8-3-6 2zM8 3v15m8-12v15',
 book:'M12 6Q6 2 2 5v15q5-3 10 0 5-3 10 0V5q-5-3-10 1v14',
 shield:'M12 2l9 4v5q0 7-9 11-9-4-9-11V6zM8 12l3 3 5-6',
 coin:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6l4 6-4 6-4-6z',
 castle:'M2 21h20M4 20V6h3v4h3V3h4v7h3V6h3v14M10 21v-5a2 2 0 0 1 4 0v5',
 journal:'M6 3h14v18H6zM3 7h5M3 12h5M3 17h5M11 8h6M11 12h6',
 people:'M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2a8 6 0 0 1 16 0v2M17 4q6 3 0 7M19 14q4 2 3 7'
}
const glyph=name=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${glyphs[name]}"/></svg>`
export function navigation(active){
 return [['tools','All tools','tools'],['craft','Crafting','hammer'],['finder','Finder','finder'],['guide','Strategies','map'],['formation','Battles','swords'],['temple','Temple','temple'],['ledger','Profit tracker','chart'],['market','Market','coin']].map(([id,label,k])=>
  `<a href="${linkTo(id,active)}" ${(id===active||id==='finder'&&['tablets','waystones'].includes(active))?'aria-current="page"':''}>${glyph(k)}${label}</a>`).join('')
}
export function toolSearch(term=''){
 const words=term.trim().toLowerCase().split(/\s+/)
 return catalog.filter(t=>words.every(w=>[t.title,t.description,t.keywords,t.group].join(' ').toLowerCase().includes(w)))
}
export function directory(url,term=''){
 const list=toolSearch(term)
 if(!list.length)return '<div class="panel hub-empty">No matching tools. Try “roster”, “currency” or “Waystone”.</div>'
 const html=list.map(t=>{
  const featured=['formation','craft'].includes(t.id)
  const art=t.id==='formation'?`<div class="troop-fan" aria-hidden="true">${[14,75,13].map(id=>`<img src="${url}art/${id}.webp" alt="">`).join('')}</div>`:t.id==='craft'?'<div class="loot-pair" aria-hidden="true"><i class="art tab"></i><i class="art way"></i></div>':''
  return `<a class="tool-card ${featured?'feature '+t.id:''}" href="${linkTo(t.id)}">
   ${art}<div class="tool-copy"><span class="group-label">${glyph(t.symbol)} ${t.group}</span>
   <h2>${t.title}</h2><p>${t.description}</p></div><span class="enter-tool" aria-hidden="true">→</span>
  </a>`
 }).join('')
 return `<div class="tool-grid">${html}</div>`
}

