import {esc,fmt,icon} from './ui.mjs'
import {running} from './temple-store.mjs'
import {statistics,inPeriod} from './temple-stats.mjs'

const number=new Intl.NumberFormat('en-US',{maximumFractionDigits:2})
const decimal=n=>n==null?'—':n>0&&n<.01?'&lt;0.01':number.format(n)
const pct=x=>x==null?'—':decimal(100*x)+'%'
const div=n=>n==null?'—':decimal(n)+' div'
const when=t=>new Date(t).toLocaleString(undefined,{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
export function duration(ms){
  if(ms==null)return '—'
  if(ms>0&&ms<1000)return '&lt;1s'
  const s=Math.floor(ms/1000)
  return [s>=3600?Math.floor(s/3600)+'h':'',s>=60?Math.floor(s/60)%60+'m':'',s<3600?s%60+'s':''].filter(Boolean).join(' ')
}
const badge=(label,style='')=>`<small class="dash-badge ${style}">${label}</small>`
const action=(kind,label,s,k,cls='')=>`<button class="${cls}" data-temple="${kind}" data-id="${s?.id||''}">${k?icon(k):''}${label}</button>`
const recordName=(row,detail)=>[detail?'':esc(row.session.name),row.number?'Run '+row.number:''].filter(Boolean).join(' · ')
const target=row=>`data-temple="${row.number?'open-run':'stats'}" data-id="${row.session.id}" data-number="${row.number||0}"`
const pick=(id,value,choices)=>`<select aria-label="${id}" data-filter="${id}">${choices.map(([key,name])=>`<option value="${key}" ${key===value?'selected':''}>${name}</option>`).join('')}</select>`

function periods(filters){
  const custom=filters.range==='custom'
  return `<div class="dash-filters">${pick('range',filters.range,[['all','All time'],['today','Today'],['yesterday','Yesterday'],['7','Last 7 days'],['30','Last 30 days'],['custom','Custom dates']])}
    ${custom?`<label>From<input type="date" data-filter="from" value="${filters.from}" max="${filters.to}"></label>
    <label>To<input type="date" data-filter="to" value="${filters.to}" min="${filters.from}"></label>`:''}
    <small>By session start</small></div>`
}

function overview(data,detail){
  const {value,duration:active,elapsed,runs,list,hourly,elapsedHourly,meanRunTime,meanRunValue,meanSessionTime,meanSessionValue}=data
  const cards=[
    ['coin','Earnings',div(value),decimal(meanRunValue)+' div / run'],
    ['power','Divines / hour',decimal(hourly),decimal(elapsedHourly)+' incl. breaks'],
    ['clock','Farming time',duration(active),duration(elapsed)+' elapsed'],
    ['temple','Completed runs',fmt(runs.length),duration(meanRunTime)+' avg. run'],
    detail?['chart','Idle time',duration(list[0].idle),list[0].closed?'Session ended':'Session open']:
      ['book','Sessions',fmt(list.length),data.closed+' finished']
  ]
  return `<div class="dash-cards">${cards.map(([k,label,big,small])=>`<div class="panel"><span>${icon(k)}${label}</span><b>${big}</b><small>${small}</small></div>`).join('')}</div>
    <div class="dash-note">${!detail&&meanSessionValue!=null?`<span>Average finished session &nbsp; <b>${duration(meanSessionTime)} · ${div(meanSessionValue)}</b></span>`:''}
    ${list.some(s=>s.active)?'<span>Active runs count toward farming time and earnings once finished.</span>':''}
    ${data.estimated?'<span>≈ Older session and run times are estimated from saved timestamps.</span>':''}
    ${data.untimed?'<span>Runs without timing excluded from speed calculations · '+data.untimed+'</span>':''}
    ${data.missing?'<span class="warn">Partial earnings · missing prices</span>':''}</div>`
}

function records(data,detail){
  const rows=[['Fastest run',data.fastestRun,'duration',duration],['Highest earning run',data.richestRun,'value',div]]
  if(detail)rows.push(['Best run rate',data.runs.filter(r=>r.hourly!=null).sort((a,b)=>b.hourly-a.hourly)[0],'hourly',n=>decimal(n)+' div/h'])
  else rows.push(['Fastest session',data.fastestSession,'elapsed',duration],['Highest earning session',data.richestSession,'value',div],['Best session rate',data.bestRate,'hourly',n=>decimal(n)+' div/h'])
  return `<section class="panel dash-panel"><h2>${icon('trophy')} ${detail?'Run records':'Personal records'}</h2>
    <div class="record-list">${rows.map(([label,row,field,show])=>row?`<button ${target(row)}><span>${label}<small>${recordName(row,detail)}</small></span><b>${row.session.estimated&&field!=='value'?'≈ ':''}${show(row[field])}</b></button>`:`<div>${label}<small>—</small></div>`).join('')}</div></section>`
}

function trend(data,detail,metric){
  const list=(detail?data.runs:data.list.filter(x=>x.runs.length)).slice().sort((a,b)=>a.created-b.created)
  const show=metric==='duration'?duration:metric==='hourly'?n=>decimal(n)+' div/h':div
  const max=Math.max(...list.map(x=>x[metric]||0),.000001)
  const title=detail?'Run performance':'Session performance'
  return `<section class="panel dash-panel performance"><div class="temple-line"><h2>${title}</h2>${pick('metric',metric,[['value','Earnings'],['hourly','Divines / h'],['duration','Farming time']])}</div>
    ${list.length?`<div class="bar-chart" aria-label="${title}">${list.map((row,i)=>{
      const item=recordName(row,detail)
      return `<button ${target(row)} title="${item} · ${show(row[metric])}"><span><b>${show(row[metric])}</b><i style="height:${(row[metric]||0)*73/max}%"></i></span><small>${detail?'Run '+row.number:item}</small></button>`
    }).join('')}</div><small>Oldest to newest · Select a bar for details</small>`:'<p class="dash-empty">Finish a run to see performance here.</p>'}</section>`
}

function history(data,detail){
  const rows=detail?data.runs.slice().reverse():data.list
  return `<section class="panel dash-panel dash-history"><div class="temple-line"><h2>${detail?'Run history':'Sessions'} <small>${rows.length}</small></h2><small>${detail?'Select a run to review loot':'Select a session to see its stats'}</small></div>
    <div class="dash-table"><div class="dash-row"><span>${detail?'Run':'Session'}</span><span>${detail?'Infusers':'Runs'}</span><span>Active time</span><span>Earnings</span><span>Div / h</span></div>
    ${rows.map(row=>`<button class="dash-row" ${target(row)}><span><b>${recordName(row,detail)}</b>
      ${detail?(row.valid?'':badge('Check drops','warn')):badge(row.closed?'Ended':row.active?'Running':'Open',row.closed?'':'live')}<small>${when(row.created)}</small></span>
      <span>${detail?row.count:row.runs.length}</span><span>${row.session.estimated&&row.duration?'≈ ':''}${duration(row.duration)}${detail?'':'<small>'+duration(row.elapsed)+' elapsed</small>'}</span>
      <span>${div(row.value)}${row.missing?' *':''}</span><span>${decimal(row.hourly)}</span></button>`).join('')}</div>
    ${!rows.length?'<p class="quiet">No completed runs yet.</p>':''}</section>`
}

const colors=['#ef9278','#d3b07a','#9eadea','#77cbb2']
function infuserPanel(data){
  const f=data.infusers
  const invalid=data.runs.length-f.valid
  const chart=data.runs.slice().sort((a,b)=>a.created-b.created)
  return `<section class="panel dash-panel infuser-panel">
    <div class="temple-line"><h2>${icon('flask')} Vaal Infusers</h2><small>9 guaranteed drops per run · 15% chance to double each</small></div>
    <div class="infuser-numbers">
      <div>Collected<b>${fmt(f.total)}</b><small>${decimal(f.expected)} expected</small></div>
      <div>Per run<b>${decimal(f.valid?f.observed/f.valid:null)}</b><small>10.35 expected</small></div>
      <div>Double rate<b>${pct(f.doubleRate)}</b><small>${f.observed-f.opportunities} of ${f.opportunities} opportunities</small></div>
      <div>Earnings<b>${div(f.types.reduce((n,t)=>n+t.value,0))}</b><small>${f.valid} of ${data.runs.length} runs used for odds</small></div>
    </div>
    <div class="infuser-grid">${f.types.map((t,i)=>`<div style="--ink:${colors[i]}">
      <div class="temple-line"><b>${t.name}</b><strong>${pct(t.chance)}</strong></div>
      <div class="progress-track"><i style="width:${(t.chance||0)*100}%"></i></div>
      <div class="temple-line"><small>${fmt(t.count)} collected · Found in ${t.hits}/${f.valid} valid runs</small><small>${div(t.value)}${t.missing?' *':''}</small></div>
    </div>`).join('')}</div>
    ${chart.length?`<div class="infuser-chart">${chart.map(r=>`<button ${target(r)} title="${esc(r.session.name)} · Run ${r.number} · ${r.count} Infusers" aria-label="${esc(r.session.name)} run ${r.number}, ${r.count} Infusers">
       ${r.valid?r.drops.map((v,i)=>`<i style="background:${colors[i]};height:${100*v/18}%"></i>`).join(''):'<span class="warn">!</span>'}</button>`).join('')}</div>
       <small>Infusers by run · Oldest to newest</small>`:''}
    <p class="quiet">Estimated drop chances use each type’s share of units, assuming all types have the same double chance. Totals reveal how many drops doubled, but not which types.</p>
    ${invalid?`<p class="quiet warn">Runs excluded from odds and average · ${invalid}. Check for 9–18 Infusers per run with matching pairs for double drops.</p>`:''}
  </section>`
}

function currencyPanel(data,sort){
  const items=data.currencies.sort((a,b)=>b[sort]-a[sort]||b.value-a.value)
  const max=sort==='value'?data.value:sort==='hits'?data.runs.length:items[0]?.count
  return `<section class="panel dash-panel">
    <div class="temple-line"><h2>Currency breakdown</h2>${pick('sort',sort,[['value','Earnings share'],['hits','Drop frequency'],['count','Quantity']])}</div>
    <div class="drop-list">${items.map(item=>`<div class="drop-row">
      <div class="temple-line"><b>${icon('coin')} ${esc(item.name)}</b><strong>${sort==='count'?fmt(item.count):pct(max?item[sort]/max:null)}</strong></div>
      <div class="progress-track"><i style="width:${max?item[sort]*100/max:0}%"></i></div>
      <div class="temple-line"><small>${fmt(item.count)} collected · ${item.hits}/${data.runs.length} runs</small><small>${div(item.value)}${item.missing?' *':''}</small></div>
    </div>`).join('')||'<p class="quiet">No currency recorded yet.</p>'}</div>
  </section>`
}

export function dashboard(sessions,detail,filters){
  const data=statistics(detail?[detail]:sessions.filter(s=>inPeriod(s.created,filters)))
  const recent=sessions.filter(s=>!s.endedAt).sort((a,b)=>Number(!!running(b))-Number(!!running(a)))[0]
  const actions=detail?action('resume',detail.endedAt?'Review session':'Resume session',detail,'play','primary'):
    (recent?action('resume','Resume session',recent,'play'):'')+action('new','New session',null,'plus','primary')
  return `<div class="temple-dash">
    ${detail?action('home','All sessions',null,'back','plain'):''}
    <section class="dash-hero"><div><div class="league"><i></i>${detail?'Session stats':'Atziri’s Temple'}</div>
      <h1>${detail?esc(detail.name):'Temple farming'}</h1>
      ${detail?`<p class="quiet">${when(detail.created)} · ${detail.endedAt?(detail.estimated?'Estimated end ':'Ended ')+when(detail.endedAt):'Open session'}</p>`:''}</div>
      <div class="actions">${actions}</div>
    </section>
    ${detail?'':periods(filters)}
    ${overview(data,detail)}
    ${!data.list.length?`<section class="panel dash-panel first-session">${icon('temple')}
      <h2>${sessions.length?'No sessions in this period':'Start your first session'}</h2>
      <p class="quiet">${sessions.length?'Change the dates to view other sessions.':'Start each run manually, then paste your inventory to stop the timer and count your drops.'}</p>
      ${sessions.length?action('clear-filter','Show all sessions'):action('new','Start first session',null,'plus','primary')}</section>`:
      `<div class="dash-pair">${trend(data,detail,filters.metric)}${records(data,detail)}</div>`+history(data,detail)}
    ${infuserPanel(data)}
    ${data.list.length?currencyPanel(data,filters.sort):''}
  </div>`
}
