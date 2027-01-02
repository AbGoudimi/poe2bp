import {currencyKey} from './temple-store.mjs'

export const leagues=['Conquerors of Wraeclast','HC Conquerors of Wraeclast','Standard','Hardcore']
const remote='https://raw.githubusercontent.com/AbGoudimi/poe2bp/temple-prices/prices.json'

// Both the publisher and the browser check names, values and the league before
// accepting prices. Only the currency catalog is sent to the browser.
export function snapshot(data,league,names){
  const time=Date.parse(data?.updatedAt)
  if(!leagues.includes(league)||data?.league!==league||!Array.isArray(data.items)||
    !Number.isFinite(time)||time>Date.now()+3600000)return null
  const allowed=new Set(names.map(currencyKey))
  const rates=new Map()
  for(const item of data.items){
    if(typeof item?.name!=='string'||!Number.isFinite(item.divine)||item.divine<=0)continue
    const key=currencyKey(item.name)
    if(!allowed.has(key)||key==='divine orb')continue
    rates.set(key,{name:item.name,units:1,divines:item.divine,thin:item.thinMarket===true})
  }
  if(!rates.has('exalted orb'))return null
  return {league,updatedAt:data.updatedAt,rates}
}

export function effectiveRates(session){
  return new Map([...(session.market?.rates||[]),...session.rates])
}

export function latest(league,...markets){
  return markets.filter(m=>m?.league===league).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt))[0]||null
}

async function read(url){
  try{
    const res=await fetch(url,{signal:AbortSignal.timeout(5000),credentials:'omit',referrerPolicy:'no-referrer'})
    if(res.ok)return await res.json()
  }catch{/* Offline sessions can use the bundled or previously saved prices. */}
}

let cache,expires=0
export async function loadMarket(league,names,saved){
  if(!league)return null
  if(!cache||Date.now()>=expires){
    expires=Date.now()+300000
    cache=Promise.all([read(remote),read(new URL('./temple-prices.json',import.meta.url))])
  }
  const candidates=(await cache).map(data=>snapshot(data?.[league],league,names))
  return latest(league,saved,...candidates)
}
