const icons={
  clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l3 2',
  trophy:'M6 3h12v5c0 5-3 8-6 8s-6-3-6-8zM6 5H2q0 6 5 6m11-6h4q0 6-5 6M12 16v5m-5 0h10',
  coin:'M12 2a10 10 0 1 0 .01 0M12 5l5 7-5 7-5-7zM7 12h10',
  chart:'M3 3v18h18M7 16v-4m5 4V6m5 10V9',
  back:'M20 12H4m7-7-7 7 7 7',
  play:'M6 3l14 9-14 9z',
  flask:'M9 3h6M10 3v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M8 14h8',
  temple:'M2 21h20M3 18h18L19 12h-3V8h-1V3H9v5H8v4H5zM8 8h8M8 12h8M10 18l1-6h2l1 6',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  army:'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M17 4a4 4 0 0 1 0 7M22 21v-2q0-4-5-5',
  book:'M12 6Q8 3 2 5v15q6-2 10 0 4-2 10 0V5q-6-2-10 1v14',
  upload:'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  edit:'m15 5 4 4M4 16l-1 5 5-1L21 7l-4-4Z',
  swords:'M3 3l5 1 12 14-2 2L4 8ZM14 20l6-6m-1 5 3 3M14 8l2-4 5-1-1 5-4 3M4 14l6 6m-5-1-3 3m7-9-5 5 2 2 5-5',
  shield:'M12 2Q8 5 3 5v6q1 7 9 11 8-4 9-11V5q-5 0-9-3ZM12 6v12M6 9h12',
  power:'m13 2-10 12h8l-1 8 11-13h-9z',
  check:'m4 12 5 5L20 6',close:'M5 5l14 14M19 5 5 19',
  info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 8v.1',
  map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',
  plus:'M4 12h16M12 4v16',arrow:'m6 9 6 6 6-6',bow:'M3 4q17 0 17 17L3 4ZM3 21 20 4M15 4h5v5',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const fmt=n=>n==null?'—':n.toLocaleString('en-US')
let timer
function tell(message){
  const toast=document.querySelector('#toast')
  toast.textContent=message
  toast.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>toast.hidden=true,4400)
}
export {esc,fmt,icon,tell}
