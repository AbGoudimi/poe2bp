import {glyphs,number} from './reader.mjs'

// Locate the repeating inventory dividers without relying on the desktop resolution.
export function inventoryGrid({width:w,height:h,data}){
  const vertical=new Float32Array(w),horizontal=new Float32Array(h)
  for(let y=1;y<h;y++)for(let x=1,k=(y*w+1)*4;x<w;x++,k+=4){
    vertical[x]+=Math.min(24,Math.abs(data[k]-data[k-4]))/h
    horizontal[y]+=Math.min(24,Math.abs(data[k]-data[k-4*w]))/w
  }
  function axis(edges,n,size){
    let best=-1,start=0
    const offsets=Array.from({length:n-1},(_,i)=>Math.round((i+1)*size))
    for(let x=-2;x<=edges.length-n*size+2;x++){
      let score=0
      for(const offset of offsets){
        const i=x+offset
        score+=edges[i]+.45*Math.max(edges[i-1],edges[i+1])
      }
      if(score>best){best=score;start=x}
    }
    return {score:best/(n-1),start}
  }
  let best
  const max=Math.min((w+4)/12,(h+4)/5,160)
  for(let size=30;size<=max;size+=.25){
    const x=axis(vertical,12,size),y=axis(horizontal,5,size)
    const score=x.score+y.score
    if(!best||score>best.score)best={x:x.start,y:y.start,size,score}
  }
  return best
}

// The count and tier badges obscure opposite corners of the icon.
function features(rgb){
  const values=[]
  for(let y=0;y<12;y++)for(let x=0;x<12;x++){
    if(y<5&&x<6||y>=7&&x>=6)continue
    for(let i=0;i<3;i++)values.push(rgb[3*(y*12+x)+i])
  }
  const mean=values.reduce((a,b)=>a+b)/values.length
  const norm=Math.sqrt(values.reduce((a,b)=>a+(b-mean)**2,0))
  return norm<200?null:values.map(v=>(v-mean)/norm)
}
function sample({width:w,height:h,data},left,top,size){
  const rgb=[]
  const edge=(p,i,max)=>Math.max(0,Math.min(max,Math.round(p+i*size/12)))
  for(let j=0;j<12;j++)for(let i=0;i<12;i++){
    const a=edge(left,i,w),b=edge(left,i+1,w),c=edge(top,j,h),d=edge(top,j+1,h)
    let r=0,g=0,blue=0
    for(let y=c;y<d;y++)for(let x=a;x<b;x++){
      const k=4*(w*y+x)
      r+=data[k];g+=data[k+1];blue+=data[k+2]
    }
    const n=(b-a)*(d-c)
    rgb.push(r/n,g/n,blue/n)
  }
  return features(rgb)
}

export function matchIcons(pic,catalog){
  const grid=inventoryGrid(pic)
  if(!grid)return []
  const refs=Object.entries(catalog).map(([name,{rgb}])=>[name,features(Uint8Array.from(atob(rgb),c=>c.charCodeAt(0)))])
  const matches=[]
  for(let slot=0;slot<60;slot++){
    const x=grid.x+(slot%12)*grid.size,y=grid.y+Math.floor(slot/12)*grid.size
    const cell=sample(pic,x,y,grid.size)
    if(!cell)continue
    let score=0,name
    for(const [label,ref] of refs){
      if(!ref)continue
      let dot=0
      for(let i=0;i<ref.length;i++)dot+=ref[i]*cell[i]
      if(dot>score){score=dot;name=label}
    }
    matches.push({name,score,slot,x,y,size:grid.size})
  }
  return matches
}

const tiered=['Regal Orb','Chaos Orb','Exalted Orb','Orb of Augmentation','Orb of Transmutation']
export function currencyNames(catalog){
  return [...Object.keys(catalog),...tiered.flatMap(name=>['Greater '+name,'Perfect '+name])]
}
function tier(pic,{x,y,size}){
  // II and III use the same artwork as the regular orb.
  let bars=0,inside=false
  for(let i=Math.round(size*.55);i<size*.94;i++){
    let white=0
    for(let j=Math.round(size*.57);j<size*.9;j++){
      const k=4*(Math.round(y+j)*pic.width+Math.round(x+i))
      if(Math.min(pic.data[k],pic.data[k+1],pic.data[k+2])>165)white++
    }
    const tall=white>=size*.15
    if(tall&&!inside)bars++
    inside=tall
  }
  return bars===3?'Perfect ':bars===2?'Greater ':''
}

function stack(pic,{x,y,size},digits){
  const s=size/70
  const list=glyphs(pic,x+6*s,y+6*s,28,19,s,165)
  // A gap beyond the digit spacing usually marks the start of the artwork.
  const first=list[0]
  if(!first||first.x>5*s||first.height<10*s)return {value:null,uncertain:true}
  const chars=[first]
  if(list[1]&&list[1].x-first.x-first.width<=4*s&&list[1].height>=10*s)chars.push(list[1])
  return number(chars,digits)
}

export function readInventory(pic,catalog,digits){
  const loot=[]
  for(const cell of matchIcons(pic,catalog)){
    const count=stack(pic,cell,digits)
    const known=cell.score>=.78
    if(!known&&(!count.value||count.uncertain))continue
    const prefix=tiered.includes(cell.name)?tier(pic,cell):''
    loot.push({name:known?prefix+cell.name:'',count:count.value||1,
      crop:{x:cell.x,y:cell.y,size:cell.size,width:pic.width,height:pic.height},
      uncertain:!known||count.uncertain||cell.score<.85,slot:cell.slot})
  }
  return loot
}

let resources
export async function scanCurrency(pic){
  resources??=Promise.all(['currency','calibration'].map(async file=>{
    const res=await fetch(new URL(file+'.json',import.meta.url))
    if(!res.ok)throw Error('Currency references unavailable')
    return res.json()
  })).catch(error=>{resources=null;throw error})
  const [catalog,ref]=await resources
  return readInventory(pic,catalog,ref.digits)
}
