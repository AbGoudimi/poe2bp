// Coordinates below describe the supplied UI at its native scale.
// All image inputs are RGBA, including ImageData straight from a browser canvas.
function red(pic,x,y) {
  x=Math.round(x); y=Math.round(y)
  return x<0||y<0||x>=pic.width||y>=pic.height ? 0 : pic.data[4*(y*pic.width+x)]
}
function patch(pic,x,y,w,h,s,step=4) {
  const out=[]
  for(let j=0;j<h;j+=step) for(let i=0;i<w;i+=step){
    const p=4*(Math.round(y+j*s)*pic.width+Math.round(x+i*s))
    for(let k=0;k<3;k++) out.push(pic.data[p+k]||0)
  }
  return out
}
function distance(a,b) {
  let sum=0
  for(let i=0;i<a.length;i++) sum+=Math.abs(a[i]-b[i])
  return sum/a.length
}
const portrait=(p,x,y,s)=>patch(p,x-56*s,y-82*s,112,66,s,3)
// Site portraits use a taller aspect ratio than the in-game count cards.
// These templates are approximate. Require review even on a close match.
export function registerPortrait(ref,id,pic,src){
  if(ref.portraits[id])return
  const referenceFeatures=[6,11].flatMap(x=>[6,16,22,35].map(y=>patch(pic,x,y,112,66,1,3)))
  // Some cards use a tighter crop of the artwork, aligned to the left edge.
  referenceFeatures.push(patch(pic,0,22,112,66,1.15,3))
  // On zoomed-out cards (e.g. Gemling Sniper) the reference only covers
  // the middle of the card. Match the shared area without sampling outside it.
  const centerFeature=patch(pic,4,23,81,66,1.38,3)
  ref.portraits[id]={src,referenceFeatures,centerFeature}
}
export function glyphs(pic,x,y,w,h,s=1,threshold=130) {
  const runs=[]
  let run
  for(let i=0;i<Math.round(w*s);i++){
    const ys=[]
    for(let j=0;j<Math.round(h*s);j++) if(red(pic,x+i,y+j)>threshold) ys.push(j)
    if(!ys.length){run=null;continue}
    if(!run) {run={x:i,y:Infinity,b:0,cols:[]};runs.push(run)}
    run.cols.push(ys)
    run.y=Math.min(run.y,ys[0])
    run.b=Math.max(run.b,ys.at(-1))
  }
  return runs.filter(g=>g.b-g.y>=7*s).map(g=>{
    const mask=[]
    const height=g.b-g.y+1
    for(let j=0;j<18;j++)for(let i=0;i<12;i++){
      const col=g.cols[Math.floor((i+.5)*g.cols.length/12)]
      mask.push(+col.includes(g.y+Math.floor((j+.5)*height/18)))
    }
    return {mask,ratio:g.cols.length/height,x:g.x,width:g.cols.length,height}
  })
}
const digitsAt=(p,x,y,s,threshold)=>glyphs(p,x-21*s,y-9*s,42,18,s,threshold)
export function number(list,templates){
  if(!list.length)return {value:null,uncertain:true}
  let str='',uncertain=false
  for(const g of list){
    const ranked=templates.map(t=>[t.label,distance(g.mask,t.mask)+.28*Math.abs(g.ratio-t.ratio)]).sort((a,b)=>a[1]-b[1])
    if(ranked[0][1]>.24 || ranked.find(t=>t[0]!==ranked[0][0])[1]-ranked[0][1]<.018) uncertain=true
    str+=ranked[0][0]
  }
  return {value:Number(str),uncertain}
}
function readNumber(glyphs,templates,scan){
  const initial=number(glyphs,templates)
  if(!initial.uncertain)return initial
  // A brighter cutoff can separate digits joined by anti-aliased pixels.
  for(const threshold of [145,160,175]){
    const clearer=scan(threshold)
    if(clearer.length<glyphs.length)continue
    const result=number(clearer,templates)
    if(!result.uncertain)return result
  }
  return initial
}
export const layouts=[[85,142],[79,150],[116,438]]
export function calibrate(pics,sample) {
  const portraits={},digits=[],power=[]
  function teach(store,gs,labels){
    if(gs.length!==labels.length)throw Error('Calibration failed on '+labels+' ('+gs.length+' glyphs)')
    gs.forEach((g,i)=>store.push({...g,label:labels[i]}))
  }
  // Annotated glyphs train a small nearest-neighbour font reader. No counts
  // or layouts are looked up by file name or image hash during recognition.
  const text=[['1','11','89','4','8','42','4','49','93','89','12','137','212','3','48','8'],
    ['56','47','7','21','9','21','9','12','11','7','76','38','30','54','23']]
  layouts.forEach(([left,top],i)=>{
    sample[i].forEach((id,j)=>{
      if(!id)return
      const x=left+j%4*135,y=top+Math.floor(j/4)*117
      portraits[id]={feature:portrait(pics[i],x,y,1),i,x,y}
      if(i!==2)teach(digits,digitsAt(pics[i],x,y,1),text[i][j])
    })
  })
  // Calibrate additional types using the in-game artwork above the count plaques.
  for(const [id,i,x,y,s] of [[63,4,145,458,1],[62,4,280,575,1],[54,5,43,63,.7]]){
    if(pics[i])portraits[id]={feature:portrait(pics[i],x,y,s),i,x,y,s}
  }
  const p=pics[2]
  teach(power,glyphs(p,462,239,46,25),'789')
  teach(power,glyphs(p,420,299,66,25),'1644')
  teach(power,glyphs(p,290,239,46,25),'500')
  teach(power,glyphs(pics[3],904,211,38,23),'23')
  digits.push(...power.filter(t=>t.label==='0'))
  return {portraits,digits,power,labels:patch(p,589,384,22,154,1,2),fist:patch(p,386,296,32,32,1,2),
    requiredTitle:patch(p,295,193,110,29,1,2),requiredFist:patch(p,370,235,32,32,1,2),
    trayLabels:patch(pics[3],617,1211,29,229,1,4),
    titleFrame:pics[4]?[patch(pics[4],166,24,35,17,1,2),patch(pics[4],548,24,38,17,1,2)]:null}
}

