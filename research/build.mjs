import fs from 'node:fs'
const read=file=>fs.readFileSync('research/'+file,'utf8')
const vaal=read('vaal.html'),db=read('db.html'),th=read('th.html')
// The source tables can reorder between snapshots. Local template IDs must stay stable.
const names=JSON.parse(read('names.json'))
const allRows=[...vaal.matchAll(/<tr data-conquerors-row data-entity-href="[^"]+units[^"]+" data-sort-values="([^"]+)"/g)]
  .map(m=>JSON.parse(m[1].replaceAll('&quot;','"')))
const rows=allRows.filter(u=>u.veterancy===0)
const refs=Object.fromEntries(Object.entries(names).map(([id,name])=>[id,rows.find(x=>x.name===name)]))
const clean=s=>s.replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,'').replaceAll('&#39;',"'").replaceAll('&#x27;',"'").replaceAll('&amp;','&').replace(/\s+/g,' ').trim()
const sample=[[45,42,43,48,56,55,47,65,58,50,61,9,8,10,1,12],[15,3,24,22,21,18,26,27,16,40,36,30,31,28,76],[49,49,57,64,57,64,null,49]]
const sources=["https://vaal.tools/mechanics/conquerors-of-wraeclast/","https://poe2db.tw/us/Conquerors_of_Wraeclast_league","https://pathofexile2.th.gl/guides/all-army-troops"]
const glossary=Object.fromEntries([...db.matchAll(/data-hover="([^"]+)">([^<]+)<\/span>/g)]
  .filter(m=>['Adjacent','Aligned','Inspired','Invigorated','Siphoned','Endurance'].includes(m[2])).map(m=>[m[2],m[1]]))
