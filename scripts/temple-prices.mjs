import {readFile,writeFile} from 'node:fs/promises'
import {currencyNames} from '../planner/public/currency.mjs'
import {leagues,snapshot,latest} from '../planner/public/temple-prices.mjs'

const names=currencyNames(JSON.parse(await readFile(new URL('../planner/public/currency.json',import.meta.url))))
const [output,previous,local]=process.argv.slice(2)
const old=previous?JSON.parse(await readFile(previous)):{}
const prices={}
let refreshed=0
for(const league of leagues){
  const slug=league.toLowerCase().replaceAll(' ','-')
  let fresh
  try{
    if(local)fresh=JSON.parse(await readFile(local+'/'+slug+'.json'))
    else{
      const res=await fetch('https://poe2economy.com/data/v1/'+slug+'/prices.json',{
        headers:{'User-Agent':'AtlasForge/1.0 (+https://github.com/AbGoudimi/poe2bp)'},
        signal:AbortSignal.timeout(20000)
      })
      if(!res.ok)throw Error('HTTP '+res.status)
      fresh=await res.json()
    }
  }catch(error){console.warn(league,error.message)}
  const incoming=snapshot(fresh,league,names)
  if(incoming)refreshed++
  const market=latest(league,incoming,snapshot(old[league],league,names))
  if(!market){console.warn(league,'No prices available');continue}
  const items=[...market.rates.values()].map(({name,divines,thin})=>({name,divine:divines,...(thin?{thinMarket:true}:{})}))
  prices[league]={league,updatedAt:market.updatedAt,items}
  console.log(league,market.updatedAt,items.length,'rates')
}
if(!refreshed)throw Error('No valid market updates. Keep the previous cache.')
await writeFile(output,JSON.stringify(prices,null,2)+'\n')
