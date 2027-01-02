import {plan,simulate} from './planner.mjs'
import {compareRows} from './manual.mjs'
import {registerPortrait,readArmy,readEnemy,readReserve,enemyTitleImage} from './reader.mjs'
let templates
async function references(){
  const [ref,art]=await Promise.all(['calibration','portraits'].map(async file=>(await fetch(file+'.json')).json()))
  for(const [id,{src}] of Object.entries(art)){
    const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))
    const img=await createImageBitmap(new Blob([bytes],{type:'image/webp'}))
    const ctx=new OffscreenCanvas(133,173).getContext('2d')
    ctx.drawImage(img,0,0,133,173)
    registerPortrait(ref,id,ctx.getImageData(0,0,133,173),src)
    img.close()
  }
  return ref
}
export async function job({kind,state,units,pic,army}){
  if(kind==='currency')return (await import('./currency.mjs')).scanCurrency(pic)
  if(kind==='plan')return plan(state,units)
  if(kind==='compare')return compareRows(state,plan,units)
  if(kind==='simulate')return simulate(army,state.board,units,state.reverse)
  const ref=await (templates??=references())
  if(kind==='army')return {cards:readArmy(pic,ref)}
  let enemy
  try{enemy=readEnemy(pic,ref)}catch(e){
    try{return {cards:readReserve(pic,ref)}}catch{throw Error(e.message+' Include full rows, right labels and count boxes, or adjust crop and scale.')}
  }
  const title=enemyTitleImage(pic,ref,enemy.board)
  const name=title?await import('./title-ocr.mjs').then(m=>m.readBattleTitle(title)).catch(()=>null):null
  return {enemy:{...enemy,name:name||'New battle'},cards:enemy.board}
}
if(typeof document==='undefined'&&typeof self!=='undefined')self.onmessage=async({data})=>{
  try{self.postMessage({result:await job(data)})}
  catch(e){self.postMessage({error:e.message})}
}