export function enemyTitleImage(pic,ref,board){
  if(!ref.titleFrame)return null
  const {x,y,s}=board[0]
  let frame
  // Match both fixed ends of the banner. The title can move vertically
  // relative to the grid as the description and requirements change.
  for(let top=Math.max(0,Math.round(y-550*s));top<=y-215*s;top++){
    for(let dx=-2;dx<=2;dx++){
      const left=x+dx*s
      const leftCost=distance(ref.titleFrame[0],patch(pic,left+21*s,top,35,17,s,2))
      const rightCost=distance(ref.titleFrame[1],patch(pic,left+403*s,top,38,17,s,2))
      const cost=(leftCost+rightCost)/2
      if(!frame||cost<frame.cost)frame={left,top,cost}
    }
  }
  if(!frame||frame.cost>18)return null
  const x0=Math.max(0,Math.round(frame.left+44*s))
  const x1=Math.min(pic.width,Math.round(frame.left+423*s))
  const y0=Math.max(0,Math.round(frame.top-11*s))
  const y1=Math.min(pic.height,Math.round(frame.top+18*s))
  const zoom=2,pad=16,threshold=s<.85?118:140
  const width=(x1-x0)*zoom+2*pad,height=(y1-y0)*zoom+2*pad
  const data=new Uint8ClampedArray(width*height*4).fill(255)
  let ink=0
  for(let row=y0;row<y1;row++)for(let col=x0;col<x1;col++){
    const p=4*(row*pic.width+col)
    const [r,g,b]=pic.data.subarray(p,p+3)
    if(r<threshold||r-g<10||g-b<16)continue
    ink++
    const start=4*((pad+(row-y0)*zoom)*width+pad+(col-x0)*zoom)
    for(let j=0;j<zoom;j++)for(let i=0;i<zoom;i++){
      const pixel=start+4*(j*width+i)
      data.fill(0,pixel,pixel+3)
    }
  }
  return ink?{width,height,data}:null
}

