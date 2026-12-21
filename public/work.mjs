const running=new Map()
export function cancel(channel){
  const prev=running.get(channel)
  if(!prev)return
  prev.worker.terminate()
  prev.reject?.(new DOMException('Replaced','AbortError'))
  running.delete(channel)
}
export function run(channel,data){
  if(running.get(channel)?.reject)cancel(channel)
  const start=performance.now()
  if(!globalThis.Worker)return import('./jobs.mjs').then(m=>m.job(data))
  return new Promise((resolve,reject)=>{
    const slot=running.get(channel)||{worker:new Worker(new URL('./jobs.mjs',import.meta.url),{type:'module'})}
    running.set(channel,slot)
    slot.reject=reject
    slot.worker.onmessage=({data:{result,error}})=>{
      slot.reject=null
      performance.measure('planner:'+data.kind,{start})
      if(error)reject(Error(error))
      else resolve(result)
    }
    slot.worker.onerror=e=>{reject(Error(e.message));cancel(channel)}
    slot.worker.postMessage(data)
  })
}
