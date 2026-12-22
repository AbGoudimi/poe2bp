import {card,rankOf,ranks,identity} from './rules.mjs'
import {total} from './planner.mjs'
import {permanent} from './roster.mjs'
export const types=['Campaign','Atlas','Story castle','Faction siege']
export function snapshot(state,army,db,meta){
  return {date:new Date().toISOString(),patch:db.version,model:'lanes-5',name:state.name,board:state.board.map(c=>c.id?card(c):null),
    enemy:state.enemyPower??total(state.board,db.troops),required:state.required,strategy:state.strategy,
    army,power:total(army,db.troops),siege:state.siege,reverse:state.reverse,...meta}
}
export function record(state,result,units,outcome,readings=[]){
  const {stamp,...t}=state.tracked
  const losses=t.army.map((c,i)=>c&&readings[i]?permanent(c,readings[i]):0)
  return {...t,outcome,losses,remaining:total(result,units),lost:losses.reduce((a,b)=>a+b,0)}
}
export function trends(log){
  const atlas=log.filter(t=>t.type==='Atlas'&&['Win','Loss'].includes(t.outcome)&&t.enemy>0)
  return atlas.slice(1).map((t,i)=>({from:atlas[i].power,enemy:t.enemy,delta:t.enemy-atlas[i].enemy}))
}
export function csv(log){
  const headers=['date','name','type','patch','model','tier','strategy','player','enemy','required','power','outcome','lost','remaining','supplies','reward','cache']
  const quote=v=>'"'+String(v??'').replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
  return [headers,...log.map(r=>headers.map(k=>r[k]))].map(row=>row.map(quote).join(',')).join('\r\n')
}
export function clean(obj){
  return JSON.parse(JSON.stringify(obj,(k,v)=>['scan','alternatives','signature','readings','planUndo','issue'].includes(k)?undefined:v))
}
export const version=2
export function restore(raw,units){
  const data=clean(raw)
  function check(ok){if(!ok)throw Error('Invalid profile or unsupported backup version.')}
  check(data?.version===version&&Array.isArray(data.profiles)&&data.profiles.length&&data.profiles[data.active])
  function number(n){return Number.isSafeInteger(n)&&n>=0&&n<=1e10}
  const stack=c=>c&&Number.isInteger(c.id)&&units[c.id]&&number(c.count)&&ranks.includes(rankOf(c))
  function tray(a,empty=false){check(Array.isArray(a)&&a.length===8&&a.every(c=>c===null||stack(c)||empty&&c?.id==null&&c?.count===0))}
  function roster(a){
    check(Array.isArray(a)&&a.every(c=>stack(c)&&[c.cap,c.keep].every(n=>n==null||number(n)))&&new Set(a.map(identity)).size===a.length)
  }
  function battle(t){
    tray(t.army)
    if(t.board)tray(t.board,true)
    check(Array.isArray(t.losses||[])&&(t.losses||[]).every(number))
    for(const k of ['power','enemy','required','lost','remaining','tier','reward','supplies','cache','cost','net','missing'])check(t[k]==null||typeof t[k]==='number'&&isFinite(t[k]))
  }
  function safe(obj){
    for(const [k,v] of Object.entries(obj)){
      check(!['__proto__','prototype','constructor'].includes(k))
      if(typeof v==='string')check(!/[<>]/.test(v)||['name','reviewNote','character'].includes(k))
      if(v&&typeof v==='object')safe(v)
    }
  }
  safe(data)
  check(number(data.active))
  for(const s of data.profiles){
    check(typeof s.name==='string'&&s.board?.every(c=>c)&&typeof s.prefs==='object'&&s.prefs)
    tray(s.board,true);roster(s.reserves)
    for(const k of ['log','saved','pins'])check(s[k]==null||Array.isArray(s[k]))
    check(s.tier==null||number(s.tier))
    for(const k of ['prefs','examples','prices'])check(s[k]==null||typeof s[k]==='object'&&!Array.isArray(s[k]))
    for(const k of ['split','siege','reverse','verified'])check(s[k]==null||typeof s[k]==='boolean')
    for(const k of ['league','faction','character'])check(s[k]==null||typeof s[k]==='string')
    for(const k of Object.keys(s.prefs))check(units[k]&&['front','rear','none'].includes(s.prefs[k]))
    if(s.pins?.length)tray(s.pins)
    if(s.tracked)battle(s.tracked)
    if(s.lossUndo){roster(s.lossUndo.reserves);battle(s.lossUndo.tracked)}
    for(const k of ['required','targetValue','minStack','ceiling','surplus','limit','extraPower'])check(s[k]==null||number(s[k]))
    check(s.enemyPower==null||Number.isFinite(s.enemyPower)&&s.enemyPower>=0)
    for(const t of s.log||[]){battle(t);check(t.losses?.length===8)}
    for(const f of s.saved||[])tray(f.army)
    for(const m of Object.values(s.examples||{}))for(const [rank,x] of Object.entries(m))check(ranks.includes(rank)&&typeof x==='string'&&/^[0-9a-f]+$/.test(x))
    check(['safe','aggressive','preserve','flank','fit'].includes(s.strategy))
    check(['left','right',undefined].includes(s.flank))
    for(const v of Object.values(s.prices||{}))check(number(v))
  }
  return data
}