// Find long bright top edges followed by the dark interior of a count plaque.
export function badges(pic,depth=2) {
  const hits=[], {width:w,height:h,data}=pic
  for(let y=0;y<h-14;y++){
    let start=0
    for(let x=0,p=y*w*4;x<w;x++,p+=4){
      if(data[p]>88 && data[p+4*w*depth]<50)continue
      const len=x-start
      if(len>=28 && len<=84){
        const cx=Math.round((start+x-1)/2)
        if(!hits.some(a=>Math.abs(a.x-cx)<4&&Math.abs(a.top-y)<4))
          hits.push({x:cx,top:y,len})
      }
      start=x+1
    }
  }
  return hits
}
const plaqueCenters=(edges,s)=>edges.filter(a=>Math.abs(a.len/s-46)<6)
  .map(a=>({x:a.x,y:a.top+Math.round(12*s)}))
function plaqueScale(edges) {
  // Recurring spacings distinguish count plaques from decorative borders.
  const votes=[]
  for(const a of edges)for(const b of edges)if(b.x>a.x&&Math.abs(b.top-a.top)<4){
    for(let n=1;n<=3;n++){
      let s=(b.x-a.x)/(135*n)
      if(Math.abs(a.len/s-46)<6&&Math.abs(b.len/s-46)<6)votes.push(s)
    }
  }
  if(!votes.length&&edges.some(e=>e.len===46))votes.push(1)
  if(!votes.length)return null
  votes.sort((a,b)=>a-b)
  const s=votes[Math.floor(votes.length/2)]
  return Math.abs(s-1)<.012?1:s
}
function centers(pic,allowCompact=false) {
  let edges=badges(pic),s=plaqueScale(edges)
  if(allowCompact&&(s===null||s<.75)){
    // At compact scales the second pixel below the edge can already
    // contain text. The first pixel still samples the dark plaque.
    const shallow=badges(pic,1)
    const shallowScale=plaqueScale(shallow)
    if(s===null&&shallowScale!==null&&shallowScale<.75)s=shallowScale
    if(s!==null&&s<.75){
      edges=edges.concat(shallow.filter(a=>!edges.some(b=>Math.abs(a.x-b.x)<4&&Math.abs(a.top-b.top)<4)))
      edges.sort((a,b)=>a.top-b.top||a.x-b.x)
    }
  }
  if(s===null)throw Error('No grid found. Include a full row of cards with visible count boxes.')
  return {s,points:plaqueCenters(edges,s)}
}
function readCard(p,ref,x,y,s,kind='reserve') {
  const f=portrait(p,x,y,s)
  const center=patch(p,x-41*s,y-82*s,81,66,s,3)
  const matches=Object.entries(ref.portraits).map(([id,t])=>{
    let cost=t.referenceFeatures?Math.min(...t.referenceFeatures.map(feature=>distance(f,feature))):distance(f,t.feature)
    if(t.centerFeature){
      const partial=distance(center,t.centerFeature)
      if(partial<24)cost=Math.min(cost,partial)
    }
    return [+id,cost]
  }).sort((a,b)=>a[1]-b[1])
  const scan=t=>digitsAt(p,x,y,s,t)
  let countGlyphs=scan(130)
  // A resized plaque can merge neighboring digits at their anti-aliased edges.
  if(kind==='army'&&countGlyphs.some(g=>g.ratio>.95)){
    const separated=scan(175)
    if(separated.length>countGlyphs.length)countGlyphs=separated
  }
  const n=kind==='army'?number(countGlyphs,ref.digits):readNumber(countGlyphs,ref.digits,scan)
  const unsure=!!ref.portraits[matches[0][0]].referenceFeatures||matches[0][1]>24||matches[1][1]-matches[0][1]<6
  // Compare the card border to confirmed examples for the same troop.
  // Keep suggestions provisional because badges can move with UI scale.
  const border=[-54,36].flatMap(dx=>patch(p,x+dx*s,y-85*s,18,66,s,6))
  const signature=border.map(v=>Math.round(v/16).toString(16).slice(-1)).join('')
  return {id:matches[0][0],signature,alternatives:matches.slice(1,3).map(m=>m[0]),count:n.value,review:unsure||n.uncertain||!n.value,
    issue:[unsure?'Portrait':'',n.uncertain||!n.value?'Count':''].filter(Boolean).join(' & '),x,y,s}
}
// When the reserve list scrolls under its header, count plaques can remain
// visible even after most of the artwork has disappeared. Look for the
// bright horizontal frame above the portrait, allowing for scale rounding.
function hasReserveFrame(pic,{x,y},s){
  const top=Math.round(y-89*s)
  for(let row=Math.max(0,top-2);row<=top+2;row++){
    let hits=0
    for(let dx=-50;dx<=50;dx+=5){
      const edge=red(pic,x+dx*s,row)
      if(edge>85&&edge-red(pic,x+dx*s,row-2)>55)hits++
    }
    if(hits>=16)return true
  }
  return false
}
export function readReserve(pic,ref) {
  const {points,s}=centers(pic,true)
  const cards=points.filter(a=>a.y>82*s&&a.y+9*s<pic.height&&hasReserveFrame(pic,a,s)&&points.some(b=>{
    const dx=Math.abs(a.x-b.x)/s/135,dy=Math.abs(a.y-b.y)/s/117
    return a!==b&&dx+dy>.9&&dx<3.1&&Math.abs(dx-Math.round(dx))<.03&&Math.abs(dy-Math.round(dy))<.03
  })).map(a=>readCard(pic,ref,a.x,a.y,s))
  if(!cards.length)throw Error('No complete reserve cards found.')
  return cards
}
const trayScales=Array.from({length:21},(_,i)=>(12+i)/20)
function armyGrid(pic,ref){
  let best
  // Find the I/II rail so a whole empty row still has known slot positions.
  // The bright stem of I and the two stems of II narrow the template search.
  for(let y=31;y<pic.height-103;y++)for(let x=329;x<pic.width-8;x++){
    if(red(pic,x,y)<175||red(pic,x,y+2)<165)continue
    for(const s of trayScales){
      if(x<548*s||x+15*s>=pic.width||y<51*s||y+178*s>=pic.height)continue
      const lower=y+117*s
      if(red(pic,x-3*s,lower)<132||red(pic,x+4*s,lower)<132)continue
      const cost=distance(ref.trayLabels,patch(pic,x-15*s,y-51*s,29,229,s,4))
      if(!best||cost<best.cost)best={x:x-483*s,y:y+37*s,s,cost}
    }
  }
  if(!best||best.cost>19)throw Error('Include the whole army tray with rows I and II on the right.')
  return best
}
export function readArmy(pic,ref){
  const {x,y,s}=armyGrid(pic,ref)
  const edges=badges(pic)
  return Array.from({length:8},(_,i)=>{
    const cx=x+i%4*135*s,cy=y+Math.floor(i/4)*117*s
    const badge=edges.find(a=>Math.abs(a.len/s-46)<6&&Math.hypot(cx-a.x,cy-a.top-12*s)<5*s)
    if(badge)return readCard(pic,ref,badge.x,badge.top+Math.round(12*s),s,'army')
    const art=portrait(pic,cx,cy,s)
    const review=art.reduce((sum,value)=>sum+value,0)/art.length>36
    return {id:null,count:review?null:0,review,issue:review?'Check slot':'',x:cx,y:cy,s}
  })
}
function readRequirements(pic,ref,x,y,s) {
  let best
  // A single Power box is centered. With two currencies the heading
  // shifts slightly and Power is in the right-hand box.
  const layouts=[[167,154],[179,254]]
  // The Required section can be above or below the grid. A Siege Weapon
  // row adds 71 pixels between its heading and the currency boxes.
  for(const [heading,fist] of layouts)for(const top of [-315,-244,173])for(let dy=top-5;dy<=top+5;dy++){
    const titleY=y+dy*s
    if(titleY<0||titleY+29*s>pic.height)continue
    const titleCost=distance(ref.requiredTitle,patch(pic,x+heading*s,titleY,110,29,s,2))
    if(titleCost>24)continue
    for(const gap of [42,113]){
      const powerX=x+fist*s,powerY=titleY+gap*s
      if(powerY+32*s>pic.height)continue
      const fistCost=distance(ref.requiredFist,patch(pic,powerX,powerY,32,32,s,2))
      const cost=titleCost+fistCost
      if(fistCost<=24&&(!best||cost<best.cost))best={powerX,powerY,cost,siege:gap===113}
    }
  }
  if(!best)return {value:null,siege:false,uncertain:true}
  const scan=t=>glyphs(pic,best.powerX+41*s,best.powerY+3*s,98,25,s,t)
  const power=readNumber(scan(130),ref.power,scan)
  return {...power,siege:best.siege,uncertain:power.uncertain||best.cost>24}
}
export function readEnemy(pic,ref) {
  const {points,s}=centers(pic)
  let best
  // Register the two row labels, even when a corner slot is vacant.
  for(const a of points)for(let i=0;i<8;i++){
    const x=a.x-i%4*135*s,y=a.y-Math.floor(i/4)*117*s
    const cost=distance(ref.labels,patch(pic,x+473*s,y-54*s,22,154,s,2))
    if(x<55*s||y<83*s||x+490*s>=pic.width||y+125*s>=pic.height)continue
    if(!best||cost<best.cost)best={x,y,cost}
  }
  if(!best||best.cost>38)throw Error('Cannot locate rows II and I. Include the right edge and both power fields.')
  const {x,y}=best,board=[]
  // On downscaled cards a short edge above the plaque can mask its full
  // border in the two-pixel scan. Retry missing slots one pixel below it.
  const depth=s<1?1:Math.round(2*s)
  const scaledPoints=depth===2?[]:plaqueCenters(badges(pic,depth),s)
  for(let i=0;i<8;i++){
    const cx=x+i%4*135*s,cy=y+Math.floor(i/4)*117*s
    const inSlot=a=>Math.hypot(cx-a.x,cy-a.y)<5*s
    const hit=points.find(inSlot)??scaledPoints.find(inSlot)
    if(hit)board.push(readCard(pic,ref,hit.x,hit.y,s,'enemy'))
    else {
      const f=portrait(pic,cx,cy,s)
      const review=f.reduce((sum,v)=>sum+v,0)/f.length>36
      board.push({id:null,count:0,review,issue:review?'Missing count':'',x:cx,y:cy,s})
    }
  }
  // Required is right-justified in its own currency box. Enemy Power follows
  // a fist icon which moves as the length of the centred line changes.
  const req=readRequirements(pic,ref,x,y,s)
  let icon={cost:Infinity}
  for(let dx=240;dx<=295;dx++)for(let dy=-144;dy<=-140;dy++){
    const cost=distance(ref.fist,patch(pic,x+dx*s,y+dy*s,32,32,s,2))
    if(cost<icon.cost)icon={cost,dx,dy}
  }
  if(icon.cost>41)throw Error('Include the Enemy Power icon and the complete grid.')
  const scan=t=>glyphs(pic,x+(icon.dx+34)*s,y+(icon.dy+3)*s,110,25,s,t)
  const enemy=readNumber(scan(130),ref.power,scan)
  return {board,required:req.value,enemyPower:enemy.value,siege:req.siege,review:req.uncertain||enemy.uncertain||icon.cost>26}
}
