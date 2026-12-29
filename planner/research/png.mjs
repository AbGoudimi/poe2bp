import assert from 'node:assert/strict'
import {inflateSync,deflateSync} from 'node:zlib'
export function decodePng(buf){
  assert.ok(buf[25]===2||buf[25]===6)
  assert.deepEqual([...buf.subarray(24,29)],[8,buf[25],0,0,0])
  const channels=buf[25]===2?3:4
  const width=buf.readUInt32BE(16),height=buf.readUInt32BE(20),stride=width*channels
  const chunks=[]
  for(let i=8;i<buf.length;){
    const len=buf.readUInt32BE(i)
    if(buf.toString('ascii',i+4,i+8)==='IDAT')chunks.push(buf.subarray(i+8,i+8+len))
    i+=12+len
  }
  const raw=inflateSync(Buffer.concat(chunks)),data=Buffer.alloc(height*stride)
  let k=0,o=0
  for(let y=0;y<height;y++){
    const filter=raw[k++]
    for(let x=0;x<stride;x++,o++){
      const a=x>=channels?data[o-channels]:0,b=y?data[o-stride]:0,c=x>=channels&&y?data[o-stride-channels]:0
      const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c)
      const pred=filter===0?0:filter===1?a:filter===2?b:filter===3?(a+b)>>1:pa<=pb&&pa<=pc?a:pb<=pc?b:c
      data[o]=raw[k++]+pred
    }
  }
  if(channels===4)return {width,height,data}
  const rgba=Buffer.alloc(width*height*4,255)
  for(let src=0,dst=0;src<data.length;src+=3,dst+=4)data.copy(rgba,dst,src,src+3)
  return {width,height,data:rgba}
}

function word(n){
  const b=Buffer.alloc(4)
  b.writeUInt32BE(n>>>0)
  return b
}
function chunk(name,data){
  const bytes=Buffer.concat([Buffer.from(name),data])
  let crc=-1
  for(const byte of bytes){
    crc^=byte
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
  }
  return Buffer.concat([word(data.length),bytes,word(~crc)])
}
export function thumbnail(p,{x,y,s=1}){
  const w=92,h=56,raw=Buffer.alloc(h*(1+w*3))
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const start=(Math.round(y+(-84+72*j/h)*s)*p.width+Math.round(x+(-60+120*i/w)*s))*4
    p.data.copy(raw,j*(w*3+1)+i*3+1,start,start+3)
  }
  return 'data:image/png;base64,'+Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([word(w),word(h),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]).toString('base64')
}
