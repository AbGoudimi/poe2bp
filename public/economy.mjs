import {identity,powerOf,usable} from './rules.mjs'
export const upgrades={9:[5],10:[13],8:[7],6:[78],12:[11],3:[2],24:[20,21],25:[18],26:[23],22:[19],27:[16],41:[33],40:[34],36:[35],31:[32],39:[38],38:[37],28:[29]}
export function price(c,state,db){
  return state.prices?.[db.version+'|'+identity(c)]??db.troops[c.id].cost?.[state.market||'Atlas']
}
export function budget(event,state,db){
  let cost=0,missing=0
  event.army.forEach((c,i)=>{
    if(!c||!event.losses[i])return
    const gold=price(c,state,db)
    if(gold==null)missing+=event.losses[i]
    else cost+=gold*event.losses[i]
  })
  return {cost,missing,net:cost-(event.reward||0)-(event.owner?event.cache||0:0)}
}
export function siegeCapacity(state,army,units){
  const stacks=[],reserved=[],after=[],targets=[]
  for(const c of state.reserves){
    const u=units[c.id],power=powerOf(c,u)
    const used=army.filter(a=>a&&identity(a)===identity(c)).reduce((s,a)=>s+a.count,0)
    const cap=Math.min(c.cap||Infinity,state.limit||Infinity,u.stackLimit||Infinity)
    function add(list,n){
      for(let i=0;n>0&&i<7;i++){
        list.push(power*Math.min(n,cap))
        if(!state.split)break
        n-=cap
      }
    }
    if(!c.excluded){
      add(stacks,c.count);add(after,c.count-used);add(reserved,c.count-usable(c))
      for(const id of upgrades[c.id]||[]){
        const gain=(units[id].power-u.power)*Math.min(cap,c.count)
        if(gain>0)targets.push({from:u.name,to:units[id].name,gain})
      }
    }
  }
  const best=list=>list.sort((a,b)=>b-a).slice(0,7).reduce((a,b)=>a+b,0)
  return {max:best(stacks),kept:best(reserved),after:best(after),targets:targets.sort((a,b)=>b.gain-a.gain)}
}
export function mission(name,siege){
  const tips=[
    [/fortified gate/i,'Drag the siege icon above your roster into a deployment slot. Protect it from distant attackers.'],
    [/watchtower/i,'Check for Officers giving adjacent Life. Remove them early.'],
    [/quarry/i,'Screen your front line from Faithful Archers and check incoming fire damage.'],
    [/imperilled|azak village/i,'Check for Shamans empowering melee groups. Focus them before the front clash.'],
    [/garrisoned estate|heretical temple/i,'Break shields before relying on ranged attacks. Save single-target skills for the commander.'],
    [/ogh[a]?m prison/i,'Check for undead among the soldiers. Bring anti-undead damage for ghouls.'],
    [/serpent clan|sacred temple/i,'Keep support away from dazing enemies. Check Beast weaknesses.'],
    [/kinfolk/i,'Use anti-Gargantuan units against large beasts and disrupt the drums.'],
    [/sanguar sanctuary|sevira/i,'Prepare for physical damage. Dodge bat slams and switch lanes when bats sweep the cross. Collect the vault key.'],
    [/rathmire|lazarin|morukoa/i,'Free the commander and check the vault for a Signet.'],
    [/necropolis|cemetery/i,'Check for undead and corpse effects. Prioritize summoners.']
  ]
  return [tips.find(([p])=>p.test(name))?.[1],siege?'Verify the siege slot and protect the defender ahead.':'',
    'Follow the actual lineup. Inspect chests and keys before leaving.'].filter(Boolean).join(' ')
}
