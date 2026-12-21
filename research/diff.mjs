import {readFileSync,writeFileSync} from 'node:fs'
import {patchData} from '../public/rules.mjs'
const read=name=>JSON.parse(readFileSync(name))
const base=read('public/data.json')
const before=process.argv[2]?patchData(base,read(process.argv[2])):base
const patch=read(process.argv[3]||'public/patch.json')
const after=patchData(base,patch)
const changes=[]
for(const t of Object.values(after.troops)){
  const old=before.troops[t.id]
  const diff={}
  for(const key of ['power','life','damage','cost','traits','targetsRear','tags','ranks','confidence','conflicts','guide'])
    if(JSON.stringify(old[key])!==JSON.stringify(t[key]))diff[key]={from:old[key]??null,to:t[key]??null}
  if(Object.keys(diff).length)changes.push({name:t.name,diff})
}
writeFileSync('public/changes.json',JSON.stringify({from:before.version,to:after.version,
  sources:{previous:process.argv[2]?read(process.argv[2]).source:base.sources,current:patch.source},changes},null,2))