const rules={
  'Sturdy':{lessFromPhysical:0.5},
  'Targets Back Line':{backLine:true},
  'Unstoppable':{dazeImmune:true},
  'Enduring':{adjacentLife:0.5},
  'Invigorating':{frontDamage:1},
  'Spirit Guide':{frontPhysicalReduction:0.9},
  'Siphoning Shot':{alignedEnemyLifeLoss:0.5},
  'Immunity to Unholy Magic':{unholyImmune:true},
  'Unleashed':{isolatedBonus:1},
  'Rebirth':{adjacent:'rebirth',amount:null},
  'Inspiring':{aligned:'inspired',moreDamage:0.5},
  'Breaks Shields':{nearEnemy:'disableBlock'},
  'Blocks Ranged Attacks':{lessFromRanged:0.75},
  'Intangible':{lessFromPhysical:0.9},
  'Rejuvenation':{adjacent:'regeneration',amount:null},
  'Melee Fire Empowerment':{adjacent:'melee',imbue:'fire',amount:null},
  'Melee Lightning Empowerment':{adjacent:'melee',imbue:'lightning',amount:null},
  'Hits Twice':{hits:2},
  'Vampiric':{morePerOtherVampiric:0.2},
  'Noxious Poisons':{daze:'near',duration:null},
  'Stupefying Swarms':{daze:'far',duration:null}
}
for(const el of ['Fire','Cold','Lightning'])rules[el+' Damage']={element:el.toLowerCase(),vulnerable:2,resistant:0.5}
for(const tag of ['Lightweight','Undead','Beasts','Humans','Gargantuan'])rules['Effective against '+tag]={against:tag.replace(/s$/,''),moreDamage:1}
function roleFor(description,tags){
 if(/heal|support caster|infuses adjacent|empowers adjacent/i.test(description))
   return {row:'rear',why:'Keep the support caster behind an ally and next to other recipients.'}
 if(/lightweight support/i.test(description))
   return {row:'rear',why:'Protect the lightweight support troop while keeping allies aligned.'}
 if(/supportive melee/i.test(description))
   return {row:'front',why:'Keep the melee support aligned with the other front groups.'}
 if(/front.line|frontline|tanky|difficult to fell|resilient/i.test(description))
   return {row:'front',why:'Use the durability described here to screen the rear.'}
 if(/little staying power/i.test(description))
   return {row:'rear',why:'Protect the fragile melee group if rear melee can attack.'}
 if(tags.includes('Ranged'))return {row:'rear',why:'Use its ranged attacks from behind a screen.'}
 return {row:'front',why:'Place this melee group near the first enemy contact.'}
}
const troops={}
for(const id of Object.keys(refs).map(Number)){
 const {name,power,life,damage,description,faction}=refs[id]
 const link=vaal.split('data-conquerors-row data-entity-href="').find(x=>x.split('</tr>')[0].includes('name&quot;:&quot;'+name+'&quot;')).split('"')[0]
 const card=vaal.split('data-conquerors-card data-entity-href="'+link+'"')[1].split('</article>')[0]
 const tags=clean(card.match(/class="conquerors-card-tags">(.*?)<\/span>/)[1]).split(' ')
 const traits=[...card.matchAll(/class="conquerors-card-ability"><h5>(.*?)<\/h5><p>(.*?)<\/p>/gs)].map(([,n,t])=>({name:clean(n),text:clean(t),effect:id===65?null:rules[clean(n)]??null}))
 const defenses=[...card.matchAll(/<span>((?:Resistance|Resistant|Vulnerable) to [^<]+)<\/span>/gi)].map(m=>m[1])
 const dbCard=db.split('flex-grow-1 ms-2">'+name+'<')[1].split('<div class="col">')[0]
 const values=clean(dbCard.replaceAll('</div>',' | ')).split(' | ')
 const mods=clean(dbCard.match(/class="explicitMod">([\s\S]*?)<\/div>/)?.[1]||'')
 const thRow=th.split('<tr id="troop_').find(x=>x.split('</tr>')[0].includes('<span>'+name+'</span>')).split('</tr>')[0]
 const columns=thRow.split('</td>').map(clean)
 const conflicts=[]
 const check=(key,a,b,src='PoE2DB')=>{if(a!==b)conflicts.push(src+' · '+key+' = '+b)}
 for(const [key,n] of Object.entries({Power:power,Life:life,Damage:damage}))check(key,n,Number(values.find(v=>v.startsWith(key+':'))?.split(': ')[1]??NaN))
 check('tags',tags.join(', '),values[1])
 check('faction',faction,values[0].split(': ')[1].replace('None','Factionless'))
 if(mods||traits.length)check('traits',traits.map(t=>t.text).join(', '),mods||'not listed')
 check('description',clean(description),columns[1],'TH.GL')
 check('tags',tags.join(', '),columns[2],'TH.GL')
 check('defences',defenses.join(', ')||'-',/Resistan|Vulnerable/i.test(columns[3])?columns[3]:'-','TH.GL')
 if(id===7)conflicts.push('Melee tag conflicts with ranged description. Using the published tag.')
 if(id===65)conflicts.push('TH.GL · Inspiring instead of Motivating')
 // Qualitative roles come from descriptions, with tags resolving ambiguous cases.
 const role=roleFor(clean(description),tags)
 const pref=role.row
 const ranks=allRows.filter(r=>r.name.startsWith(name+' (')).map(r=>r.name.slice(name.length+2,-1))
 const targetsRear=/targets enemy back lines/i.test(description)
 troops[id]={id,name,ranks,targetsRear,faction,tags,description:clean(description),power,life,damage,traits,
 resistances:defenses.filter(x=>x.startsWith('Resistan')).map(x=>x.split(' to ')[1].replace(' attacks','')),
 vulnerabilities:defenses.filter(x=>x.startsWith('Vulnerable')).map(x=>x.split(' ').pop()),
 preference:{row:pref,basis:role.why,source:'https://vaal.tools'+link},
 stackLimit:null,conflicts,guide:'https://pathofexile2.th.gl/db/troops/troop_'+thRow.split('"')[0]}
 if(conflicts.length)console.log(id,name,conflicts.join(' / '))
}
// Store original reference thumbnails in a single offline pack. The screenshot
// templates always take precedence over site art. Refresh only with local files.
const images=JSON.parse(read('images.json')).filter(({id})=>!sample.flat().includes(id))
if(images.every(({id})=>fs.existsSync('research/refs/'+id+'.webp'))){
 const art=Object.fromEntries(images.map(({id,url})=>[id,{url,src:'data:image/webp;base64,'+fs.readFileSync('research/refs/'+id+'.webp').toString('base64')}]))
 fs.writeFileSync('public/portraits.json',JSON.stringify(art))
}
fs.writeFileSync('public/data.json',JSON.stringify({version:'1.0.0',date:'2026-12-14',sources,glossary,sample,troops},null,2)+'\n')
