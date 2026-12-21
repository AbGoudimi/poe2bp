import {readFileSync,writeFileSync} from 'node:fs'
import {decodePng,thumbnail} from './png.mjs'
import {calibrate,readEnemy,readReserve} from '../public/reader.mjs'
import {clean} from '../public/journal.mjs'
const db=JSON.parse(readFileSync('public/data.json'))
const pics=['a47d0d15','986d8dcc','2fb9eac1','776f2327','watchtower','lost-men-brute']
  .map(name=>decodePng(readFileSync('public/samples/'+name+'.png')))
const ref=calibrate(pics,db.sample)
const portraits=Object.fromEntries(Object.entries(ref.portraits).map(([id,c])=>[id,{src:thumbnail(pics[c.i],c)}]))
const demo=clean({...readEnemy(pics[2],ref),reserves:pics.slice(0,2).flatMap(p=>readReserve(p,ref))})
writeFileSync('public/calibration.json',JSON.stringify(ref))
writeFileSync('public/example.json',JSON.stringify({portraits,demo}))
